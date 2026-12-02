import { SETTINGS_LINKS, markSettingsSection } from "./featureLinks.js"
// Native administrative applets, built on the existing shell and diagnostics UI.
import { os } from "../../../api/os.js"
import { JSON5 } from "../../../formats/data/JSON5.js"
import { achievements } from "../../../api/os/achievements.js"
import { stateKey, readState, writeState, listPoints, savePoint, deletePoint, capturePoint, previewPoint, queueRestore, cancelQueuedRestore, readApprovedFile, editShellConfig } from "../../../api/os/adminState.js"
import { schedulable, loadTasks, saveTasks } from "../../../api/os/adminTasks.js"
import { panel, node, button, table, row, select } from "./diagnosticPanel.js"
import { controlPanelView } from "./controlPanelView.js"
import { askConfirm } from "./askConfirm.js"

const home = () => os.env.HOME
const ctx = () => ({ fs: os.fs, index: os.fileIndex, home: home(), parse: JSON5.parse })
const store = () => localStorage
const uid = () => crypto.randomUUID()
const note = (source, title, message, action, level = "info", simulated = false) => {
  try { Promise.resolve(os.notify({ source, title, message, action, level, simulated })).catch(console.warn) } catch (error) { console.warn(error) }
}
const unlock = id => { void achievements.unlock(id).catch(console.warn) }
// Incident 0042 case file (read-only here).
const caseFile = () => { try { return os.protocol42?.snapshot() ?? globalThis.sys42?.protocol42?.snapshot() ?? {} } catch { return {} } }
const BEFORE_COFFEE = "before-coffee"
function record(source, title, message = "", level = "info", simulated = false) {
  os.diagnostics.record({ source, title, message, level, simulated })
}
const errText = e => String(e?.message ?? e)
const displayTime = n => new Date(n).toLocaleString()
const pointName = () => ({ version: 1, home: home(), id: uid(), time: Date.now() })
function tools(root) { const el = node(root, "div"); el.className = "w93diag-tools"; return el }
function statusLine(root) { const el = node(root, "p"); el.className = "w93diag-status"; el.setAttribute("aria-live", "polite"); return el }
function guarded(status, signal) {
  let busy = false
  return fn => async () => {
    if (busy || signal.aborted) return
    busy = true
    try { await fn() } catch (error) { if (!signal.aborted) status.textContent = errText(error) }
    finally { busy = false }
  }
}
function launchButton(parent, command, label) {
  const el = button(parent, label, () => os.exec(command).catch(error => os.alert(error)))
  el.disabled = !os.apps?.getManifest?.(command)
  return el
}
function exportJSON(filename, value) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }))
  const a = document.createElement("a"); a.href = url; a.download = filename; a.setAttribute("data-skip-exec", "")
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function restart(safeMode = false) { window.dispatchEvent(new CustomEvent("ui:desktop.reboot", { detail: { safeMode } })) }
function withLock(kind, fn) {
  return navigator.locks?.request ? navigator.locks.request(stateKey(home(), kind), fn) : fn()
}
function showPending(status) {
  const pending = readState(store(), home(), "pending", null)
  if (pending) status.textContent = `Pending recovery: ${pending.point?.name ?? "Unknown"} (${pending.status}). ${pending.status === "queued" ? "Restart to apply, or cancel." : "Do not delete this recovery journal; export it for inspection."}`
  return pending
}

