import { inAutomated } from "../../env/runtime/inAutomated.js"

let serviceWorker
try { serviceWorker = navigator.serviceWorker } catch {}
const DEFAULT_TIMEOUT = 8000

export async function unregisterServiceWorker() {
  if (!serviceWorker) return false
  const regs = await serviceWorker.getRegistrations()
  const res = await Promise.all(regs.map((reg) => reg.unregister()))
  return res.length > 0 && res.every(Boolean)
}

function t(date = new Date()) {
  return date.toLocaleTimeString("zh-CN")
}

function withTimeout(promise, timeout, message) {
  let timer
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeout)
    }),
  ]).finally(() => clearTimeout(timer))
}

class Client {
  get controller() {
    return serviceWorker?.controller
  }

  async connect(options) {
    if (!serviceWorker || inAutomated) return false
    if (typeof options === "string") options = { url: options }
    try {
      await this.register(options)
    } catch (error) {
      console.warn("Service worker unavailable; using network/filesystem fallback", error)
    }
    // Listen for later activation even if registration timed out or this
    // page was hard-refreshed. The worker may claim it after desktop startup.
    if (options?.sync !== false) {
      try { await this.sync() }
      catch (error) { console.warn("Service worker sync failed; can retry", error) }
    }
    return Boolean(this.controller)
  }

  async register(options) {
    if (!serviceWorker || inAutomated) return false
    if (this.registering) return this.registering
    const pending = this.#register(options)
    this.registering = pending
    try { return await pending }
    finally { if (this.registering === pending) this.registering = undefined }
  }

  async #register(options) {
    const timeout = options?.timeout ?? DEFAULT_TIMEOUT
    const moduleURL = new URL(options?.url ?? "/42.sw.js", location.origin).href
    const bundleURL = new URL(options?.bundleURL ?? "/42.sw.bundle.js", location.origin).href
    const matches = (worker) => worker && worker.state !== "redundant" &&
      (worker.scriptURL === moduleURL || worker.scriptURL === bundleURL)

    if (!navigator.onLine && matches(this.controller)) return true

    if (![this.registration?.active, this.registration?.installing, this.registration?.waiting].some(matches)) {
      try {
        this.registration = await withTimeout(serviceWorker.register(moduleURL, {
          type: "module", updateViaCache: "none",
        }), timeout, "Module service worker registration timed out")
      } catch (error) {
        // A stalled registration is not a format error; a second registration
        // could replace the first if it eventually completes.
        if (error?.message === "Module service worker registration timed out") throw error
        this.registration = await withTimeout(serviceWorker.register(bundleURL, {
          updateViaCache: "none",
        }), timeout, "Bundled service worker registration timed out")
      }
    }

    const registration = this.registration
    if (this.controller) return true
    if (registration?.active?.state === "activated") return false // hard refresh
    if (!registration) return false

    // Watch controller changes AND install failure; remove every listener
    // on success, redundancy or timeout. Check immediately after subscribing.
    return new Promise((resolve, reject) => {
      const watched = new Set()
      const timer = setTimeout(() => finish(false, new Error("Service worker activation timed out")), timeout)
      function cleanup() {
        clearTimeout(timer)
        serviceWorker.removeEventListener("controllerchange", check)
        registration.removeEventListener("updatefound", check)
        for (const worker of watched) worker.removeEventListener("statechange", check)
      }
      function finish(ok, error) {
        cleanup()
        if (error) reject(error)
        else resolve(ok)
      }
      const check = () => {
        const workers = [registration.installing, registration.waiting, registration.active].filter(Boolean)
        for (const worker of workers) {
          if (watched.has(worker)) continue
          watched.add(worker)
          worker.addEventListener("statechange", check)
        }
        if (this.controller) finish(true)
        else if (watched.size && !workers.some(worker => worker.state !== "redundant")) {
          finish(false, new Error("Service worker installation failed"))
        }
      }
      serviceWorker.addEventListener("controllerchange", check)
      registration.addEventListener("updatefound", check)
      check()
    })
  }

  async wake() {
    if (!this.controller) return
    // Reuse the handshake bus when available; do not replace its IPC mapping.
    try {
      if (!this.synced || !this.bus) await this.sync()
      if (this.bus) await this.bus.ask("42_SW_WAKE")
    } catch (error) {
      console.warn("Service worker wake failed", error)
    }
  }

  synced = false
  async sync() {
    if (!serviceWorker || inAutomated) return
    if (this.synced) {
      if (this.controller && !this.bus) this.handshake?.()
      return
    }
    if (this.syncing) return this.syncing
    const pending = this.#sync()
    this.syncing = pending
    try { await pending }
    finally { if (this.syncing === pending) this.syncing = undefined }
  }

  async #sync() {
    const [{ ipc }, { fileIndex }] = await Promise.all([
      import("../../ipc.js"),
      import("../../fileIndex.js"),
    ])
    const handshake = () => {
      this.bus?.destroy()
      this.bus = undefined
      if (!this.controller) return
      console.debug(t(), "📡 service worker handshake")
      const bus = ipc.bus(this.controller)
      try { bus.emit("42_SW_HANDSHAKE") }
      catch (error) { bus.destroy(); throw error }
      this.bus = bus
    }
    const onControllerChange = () => {
      try { handshake() }
      catch (error) { console.warn("Service worker handshake failed", error) }
    }
    const onIndexChange = (filename, mode, inode) => {
      try { this.bus?.emit("42_FILEINDEX_CHANGE", filename, mode, inode) }
      catch (error) { console.warn("Service worker index sync failed", error) }
    }
    try {
      handshake()
      serviceWorker.addEventListener("controllerchange", onControllerChange)
      fileIndex.on("change", onIndexChange)
      // Do not mark sync complete until imports and subscriptions succeed.
      this.handshake = handshake
      this.synced = true
    } catch (error) {
      serviceWorker.removeEventListener("controllerchange", onControllerChange)
      fileIndex.off("change", onIndexChange)
      this.bus?.destroy()
      this.bus = undefined
      throw error
    }

    if (navigator.onLine && location.host.startsWith("localhost") && !globalThis.dev) {
      import("/42_DEV/dev.js").catch(() => {})
    }
  }
}

export const client = new Client()
