// Task Manager (Ctrl+Shift+Esc, Ctrl+Alt+M, right-click the taskbar,
// Start > Settings, or Start > Programs > System).
//
// showTaskManager() is the one way in. It opens the full Task Manager app
// (/c/programs/system/TaskManager: Applications, Processes and Performance
// tabs), or brings it forward if it is already open, on any virtual desktop.
// If that app isn't installed (not in files.cbor yet), the compact Task
// Manager below opens instead, so the shortcut always does something.
//
// The Applications list is real: one line per open window, "Switch To" brings
// it to the front and "End Task" closes it (after the traditional wait).
// Everything else on screen is made up.

import { dialog, alert, confirm } from "../../layout/dialog.js"
import { shortcutTests } from "./frameKeys.js"
import { getOs } from "./settings.js"
import { visibleInterval, watchDisconnect } from "./visibleInterval.js"

const APP_COMMAND = "taskmgr"

/** The Task Manager app's window, if one is open. */
function openAppWindow() {
  return [...document.querySelectorAll("ui-dialog")].find(
    (el) => el.isConnected && el.app?.manifest?.command === APP_COMMAND,
  )
}

/** Task Manager: the full app when it's installed, the compact one if not. */
let pendingApp
export function showTaskManager() {
  return pendingApp ??= openTaskManager().finally(() => { pendingApp = undefined })
}

async function openTaskManager() {
  const open = openAppWindow() ?? (openDialog?.isConnected ? openDialog : undefined)
  if (open) {
    // activating it also switches to its virtual desktop (desktops.js)
    if (open.minimized) open.unminimize?.()
    open.activate?.()
    return open
  }
  try {
    const os = await getOs()
    await os.apps.ready
    const installed = Object.values(os.apps.value ?? {}).some(
      (manifest) => manifest.command === APP_COMMAND,
    )
    if (installed) return await os.exec(APP_COMMAND)
  } catch (err) {
    console.warn("Task Manager app didn't start, using the compact one:", err)
  }
  return showCompactTaskManager()
}

const FAKE_PROCESSES = [
  ["System Idle Process", 99],
  ["clippy.exe", 140],
  ["explorer.exe (the other one)", 3],
  ["definitely_not_a_virus.exe", 12],
  ["svchost.exe", 1],
  ["svchost.exe", 1],
  ["svchost.exe (why)", 1],
  ["solitaire_in_background.exe", 7],
  ["taskmgr.exe", 93],
]

const STATUSES = ["Running", "Running", "Running", "Running", "Not Responding", "Thinking", "Running late"]

let openDialog

// Built by hand: the plan renderer wraps whatever is put in a <table> in
// rows of its own, which breaks a table that has a head and a body.
function makeTable(parent, headers) {
  const table = document.createElement("table")
  const head = table.createTHead().insertRow()
  for (const text of headers) {
    const th = document.createElement("th")
    th.textContent = text
    head.append(th)
  }
  const body = table.createTBody()
  parent.append(table)
  return body
}

function windows(self) {
  return [...document.querySelectorAll("ui-dialog")].filter(
    (el) => el !== self && el.isConnected && !el.dataset.willDisconnect,
  )
}

