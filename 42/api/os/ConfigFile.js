import { inDesktopRealm } from "../env/realm/inDesktopRealm.js"
import { defer } from "../../lib/type/promise/defer.js"
import { normalizeFilename } from "../fs/normalizeFilename.js"
import { configure } from "../configure.js"
import { persist, ConfigParseError } from "../persist.js"
import { dispatch } from "../../lib/event/dispatch.js"
import { system } from "../system.js"

export class ConfigFile {
  #loadError
  #initializing = false

  constructor(filename, defaults) {
    this.isUserConfig = !filename.startsWith("/")
    this.path = normalizeFilename(
      this.isUserConfig ? `$HOME/${filename}` : filename,
    )
    persist.ensureType(filename)
    this.defaults = defaults ?? {}
    this.version = persist.getVersion(this.path) ?? -1
    this.ready = defer()
  }

  upgrade
  async setup(_) {}
  async postload() {}

  /**
   * @returns {Promise<any>}
   */
  async populate() {}

  async init(...args) {
    this.#initializing = true
    try {
      if (inDesktopRealm) {
        await (persist.has(this.path) ? this.load() : this.reset())
      } else {
        await this.load()
      }

      await this.setup(...args)
      this.ready.resolve()
    } catch (err) {
      this.ready.reject(err)
      throw err
    } finally {
      this.#initializing = false
    }
  }

  async load() {
    try {
      const value = await persist.get(this.path)
      if (value === null || typeof value !== "object") {
        throw new ConfigParseError(this.path, new TypeError("Expected configuration object"))
      }
      this.value = value
      this.#loadError = undefined
    } catch (err) {
      // A missing file can be initialized; an existing unreadable file cannot.
      if (inDesktopRealm && err?.code === "ENOENT" && !persist.has(this.path)) {
        return this.reset()
      }
      this.#loadError = err
      if (!(err instanceof ConfigParseError)) {
        dispatch(globalThis, err)
        throw err
      }
      // A recoverable parse error should not trigger the fatal BIOS trap.
      console.warn(`Using read-only defaults for ${this.path}`, err)
      // Keep malformed bytes in place, use defaults for this session only.
      this.value = configure(this.defaults, await this.populate())
    }
    await this.postload()
  }

  get isReadOnly() {
    return this.#loadError !== undefined
  }

  async save(options) {
    if (this.isUserConfig && !system.env?.USER) return false
    if (this.#loadError) {
      // Some managers automatically save during initialization. Do not let
      // those writes replace a corrupt configuration with fallback defaults.
      if (this.#initializing) return false
      throw new Error(`Configuration not saved: ${this.path}; reload or explicitly reset it first`, {
        cause: this.#loadError,
      })
    }
    try {
      return await persist.set(this.path, this.value, options)
    } catch (err) {
      dispatch(globalThis, err)
      throw err
    }
  }

  async update(value, options) {
    if (typeof value === "function") this.value = await value(this.value)
    else Object.assign(this.value, value)
    return this.save(options)
  }

  async reset() {
    const error = this.#loadError
    const initializing = this.#initializing
    this.value = configure(this.defaults, await this.populate())
    // Explicit reset is the only action allowed to replace unreadable bytes.
    try {
      this.#initializing = true
      await this.postload()
      this.#loadError = undefined
      return await this.save({ immediate: true })
    } catch (err) {
      this.#loadError = error ?? err
      throw err
    } finally {
      this.#initializing = initializing
    }
  }
}