export function controlPanel(app) {
  return panel(app, "Control Panel", "Adjust your computer's questionable settings. Existing utilities remain the same apps.", (root, { signal }) => {
    const groups = [
      ["Appearance and personalization", [["appearance", "Appearance"], ["__gadgets", "Desktop Gadgets"], ...["layouts","desktops","wallpaper","themes","display","taskbar","windows"].map(k=>["__"+k,SETTINGS_LINKS[k][0]]), ["mixer", "Audio Mixer"], ["editions93", "Windows Editions"], ["fx", "FX / Visual Filters"], ["__saver", "Screen Savers"], ["actioncenter", "Action Center"]]],
      ["Administrative Fools", [["__startup", "Startup Programs"], ["__session", "Session Restoration"], ["restore93", "System Restore"], ["regedit93", "Registry Editor"], ["taskschd93", "Scheduled Tasks"], ["useraccounts93", "User Accounts"], ["crashreport93", "Crash Reporting"], ["psr93", "Problem Steps Recorder"]]],
      ["System and Security Theater", [["devmangler", "Device Mangler"], ["eventvwr", "Event Viewer"], ["perfmon", "Performance Monitor"], ["winsat", "Windows Experience Indigestion"], ["storageinspect", "Storage Sense of Dread"], ["winupdate93", "Windows Update 93"], ["taskmgr", "Task Manager"], ["defrag", "Defrag"], ["scamdisk", "ScamDisk"]]],
      ["Help and accessibility", [["__accessibility", "Accessibility Options"], ["welcome93", "Welcome Center"], ["help93", "Help and Support"], ["clipboard93", "Clipboard History"], ["snapshot93", "Screenshot Utility"]]],
      ["Network and Internet Misoptions", [["wifi93", "Wireless Networks"], ["catexplorer", "Cat Explorer"]]],
    ]
    const view = root
    const localItems = Object.fromEntries(Object.entries(SETTINGS_LINKS).map(([key,[label,iconCommand,description]])=>['__'+key,{description,iconCommand,open:()=>view.openSettingsPage(key)}]))
    root = controlPanelView(root, os, groups, localItems)
    const gadgetsSection = markSettingsSection(node(root,"div"),"gadgets"); gadgetsSection.className="w93cp-gadget-settings"
    const gadgetLoading = node(gadgetsSection,"p","Loading desktop gadget settings…")
    node(root, "h3", "Security Theater and Privacy-ish")
    const status = statusLine(root), run = guarded(status, signal)
    const options = tools(root)
    const dnd = node(node(options, "label", "Do Not Disturb "), "input"); dnd.type = "checkbox"; dnd.checked = os.notifications.dnd
    dnd.addEventListener("change", () => { os.notifications.setDnd(dnd.checked); if (dnd.checked) unlock("system.dnd") })
    const nags = node(node(options, "label", "Parody notifications "), "input"); nags.type = "checkbox"; nags.disabled = true
    Promise.resolve(os.shell?.nags?.get()).then(value => { if (!signal.aborted && typeof value === "boolean") { nags.checked = value; nags.disabled = !!os.safeMode } }).catch(error => { status.textContent = errText(error) })
    nags.addEventListener("change", run(async () => { await os.shell.nags.set(nags.checked); status.textContent = "Parody notification preference updated." }))
    const activation = button(options, "Activate Windows (Security Theater)", () => os.shell?.showActivationDialog()); activation.disabled = !!os.safeMode || !os.shell?.showActivationDialog
    node(root, "h3", "Mouse and Other Rodents")
    const mouse = tools(root)
    const trails = node(node(mouse, "label", "Frozen window trails "), "input"); trails.type = "checkbox"; trails.disabled = true
    import("./settings.js").then(async ({getShellSettings}) => {
      const settings = await getShellSettings()
      if (signal.aborted) return
      trails.checked = !!settings.trails; trails.disabled = !!os.safeMode || !os.shell?.trails
      trails.addEventListener("change", () => { os.shell.trails.enabled = trails.checked; note("Control Panel", "Window trail preference changed", trails.checked ? "Frozen copies enabled." : "Frozen copies disabled.", "controlpanel93") }, {signal})
    }).catch(error => { if (!signal.aborted) status.textContent = errText(error) })
    node(root, "h3", "Sounds and Emotional Devices")
    const sounds = tools(root)
    launchButton(sounds, "mixer", "Open Audio Mixer")
    const assistant = os.shell?.assistant
    if (assistant) {
      node(root, "h3", "Unsolicited Assistance")
      const assist = tools(root)
      const show = button(assist, "Show desktop assistant", () => assistant.show())
      const hide = button(assist, "Send assistant away", () => assistant.hide())
      const tip = button(assist, "Request a tip", () => { assistant.show(); assistant.tip() })
      show.disabled = hide.disabled = tip.disabled = !!os.safeMode
    }
    const juice = os.shell?.juice
    if (juice?.set) {
      markSettingsSection(node(root, "h3", "Visual Effects and Questionable Graphics"),"display")
      const visuals = tools(root)
      const quality = select(visuals, "Effects quality", ["auto", "low", "medium", "high", "off"].map(v=>[v,v[0].toUpperCase()+v.slice(1)]))
      const closeEffect = select(visuals, "Juicy close effect", [["random","Random"], ["incineration","Incineration"]])
      const checks = [["crt", "CRT Display Mode"], ["solitaireShutdown", "Solitaire Shutdown"]].map(([key,label])=>{
        const checkbox=node(node(visuals,"label",`${label} `),"input"); checkbox.type="checkbox"; checkbox.disabled=!!os.safeMode
        checkbox.addEventListener("change",()=>juice.set(key,checkbox.checked),{signal})
        return [key,checkbox]
      })
      const sync = () => {
        quality.value = juice.settings.quality; closeEffect.value = juice.settings.closeEffect
        for (const [key,checkbox] of checks) checkbox.checked = !!juice.settings[key]
      }
      quality.disabled=closeEffect.disabled=!!os.safeMode
      quality.addEventListener("change",()=>juice.set("quality",quality.value),{signal})
      closeEffect.addEventListener("change",()=>juice.set("closeEffect",closeEffect.value),{signal})
      window.addEventListener("ui:juice.change",sync,{signal}); sync()
    }
    const taskbarSection=markSettingsSection(node(root,'section'),'taskbar');node(taskbarSection,'h3','Taskbar and Start Menu')
    import('./taskbarPreferences.js').then(async ({taskbarPrefs,updateTaskbar})=>{
      const state=await (await import('./settings.js')).getShellSettings();if(signal.aborted)return
      const prefs=taskbarPrefs(state)
      for(const [key,label,values] of [['mode','Style',['auto','classic','unified']],['grouping','Grouping',['never','full','always']],['edge','Position',['bottom','top','left','right']]]){
        const field=select(taskbarSection,label,values.map(v=>[v,v]));field.value=prefs[key];field.disabled=key==='edge'&&prefs.locked;field.onchange=()=>updateTaskbar({[key]:field.value})
        window.addEventListener('ui:taskbar.preferences',()=>{const p=taskbarPrefs(state);field.value=p[key];field.disabled=key==='edge'&&p.locked},{signal})
      }
      for(const [key,label] of [['locked','Lock taskbar'],['large','Large pinned icons'],['autoHide','Auto-hide'],['overflow','Collapse notification area'],['quickLaunch','Quick Launch']]){
        const el=node(node(taskbarSection,'label',label+' '),'input');el.type='checkbox';el.checked=prefs[key];el.onchange=()=>updateTaskbar({[key]:el.checked});window.addEventListener('ui:taskbar.preferences',()=>el.checked=taskbarPrefs(state)[key],{signal})
      }
    }).catch(error=>{if(!signal.aborted)node(taskbarSection,'p',errText(error))})
    const windows=markSettingsSection(node(root,'section'),'windows');node(windows,'h3','Window Management');node(windows,'p','Hover Maximize for layouts; right-click a title bar for custom zones, Always on Top, WindowShade and Move to Desktop. Ctrl+Alt+T opens Task View.');button(windows,'Open Task View',()=>import('./windowTools.js').then(m=>m.showTaskView()));button(windows,'Keyboard shortcuts',()=>import('./featureLinks.js').then(m=>m.openKeyboardHelp(os)))
    if (Object.hasOwn(SETTINGS_LINKS,app.config?.settingsPage)) view.openSettingsPage(app.config.settingsPage)
    import("./sessionTools.js").then(({renderSessionSettings})=>renderSessionSettings(root,os,signal)).catch(error=>{if(!signal.aborted)status.textContent=errText(error)})
    import("./discoveryTools.js").then(({renderDiscoverySettings})=>{if(signal.aborted)return;gadgetLoading.remove();return renderDiscoverySettings(gadgetsSection,os,signal)}).catch(error=>{if(!signal.aborted)node(gadgetsSection,"p",errText(error))})
    button(options, os.safeMode ? "Restart normally" : "Restart in Safe Mode", async () => { if (await askConfirm("Restart the desktop? Save your work first.")) restart(!os.safeMode) })
    button(options, "Shut Down…", () => os.shell?.showShutDownDialog())
    status.textContent = os.safeMode ? "Coward Mode: optional effects and automatic app startup are temporarily disabled." : "All settings are local to this installation or virtual profile, as supported by the existing setting."
  })
}

