import "../../env/polyfill/ReadableStream.prototype.values.js"

import { system } from "../../system.js"
import { Driver } from "./Driver.js"
import { FileIndex } from "../FileIndex.js"
import { uid } from "../../uid.js"
import { FileSystemError } from "../FileSystemError.js"
import { getBasename } from "../../../lib/syntax/path/getBasename.js"
import { getMimetype } from "../../../lib/syntax/path/getMimetype.js"
import { setFileRelativePath } from "../../io/setFileRelativePath.js"
import { loadFile } from "../../load/loadFile.js"
import { commitInode, discardInode } from "../commitInode.js"

let fileIndex

const isRemote = (inode) =>
  inode.startsWith("http://") ||
  inode.startsWith("https://") ||
  inode.startsWith("//")

// Reading a file doesn't rewrite the whole file index each time anymore
// (the index is one IndexedDB record): access times are only recorded when
// at least this much time has passed since the last one.
const ACCESS_TIME_RESOLUTION = 60 * 60 * 1000

const { ENOENT, EISDIR, EEXIST, ENOTDIR, ELOOP, EBADF } = FileSystemError

export class BrowserDriver extends Driver {
  constructor(getDriver) {
    super()
    this.getDriver = getDriver
    this.name = this.constructor.name.slice(0, -6).toLowerCase()
  }

  async init() {
    if (system.fileIndex) fileIndex = system.fileIndex
    else {
      fileIndex = new FileIndex()
      await fileIndex.init()
    }

    if (!this.getDriver) {
      const { getDriverLazy } = await import("../getDriverLazy.js")
      this.getDriver = getDriverLazy
    }

    this.fileIndex = fileIndex

    return this
  }

  /* check
  ======== */

  async access(filename) {
    return fileIndex.has(filename)
  }

  async getURL(filename, options) {
    if (!fileIndex.has(filename)) {
      throw new FileSystemError(ENOENT, filename)
    }

    if (navigator.serviceWorker?.controller) return filename

    const inode = fileIndex.get(filename)

    if (inode === 0) return filename

    if (typeof inode === "string") {
      if (filename === inode) {
        throw new FileSystemError(
          ELOOP,
          filename,
          `symbolic link refer to itself`,
        )
      }

      if (
        inode.startsWith("http://") ||
        inode.startsWith("https://") ||
        inode.startsWith("//")
      ) {
        return inode
      }

      return this.getURL(inode)
    }

    const blob = await this.open(filename)
    const objectURL = URL.createObjectURL(blob)

    if (options?.signal) {
      options.signal.addEventListener?.("abort", () =>
        URL.revokeObjectURL(objectURL),
      )
    } else {
      setTimeout(() => URL.revokeObjectURL(objectURL), 4e4) // 40s
    }

    return objectURL
  }

  async isDir(filename) {
    return fileIndex.isDir(filename)
  }
  async isFile(filename) {
    return fileIndex.isFile(filename)
  }
  async isLink(filename) {
    return fileIndex.isLink(filename)
  }

  async link(from, to) {
    return fileIndex.link(from, to)
  }

  /* file
  ======= */

  async open(filename) {
    if (!fileIndex.has(filename)) throw new FileSystemError(ENOENT, filename)
    else if (fileIndex.isDir(filename)) {
      throw new FileSystemError(EISDIR, filename)
    }

    const inode = fileIndex.get(filename)

    let blob

    if (inode === 0) {
      blob = await loadFile(filename, { filename, encodePath: true })
    } else if (typeof inode === "string") {
      if (filename === inode) {
        throw new FileSystemError(EBADF, filename, `File link refer to itself`)
      }

      if (
        inode.startsWith("http://") ||
        inode.startsWith("https://") ||
        inode.startsWith("//")
      ) {
        blob = await loadFile(inode, { filename })
      } else {
        return this.open(inode)
      }
    } else {
      const [id, mask] = inode

      const now = Date.now()
      if (!inode[2].a || now - inode[2].a > ACCESS_TIME_RESOLUTION) {
        // Access time is advisory; a failure must not prevent reading data.
        inode[2].a = now
        await fileIndex.set(filename, inode, { silent: true }).catch((err) =>
          console.warn("Could not persist access time", err),
        )
      }

      if (this.mask !== mask) {
        const driver = await this.getDriver(mask)
        return driver.open(filename)
      }

      blob = await this.store.get(id)
      if (blob) setFileRelativePath(blob, filename)
    }

    if (blob === undefined) {
      // Do not erase persistent metadata on a missing or temporarily
      // inaccessible backing entry. Only expired memory files are ephemeral.
      if (Array.isArray(inode) && inode[1] === 0x10 && fileIndex.get(filename) === inode) {
        await fileIndex.delete(filename, { silent: true })
        throw new FileSystemError(ENOENT, filename)
      }
      throw new FileSystemError(FileSystemError.EIO, filename, "Missing backing data")
    }

    return blob
  }

