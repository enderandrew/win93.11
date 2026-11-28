import { Emittable } from "../../lib/class/mixin/Emittable.js"
import { Storable } from "../../lib/class/Storable.js"
import { Locator } from "../../lib/class/Locator.js"
import { exists } from "../../lib/type/object/exists.js"
import { FileSystemError } from "./FileSystemError.js"
import { configure } from "../configure.js"
import { sortPath } from "../../lib/syntax/path/sortPath.js"
import { isDirDescriptor } from "./isDirDescriptor.js"
import { isGlob } from "../../lib/syntax/glob/isGlob.js"
import { glob, Glob } from "../../lib/syntax/glob.js"
import { normalizeFilename } from "./normalizeFilename.js"
import { flatten } from "../../lib/type/object/flatten.js"
import { inDesktopRealm } from "../env/realm/inDesktopRealm.js"
import { locate } from "../../lib/type/object/locate.js"
import { updateCache } from "../../lib/browser/updateCache.js"
import { commitInode } from "./commitInode.js"
import { arrify } from "../../lib/type/any/arrify.js"
// import { StorableEntries } from "../../lib/class/StorableEntries.js"

const DEFAULTS = {
  name: "fileindex",
  delimiter: "/",
  // durability: "relaxed",
}

const BaseStore = Storable
// const BaseStore = StorableEntries

const BaseLocator = /** @type {typeof Storable} */ (
  inDesktopRealm ? BaseStore : Locator
)

export class FileLocator extends Emittable(BaseLocator) {
  constructor(value, options) {
    super(value, configure(DEFAULTS, options))
  }

  async init() {
    if (inDesktopRealm) return super.init()
  }

  /**
   * @param {string | string[]} dirnames
   * @param {{fresh?: boolean, invalidate?: boolean}} [options]
   * @returns {Promise<void>}
   */
  async upgrade(dirnames, options) {
    if (!inDesktopRealm) throw new Error("fileIndex.upgrade not available")

    dirnames = arrify(dirnames).map((dirname) => normalizeFilename(dirname))

    const undones = []
    undones.push(this.config.populate({ fresh: options?.fresh !== false }))

    for (const dirname of dirnames) {
      const oldDir = locate(this.value, dirname, this.delimiter)

      if (oldDir !== undefined && options?.invalidate !== false) {
        const paths = isDirDescriptor(oldDir)
          ? flatten
              .keys(oldDir, this.delimiter)
              .map((key) => dirname + "/" + key)
          : [dirname]
        undones.push(updateCache(paths, { delete: true }))
      }
    }

    const [files] = await Promise.all(undones)

    let hasChanges = false
    for (const dirname of dirnames) {
      const newDir = locate(files, dirname, this.delimiter)

      if (newDir !== undefined) {
        Locator.prototype.set.call(this, dirname, newDir)
        hasChanges = true
      } else if (this.has(dirname)) {
        Locator.prototype.delete.call(this, dirname)
        hasChanges = true
      }
    }

    if (hasChanges && this.store) {
      await this.save()
    }
  }

  get(path) {
    // the exact name first: "%" is legal in file names ("a%20b.txt")
    let desc = super.get(path)
    if (desc === undefined && path?.includes?.("%")) {
      try {
        const decoded = decodeURIComponent(path)
        if (decoded !== path) desc = super.get(decoded)
      } catch {}
    }

    // if (typeof desc === "string") {
    //   const seen = new Set([path])
    //   let lookup = desc
    //   while (typeof lookup === "string") {
    //     if (seen.has(lookup)) {
    //       throw new FileSystemError(
    //         FileSystemError.ELOOP,
    //         path,
    //         "circular link",
    //       )
    //     }
    //     seen.add(lookup)
    //     lookup = super.get(lookup)
    //   }
    // }

    return desc
  }