export function systemRestore(app) {
  return panel(app, "System Restore — Temporal Displacement", "Restore approved per-profile settings and top-level .desktop shortcuts. No documents, games, app registrations, achievements or browser-wide settings. Extra files are not deleted. Close other desktop tabs before restoring.", (root, { signal }) => {
    const status = statusLine(root), run = guarded(status, signal), bar = tools(root)
    const name = node(node(bar, "label", "Restore point name "), "input"); name.maxLength = 100; name.placeholder = "Before the incident"
    const points = select(root, "Restore point:", [])
    const body = table(root, ["File", "Current bytes / restore bytes", "Change"])
    const detail = node(root, "textarea"); detail.readOnly = true; detail.rows = 5; detail.placeholder = "Select Preview to compare changed files."
    let selectedId = "", preview
    function refresh() {
      const old = points.value || selectedId
      points.replaceChildren(); node(points, "option", "Select a restore point").value = ""
      for (const p of listPoints(store(), home())) node(points, "option", `${p.name} — ${displayTime(p.time)} (${p.entries.length} files)`).value = p.id
      // The oldest restore point on the machine belongs to the host, not the guest.
      node(points, "option", `Before coffee — ${displayTime(new Date(1993, 11, 10, 23, 40).getTime())} (host restore point)`).value = BEFORE_COFFEE
      points.value = old; if (!points.value) points.value = ""
      showPending(status)
    }
    function selected() {
      if (points.value === BEFORE_COFFEE) {
        unlock("protocol42.beforecoffee")
        throw new Error(caseFile().completedAt
          ? "Restore point unavailable. The host has been cold reset since 1993; there is nothing left to go back to. The coffee stays spilled."
          : "Restore point unavailable. It belongs to the host, which has not been restarted since 1993-11-29 23:57. A guest cannot restore its own host.")
      }
      const p = listPoints(store(), home()).find(p => p.id === points.value)
      if (!p) throw new Error("Select a restore point first")
      return p
    }
    function resetPreview() { preview = undefined; body.replaceChildren(); detail.value = "" }
    points.addEventListener("change", resetPreview)
    button(bar, "Create restore point", run(async () => {
      const p = await capturePoint({ ...ctx(), name: name.value })
      if (signal.aborted) return
      if (!p.entries.length) throw new Error("No approved files found for this profile")
      await withLock("restore-lock", () => savePoint(store(), home(), p))
      selectedId = p.id; points.value = ""; resetPreview(); refresh(); points.value = p.id
      status.textContent = `Saved ${p.entries.length} files in ${p.name}.`
      note("System Restore", "Restore point created", p.name, "restore93"); unlock("system.restorepoint")
    }))
    const actions = tools(root)
    button(actions, "Preview changes", run(async () => {
      const p = selected(), changes = await previewPoint({ ...ctx(), point: p })
      if (signal.aborted || points.value !== p.id) return
      preview = { point: p, changes }; body.replaceChildren(); detail.value = ""
      for (const item of changes) {
        const bytes = text => text === null ? "missing" : new TextEncoder().encode(text).length.toLocaleString()
        const tr = row(body, [item.path, `${bytes(item.before)} → ${bytes(item.after)}`, item.before === null ? "Create" : "Replace"])
        tr.tabIndex = 0
        const show = () => { const excerpt = text => text === null ? "(missing)" : text.length > 5000 ? text.slice(0, 5000) + "\n[preview truncated]" : text; detail.value = `--- Current: ${item.path}\n${excerpt(item.before)}\n\n+++ Restore point\n${excerpt(item.after)}` }
        tr.addEventListener("click", show); tr.addEventListener("focus", show)
      }
      status.textContent = changes.length ? `${changes.length} files will change. Click a row to compare contents. The preview must still match at boot.` : "No approved files would change."
    }))
    button(actions, "Queue restore and restart", run(async () => {
      const p = selected()
      if (!preview || preview.point.id !== p.id || !preview.changes.length) throw new Error("Preview a restore point with changes first")
      if (!await askConfirm(`Restore ${preview.changes.length} files from '${p.name}' at next boot? Save all open work and close other desktop tabs first.`)) return
      await withLock("restore-lock", () => queueRestore(store(), home(), p, preview.changes))
      status.textContent = "Restore queued. Restarting into temporal displacement…"
      record("System Restore", "Restore queued", p.name)
      restart()
    }))
    button(actions, "Delete point", run(async () => { const p = selected(); if (await askConfirm(`Delete only restore point '${p.name}'?`)) { await withLock("restore-lock", () => deletePoint(store(), home(), p.id)); resetPreview(); refresh() } }))
    button(actions, "Export point", run(async () => exportJSON("windows93-restore-point.json", selected())))
    button(actions, "Cancel queued restore", run(async () => { if (!await askConfirm("Cancel the queued restore?")) return; const ok = await withLock("restore-lock", () => cancelQueuedRestore(store(), home())); status.textContent = ok ? "Queued restore cancelled." : "No queued restore can be cancelled. Interrupted recovery journals are retained." }))
    button(actions, "Export recovery journal", run(async () => { const pending = readState(store(), home(), "pending", null); if (!pending) throw new Error("No pending recovery journal"); exportJSON("windows93-recovery-journal.json", pending) }))
    button(actions, "Restart", async () => { if (await askConfirm("Restart? Save all open work first.")) restart() })
    os.users.ready.then(() => { if (!signal.aborted) refresh() }).catch(error => { if (!signal.aborted) status.textContent = errText(error) })
  })
}

