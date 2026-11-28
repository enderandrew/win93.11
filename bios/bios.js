// @ts-nocheck
/* eslint-disable import/no-unresolved */
import { trap } from "../42/api/trap.js?original"

const VERSION = "3.2.2" //[cite: 23]

const confirmReset = () => window.confirm(
  "Reset ALL data? This can delete saved files, settings, cached apps and game saves across this website origin. This cannot be undone.",
)


// On offline boots prefer the installed module instead of depending on the
// service worker's network-bypass (?original) path.
async function loadReleaseManager() {
  const loaders = navigator.onLine
    ? [() => import("./release.js?original"), () => import("./release.js")]
    : [() => import("./release.js"), () => import("./release.js?original")]
  let failure
  for (const load of loaders) {
    try {
      const manager = await load()
      if (typeof manager.getInstalledRelease === "function") return manager
      failure = new Error("Cached release manager predates Phase 2")
    } catch (error) { failure = error }
  }
  throw failure
}

function removeBoot() {
  document.querySelector("output#boot")?.remove() //
  document.querySelector("#bootStyles")?.remove() //[cite: 22, 23]
  document.querySelector("#bios93Styles")?.remove() //
}

window.sys42 ??= {} //[cite: 22, 23]
window.sys42.bios ??= {} //[cite: 22, 23]
window.sys42.bios.done = false //[cite: 22, 23]
window.sys42.bios.errors = [] //[cite: 22, 23]
window.sys42.desktop ??= {} //[cite: 22, 23]
window.sys42.desktop.done = false //[cite: 22, 23]
window.sys42.desktop.removeBoot = async (options) => {
  removeBoot()
  try {
    const { systemSounds } = await import("../42/api/os/systemSounds.js")
    systemSounds(options)
  } catch (error) {
    console.warn("Optional system sounds unavailable", error)
  }
}
window.sys42.desktop.loaded = async () =>
  window.sys42.desktop.removeBoot({ skipStartupSound: true }) //[cite: 22]

const { bios } = window.sys42 //[cite: 22, 23]

// Keep early boot diagnostics independent of optional desktop modules.
const bootDiagnostic = (title, error, level = "warning") => {
  const entry = { time: Date.now(), source: "BIOS", title, level, message: String(error?.message ?? error ?? "").slice(0, 1000) }
  if (window.sys42.diagnostics) window.sys42.diagnostics.record(entry)
  else {
    const list = (bios.diagnosticEvents ??= [])
    list.push(entry)
    if (list.length > 32) list.shift()
  }
}

bios.el = document.querySelector("#boot") //[cite: 22, 23]

const biosEl = bios.el //[cite: 22, 23]

function span(text) {
  const span = document.createElement("span") //[cite: 22, 23]
  span.append(text) //[cite: 22, 23]
  return span //[cite: 22, 23]
}

function log(...args) {
  biosEl.append(...args.map((x) => (typeof x === "string" ? span(x) : x))) //[cite: 22, 23]
  biosEl.scrollTop = biosEl.scrollHeight //[cite: 22, 23]
}

