import { normalizeFilename } from "./fs/normalizeFilename.js"
// import { getDriverThread } from "./fs/getDriverThread.js"
import { getDriverLazy } from "./fs/getDriverLazy.js"
import { forEachConcurrent } from "../lib/type/promise/forEachConcurrent.js"
import { defer } from "../lib/type/promise/defer.js"
import { JSON5 } from "../formats/data/JSON5.js"
import { CBOR } from "../formats/data/CBOR.js"
import { encodePath } from "./encodePath.js"
import { configure } from "./configure.js"
import { isInstanceOf } from "../lib/type/any/isInstanceOf.js"
import { Emitter } from "../lib/class/Emitter.js"

/** @import { FileIndex } from "./fs/FileIndex.js" */

const DEFAULTS = {
  // places: { "/": "opfs" },
  places: { "/": "indexeddb" },
  // places: { "/": "localstorage" },
  // places: { "/": "memory" },
}

// TODO: https://web.dev/storage-foundation/
// TODO: https://web.dev/file-system-access/
// TODO: https://emscripten.org/docs/api_reference/Filesystem-API.html#id2

// @read https://web.dev/persistent-storage/

const UTF8 = "utf-8"

export class FileSystem extends Emitter {
  /** @type {FileIndex} */
  fileIndex

  constructor(options) {
    super()
    this.config = configure(DEFAULTS, options)
    this.mount()
  }

  #transferActive = 0
  #transferWaiters = []