const REGISTRY_KEYS = [["nags", "Parody Notifications"], ["trails", "Window Trails"], ["activated", "Fictional Windows Activation"]]
const FICTITIOUS = [["EnableQuestionableDecisions", "1"], ["MaximumRegrets", "93"], ["CorporateSynergy", "Undefined"], ["BlameUser", "TRUE"], ["Incident0042", "COFFEE / maintenance lock"], ["OriginalOperator", "OVERDUE"], ["UpgradeTarget", "Windows 93.11 (again)"]]
export function registryEditor(app) {
  return panel(app, "Registry Editor — RegretEdit", "HKEY_CURRENT_USER exposes three real, validated shell preferences. HKEY_LOCAL_MASOCHISM is fictional and cannot modify real system settings.", (root, { signal }) => {
    const status = statusLine(root), run = guarded(status, signal), bar = tools(root)
    const fields = {}
    let raw = null, loaded = false
    node(root, "h3", "HKEY_CURRENT_USER \\ Software \\ Windows93.11 \\ Shell")
    const realBody = table(root, ["Name", "Type", "Data"], { compact: true })
    for (const [key, label] of REGISTRY_KEYS) {
      const tr = row(realBody, [key, "REG_BOOL"])
      const checkbox = node(node(node(tr, "td"), "label", `${label} `), "input"); checkbox.type = "checkbox"; checkbox.disabled = true; fields[key] = checkbox
    }
    async function refresh() {
      loaded = false
      raw = await readApprovedFile(os.fs, os.fileIndex, home(), "config/shell.json5")
      const value = raw === null ? {} : JSON5.parse(raw)
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid shell configuration; restore or repair it separately")
      if (signal.aborted) return
      for (const [key] of REGISTRY_KEYS) { fields[key].checked = typeof value[key] === "boolean" ? value[key] : key === "nags"; fields[key].disabled = false }
      loaded = true; status.textContent = "Loaded persisted values. Changes apply at next restart."; showPending(status)
    }
    button(bar, "Reload", run(refresh))
    button(bar, "Backup & queue real changes", run(async () => {
      if (!loaded) throw new Error("Load the registry first")
      const current = await readApprovedFile(os.fs, os.fileIndex, home(), "config/shell.json5")
      if (raw !== current) throw new Error("Configuration changed. Reload and review before editing.")
      const after = editShellConfig(raw, Object.fromEntries(REGISTRY_KEYS.map(([key]) => [key, fields[key].checked])), JSON5)
      if (after === raw) { status.textContent = "No changes."; return }
      if (!await askConfirm("Save a restore point of the previous shell configuration, and queue the new settings for next boot?")) return
      await withLock("restore-lock", () => {
        if (readState(store(), home(), "pending", null)) throw new Error("A restore is already queued")
        if (raw !== null) savePoint(store(), home(), { ...pointName(), name: "Before RegretEdit", entries: [{ path: "config/shell.json5", text: raw }] })
        queueRestore(store(), home(), { ...pointName(), name: "RegretEdit shell preferences", entries: [{ path: "config/shell.json5", text: after }] }, [{ path: "config/shell.json5", before: raw, after }])
      })
      record("Registry Editor", "Validated shell changes queued", REGISTRY_KEYS.map(([key]) => `${key}=${fields[key].checked}`).join(", "))
      note("Registry Editor", "Changes queued", "Restart to apply. Your previous settings were preserved when present.", "restore93")
      unlock("system.registryedit"); showPending(status)
    }))
    button(bar, "Restart", async () => { if (await askConfirm("Restart? Save your work first.")) restart() })
    launchButton(bar, "restore93", "Restore points / cancel")
    node(root, "h3", "HKEY_LOCAL_MACHINE \\ SYS42 \\ Maintenance (read-only)")
    const story = caseFile(), done = Boolean(story.completedAt)
    const hostSince = done ? story.completedAt : new Date(1993, 10, 29, 23, 57).getTime()
    const maintenanceBody = table(root, ["Name", "Type", "Data"], { compact: true })
    for (const [key, type, value] of [
      ["PendingReboot", "REG_DWORD", done ? "0x00000000 (0)" : "0x00000001 (1) since 1993-12-10"],
      ["LastColdReset", "REG_SZ", done ? new Date(story.completedAt).toLocaleString() : "1993-11-29 23:57 (commissioning)"],
      ["HostUptimeDays", "REG_DWORD", Math.floor((Date.now() - hostSince) / 86_400_000).toLocaleString("en-US")],
      ["Watchdog", "REG_SZ", done ? "Restored" : "Disabled (maintenance lock)"],
      ["UpdateProgress", "REG_DWORD", "93"],
      ["KeyboardStatus", "REG_SZ", done ? "Replacement pending" : "Sticky (scancode 0x2E, coffee)"],
      ["ResetProcedure", "REG_SZ", story.revealed || done ? "sudo hypervisor --cold-reset" : "(access denied)"],
    ]) row(maintenanceBody, [key, type, value])
    node(root, "h3", "HKEY_LOCAL_MASOCHISM \\ CorporatePolicy (fictional)")
    const fict = {}
    let saved = {}, fictionAvailable = true
    try { saved = readState(store(), home(), "fictional-registry", {}) } catch (error) { fictionAvailable = false; status.textContent = errText(error) }
    const fictionBody = table(root, ["Name", "Type", "Data"], { compact: true })
    for (const [key, fallback] of FICTITIOUS) {
      const tr = row(fictionBody, [key, "REG_SZ"])
      const field = node(node(tr, "td"), "input"); field.setAttribute("aria-label", key); field.maxLength = 120
      field.value = typeof saved?.[key] === "string" ? saved[key].slice(0, 120) : fallback; fict[key] = field
    }
    const fictionTools = tools(root)
    button(fictionTools, "Save fictional hive", run(async () => {
      if (!fictionAvailable) throw new Error("Fictional registry unavailable; original data preserved")
      writeState(store(), home(), "fictional-registry", Object.fromEntries(FICTITIOUS.map(([k]) => [k, fict[k].value.slice(0, 120)])))
      note("Registry Editor", "Corporate policy updated", "The fictional hive has been successfully misconfigured.", "regedit93", "info", true)
      status.textContent = "Fictional values saved separately. No real configuration changed."
    }))
    button(fictionTools, "Export selected hives", run(async () => exportJSON("windows93-registry.json", { version: 1, shell: loaded ? Object.fromEntries(REGISTRY_KEYS.map(([k]) => [k, fields[k].checked])) : null, fictional: Object.fromEntries(FICTITIOUS.map(([k]) => [k, fict[k].value])) })))
    void run(refresh)()
  })
}

