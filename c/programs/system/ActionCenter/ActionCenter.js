import { notifications } from "/42/api/os/notifications.js"
import { os } from "/42/api/os.js"
import { panel, node, table, button, select } from "/42/ui/desktop/shell/diagnosticPanel.js"
import { askConfirm } from "/42/ui/desktop/shell/askConfirm.js"

export function renderApp(app) {
  return panel(app, "Action Center", "All the things Windows wanted to tell you. Up to 150 local notifications survive reloads. Nothing is uploaded.", (root, { interval }) => {
    const tools = node(root, "div"); tools.className = "w93diag-tools"
    const dndLabel = node(tools, "label", "Do Not Disturb ")
    const dnd = node(dndLabel, "input"); dnd.type = "checkbox"; dnd.checked = notifications.dnd
    dnd.addEventListener("change", () => { notifications.setDnd(dnd.checked); if (dnd.checked) void os.achievements?.unlock("system.dnd")?.catch(console.warn); refresh(true) })
    const filter = select(tools, "Show:", [["all", "All"], ["unread", "Unread"], ["parody", "Parody"], ["error", "Errors"]])
    const source = select(tools, "Source:", [["", "All sources"]])
    const prefs = node(root, "div"); prefs.className = "w93diag-tools"
    const preference = select(prefs, "Notification preferences:", [["", "Select a source"]])
    const mute = button(prefs, "Mute / unmute", () => { if (preference.value) { notifications.setMuted(preference.value, !notifications.isMuted(preference.value)); refresh(true) } })
    const status = node(root, "p"); status.className = "w93diag-status"
    const body = table(root, ["Time / source", "Message", "Actions"])
    let version = -1, sourceKey = ""
    function refresh(force = false) {
      if (!force && version === notifications.version) return
      version = notifications.version
      const entries = notifications.list()
      dnd.checked = notifications.dnd
      const sources = [...new Set(["System", "Toast", "Assistant", "Tray", "Windows Nags", "Windows Update", "Theme Easter Eggs", "Achievements", "Wireless Networks", ...entries.map(e => e.source), ...notifications.mutedSources()])].sort()
      const next = JSON.stringify(sources)
      if (next !== sourceKey) {
        sourceKey = next
        for (const [el, first] of [[source, "All sources"], [preference, "Select a source"]]) {
          const old = el.value; el.replaceChildren(); node(el, "option", first).value = ""
          for (const s of sources) node(el, "option", s).value = s
          el.value = sources.includes(old) ? old : ""
        }
      }
      mute.disabled = !preference.value
      mute.textContent = notifications.isMuted(preference.value) ? "Unmute selected source" : "Mute selected source"
      status.textContent = `${notifications.unread} unread · ${entries.length} stored · ${notifications.dnd ? "Do Not Disturb on" : "Notifications on"}. Critical errors and interactive legacy UI remain visible.`
      body.replaceChildren()
      for (const e of entries.filter(e => (!source.value || e.source === source.value) && (filter.value === "all" || filter.value === "unread" && !e.read || filter.value === "parody" && e.simulated || filter.value === "error" && e.level === "error"))) {
        const tr = node(body, "tr"); if (!e.read) tr.className = "w93diag-unread"
        const time = node(tr, "td", `${new Date(e.time).toLocaleString()}\n${e.source}${e.read ? "" : " • Unread"}`)
        const message = node(tr, "td"); node(message, "strong", `${e.title}${e.simulated ? " [parody]" : ""}`); node(message, "p", e.message)
        const actions = node(tr, "td")
        if (!e.read) button(actions, "Read", () => { notifications.markRead(e.id); refresh(true) })
        if (e.action && e.action !== "actioncenter" && os.apps?.getManifest?.(e.action)) button(actions, "Open utility", async () => { notifications.markRead(e.id); refresh(true); try { await os.exec(e.action) } catch (err) { status.textContent = String(err.message ?? err) } })
        button(actions, "Dismiss", () => { notifications.dismiss(e.id); refresh(true) })
      }
    }
    button(tools, "Mark all read", () => { notifications.markAllRead(); refresh(true) })
    button(tools, "Clear history", async () => { if (await askConfirm("Delete locally saved notification history? Event Viewer session events are kept.")) { notifications.clear(); refresh(true) } })
    button(tools, "Event Viewer", () => os.exec("eventvwr"))
    for (const el of [filter, source, preference]) el.addEventListener("change", () => refresh(true))
    interval(refresh, 1000)
  })
}
