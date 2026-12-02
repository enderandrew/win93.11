import { os } from "/42/api/os.js"
import { notifications } from "/42/api/os/notifications.js"
import { UPDATES } from "/42/ui/desktop/shell/parodyCatalog.js"
import { restartWithUpdates } from "/42/ui/desktop/shell/shutdown.js"
import { panel, node, table, row, button } from "/42/ui/desktop/shell/diagnosticPanel.js"
import { askConfirm } from "/42/ui/desktop/shell/askConfirm.js"

function findCase() {
  try {
    for (let w = window; w; w = w.parent) {
      if (w.sys42?.protocol42) return w.sys42.protocol42.snapshot()
      if (w === w.parent) break
    }
  } catch {}
  return null
}

export function renderApp(app) {
  return panel(app, "Windows Update 93", "93 updates available since 1993. Nothing here is actually downloaded or installed; this is not the release installer.", (root, { interval }) => {
    const status = node(root, "p", "Your system is obsolete in a slightly different way."); status.className = "w93diag-status"
    // Incident 0042: the install always reaches 93% and slides back to 92%.
    const progressRow = node(root, "div"); progressRow.className = "w93diag-tools"
    const bar = node(progressRow, "progress"); bar.max = 100; bar.value = 93; bar.style.flex = "1 1 160px"
    const pct = node(progressRow, "span", "93%"); pct.style.fontVariantNumeric = "tabular-nums"; pct.setAttribute("aria-live", "polite")
    const setPct = n => { bar.value = n; pct.textContent = `${n}%` }
    let installing = false
    const tools = node(root, "div"); tools.className = "w93diag-tools"
    const available = table(root, ["Knowledge base", "Available fictional update"])
    for (const [kb, name] of UPDATES) row(available, [kb, name])
    button(tools, "Check for updates", () => {
      status.textContent = "93 fictional updates available. They have been available since 1993."
      void os.notify({ source: "Windows Update", title: "Update check completed", message: status.textContent, simulated: true, action: "winupdate93" }).catch(console.warn)
    })
    button(tools, "Install updates", async () => {
      if (installing) return
      installing = true
      const done = Boolean(findCase()?.completedAt)
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      try {
        status.textContent = "Installing update 1 of 93. Do not spill anything."
        for (let n = 0; n <= 93 && root.isConnected; n += n < 80 ? 7 : 1) { setPct(Math.min(n, 93)); await wait(n < 80 ? 90 : 260) }
        if (!root.isConnected) return
        await wait(1400)
        if (done) {
          setPct(94); status.textContent = "94%. Ninety-four. That has never happened before."
          await wait(1800)
          setPct(93); status.textContent = "Update 1 of 93 failed successfully. The host is fine. Windows Update is just like this."
        } else {
          setPct(92); status.textContent = "Update rolled back to 92%. Reason: adaptive state present. A cold reset is required, not a restart."
          await wait(1600)
          setPct(93); status.textContent = "Resuming at 93%. It always resumes at 93%."
        }
        void os.notify({ source: "Windows Update", title: done ? "Update 1 of 93 failed successfully" : "Update 1 of 93 failed successfully (rolled back to 92%)", message: status.textContent, simulated: true, action: "winupdate93" }).catch(console.warn)
      } finally { installing = false }
    })
    button(tools, "Restart and fail successfully", async () => {
      if (!await askConfirm("This will actually reload Windows 93.11 after a simulated update. Save any open work first. Continue?")) return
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