  async read(filename, options) {
    if (typeof options === "string") options = { encoding: options }
    const encoding = options?.encoding
    const blob = await this.open(filename)
    const buf = await blob.arrayBuffer()
    return encoding ? new TextDecoder(encoding).decode(buf) : buf
  }

  async write(filename, data, options) {
    if (fileIndex.isDir(filename)) throw new FileSystemError(EISDIR, filename)

    if (typeof options === "string") options = { encoding: options }

    const previous = fileIndex.get(filename)

    // Writing to a local link writes the file it points to.
    if (typeof previous === "string" && previous !== filename && !isRemote(previous)) {
      return this.write(previous, data, options)
    }

    const oldDriver = Array.isArray(previous)
      ? (previous[1] === this.mask ? this : await this.getDriver(previous[1]))
      : undefined
    // Copy-on-write also protects same-driver overwrites if the index commit
    // fails. Never mutate the old inode or remove its data before publication.
    const id = uid(22)
    const time = Date.now()
    const metadata = Array.isArray(previous)
      ? { ...previous[2], c: time, m: time }
      : { b: time, a: time, c: time, m: time }
    const inode = [id, this.mask, metadata]
    const basename = getBasename(filename)
    try {
      await this.store.set(
        id,
        new File([data], basename, {
          type: getMimetype(basename),
          lastModified: metadata.m,
        }),
      )
    } catch (err) {
      await discardInode(this, id)
      throw err
    }
    await commitInode(fileIndex, filename, inode, previous, () => discardInode(this, id))
    if (oldDriver?.mask === previous?.[1] && oldDriver) {
      await discardInode(oldDriver, previous[0])
    }
  }

  async append(filename, data, options) {
    if (!fileIndex.has(filename)) throw new FileSystemError(ENOENT, filename)
    else if (fileIndex.isDir(filename)) {
      throw new FileSystemError(EISDIR, filename)
    }

    if (typeof options === "string") options = { encoding: options }
    const inode = fileIndex.get(filename)

    // a link appends to its target
    if (typeof inode === "string" && inode !== filename && !isRemote(inode)) {
      return this.append(inode, data, options)
    }

    // a file kept by another driver is appended there
    if (Array.isArray(inode) && inode[1] !== this.mask) {
      const driver = await this.getDriver(inode[1])
      return driver.append(filename, data, options)
    }

    // open() works for every kind of file (stored, built-in, remote link);
    // write() then gives built-in and remote files a real inode, updates the
    // modification time and keeps the index in step
    const prev = await this.open(filename)
    return this.write(filename, new Blob([prev, data]), options)
  }

  async delete(filename) {
    if (!fileIndex.has(filename)) throw new FileSystemError(ENOENT, filename)
    else if (fileIndex.isDir(filename)) {
      throw new FileSystemError(EISDIR, filename)
    }

    const inode = fileIndex.get(filename)

    if (inode && typeof inode !== "string") {
      const [id, mask] = inode

      if (this.mask !== mask) {
        const driver = await this.getDriver(mask)
        await driver.delete(filename)
        return
      }

      await commitInode(fileIndex, filename, undefined, inode)
      await discardInode(this, id)
      return
    }

    await commitInode(fileIndex, filename, undefined, inode)
  }

  /* dir
  ====== */

  async writeDir(filename) {
    if (fileIndex.has(filename)) {
      if (!fileIndex.isDir(filename)) throw new FileSystemError(EEXIST, filename)
      return
    }

    await commitInode(fileIndex, filename, {}, undefined)
  }

  async readDir(filename, options) {
    return fileIndex.readDir(filename, options)
  }

  async deleteDir(filename) {
    if (!fileIndex.has(filename)) throw new FileSystemError(ENOENT, filename)
    else if (!fileIndex.isDir(filename)) {
      throw new FileSystemError(ENOTDIR, filename)
    }

    await Promise.all(
      fileIndex
        .readDir(filename, { absolute: true })
        .map((path) =>
          path.endsWith("/") ? this.deleteDir(path) : this.delete(path),
        ),
    )

    await commitInode(fileIndex, filename, undefined, fileIndex.get(filename))
  }

  /* stream
  ========= */

  async sink(filename, options) {
    let chunks = []
    return new WritableStream({
      write(chunk) {
        // Blob snapshots mutable views immediately; don't concatenate a
        // second full-sized ArrayBuffer before writing to IndexedDB.
        chunks.push(chunk instanceof Blob ? chunk : new Blob([chunk]))
      },
      close: async () => {
        const data = new Blob(chunks)
        chunks = []
        await this.write(filename, data, options)
      },
      abort() { chunks = [] },
    })
  }

  async source(filename, options) {
    if (typeof options === "string") options = { encoding: options }

    const blob = await this.open(filename)
    let stream = blob.stream()

    if (options?.encoding) {
      stream = stream.pipeThrough(new TextDecoderStream(options.encoding))
    }

    return stream
  }
}
