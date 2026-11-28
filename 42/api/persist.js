import "./env/polyfill/globalThis.requestIdleCallback.js"
import { fs } from "./fs.js"
import { fileIndex } from "./fileIndex.js"
import { normalizeFilename } from "./fs/normalizeFilename.js"
import { getExtname } from "../lib/syntax/path/getExtname.js"
import { JSON5 } from "../formats/data/JSON5.js"
import { CBOR } from "../formats/data/CBOR.js"
import { Emitter } from "../lib/class/Emitter.js"

const VALID_TYPES = new Set([".json", ".json5", ".cbor"])

// path -> the newest write waiting or running for that file
const pending = new Map()
// path -> promise of the write currently hitting the disk
const writing = new Map()

export class ConfigParseError extends Error {
  constructor(path, cause) {
    super(`Malformed configuration: ${path}`, { cause })
    this.name = "ConfigParseError"
  }
}

export class Persist extends Emitter {
  ensureType(path) {
    const ext = getExtname(path)

    if (!VALID_TYPES.has(ext)) {
      throw new Error(
        `Data file must have a .json, .json5 or .cbor extension: ${ext}`,
      )
    }

    return ext.slice(1).toUpperCase()
  }

  has(path) {
    return fileIndex.has(normalizeFilename(path))
  }

  getVersion(path) {
    if (this.has(path)) {
      const inode = fileIndex.get(normalizeFilename(path))
      if (!inode) return
      return inode[2]?.m
    }
  }

  async delete(path) {
    return fs.delete(path)
  }

  async get(path) {
    const type = this.ensureType(path)
    // Keep storage failures distinct from decoding failures. JSON and JSON5
    // intentionally use the existing permissive JSON5 parser.
    const raw = await fs.read(path, type === "CBOR" ? undefined : "utf-8")
    try {
      return type === "CBOR" ? CBOR.decode(raw) : JSON5.parse(raw)
    } catch (err) {
      throw new ConfigParseError(path, err)
    }
  }

  async set(path, data, options) {
    const type = this.ensureType(path)

    if (pending.size === 0) this.emit("pending")

    if (pending.has(path)) {
      const { id, resolve } = pending.get(path)
      cancelIdleCallback(id)
      resolve(false)
      pending.delete(path)
    }

    return new Promise((resolve, reject) => {
      const entry = { id: undefined, resolve, fn: undefined }
      let started = false

      const fn = async () => {
        if (started) return // the unload handler can call it a second time
        started = true

        // An older write of this file may still be running: go after it,
        // so the newest data is what ends up on disk.
        const previous = writing.get(path)
        const job = (async () => {
          if (previous) await previous.catch(() => {})
          await fs["write" + type](path, data)
        })()
        writing.set(path, job)

        try {
          await job
          resolve(true)
        } catch (err) {
          this.emit("error", err)
          reject(err)
        }

        if (writing.get(path) === job) writing.delete(path)

        // A newer write may have replaced this entry while it was running:
        // only remove what is ours, and keep the unload guard while
        // anything is still waiting.
        if (pending.get(path) === entry) pending.delete(path)

        if (pending.size === 0) {
          this.emit("done")
          if (isListening) forgetUnload()
        }
      }

      entry.fn = fn

      if (!isListening) listenUnload()

      entry.id = options?.immediate
        ? undefined
        : requestIdleCallback(fn, { timeout: 5000 })
      pending.set(path, entry)
      if (options?.immediate) fn()
    })
  }
}

export const persist = new Persist()

const onBeforeUnload = (e) => {
  if (pending.size > 0) {
    console.debug("Pending writes:", pending.keys())
    // force saving
    for (const { id, fn } of pending.values()) {
      cancelIdleCallback(id)
      fn()
    }

    pending.clear()
    if (isListening) forgetUnload()

    e.preventDefault()
    e.returnValue = "Changes you made may not be saved."
    return e.returnValue
  }
}

const options = { capture: true }
let isListening = false

const listenUnload = () => {
  isListening = true
  globalThis.addEventListener("beforeunload", onBeforeUnload, options)
}

const forgetUnload = () => {
  isListening = false
  globalThis.removeEventListener("beforeunload", onBeforeUnload, options)
}
