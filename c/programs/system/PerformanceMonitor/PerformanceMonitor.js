import { diagnostics } from "/42/api/os/diagnostics.js"
import { getDesktopRealm } from "/42/api/env/realm/getDesktopRealm.js"
import { panel, node, table, row, fmtMs, fmtBytes } from "/42/ui/desktop/shell/diagnosticPanel.js"

export function renderApp(app) {
  return panel(app, "Performance Monitor", "Real browser measurements, not the Task Manager's fictional CPU percentages.", (root, { interval }) => {
    const win = getDesktopRealm()
    const body = table(root, ["Counter", "Reading"])
    const fields = ["Navigation to desktop ready", "Desktop module initialization", "Uptime since navigation", "Open window elements", "File-index change notifications", "Long tasks (≥50 ms)", "Total long-task duration", "Most recent long task", "JS heap used (when exposed)", "JS heap limit (when exposed)", "Release"]
    const cells = fields.map((name) => row(body, [name, "—"]).lastChild)
    const host = node(root,"p","");
    const note = node(root, "p", "Long-task counters are page-wide and browser-dependent. They are not CPU usage; heap figures are nonstandard estimates.")
    note.className = "w93diag-status"
    interval(() => {
      const s = diagnostics.snapshot()
      const completed = win.sys42?.protocol42?.snapshot().completedAt
      host.hidden = !completed
      if(completed) host.textContent = "Fictional host uptime since maintenance: " + fmtMs(Math.max(0,Date.now()-completed))
      const heap = win.performance.memory
      const readings = [fmtMs(s.desktopReady), fmtMs(s.desktopReady !== null && s.desktopStart !== null ? s.desktopReady - s.desktopStart : null), fmtMs(win.performance.now()), win.document.querySelectorAll("ui-dialog").length, s.indexChanges, s.longTaskSupported ? s.longTasks : "Unsupported", s.longTaskSupported ? fmtMs(s.longTaskMs) : "Unsupported", s.longTaskSupported && s.longTasks ? fmtMs(s.lastLongTaskMs) : "Not reported", fmtBytes(heap?.usedJSHeapSize), fmtBytes(heap?.jsHeapSizeLimit), win.sys42?.releaseRevision ?? "Not reported"]
      readings.forEach((v, i) => { if (cells[i].textContent !== String(v)) cells[i].textContent = String(v) })
    }, 1000)
  })
}
