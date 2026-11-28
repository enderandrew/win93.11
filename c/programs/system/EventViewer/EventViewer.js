import { diagnostics, recordNotification } from "/42/api/os/diagnostics.js"
import { panel, node, table, row, select, button } from "/42/ui/desktop/shell/diagnosticPanel.js"

export function renderApp(app) {
  return panel(app, "Event Viewer", "The operating system remembers. Up to 500 local events for this desktop session. Action Center retains recent notifications across reloads.", (root, { interval }) => {
    const tools = node(root, "div")
    tools.className = "w93diag-tools"
    const kind = select(tools, "Log:", [["all", "All events"], ["event", "System & applications"], ["notification", "Notifications"]])
    const level = select(tools, "Level:", [["all", "All"], ["info", "Information"], ["warning", "Warning"], ["error", "Error"]])
    const lab = node(tools, "label", "Search: ")
    const query = node(lab, "input")
    query.type = "search"
    query.placeholder = "Source or message"
    const status = node(root, "p")
    status.className = "w93diag-status"
    const body = table(root, ["Time", "Level / source", "Event", "Message"])
    let lastVersion = -1
    const filtered = () => diagnostics.list().filter((e) =>
      (kind.value === "all" || e.kind === kind.value) && (level.value === "all" || e.level === level.value) &&
      `${e.source} ${e.title} ${e.message}`.toLowerCase().includes(query.value.toLowerCase()))
    function refresh(force = false) {
      if (!force && lastVersion === diagnostics.version) return
      lastVersion = diagnostics.version
      const entries = filtered()
      body.replaceChildren()
      for (const e of entries) row(body, [new Date(e.time).toLocaleTimeString(), `${e.level} / ${e.source}`, e.title + (e.simulated ? " [parody]" : ""), e.message])
      status.textContent = `${entries.length} matching entries · ${diagnostics.list().length} stored · No automatic uploads or disk logs.`
    }
    for (const el of [kind, level, query]) el.addEventListener("input", () => refresh(true))
    button(tools, "Clear log", () => {
      if (window.confirm("Clear the session event log? Saved Action Center notifications will remain.")) { diagnostics.clear(); refresh(true) }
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