function localDateTime(time) { const date = new Date(time); return new Date(time - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16) }
export function scheduledTasks(app) {
  return panel(app, "Scheduled Tasks — Tomorrow's Regrets", "Tasks launch explicitly selected applications only while this desktop is visible and running. Missed runs are skipped. Intervals are elapsed minutes, not calendar days. Safe Mode suspends all tasks.", (root, { signal, interval }) => {
    const status = statusLine(root), run = guarded(status, signal), bar = tools(root)
    const catalog = Object.values(os.apps.value ?? {}).filter(schedulable).sort((a, b) => String(a.name).localeCompare(String(b.name)))
    const command = select(bar, "Application:", catalog.map(m => [m.command, `${m.name} (${m.command})`]))
    const when = node(node(bar, "label", "First run "), "input"); when.type = "datetime-local"; when.value = localDateTime(Date.now() + 120000)
    const recurrence = select(bar, "Repeat:", [["0", "Once"], ["5", "Every 5 minutes"], ["15", "Every 15 minutes"], ["60", "Hourly"], ["1440", "Every 24 hours"]])
    const body = table(root, ["Application / status", "Next run", "Repeat", "Actions"])
    let last = ""
    function refresh(force = false) {
      try {
        const tasks = loadTasks(store(), home()), key = JSON.stringify(tasks)
        if (!force && key === last) return
        last = key; body.replaceChildren()
        for (const t of tasks) {
          const tr = row(body, [`${t.command}\n${t.status}`, t.enabled ? displayTime(t.next) : "Disabled", t.interval ? `${t.interval / 60000} min` : "Once"])
          const cell = node(tr, "td")
          button(cell, t.enabled ? "Pause" : "Resume", run(async () => { await withLock("tasks-lock", () => saveTasks(store(), home(), loadTasks(store(), home()).map(x => x.id === t.id ? { ...x, enabled: !x.enabled, next: !x.enabled ? Math.max(x.next, Date.now() + 60000) : x.next, status: x.enabled ? "Paused" : "Waiting" } : x))); refresh(true) }))
          button(cell, "Delete", run(async () => { if (await askConfirm(`Delete scheduled task ${t.command}?`)) { await withLock("tasks-lock", () => saveTasks(store(), home(), loadTasks(store(), home()).filter(x => x.id !== t.id))); refresh(true) } }))
        }
      } catch (error) { status.textContent = errText(error) }
    }
    button(bar, "Schedule application", run(async () => {
      const manifest = os.apps.getManifest(command.value), next = new Date(when.value).getTime()
      if (!schedulable(manifest) || manifest.command !== command.value) throw new Error("Select an available application")
      if (!Number.isSafeInteger(next) || next <= Date.now()) throw new Error("Choose a future start time")
      const task = { id: uid(), command: command.value, next, interval: Number(recurrence.value) * 60000, enabled: true, status: "Waiting" }
      if (!await askConfirm(`Automatically launch ${manifest.name} at ${displayTime(next)} while this desktop is running?`)) return
      await withLock("tasks-lock", () => saveTasks(store(), home(), [...loadTasks(store(), home()), task]))
      note("Scheduled Tasks", "Task scheduled", `${manifest.name}: ${displayTime(next)}`, "taskschd93"); unlock("system.taskschedule"); status.textContent = "Task saved."; refresh(true)
    }))
    button(bar, "Refresh", () => refresh(true)); launchButton(bar, "eventvwr", "Event Viewer")
    status.textContent = os.safeMode ? "Coward Mode: scheduler suspended." : "Scheduler active when desktop is visible. Closing the site stops execution."
    interval(refresh, 1000)
  })
}

