// Local, bounded desktop telemetry. No network requests or automatic disk writes.
import { getDesktopRealm } from "../env/realm/getDesktopRealm.js"

import { notifications } from "./notifications.js"

const KEY = Symbol.for("windows93.11.diagnostics.v1")
const LEVELS = new Set(["info", "warning", "error"])
const text = (value, limit = 1000) => {
  try { return String(value ?? "").slice(0, limit) } catch { return "[unavailable]" }
}

export function createJournal(capacity = 500, clock = Date.now) {
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw new RangeError("Invalid journal capacity")
  const entries = new Array(capacity)
  let sequence = 0, count = 0, version = 0
  return {
    record({ source = "System", title = "Event", message = "", level = "info", kind = "event", simulated = false, time } = {}) {
      const entry = Object.freeze({ id: ++sequence, time: Number.isFinite(time) && Math.abs(time) <= 8.64e15 ? time : clock(), source: text(source, 80), title: text(title, 160), message: text(message), level: LEVELS.has(level) ? level : "info", kind: kind === "notification" ? kind : "event", simulated: Boolean(simulated) })
      entries[(sequence - 1) % capacity] = entry
      count = Math.min(capacity, count + 1)
      version++
      return entry
    },
    list() { return Array.from({ length: count }, (_, i) => entries[(sequence - 1 - i) % capacity]) },
    clear() { entries.fill(undefined); count = 0; version++ },
    get version() { return version },
  }
}

function createState() {
  return { journal: createJournal(), indexChanges: 0, longTasks: 0, longTaskMs: 0, lastLongTaskMs: 0, longTaskSupported: false, started: false, desktopStart: null, desktopReady: null }
}
let local
function localState() { return (local ??= createState()) }
function state() {
  try {
    const realm = getDesktopRealm()
    return (realm[KEY] ??= localState())
  } catch { return localState() }
}

export const diagnostics = {
  record(entry) { return state().journal.record(entry) },
  list() { return state().journal.list() },
  clear() { state().journal.clear() },
  get version() { return state().journal.version },
  snapshot() {
    const s = state()
    return { indexChanges: s.indexChanges, longTasks: s.longTasks, longTaskMs: s.longTaskMs, lastLongTaskMs: s.lastLongTaskMs, longTaskSupported: s.longTaskSupported, desktopStart: s.desktopStart, desktopReady: s.desktopReady }
  },
}

export function recordNotification(source, title, message, options = {}) {
  // Instrumentation must never break an existing notification presenter.
  try {
    const entry = diagnostics.record({ ...options, source, title, message, kind: "notification" })
    notifications.add({ ...entry, action: options.action })
    return entry
  } catch {}
}

export function initDiagnostics(os) {
  const s = state()
  if (s.started) return
  s.started = true
  s.desktopStart = performance.now()
  const win = getDesktopRealm()
  // BIOS stores a small plain-text buffer so failures before the desktop
  // import can be reported without making diagnostics a boot dependency.
  if (Array.isArray(os.bios?.diagnosticEvents)) {
    for (const entry of os.bios.diagnosticEvents) diagnostics.record(entry)
    os.bios.diagnosticEvents.length = 0
  }
  diagnostics.record({ source: "Boot", title: "Desktop initializing", message: `Release: ${os.releaseRevision ?? "network / unreported"}` })
  const error = (e) => {
    // Resource load errors do not carry an ErrorEvent message. Avoid logging URLs.
    diagnostics.record({ source: "Runtime", title: "JavaScript error", message: e.message || "A resource failed to load", level: "error" })
  }
  const rejection = (e) => diagnostics.record({ source: "Runtime", title: "Unhandled promise rejection", message: e.reason?.message ?? e.reason, level: "error" })
  win.addEventListener("error", error, true)
  win.addEventListener("unhandledrejection", rejection, true)
  win.addEventListener("ui:dialog.open", (e) => {
    if (e.target?.localName !== "ui-dialog") return
    diagnostics.record({ source: "Applications", title: "Window opened", message: e.target.label || e.target.title || e.target.app?.command || "Unnamed window" })
  })
  win.addEventListener("ui:dialog.close", (e) => {
    if (e.target?.localName !== "ui-dialog") return
    // A close event can be cancelled; don't claim the window was destroyed.
    queueMicrotask(() => {
      if (!e.defaultPrevented) diagnostics.record({ source: "Applications", title: "Window close requested", message: e.target.label || e.target.title || e.target.app?.command || "Unnamed window" })
    })
  })
  for(const [type,title] of [["ui:dialog.pin-change","Always on Top"],["ui:dialog.shade-change","WindowShade"]]) {
    win.addEventListener(type, ({detail})=>diagnostics.record({source:"Window Manager",title,message:detail?.value?"Enabled":"Disabled"}))
  }
  win.addEventListener("ui:window-tools.action", ({detail})=>{
    const titles={taskview:"Task View opened",move:"Window moved to another desktop",reopen:"Application relaunch requested"}
    if(Object.hasOwn(titles,detail?.kind))diagnostics.record({source:"Window Manager",title:titles[detail.kind],message:detail.command??(detail.desktop?`Desktop ${detail.desktop}`:"")})
  })
  win.addEventListener("ui:visual.effect", ({detail}) => {
    const titles = { incineration: "Window incinerated", crt: "CRT display enabled", meltdown: "Simulated GPU meltdown", solitaire: "Solitaire shutdown completed" }
    if (!Object.hasOwn(titles, detail?.id)) return
    const title = titles[detail.id]
    const message = "Visual simulation only. No application data changed by the effect."
    if (detail?.id === "meltdown") recordNotification("Visual Effects", title, message, {simulated:true, action:"crashreport93"})
    else if (title) diagnostics.record({ source: "Visual Effects", title, message, simulated: true })
  })
  win.addEventListener("ui:screensaver.started", ({detail}) => {
    if (detail?.id === "fishtank" || detail?.id === "updates93") diagnostics.record({source: "Screen Saver", title: "Screen saver started", message: detail.id, simulated: detail.id === "updates93"})
  })
  os.fileIndex?.on("change", () => { s.indexChanges++ })
  for (const type of ["online", "offline"]) win.addEventListener(type, () => diagnostics.record({ source: "Network", title: `Browser ${type}` }))
  // Chromium exposes Long Tasks. Absence of the API is not zero CPU load.
  try {
    if (win.PerformanceObserver?.supportedEntryTypes?.includes("longtask")) {
      s.observer = new win.PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          s.longTasks++
          s.longTaskMs += entry.duration
          s.lastLongTaskMs = entry.duration
        }
      })
      s.observer.observe({ type: "longtask", buffered: true })
      s.longTaskSupported = true
    }
  } catch { s.longTaskSupported = false }
}

