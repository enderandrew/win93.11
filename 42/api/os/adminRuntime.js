import { stateKey, applyPendingRestore } from "./adminState.js"
import { tickTasks } from "./adminTasks.js"
import { JSON5 } from "../../formats/data/JSON5.js"
import { diagnostics } from "./diagnostics.js"
import { achievements } from "./achievements.js"

export async function restoreAtBoot({ fs, index, storage, home, locks }) {
  const run = () => applyPendingRestore({ fs, index, storage, home, parse: JSON5.parse, onCommit: async point => {
    if (point.entries.some(e => e.path === "config/style.css")) {
      const path = `${home}/config/style.css`
      if (index.isLink(path) || !index.isFile(path)) throw new Error("Restored stylesheet unavailable")
      if (index.get("/style.css") !== path) await index.set("/style.css", path)
      await index.flush()
    }
  } })
  return locks?.request ? locks.request(stateKey(home, "restore-lock"), run) : run()
}
let started = false
export function initAdministration(os) {
  if (started) return
  started = true
  const home = os.env.HOME
  if (os.safeMode) {
    diagnostics.record({ source: "Recovery", title: "Coward Mode started", message: "Optional visual effects, automatic apps and nags are disabled." })
    void achievements.unlock("system.safemode").catch(console.warn)
  }
  const restored = os.bios?.restoreResult
  if (restored?.ok) {
    void achievements.unlock("system.restored").catch(console.warn)
    try { Promise.resolve(os.notify({ source: "System Restore", title: "Temporal displacement complete", message: restored.name, action: "restore93" })).catch(console.warn) } catch {}
  } else if (restored) {
    try { Promise.resolve(os.notify({ source: "System Restore", title: "Restore not completed", message: restored.message ?? "Recovery journal retained.", level: "warning", action: "restore93" })).catch(console.warn) } catch {}
  }
  let running = false, stopped = false, skip = true, timer
  let reported = false
  async function tick() {
    if (stopped || running || document.hidden || document.querySelector(".w93-session-lock[open]") || os.safeMode || os.shell?.screensaver?.active) return
    running = true
    const skipThis = skip; skip = false
    try {
      const run = () => tickTasks({ storage: localStorage, home, skip: skipThis,
        getManifest: id => os.apps.getManifest(id), canLaunch: () => !stopped && !document.hidden && !document.querySelector(".w93-session-lock[open]") && !os.shell?.screensaver?.active && !os.safeMode,
        launch: async id => {
          let timeout
          try { return await Promise.race([os.apps.launch(id), new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error("Launch not confirmed after 30 seconds; it may still open")), 30000) })]) }
          finally { clearTimeout(timeout) }
        }, report(task, ok, status) {
          diagnostics.record({ source: "Scheduled Tasks", title: ok ? "Scheduled launch requested" : "Scheduled launch failed", message: `${task.command}: ${status}`, level: ok ? "info" : "error" })
          Promise.resolve(os.notify({ source: "Scheduled Tasks", title: ok ? "Task requested successfully" : "Task failed successfully", message: `${task.command}: ${status}`, simulated: false, level: ok ? "info" : "warning", action: "taskschd93" })).catch(console.warn)
          if (ok) void achievements.unlock("system.taskrun").catch(console.warn)
        } })
      if (navigator.locks?.request) await navigator.locks.request(stateKey(home, "tasks-lock"), async () => { if (!stopped && !document.hidden && !document.querySelector(".w93-session-lock[open]") && !os.shell?.screensaver?.active && !os.safeMode) await run() })
      else await run()
      reported = false
    } catch (error) {
      if (!reported) diagnostics.record({ source: "Scheduled Tasks", title: "Scheduler unavailable", message: error.message, level: "warning" })
      reported = true
    } finally { running = false }
  }
  function visibility() {
    clearInterval(timer); timer = undefined
    if (stopped || os.safeMode || document.hidden) { skip = true; return }
    void tick(); timer = setInterval(tick, 1000)
  }
  function onSaverStart() { skip = true; clearInterval(timer); timer = undefined }
  function onSaverStop() { skip = true; visibility() }
  document.addEventListener("visibilitychange", visibility)
  window.addEventListener("ui:screensaver.start", onSaverStart)
  window.addEventListener("ui:screensaver.stop", onSaverStop)
  function pagehide(event) {
    stopped = true; clearInterval(timer); timer = undefined; skip = true
    if (event.persisted) return
    document.removeEventListener("visibilitychange", visibility)
    window.removeEventListener("ui:screensaver.start", onSaverStart)
    window.removeEventListener("ui:screensaver.stop", onSaverStop)
    window.removeEventListener("pageshow", pageshow)
    window.removeEventListener("pagehide", pagehide)
  }
  function pageshow(event) { if (event.persisted) { stopped = false; skip = true; visibility() } }
  window.addEventListener("pagehide", pagehide)
  window.addEventListener("pageshow", pageshow)
  visibility()
}