  #notify(...args) {
    try {
      this.emit("change", ...args)
    } catch (err) {
      console.error("File index change listener failed", err)
    }
  }

  async set(path, inode, options) {
    const parents = exists.segmentize(path, this.delimiter)
    parents.pop()
    // Do not let Locator.allocate() descend into a file inode array or
    // replace a shipped file (descriptor 0) with an implicit directory.
    for (let i = 1; i <= parents.length; i++) {
      const parent = `/${parents.slice(0, i).join("/")}`
      const desc = super.get(parent)
      if (desc !== undefined && !isDirDescriptor(desc)) {
        throw new FileSystemError(FileSystemError.ENOTDIR, parent)
      }
    }
    let changes

    if (options?.silent !== true) {
      changes = []

      const segments = exists.segmentize(path, this.delimiter)

      if (segments.pop() === ".directory") {
        const path = `/${segments.join("/")}/`
        changes.push(path)
      }

      while (segments.length > 0) {
        if (!exists.run(this.value, segments)) {
          const path = `/${segments.join("/")}/`
          changes.push(path)
        }

        segments.pop()
      }
    }

    await super.set(path, inode)
    if (path !== "/" && super.get(path) !== inode) {
      throw new FileSystemError(FileSystemError.EINVAL, path)
    }

    if (isDirDescriptor(inode)) path += "/"

    if (changes) {
      for (let i = changes.length - 1; i >= 0; i--) {
        if (options?.changeId === undefined) {
          this.#notify(changes[i], "set")
        } else {
          this.#notify(changes[i], "set", undefined, options.changeId)
        }
      }

      if (options?.changeId === undefined) {
        this.#notify(path, "set", inode)
      } else {
        this.#notify(path, "set", inode, options.changeId)
      }
    }
  }

  async delete(path, options) {
    let changes
    if (options?.silent !== true) {
      if (this.isDir(path)) {
        changes ??= []
        this.readDir(path, { absolute: true, recursive: true }, (path) =>
          changes.push(path),
        )
        changes.push(path)
      } else {
        changes ??= []
        changes.push(path)
      }
    }
    await super.delete(path)
    if (changes) {
      for (const path of changes) {
        this.#notify(path, "delete", options?.changeId)
      }
    }
  }

  async clear(options) {
    let changes
    if (options?.silent !== true) {
      changes ??= []
      this.readDir("/", { absolute: true, recursive: true }, (path) =>
        changes.push(path),
      )
    }
    await super.clear()
    if (changes) {
      for (const path of changes) {
        this.#notify(path, "delete", options?.changeId)
      }
    }
  }

  async copy(from, to, options) {
    from = normalizeFilename(from)
    to = normalizeFilename(to)
    if (from === to) return
    const inode = this.get(from)
    if (inode === undefined) {
      throw new FileSystemError(FileSystemError.ENOENT, from)
    }
    // Avoid deleting the destination or creating a cyclic directory tree.
    if (from === "/" || to === "/" || to.startsWith(from + "/") ||
        from.startsWith(to + "/")) {
      throw new FileSystemError(FileSystemError.EINVAL, to)
    }
    const previous = this.get(to)
    const next = inode === 0 ? location.origin + from : inode
    if (!options?.delete) {
      return commitInode(this, to, next, previous, undefined, options)
    }

    // Both mutations are queued synchronously by Storable, so its coalesced
    // write commits the rename as one index transaction. Validate/set the
    // destination before scheduling the source removal. Suppress events
    // until both operations have committed.
    const silent = { ...options, silent: true }
    const destination = this.set(to, next, silent)
    if (this.get(to) !== next) return destination
    const source = this.delete(from, silent)
    try {
      await Promise.all([destination, source])
    } catch (err) {
      // Restore both paths in memory and persist the restored index. Do not
      // delete any backing data, even if rollback itself fails.
      if (this.get(from) === undefined) Locator.prototype.set.call(this, from, inode)
      if (this.get(to) === next) {
        if (previous === undefined) Locator.prototype.delete.call(this, to)
        else Locator.prototype.set.call(this, to, previous)
      }
      try {
        await this.save?.()
      } catch (rollbackError) {
        console.warn("Could not restore move metadata", rollbackError)
      }
      throw err
    }
    if (!options?.silent) {
      // Directory rename events include descendants, as before.
      const isDir = isDirDescriptor(inode)
      if (isDir) {
        for (const path of this.readDir(to, { recursive: true, absolute: true, includeDirs: true })) {
          this.#notify(from + path.slice(to.length), "delete", options?.changeId)
        }
      }
      this.#notify(isDir ? from + "/" : from, "delete", options?.changeId)
      this.#notify(isDir ? to + "/" : to, "set", next, options?.changeId)
    }
  }

  move(from, to, options) {
    return this.copy(from, to, { ...options, delete: true })
  }

  watch(pattern, options, fn) {
    pattern = normalizeFilename(pattern)
    if (typeof options === "function") fn = options
    const signal = options?.signal

    if (isGlob(pattern)) {
      const glob = new Glob(pattern)
      return this.on("change", { signal, off: true }, (path, type, inode) => {
        if (glob.test(path)) fn(path, type, inode)
      })
    }

    return this.on("change", { signal, off: true }, (path, type, inode) => {
      if (path === pattern) fn(path, type, inode)
    })
  }

  glob(patterns, options) {
    // A final exclusion only needs to inspect the matched paths, not walk
    // every discarded file in the trash tree on every icon lookup.
    const exclude = new Glob("/trash/**", options)
    const paths = glob.locate(this.value, arrify(patterns), options)
      .filter(path => !exclude.test(path))
    return options?.sort === false ? paths : sortPath(paths, options?.sort)
  }

  isDir(path) {
    return isDirDescriptor(this.get(path))
  }

  isFile(path) {
    const desc = this.get(path)
    return Array.isArray(desc) || desc === 0 || typeof desc === "string"
  }

  isLink(path) {
    const desc = this.get(path)
    return typeof desc === "string"
  }

  link(from, to) {
    from = normalizeFilename(from)
    to = normalizeFilename(to)
    if (from === to) {
      throw new FileSystemError(
        FileSystemError.ELOOP,
        from,
        `symbolic link refer to itself`,
      )
    }

    const seen = new Set([to])
    let lookup = from
    while (typeof lookup === "string") {
      if (seen.has(lookup)) {
        throw new FileSystemError(FileSystemError.ELOOP, from, "circular link")
      }
      seen.add(lookup)
      lookup = super.get(lookup)
    }

    const desc = this.get(from)
    if (desc === undefined) {
      throw new FileSystemError(FileSystemError.ENOENT, from)
    }

    return commitInode(this, to, from, this.get(to))
  }

  /**
   * @param {string} path
   * @param {{recursive?: true, absolute?: true, sort?: false }} [options]
   * @param {(path: string) => void} [cb]
   */
  readDir(path, options = {}, cb) {
    const { recursive, absolute, includeDirs } = options
    const dir = this.get(path)

    if (dir === undefined) {
      throw new FileSystemError(FileSystemError.ENOENT, path)
    } else if (!isDirDescriptor(dir)) {
      throw new FileSystemError(FileSystemError.ENOTDIR, path)
    }

    if (path !== "/") {
      if (!path.startsWith("/")) path = "/" + path
      if (!path.endsWith("/")) path += "/"
    }

    const root = absolute ? path : ""

    let names

    if (!cb) {
      names = []
      cb = names.push.bind(names)
    }

    if (recursive) {
      const recurse = (currentDir, parentPath) => {
        for (const [key, desc] of Object.entries(currentDir)) {
          if (isDirDescriptor(desc)) {
            const path = `${parentPath}${key}/`
            if (Object.keys(desc).length === 0) {
              if (includeDirs) cb(`${root}${path}`, true)
              else cb(`${root}${path}`)
            } else {
              if (includeDirs) cb(`${root}${path}`, true)
              recurse(desc, path)
            }
          } else {
            cb(`${root}${parentPath}${key}`)
          }
        }
      }
      recurse(dir, "")
    } else if (absolute) {
      for (const [key, desc] of Object.entries(dir)) {
        cb(isDirDescriptor(desc) ? `${root}${key}/` : `${root}${key}`)
      }
    } else {
      for (const [key, desc] of Object.entries(dir)) {
        cb(isDirDescriptor(desc) ? `${key}/` : key)
      }
    }

    if (names) return options.sort === false ? names : sortPath(names)
  }
}