  // Limit leaf transfers across multiple simultaneous directory/file copies
  // on this FileSystem instance, not just within one worker pool.
  async #withTransferSlot(fn) {
    if (this.#transferActive >= 4) {
      const ready = defer()
      this.#transferWaiters.push(ready)
      await ready
    } else this.#transferActive++
    try { return await fn() }
    finally {
      const next = this.#transferWaiters.shift()
      if (next) next.resolve()
      else this.#transferActive--
    }
  }

  #queue = new Map()
  async #enqueue(filename) {
    const deferred = defer()
    const previous = this.#queue.get(filename)
    this.#queue.set(filename, deferred)
    await previous
    return () => {
      if (this.#queue.get(filename) === deferred) this.#queue.delete(filename)
      deferred.resolve()
    }
  }

  #mountPlace(place, driverName, options = {}) {
    driverName = driverName.toLowerCase()
    if (!place.startsWith("/")) place = `/${place}`
    if (!place.endsWith("/")) place = `${place}/`
    if (options.force || place in this.config.places === false) {
      this.config.places[place] = driverName
    } else {
      throw new Error(
        `'${place}' is already mounted with '${this.config.places[place]}'`,
      )
    }
  }

  async #findDriver(path, options) {
    this.fileIndex ??= await import("./fileIndex.js") //
      .then(({ fileIndex }) => fileIndex)
    const filename = normalizeFilename(path, options)

    const place = this.places.find((item) => filename.startsWith(item))
    if (place in this.config.places === false) {
      throw new Error(`no driver mounted for '${filename}'`)
    }

    const name = this.config.places[place]

    // const driver = await getDriverThread(name)
    const driver = await getDriverLazy(name)
    return { filename, driver }
  }

  mount(place, driverName, options) {
    const type = typeof place

    if (type === "object") {
      options = driverName
      for (const [key, val] of Object.entries(place)) {
        this.#mountPlace(key, val, options)
      }
    } else if (type === "string") {
      this.#mountPlace(place, driverName, options)
    }

    this.places = Object.keys(this.config.places).sort(
      (a, b) => b.length - a.length,
    )
  }

  /* check
  ======== */

  async access(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    return driver.access(filename, ...args)
  }

  async getURL(path, ...args) {
    const url = isInstanceOf(path, URL)
      ? path
      : new URL(encodePath(path), location.origin)

    if (
      url.origin !== location.origin || //
      url.protocol !== location.protocol
    ) {
      return path
    }

    try {
      path = decodeURIComponent(url.pathname)
    } catch {
      path = url.pathname
    }

    const { driver, filename } = await this.#findDriver(path)
    return driver.getURL(filename, ...args)
  }

  async isFile(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    return driver.isFile(filename, ...args)
  }

  async isDir(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    return driver.isDir(filename, ...args)
  }

  async isLink(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    return driver.isLink(filename, ...args)
  }

  async link(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    await driver.link(filename, ...args)
  }

  /* file
  ======= */

  async open(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    return driver.open(filename, ...args)
  }

  async read(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    return driver.read(filename, ...args)
  }

  async write(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    const resolve = await this.#enqueue(filename)
    await driver.write(filename, ...args).finally(resolve)
  }

  async append(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    const resolve = await this.#enqueue(filename)
    await driver.append(filename, ...args).finally(resolve)
  }

  async delete(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    const resolve = await this.#enqueue(filename)
    await driver.delete(filename, ...args).finally(resolve)
  }

  /* dir
  ====== */

  async writeDir(path) {
    const { driver, filename } = await this.#findDriver(path)
    await driver.writeDir(filename)
  }

  async readDir(path, ...args) {
    const { driver, filename } = await this.#findDriver(path)
    return driver.readDir(filename, ...args)
  }

  async deleteDir(path) {
    const { driver, filename } = await this.#findDriver(path)
    await driver.deleteDir(filename)
  }

  /* stream
  ========= */

  sink(path, options) {
    let writer
    let resolve

    const getWriter = async () => {
      if (!writer) {
        const { driver, filename } = await this.#findDriver(path)
        resolve = await this.#enqueue(filename)
        try {
          const writable = await driver.sink(filename, options)
          writer = writable.getWriter()
        } catch (err) {
          resolve()
          throw err
        }
      }
      return writer
    }

    return new WritableStream(
      {
        write: async (chunk) => {
          try {
            await (await getWriter()).write(chunk)
          } catch (err) {
            resolve?.()
            throw err
          }
        },
        close: async () => {
          try {
            await (await getWriter()).close()
          } finally {
            resolve?.()
          }
        },
        abort: async (reason) => {
          try {
            await writer?.abort(reason)
          } finally {
            resolve?.()
          }
        },
      },
      options?.queuingStrategy,
    )
  }

  source(path, options) {
    let reader
    let emptyQueue = true
    let opening
    let cancelled = false

    return new ReadableStream(
      {
        pull: async (controller) => {
          try {
            if (!reader) {
              const { driver, filename } = await this.#findDriver(path)
              if (cancelled) return
              opening = Promise.resolve(driver.source(filename, options)).then(
                readable => readable.getReader(),
              )
              reader = await opening
              if (cancelled) return
            }
            const { value, done } = await reader.read()
            if (cancelled) return
            if (done) {
              reader.releaseLock()
              reader = undefined
              opening = undefined
              if (emptyQueue) controller.enqueue(new Uint8Array(0))
              controller.close()
            } else {
              emptyQueue = false
              controller.enqueue(value)
            }
          } catch (err) {
            if (cancelled) return
            reader?.releaseLock()
            reader = undefined
            opening = undefined
            controller.error(err)
          }
        },
        cancel: async (reason) => {
          cancelled = true
          const active = reader ?? await opening?.catch(() => undefined)
          if (!active) return
          try { await active.cancel(reason) }
          finally { active.releaseLock() }
        },
      },
      options?.queuingStrategy,
    )
  }

  async copy(from, to, options) {
    from = normalizeFilename(from)
    to = normalizeFilename(to)

    this.fileIndex ??= await import("./fileIndex.js") //
      .then(({ fileIndex }) => fileIndex)

    if (from === to) return
    const type = options?.delete ? "move" : "copy"

    const inode = this.fileIndex.get(from)
    if (inode === 0 || typeof inode === "string") {
      if (options?.delete) await this.fileIndex.move(from, to)
      else await this.fileIndex.copy(from, to)
      if (!options?.silent) this.emit(type, from, to)
      return
    }

    if (await this.isDir(from)) {
      if (from === "/" || to === "/" || to.startsWith(from + "/") || from.startsWith(to + "/")) {
        throw new Error("Cannot copy overlapping directory trees")
      }
      const files = await this.readDir(from, { recursive: true, sort: false })
      const subOptions = { ...options, silent: true }
      const transfer = async () => {
        await this.writeDir(to)
        await forEachConcurrent(files, 4, async (path) => {
          // readDir(recursive) returns empty directories with a trailing slash.
          if (path.endsWith("/")) await this.writeDir(`${to}/${path}`)
          else await this.copy(`${from}/${path}`, `${to}/${path}`, subOptions)
        })
      }
      if (this.fileIndex.withWriteBatch) await this.fileIndex.withWriteBatch(transfer)
      else await transfer()

      if (options?.delete) await this.deleteDir(from)
      if (!options?.silent) this.emit(type, from, to)
      return
    }

    await this.#withTransferSlot(async () => {
      let rs = this.source(from, options)
      if (options?.progress) rs = rs.pipeThrough(options?.progress())
      await rs.pipeTo(this.sink(to, options))
      if (options?.delete) await this.delete(from)
    })
    if (!options?.silent) this.emit(type, from, to)
  }

  // TODO debug moving a folder
  async move(from, to, options) {
    from = normalizeFilename(from)
    to = normalizeFilename(to)

    if (to === from) return
    // "/c/notes" -> "/c/notes-old/notes" is fine; "/c/notes" -> "/c/notes/sub" isn't
    if (to.startsWith(from.endsWith("/") ? from : `${from}/`)) {
      throw new Error("A folder cannot be moved into itself")
    }

    return this.copy(from, to, { ...options, delete: true })
  }

  /* sugar
  ======== */

  async writeText(path, value, encoding = UTF8) {
    return this.write(path, value, encoding)
  }

  async readText(path, encoding = UTF8) {
    return this.read(path, encoding)
  }

  async writeJSON(path, value, replacer, space = 2) {
    return this.write(path, JSON.stringify(value, replacer, space) ?? "", UTF8) //
  }

  async readJSON(path, options) {
    if (options?.strict) {
      return this.read(path, UTF8).then((value) => JSON.parse(value))
    }

    return this.read(path, UTF8).then((value) => JSON5.parse(value))
  }

  async readJSON5(path) {
    return this.read(path, UTF8).then((value) => JSON5.parse(value))
  }

  async writeJSON5(path, value, options) {
    let previous

    if (value === undefined) return this.write(path, "", UTF8)

    try {
      previous = await this.read(path, UTF8)
    } catch {}

    if (previous) {
      try {
        return this.write(path, JSON5.patch(previous, value), UTF8)
      } catch {}
    }

    return this.write(path, JSON5.stringify(value, options), UTF8)
  }

  async writeCBOR(path, value) {
    // @read https://github.com/cbor-wg/cbor-magic-number
    return this.write(path, CBOR.encode(value))
  }

  async readCBOR(path) {
    return this.read(path).then((value) => CBOR.decode(value))
  }
}

export const fs = new FileSystem()

// MARK: IPCDriver
// The other end of ./fs/driver/ipcDriver.js: iframes mounted with the "ipc"
// driver forward their file system calls to the top window. ipc.js only
// delivers messages from our own realms (same origin or our own iframes).
const IPC_DRIVER_CALLS = new Set([
  "access", "getURL", "isFile", "isDir", "isLink", "link", "open", "read",
  "write", "append", "delete", "writeDir", "readDir", "deleteDir",
])

if (globalThis.window && globalThis.window === globalThis.top) {
  import("./ipc.js").then(({ ipc }) => {
    ipc.on("IPCDriver", async ({ type, args = [] } = {}) => {
      if (!IPC_DRIVER_CALLS.has(type)) {
        throw new Error(`IPCDriver: unsupported call "${type}"`)
      }
      return fs[type](...args)
    })
  })
}