// After a fatal boot error:
//   R          -> reset ALL data (files included), like before
//   C          -> repair: clear only system caches and system worker
//   B          -> restore the previous verified release (system assets only)
//   anything else -> just reload
// A stray click used to wipe everything.
bios.handleError = async (e) => {
  if (e?.type === "keydown" && ["Shift", "Control", "Alt", "Meta"].includes(e.key)) return //[cite: 22]
  const key = e?.type === "keydown" ? e.key.toLowerCase() : "" //[cite: 22]
  if (key === "r" && !confirmReset()) return
  if (key === "b" && !window.confirm("Restore the previous system release? User files and settings are not rolled back.")) return
  bios.controller?.abort()
  try { //[cite: 22, 23]
    if (key === "r") {
      const { resetAllData } = await import("../42/lib/browser/resetAllData.js?original")
      await resetAllData()
      location.href = "/"
    } else if (key === "c") {
      const { repairRelease } = await loadReleaseManager()
      await repairRelease()
      location.reload()
    } else if (key === "s") {
      const safeURL = new URL(location.pathname, location.origin)
      safeURL.searchParams.set("safe-mode", "1")
      safeURL.searchParams.set("sys42-recovery", "1")
      location.replace(safeURL.href)
    } else if (key === "b") {
      const { rollbackRelease } = await loadReleaseManager()
      if (!(await rollbackRelease())) throw new Error("No previous verified release available")
      const recoveryURL = new URL(location.href)
      recoveryURL.searchParams.delete("sys42-update")
      recoveryURL.searchParams.set("sys42-recovery", "1")
      location.replace(recoveryURL.href)
    } else {
      location.reload()
    }
  } catch (error) {
    await bios.traceError(error)
  }
} //[cite: 22]

bios.traceHeader = () => {
  const header = document.querySelector("#boot-header") //[cite: 22, 23]
  if (header?.childNodes.length === 0) {
    header.append(`${navigator.userAgent}\n${new Date().toUTCString()}\n\n`) //[cite: 22, 23]
  }
}

bios.traceError = async (err) => {
  bootDiagnostic("Fatal startup error", err, "error")
  bios.controller?.abort()
  let errorContent //[cite: 22, 23]
  try {
    const { displayError } = await import("../42/api/log/displayError.js") //[cite: 22, 23]
    errorContent = displayError(err) //[cite: 22, 23]
  } catch {
    errorContent = err?.stack ?? String(err)
  }

  // An error can occur late in desktop initialization, after the original
  // boot screen was removed. Make the recovery controls visible again.
  if (bios.el && !bios.el.isConnected) {
    bios.el.style.cssText = "position:fixed;inset:0;z-index:2147483647;overflow:auto;background:#000;color:#ddd;padding:20px;white-space:pre-wrap;font:15px monospace"
    document.body.append(bios.el)
  }
  bios.traceHeader() //[cite: 22, 23]

  const span = document.createElement("span") //[cite: 22, 23]
  span.classList = "ansi-red" //[cite: 22, 23]
  span.append("--- FATAL ERROR ---\n", errorContent) //[cite: 22, 23]
  bios.el.append(span) //[cite: 22, 23]

  const notice = document.createElement("span") //[cite: 22, 23]
  notice.className = "report-notice" //[cite: 22, 23]
  notice.textContent =
    "\nPRESS C TO REPAIR (CLEAR CACHED SYSTEM FILES, KEEP YOUR FILES)" +
    "\nPRESS B TO RESTORE PREVIOUS SYSTEM RELEASE (KEEPS YOUR FILES)" +
    "\nPRESS S FOR SAFE MODE (COWARD MODE)" +
    "\nPRESS R TO RESET ALL DATA (DELETES YOUR FILES)" +
    "\nCLICK OR PRESS ANY OTHER KEY TO RELOAD" //[cite: 22]
  bios.el.append(notice) //[cite: 22, 23]
  bios.el.scrollTop = bios.el.scrollHeight //[cite: 22, 23]

  bios.controller = new AbortController() //[cite: 22, 23]
  const { signal } = bios.controller //[cite: 22, 23]
  const { handleError } = bios //[cite: 22, 23]
  document.addEventListener("pointerdown", handleError, { signal }) //[cite: 22, 23]
  document.addEventListener("keydown", handleError, { signal }) //[cite: 22, 23]
}

bios.forgetTrap = trap((err, { label, reports }) => {
  if (reports) {
    console.group(label) //[cite: 22, 23]
    console.log(reports) //[cite: 22, 23]
    console.groupEnd() //[cite: 22, 23]
  }

  if (bios.done === false) {
    if (bios.errors.length === 0) bios.traceError(err) //[cite: 22, 23]
    bios.errors.push(err) //[cite: 22, 23]
    console.log(err) //[cite: 22, 23]
  }

  return false //[cite: 22, 23]
})

