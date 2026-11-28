import { os } from "/42/api/os.js"
import { notifications } from "/42/api/os/notifications.js"
import { UPDATES } from "/42/ui/desktop/shell/parodyCatalog.js"
import { restartWithUpdates } from "/42/ui/desktop/shell/shutdown.js"
import { panel, node, table, row, button } from "/42/ui/desktop/shell/diagnosticPanel.js"

export function renderApp(app) {
  return panel(app, "Windows Update 93", "93 fictional updates. This utility is satire, not the actual release installer. No real patches are downloaded or installed.", (root, { interval }) => {
    const status = node(root, "p", "Your system is obsolete in a slightly different way."); status.className = "w93diag-status"
    const tools = node(root, "div"); tools.className = "w93diag-tools"
    const available = table(root, ["Knowledge base", "Available fictional update"])
    for (const [kb, name] of UPDATES) row(available, [kb, name])
    button(tools, "Check for updates", () => {
      status.textContent = "93 fictional updates available. They have been available since 1993."
      void os.notify({ source: "Windows Update", title: "Update check completed", message: status.textContent, simulated: true, action: "winupdate93" }).catch(console.warn)
    })
    button(tools, "Restart and fail successfully", async () => {
      if (!window.confirm("This will actually reload Windows 93.11 after a simulated update. Save any open work first. Continue?")) return
      try { await restartWithUpdates() } catch (err) { status.textContent = String(err.message ?? err) }
    })
    button(tools, "Action Center", () => os.exec("actioncenter"))
    node(root, "h2", "Update failure history")
    const history = table(root, ["Time", "Result", "Details"])
    let version = -1
    interval(() => {
      if (version === notifications.version) return
      version = notifications.version
      history.replaceChildren()
      const events = notifications.list().filter(e => e.source === "Windows Update" && e.title.startsWith("Update 1 of 93 failed successfully"))
      if (!events.length) row(history, ["—", "No failures recorded. Yet.", ""])
      for (const e of events) row(history, [new Date(e.time).toLocaleString(), e.title, e.message])
    }, 1000)
  })
}