export function markDesktopReady() {
  const s = state()
  if (s.desktopReady !== null) return
  s.desktopReady = performance.now()
  diagnostics.record({ source: "Boot", title: "Desktop ready", message: `Navigation to desktop ready: ${Math.round(s.desktopReady)} ms` })
}

// Manual, read-only traversal; no file bodies, no network, no deletions.
// Yield periodically so large /c/ catalogs do not lock up the desktop.
export async function inspectIndex(root, { signal, chunk = 512, yieldTask = () => new Promise((r) => setTimeout(r, 0)) } = {}) {
  if (!Number.isSafeInteger(chunk) || chunk < 1) throw new RangeError("Invalid scan chunk size")
  signal?.throwIfAborted()
  const totals = { directories: 0, shipped: 0, links: 0, inodes: 0, unknown: 0, drivers: {} }
  const tree = root ?? {}
  const stack = [Object.values(tree)[Symbol.iterator]()]
  const ancestors = new Set([tree])
  const directories = [tree]
  let visited = 0
  while (stack.length) {
    signal?.throwIfAborted()
    const next = stack.at(-1).next()
    if (next.done) { stack.pop(); ancestors.delete(directories.pop()); continue }
    const desc = next.value
    if (desc === 0) totals.shipped++
    else if (typeof desc === "string") totals.links++
    else if (Array.isArray(desc)) {
      totals.inodes++
      const mask = Number.isInteger(desc[1]) ? `0x${desc[1].toString(16)}` : "unknown"
      totals.drivers[mask] = (totals.drivers[mask] ?? 0) + 1
    } else if (desc && typeof desc === "object") {
      // Do not chase malformed cycles in a corrupt catalog. A directory
      // referenced at two independent paths is counted at both paths.
      if (ancestors.has(desc)) totals.unknown++
      else {
        totals.directories++
        ancestors.add(desc)
        directories.push(desc)
        stack.push(Object.values(desc)[Symbol.iterator]())
      }
    } else totals.unknown++
    if (++visited % chunk === 0) await yieldTask()
  }
  signal?.throwIfAborted()
  return totals
}

export function capabilityRows(win = getDesktopRealm()) {
  const n = win.navigator ?? {}
  const yes = (value) => value ? "Available" : "Unavailable / not exposed"
  return [
    ["Generic Beige Box Processor", n.hardwareConcurrency ? `${n.hardwareConcurrency} logical processors reported` : "Not reported"],
    ["RAM (Random Access Memories)", n.deviceMemory ? `Approximately ${n.deviceMemory} GiB reported (rounded)` : "Not reported"],
    ["Emotional Support GPU", yes(n.gpu) + " (WebGPU API)"],
    ["Sound Blaster Regret 16", yes(win.AudioContext || win.webkitAudioContext) + " (Web Audio API)"],
    ["Quantum Floppy Controller", yes(n.storage?.getDirectory) + " (OPFS API)"],
    ["Indexed Database Accelerator", yes(win.indexedDB)],
    ["Plug and Pray Network Adapter", n.onLine ? "Browser reports online" : "Browser reports offline"],
    ["Service Worker 93", n.serviceWorker?.controller ? "Controlling this page" : "No active controller"],
    ["Display Adaptor of Theseus", win.screen ? `${win.screen.width} × ${win.screen.height} CSS px; DPR ${win.devicePixelRatio ?? "?"}` : "Not reported"],
    ["Quantum Paper Jam Printer", "SIMULATED — PC LOAD LETTER"],
  ]
}