export const PROFILE_PRESETS = ["hal9000", "carol", "guest", "administrator-ish", "dosghost"]
export function userAccounts(app) {
  return panel(app, "User Accounts — Questionable Identities", "Profiles have separate home directories and configuration files. This is not authentication or a security boundary; some browser-wide preferences remain shared.", (root, { signal }) => {
    const status = statusLine(root), run = guarded(status, signal), bar = tools(root)
    const users = select(root, "Existing profiles:", [])
    const name = node(node(bar, "label", "New profile name "), "input"); name.maxLength = 64
    const presets = select(bar, "Fictional identities:", [["", "Choose a preset"], ...PROFILE_PRESETS.map(p => [p, p])])
    presets.addEventListener("change", () => { if (presets.value) name.value = presets.value })
    function refresh() { const old = users.value; users.replaceChildren(); for (const user of os.users.value.users) node(users, "option", `${user}${user === os.users.value.activeUser ? " (active)" : ""}${os.users.hasHome(user) ? "" : " (home missing)"}`).value = user; users.value = os.users.value.users.includes(old) ? old : os.users.value.activeUser ?? os.users.value.users[0] }
    button(bar, "Create profile", run(async () => {
      const profile = name.value.trim()
      if (!profile) throw new Error("Enter a profile name")
      if (!await askConfirm(`Create a new virtual home directory for '${profile}'? Existing profiles are not copied.`)) return
      await os.users.createUser(profile)
      if (signal.aborted) return
      refresh(); users.value = profile; status.textContent = `Profile created: ${profile}`
      note("User Accounts", "Virtual profile created", profile, "useraccounts93"); unlock("system.profilecreated")
      if (["hal9000", "hal 9000"].includes(profile.toLowerCase())) unlock("system.hal")
    }))
    const actions = tools(root)
    button(actions, "Provision missing home", run(async () => {
      const profile = users.value
      if (!profile || os.users.hasHome(profile)) throw new Error("Select a registered account with a missing home")
      if (!await askConfirm(`Create /c/users/${profile}/ with default folders?`)) return
      await os.users.provisionUser(profile)
      if (signal.aborted) return
      refresh(); status.textContent = `Home created: /c/users/${profile}/`
      unlock("system.profilecreated")
      if (["hal9000", "hal 9000"].includes(profile.toLowerCase())) unlock("system.hal")
    }))
    button(actions, "Refresh accounts", run(async () => { await os.users.ready; refresh() }))
    button(actions, "Switch profile", run(async () => { if (!users.value || users.value === os.users.value.activeUser) return; if (await askConfirm(`Switch to ${users.value}? Save all open work first; the desktop will reload.`)) { record("User Accounts", "Profile switch requested", users.value); await os.users.login(users.value) } }))
    button(actions, "Log out", run(async () => { if (await askConfirm("Log out? Save your work first.")) await os.users.logout() }))
    os.users.ready.then(() => { if (!signal.aborted) refresh() }).catch(error => { if (!signal.aborted) status.textContent = errText(error) })
  })
}