// a status that changes now and then, but not on every refresh
function statusOf(dialogEl, tick) {
  const seed = [...String(dialogEl.id || dialogEl.title || "")].reduce(
    (n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0,
    7,
  )
  return STATUSES[(seed + Math.floor(tick / 6)) % STATUSES.length]
}

/** The small built-in Task Manager (no app needed). */
let pendingCompact
export function showCompactTaskManager() {
  return pendingCompact ??= openCompactTaskManager().finally(() => { pendingCompact = undefined })
}

async function openCompactTaskManager() {
  if (openDialog?.isConnected) {
    if (openDialog.minimized) openDialog.unminimize?.()
    openDialog.activate?.()
    return openDialog
  }

  let listEl
  let procEl
  let statusEl
  let selected
  let tick = 0
  const rows = new Map()
  let emptyRow
  let procRows
  let disposed = false

  function refresh() {
    tick++
    const items = windows(dialogEl)
    if (selected && !items.includes(selected)) selected = undefined

    const live = new Set(items)
    for (const [el, row] of rows) {
      if (!live.has(el)) {
        row.remove()
        rows.delete(el)
      }
    }
    if (items.length) emptyRow?.remove()
    for (const el of items) {
      let row = rows.get(el)
      if (!row) {
        row = document.createElement("tr")
        row.tabIndex = 0
        const name = document.createElement("td")
        name.className = "truncate"
        const status = document.createElement("td")
        row.append(name, status)
        const pick = () => {
          selected = el
          for (const other of rows.values()) other.ariaSelected = String(other === row)
        }
        row.addEventListener("pointerdown", pick)
        row.addEventListener("focus", pick)
        row.addEventListener("dblclick", switchTo)
        rows.set(el, row)
        listEl.append(row)
      }
      row.ariaSelected = String(el === selected)
      const name = el.title || "(untitled window)"
      const status = el.minimized ? "Hiding" : statusOf(el, tick)
      if (row.children[0].textContent !== name) row.children[0].textContent = name
      if (row.children[1].textContent !== status) row.children[1].textContent = status
    }
    if (!items.length && !emptyRow?.isConnected) {
      emptyRow = document.createElement("tr")
      const cell = document.createElement("td")
      cell.colSpan = 2
      cell.className = "ui-taskman__empty"
      cell.textContent = "No tasks. The computer is doing this for fun."
      emptyRow.append(cell)
      listEl.append(emptyRow)
    }
    procRows ??= FAKE_PROCESSES.map(([name]) => {
      const row = document.createElement("tr")
      const a = document.createElement("td")
      a.textContent = name
      const b = document.createElement("td")
      row.append(a, b)
      procEl.append(row)
      return b
    })
    FAKE_PROCESSES.forEach(([name, cpu], i) => {
      const wobble = name === "System Idle Process" ? 0 : Math.round(Math.random() * 4 - 2)
      const value = `${Math.max(0, cpu + wobble)}%`
      if (procRows[i].textContent !== value) procRows[i].textContent = value
    })

    const total = 104 + Math.round(Math.random() * 20)
    statusEl.textContent = `Processes: ${FAKE_PROCESSES.length + items.length}   CPU Usage: ${total}%   Mem Usage: 640K / 640K (ought to be enough)`
  }

  function switchTo() {
    if (!selected?.isConnected) return
    if (selected.minimized) selected.unminimize?.()
    else selected.activate?.()
  }

  async function endTask() {
    const target = selected
    if (!target?.isConnected) {
      await alert("Select a task first. Any task. They all deserve it.", {
        label: "Task Manager",
        icon: "info",
      })
      return
    }
    const name = target.title || "This program"
    const ok = await confirm(
      `${name} is not responding.\n\nIt is, in fact, responding perfectly well, but this dialog has to say something. End it now?`,
      { label: "End Task", icon: "warning", agree: "End Now", decline: "Wait Forever" },
    )
    if (!ok || disposed || !target.isConnected) return
    target.close?.()
    selected = undefined
    refresh()
  }

  const dialogEl = await dialog({
    label: "Task Manager",
    picto: "stack",
    width: 380,
    class: { "ui-dialog-taskman": true },
    content: {
      tag: ".ui-taskman.rows.gap.pa",
      content: [
        {
          tag: ".ui-taskman__pane.inset",
          created: (el) => (listEl = makeTable(el, ["Task", "Status"])),
        },
        {
          tag: ".cols.gap-xs.justify-end",
          content: [
            { tag: "button", type: "button", content: "End Task", onclick: endTask },
            { tag: "button", type: "button", content: "Switch To", onclick: switchTo },
            {
              tag: "button",
              type: "button",
              content: "New Task…",
              async onclick() {
                const { showRunDialog } = await import("./run.js")
                showRunDialog()
              },
            },
          ],
        },
        {
          tag: ".ui-taskman__pane.ui-taskman__pane--processes.inset",
          created: (el) => (procEl = makeTable(el, ["Image Name", "CPU"])),
        },
        { tag: ".ui-taskman__status", created: (el) => (statusEl = el) },
      ],
    },
  })

  openDialog = dialogEl
  // The close event is cancelable; observe actual removal instead of
  // assuming a close request means the window has gone away.
  const stopRefresh = visibleInterval(refresh, 1500, { active: () => dialogEl.isConnected })
  let unwatch = () => {}
  unwatch = watchDisconnect(dialogEl, cleanup)
  function cleanup() {
    if (disposed) return
    disposed = true
    stopRefresh()
    unwatch()
    rows.clear()
    selected = undefined
    if (openDialog === dialogEl) openDialog = undefined
  }
  return dialogEl
}

export function initTaskManager() {
  const isTaskManager = (e) => {
    if (e.type !== "keydown") return false
    if (e.ctrlKey && e.shiftKey && !e.altKey && e.key === "Escape") return true
    return (
      e.ctrlKey &&
      e.altKey &&
      !e.metaKey &&
      !e.shiftKey &&
      !e.getModifierState?.("AltGraph") &&
      e.key?.toLowerCase() === "m"
    )
  }
  shortcutTests.push(isTaskManager)
  document.addEventListener("keydown", (e) => {
    if (!isTaskManager(e)) return
    e.preventDefault()
    showTaskManager()
  })
}