/* eslint-disable import/no-unresolved */
if (window.NO_DYNAMIC_MODULES !== true) {
  window.name = "desktop" //[cite: 22, 23]

  // Keep pending migrations across the reload needed to install a release.
  // Early installations had a service worker cache but no stored version.
  const previousVersion = localStorage.getItem("sys42_version") ?? "3.0.0" //[cite: 23]
  localStorage.setItem("sys42_version", VERSION) //[cite: 22, 23]

  let isReloaded = window.performance
    .getEntriesByType("navigation")
    .map((nav) => nav.type)
    .includes("reload") //[cite: 22, 23]

  const url = new URL(location.href)
  const splash = !url.searchParams.has("no-splash") && url.searchParams.get("safe-mode") !== "1" //[cite: 22, 23]
  const reset = url.searchParams.has("reset-data")
  const unregistered = url.searchParams.has("unregistered")

  if (reset || unregistered) {
    // Remove the destructive trigger before asking or doing any asynchronous
    // work. Reloads, Back and worker-unregister redirects cannot repeat it.
    url.searchParams.delete("reset-data")
    url.searchParams.delete("unregistered")
    window.history.replaceState(window.history.state, "", url.href)
    if (unregistered) isReloaded = false
  }
  if (reset && !unregistered && confirmReset()) {
    isReloaded = false
    const { resetAllData } = await import(
      "../42/lib/browser/resetAllData.js?original"
    )
    const result = await resetAllData()
    if (!Array.isArray(result)) throw new Error("Data reset did not complete")
    if (result[0]?.some(([ok, reg]) => ok && reg.active)) {
      location.replace(url.href)
      await new Promise(() => {})
    }
  }

  async function start() {
    const forceUpdate = url.searchParams.get("sys42-update") === "1"
    const recovering = url.searchParams.get("sys42-recovery") === "1"
    if (forceUpdate || recovering) {
      url.searchParams.delete("sys42-update")
      url.searchParams.delete("sys42-recovery")
      history.replaceState(history.state, "", url.href)
    }

    const releases = await loadReleaseManager()
    let release = null
    try {
      release = await releases.getInstalledRelease()
    } catch (err) {
      console.warn("Could not inspect installed system release", err)
      bootDiagnostic("Could not inspect installed system release", err)
    }
    if (!release) isReloaded = false

    if (!recovering && (forceUpdate || !isReloaded) && navigator.onLine) {
      try {
        if (await releases.installRelease()) {
          // Establish the worker before reloading so cached modules can be used.
          const { client } = await import("../42/api/os/network/client.js")
          await client.connect({ sync: false })
          location.replace(location.href)
          return
        }
      } catch (err) {
        console.warn("Could not check or install release; keeping the previous cache", err)
        bootDiagnostic("Could not check or install release; keeping the previous cache", err)
      }
      // Re-read the installed manifest, including after interrupted activation.
      release = await releases.getInstalledRelease().catch((err) => {
        console.warn("Could not recover installed release", err)
        bootDiagnostic("Could not recover installed release", err)
        return release
      })
    }

    // Read the exact active release before loading the desktop or app catalog.
    window.sys42.env ??= {}
    window.sys42.releaseRevision = release?.revision
    const { client } = await import("../42/api/os/network/client.js")
    await client.connect({ sync: false })
    try {
      await import("../42/api/fileIndex.js")
      if (release) {
        const { reconcileRelease } = await import(
          "../42/api/fs/reconcileRelease.js"
        ) //[cite: 23]
        await reconcileRelease(release) //[cite: 23]
        window.sys42.appsRevision = [
          release.timestamps["/apps.cbor"],
          release.timestamps["/c/programs"],
        ].join(":") //[cite: 23]
      }
    } catch (err) {
      console.warn("Failed to reconcile release", err)
      bootDiagnostic("Failed to reconcile release", err)
    }

    try {
      const { ConfigFile } = await import("../42/api/os/ConfigFile.js")
      const usersConfig = new ConfigFile("/users.json5", {
        activeUser: "windows93",
        users: ["windows93"],
      }) //[cite: 22, 23]
      await usersConfig.init() //[cite: 22, 23]

      window.sys42 ??= {} //[cite: 22, 23]
      window.sys42.env ??= {} //[cite: 22, 23]
      window.sys42.env.USER = usersConfig.value.activeUser //[cite: 22, 23]
      window.sys42.env.VERSION = VERSION //[cite: 23]
      window.sys42.env.PREVIOUS_VERSION = previousVersion //[cite: 23]
    } catch (err) {
      console.warn("Failed to preload user config", err)
      bootDiagnostic("Failed to preload user config", err) //[cite: 23]
    }

    // Run queued profile restore before importing the live desktop managers.
    // This is opt-in and a failed recovery retains its journal for inspection.
    const user = window.sys42.env.USER
    if (typeof user === "string") {
      const home = `/c/users/${user}`
      try {
        if (localStorage.getItem(`w93.admin.v1:${home}:pending`) !== null) {
          const [{ restoreAtBoot }, { fs }, { fileIndex }] = await Promise.all([
            import("../42/api/os/adminRuntime.js"), import("../42/api/fs.js"), import("../42/api/fileIndex.js"),
          ])
          const result = await restoreAtBoot({ fs, index: fileIndex, storage: localStorage, home, locks: navigator.locks })
          if (result) {
            bios.restoreResult = result
            bootDiagnostic(result.ok ? "System Restore completed" : "System Restore rolled back", result.message ?? result.name, result.ok ? "info" : "warning")
          }
        }
      } catch (err) {
        bios.restoreResult = { ok: false, message: String(err.message ?? err) }
        bootDiagnostic("System Restore requires attention", err, "error")
        console.warn("System Restore recovery journal retained", err)
      }
    }

    if (window.sys42.env.USER === undefined) {
      if (isReloaded) window.sys42.bios.el.className = "reload" //[cite: 22, 23]
      await client.sync().catch((err) => console.warn("Service worker sync failed", err))
      const { loadDesktopStyle } = await import(
        "../42/api/os/loadDesktopStyle.js"
      ) //[cite: 22, 23]
      await loadDesktopStyle()
      const { usersManager } = await import(
        "../42/api/os/managers/usersManager.js"
      ) //[cite: 22, 23]
      await removeBoot() //[cite: 22, 23]
      usersManager.chooseUserDialog() //[cite: 22, 23]
    } else if (isReloaded) {
      window.sys42.bios.el.className = "reload" //[cite: 22, 23]
      await client.sync().catch((err) => console.warn("Service worker sync failed", err))
      const { loadDesktopStyle } = await import(
        "../42/api/os/loadDesktopStyle.js"
      ) //[cite: 22, 23]
      await loadDesktopStyle()
      await import("../desktop.js")
      // The uploaded core does not dispatch ui:desktop.displayed reliably.
      // The awaited desktop import is the authoritative startup boundary.
      if (!recovering && release) {
        releases.checkRelease().catch((err) => {
          console.warn("Update check failed", err)
          bootDiagnostic("Update check failed", err)
        })
      }
    } else {
      try {
        const { postHeader } = await import("../bios/post.js?original") //[cite: 22]
        postHeader(bios.el, VERSION) //[cite: 22]
      } catch {
        log(`Version: ${VERSION}\n`) //[cite: 22, 23]
      }
      const { boot } = navigator.onLine
        ? await import("../bios/boot.js?original")
        : await import("../bios/boot.js").catch(() => import("../bios/boot.js?original"))
      await boot({ splash })
    }
  }
  try {
    await start()
  } catch (error) {
    await bios.traceError(error)
  }
}