const STEPS = ["ui:dialog.open", "ui:dialog.close", "ui:dialog.snap", "ui:dialog.maximize", "ui:desktop.switch", "ui:screensaver.start", "ui:screensaver.stop", "ui:achievement.unlock"]
export function problemSteps(app) {
  return panel(app, "Problem Steps Recorder — Evidence of User Error", "Records selected desktop event types and application IDs only. No screenshots, keystrokes, typed text or automatic uploads. Optional notes are included only if you add them.", (root, { signal }) => {
    const status = statusLine(root), bar = tools(root), body = table(root, ["Time", "Event", "Application / note"])
    let recording = false, entries = []
    function append(type, command) {
      if (!recording || entries.length >= 200) return
      const e = { time: Date.now(), type, command }; entries.push(e); row(body, [displayTime(e.time), e.type, e.command]); status.textContent = `Recording: ${entries.length}/200 steps.`
      if (entries.length === 200) stop()
    }
    function stop() {
      if (!recording) return
      recording = false; status.textContent = `Recording stopped: ${entries.length} steps.`
      record("Problem Steps Recorder", "Recording stopped", `${entries.length} desktop steps`)
      if (entries.length) unlock("system.stepsrecorded")
    }
    for (const type of STEPS) window.addEventListener(type, e => {
      if (!recording || e.target === app.dialogEl) return
      const command = e.target?.app?.command ?? e.target?.app?.manifest?.command
      const safe = typeof command === "string" && /^[a-z0-9_-]{1,80}$/i.test(command) ? command : "Desktop"
      append(type.replace(/^ui:/, ""), safe)
    }, { signal })
    signal.addEventListener("abort", () => { recording = false }, { once: true })
    button(bar, "Start new recording", async () => { if (entries.length && !await askConfirm("Discard the current recording? Export it first if needed.")) return; entries = []; body.replaceChildren(); recording = true; status.textContent = "Recording desktop events…" })
    button(bar, "Stop", stop)
    const manual = node(node(bar, "label", "Optional note "), "input"); manual.maxLength = 200
    button(bar, "Add note", () => { if (manual.value.trim()) { append("note", manual.value.trim()); manual.value = "" } })
    button(bar, "Export recording", () => { if (!entries.length) { status.textContent = "No recorded steps."; return }; exportJSON("windows93-problem-steps.json", { version: 1, entries }); note("Problem Steps Recorder", "Recording exported", `${entries.length} desktop steps.`, "psr93") })
    status.textContent = "Not recording. Recordings are held only in this window."
  })
}

