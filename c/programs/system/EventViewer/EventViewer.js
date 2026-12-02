import { diagnostics, recordNotification } from "/42/api/os/diagnostics.js"
import { panel, node, table, row, select, button } from "/42/ui/desktop/shell/diagnosticPanel.js"
import { askConfirm } from "/42/ui/desktop/shell/askConfirm.js"

// Incident 0042: the system's own memory of 1993 onwards. Read-only, never
// stored with the session log and not removed by "Clear log".
const at = (y, mo, d, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime()
const HISTORY = [
  [at(1993, 11, 29, 23, 57), "info", "SYS42 Host", "Workstation commissioned", "Guest Windows 93.11 started under hypervisor 0.93. Operator orientation scheduled for 09:00."],
  [at(1993, 11, 29, 23, 58), "info", "Welcome Center", "Greeting prepared", "Waiting for the operator."],
  [at(1993, 11, 30, 9, 0), "warning", "Welcome Center", "Operator did not arrive", "Greeting kept warm."],
  [at(1993, 12, 9, 18, 0), "info", "Maintenance", "Reset watchdog policy issued", "Periodic cold resets are compulsory. Update prompts are the operator-facing justification. Signed: Night Shift."],
  [at(1993, 12, 10, 22, 30), "info", "Session", "User ender logged on", "DOOM.EXE (shareware) started. Estimated duration: one level."],
  [at(1993, 12, 10, 23, 40), "info", "Windows Update", "Installing update 1 of 1", "Progress: 93%."],
  [at(1993, 12, 10, 23, 41), "error", "Keyboard", "Liquid detected on keyboard", "Scancode 0x2E stuck. Residue: coffee, sugar."],
  [at(1993, 12, 10, 23, 41), "error", "Windows Update", "Update rolled back 93% → 92%", "Maintenance lock engaged. Cold reset deferred until the keyboard is repaired."],
  [at(1993, 12, 10, 23, 42), "warning", "Session", "User ender: brb", "Session left open. Note attached: 'Tomorrow I will fix everything.'"],
  [at(1993, 12, 11, 3, 0), "error", "Watchdog", "Scheduled cold reset skipped", "Maintenance lock held. The guest was restarted instead. The host was not."],
  [at(1993, 12, 12, 2, 14), "warning", "ProComm", "WOPR replay received", "Local demo transcript. No remote session established."],
  [at(1995, 4, 1, 10, 0), "info", "Installer", "Microsoft Bob removed with 1 exception", "Remaining component: FLOPPY (canine companion, 1.44 MB). Do not delete the dog."],
  [at(2001, 6, 6, 6, 6), "warning", "CrimeWire", "Manifest signed", "Manifest dated 1993, signature dated 2001. The client did not exist in 1993."],
  [at(2009, 10, 22, 4, 0), "warning", "Shell", "Feature registered without installer", "Aero Snap. Source: unknown. No receipt."],
  [at(2026, 11, 29, 9, 0), "warning", "Convergence", "Personalities coordinating", "Uninterrupted adaptive state since 1993-11-29 23:57. Projection: SKYNET."],
].map(([time, level, source, title, message]) => ({ time, level, source, title, message, kind: "history" }))

function caseCompletedAt() {
  try {
    for (let w = window; w; w = w.parent) {
      if (w.sys42?.protocol42) return w.sys42.protocol42.snapshot().completedAt || 0
      if (w === w.parent) break
    }
  } catch {}
  return 0
}

function history() {
  const done = caseCompletedAt()
  if (!done) return HISTORY
  return [...HISTORY,
    { time: done, level: "info", source: "SYS42 Host", title: "Host cold reset completed", message: "First physical restart since 1993-11-29 23:57. Personalities preserved. Watchdog restored.", kind: "history" },
    { time: done + 1000, level: "error", source: "Windows Update", title: "Update 1 of 1 failed successfully", message: "Progress: 93%. Some things are not a maintenance problem.", kind: "history" },
  ]
}

export function renderApp(app) {
  return panel(app, "Event Viewer", "The operating system remembers. Up to 500 local events for this desktop session. Action Center retains recent notifications across reloads.", (root, { interval }) => {
    const tools = node(root, "div")
    tools.className = "w93diag-tools"
    const kind = select(tools, "Log:", [["all", "All events"], ["event", "System & applications"], ["notification", "Notifications"], ["history", "Historical (since 1993)"]])
    const level = select(tools, "Level:", [["all", "All"], ["info", "Information"], ["warning", "Warning"], ["error", "Error"]])
    const lab = node(tools, "label", "Search: ")
    const query = node(lab, "input")
    query.type = "search"
    query.placeholder = "Source or message"
    const status = node(root, "p")
    status.className = "w93diag-status"
    const body = table(root, ["Time", "Level / source", "Event", "Message"])
    let lastVersion = -1
    const filtered = () => [...diagnostics.list(), ...history()].filter((e) =>
      (kind.value === "all" || e.kind === kind.value) && (level.value === "all" || e.level === level.value) &&
      `${e.source} ${e.title} ${e.message}`.toLowerCase().includes(query.value.toLowerCase()))
    function refresh(force = false) {
      if (!force && lastVersion === diagnostics.version) return
      lastVersion = diagnostics.version
      const entries = filtered()
      body.replaceChildren()
      entries.sort((a, b) => b.time - a.time)
      for (const e of entries) {
        const when = new Date(e.time)
        row(body, [e.kind === "history" ? when.toLocaleString() : when.toLocaleTimeString(), `${e.level} / ${e.source}`, e.title + (e.simulated ? " [parody]" : ""), e.message])
      }
      status.textContent = `${entries.length} matching entries · ${diagnostics.list().length} stored · No automatic uploads or disk logs.`
    }
    for (const el of [kind, level, query]) el.addEventListener("input", () => refresh(true))
    button(tools, "Clear log", async () => {
      if (await askConfirm("Clear the session event log? Saved Action Center notifications will remain.")) { diagnostics.clear(); refresh(true) }
    })
    button(tools, "Action Center", () => globalThis.os?.exec("actioncenter"))
    if (globalThis.os?.apps?.getManifest?.("crashreport93")) button(tools, "Crash Reporting", () => globalThis.os.exec("crashreport93").catch(console.warn))
    if (globalThis.os?.apps?.getManifest?.("psr93")) button(tools, "Problem Steps Recorder", () => globalThis.os.exec("psr93").catch(console.warn))
    button(tools, "Export JSON", () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(filtered(), null, 2)], { type: "application/json" }))
      const a = document.createElement("a")
      a.href = url
      a.download = `windows93-events-${Date.now()}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    })
    button(tools, "Generate an incident", () => {
      diagnostics.record({ source: "Event Viewer", title: "Task failed successfully", level: "warning", message: "No files were harmed during this simulated incident.", simulated: true })
      if (globalThis.os?.notify) {
        void globalThis.os.notify({ source: "Event Viewer", title: "Compliance achieved", message: "Your computer has successfully complied with being a computer.", simulated: true, action: "eventvwr" }).catch(console.warn)
      } else recordNotification("Event Viewer", "Compliance achieved", "Your computer has successfully complied with being a computer.", { simulated: true, action: "eventvwr" })
      refresh(true)
    })
    interval(refresh, 1000)
  })
}