export function crashReporter(app) {
  return panel(app, "Crash Reporting — Blue Screen of Mild Embarrassment", "View actual error events from this desktop session, or run a clearly labeled harmless crash simulation. No real applications are deliberately crashed or terminated.", (root, { signal, interval }) => {
    const status = statusLine(root), bar = tools(root), body = table(root, ["Time / source", "Incident", "Details"])
    let last = -1
    function errors() { return os.diagnostics.list().filter(e => e.level === "error" || e.simulated && e.source === "Crash Reporting") }
    function refresh() { if (last === os.diagnostics.version) return; last = os.diagnostics.version; body.replaceChildren(); const list = errors(); for (const e of list) row(body, [`${displayTime(e.time)}\n${e.source}`, `${e.title}${e.simulated ? " [SIMULATED]" : ""}`, e.message]); status.textContent = `${list.length} incident records in the current session.` }
    button(bar, "Export incidents", () => exportJSON("windows93-crash-report.json", { version: 1, incidents: errors() }))
    launchButton(bar, "eventvwr", "Event Viewer"); launchButton(bar, "psr93", "Record problem steps")
    const gpu = button(bar, "Simulate GPU Meltdown", () => {
      if (!os.shell?.juice?.meltdown(root.closest("ui-dialog"))) status.textContent = "Visual effects disabled, or no visible target window. Check Effects Quality and Safe Mode."
    })
    gpu.disabled = !os.shell?.juice?.meltdown || !!os.safeMode
    const demo = node(root, "section"); demo.hidden = true; demo.style.cssText = "padding:16px;background:#000080;color:white;font-family:monospace;white-space:pre-wrap"
    node(demo, "strong", "Windows 93.11 — SIMULATED STOP SCREEN")
    const code = node(demo, "p")
    const resume = button(demo, "Return to desktop", () => { demo.hidden = true; unlock("system.crashrecovered"); record("Crash Reporting", "Simulation recovered", "No application state was changed.", "info", true); simulate.focus() })
    const codes = [["TASK_FAILED_SUCCESSFULLY", "The operation completed contrary to its intentions."], ["IRQL_NOT_LESS_OR_EMOTIONALLY_EQUAL", "The system was not emotionally prepared to access that memory."], ["UNEXPECTED_SUCCESS_EXCEPTION", "Success was unexpected. A committee is investigating."], ["KERNEL_PANIC_AT_THE_DISCO", "A system component experienced a spontaneous desire to dance."]]
    const simulate = button(bar, "Simulate BSOD", () => {
      if (!demo.hidden) return
      const [id, reason] = codes[Math.floor(Math.random() * codes.length)]
      code.textContent = `\n${id}\n\n${reason}\n\nSTOP: 0x00000093 (0x00000042, 0xDEADBEEF)\n\nThis is a simulation. Your files and running applications have not been changed.\n`
      demo.hidden = false; resume.focus(); record("Crash Reporting", id, reason, "error", true); note("Crash Reporting", "Simulated incident recorded", id, "crashreport93", "info", true)
    })
    demo.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); resume.click() } }, { signal })
    interval(refresh, 1000)
  })
}
