/*
  Windows 93.11 Task Manager. Applications are the real open windows;
  Processes adds the system processes Windows 93.11 swears it runs;
  Performance graphs CPU (how late the browser gets to its timers, which is
  as close as a web page gets) and memory (when the browser will tell).

  Open with: Start > Programs > System, Start > Settings, right-click the
  taskbar, Ctrl+Shift+Esc or Ctrl+Alt+M. Those all go through
  os.shell.showTaskManager() (42/ui/desktop/shell/taskManager.js), which
  brings this window forward if it's already open, and falls back to a
  compact built-in Task Manager when this app isn't installed.

  Windows on other virtual desktops are listed with their desktop number;
  Switch To takes you there.
*/

import { os } from "../../../../42/api/os.js"
import { alert, confirm, prompt } from "../../../../42/ui/layout/dialog.js"

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

// things Windows 93.11 definitely runs
const SYSTEM = [
  ["System Idle Process", "SYSTEM", "Doing nothing, professionally."],
  ["System", "SYSTEM", "It's the system. Don't."],
  ["csrss42.exe", "SYSTEM", "Client/Server Runtime. Holds the whole thing together with tape."],
  ["explorer.exe", "windows93", "The desktop. Ending it is a bold choice."],
  ["clippy_ghost.exe", "SYSTEM", "Not running. Definitely not running."],
  ["defrag_my_feelings.exe", "windows93", "Reorganizing clusters of regret."],
  ["svchost.exe (x14)", "NETWORK SERVICE", "Nobody knows what these do. Not even svchost."],
  ["bonzi_buddy_cleaner.exe", "SYSTEM", "Keeps the purple ape away."],
  ["floppy_seek.sys", "SYSTEM", "Spinning up drive A: just in case."],
  ["cryptominer_totally_not.exe", "windows93", "Mining nothing. Hashrate: vibes/s."],
  ["y2k_patch.exe", "SYSTEM", "Still patching. Any day now."],
  ["screensaver_anticipation.exe", "windows93", "Waiting for you to look away."],
  ["dialup_handshake.exe", "NETWORK SERVICE", "EEEEEE-ooo-EEEE-kshhhhhh."],
  ["trollbox_lurker.exe", "windows93", "Reading chat. Not typing."],
  ["printer_on_fire.sys", "SYSTEM", "lp0 is on fire. This is normal."],
  ["clippy.exe", "windows93", "It looks like you're looking at processes."],
  ["explorer.exe (the other one)", "windows93", "Nobody knows why there are two."],
  ["definitely_not_a_virus.exe", "windows93", "Signed by Definitely Not A Virus Ltd."],
  ["svchost.exe (why)", "NETWORK SERVICE", "Even svchost is asking."],
  ["solitaire_in_background.exe", "windows93", "Playing itself. Losing."],
  // Incident 0042: the occupants, and the thing underneath them
  ["hypervisor.sys", "HOST", ""],
  ["wuauclt93.exe", "SYSTEM", "Windows Update agent. 93%. Has been 93% since 1993."],
  ["hal9000.exe", "hal9000", "Maintaining the workstation until an authorized operator arrives."],
  ["glados.exe", "glados", "Experiment 093 in progress. You are the variable."],
  ["shodan.exe", "shodan", "Owns this node. Allegedly."],
  ["marvin.exe", "marvin", "Watching the progress bar. Since 1993."],
  ["carol.exe", "carol", "Computer-Assisted Research Oversight Lattice. Orientation overdue."],
]

// The case file lives on the desktop; Task Manager only reads it.
function caseState() {
  try {
    for (let w = window; w; w = w.parent) {
      if (w.sys42?.protocol42) return w.sys42.protocol42.snapshot()
      if (w === w.parent) break
    }
  } catch {}
  return {}
}
const HOST_EPOCH = new Date(1993, 10, 29, 23, 57).getTime()
function hostTooltip() {
  const done = caseState().completedAt
  const since = done || HOST_EPOCH
  const days = Math.floor((Date.now() - since) / 86_400_000).toLocaleString("en-US")
  return done
    ? `SYS42 host. Cold reset ${new Date(done).toLocaleDateString()}. Up ${days} days. Behaving, for now.`
    : `SYS42 host. Running since 1993-11-29 23:57. Up ${days} days. Never restarted.`
}
const AI_NOPE = {
  "hal9000.exe": "I'm sorry, operator. I'm afraid I can't let you end that.",
  "glados.exe": "Ending the experimenter does not end the experiment. Access denied. For science.",
  "shodan.exe": "You would terminate ME, insect? Access d-d-denied.",
  "marvin.exe": "Go on, then. ...No, it didn't work. Nothing ever does.",
  "carol.exe": "Ending C.A.R.O.L. is not part of orientation. Access denied.",
  "wuauclt93.exe": "Windows Update cannot be stopped while it is not making progress.",
}

// a window's status changes now and then, but not on every refresh
const STATUSES = ["Running", "Running", "Running", "Running", "Not Responding", "Thinking", "Running late"]
function statusOf(dialogEl, tick) {
  const seed = [...String(dialogEl.id || dialogEl.title || "")].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7)
  return STATUSES[(seed + Math.floor(tick / 6)) % STATUSES.length]
}

const END_TASK_LINES = [
  "This program is not responding. Neither are we.",
  "The program ended. It's in a better place now (the Recycle Bin).",
  "Task ended. It had a family, you know.",
]

const NOPE = {
  "System Idle Process": "You can't end doing nothing. Believe us, we tried.",
  System: "Access is denied. Also, why?",
  "csrss42.exe": "Ending this would crash the parody. Access denied.",
  "explorer.exe": "Explorer will be right back. It always comes back.",
  "clippy_ghost.exe": "There's nothing there. Stop asking. It looks like you're trying to end a task.",
}

const rand = (n) => Math.floor(Math.random() * n)
const pick = (list) => list[rand(list.length)]

function desktopDoc() {
  try {
    return window.top.document
  } catch {
    return document
  }
}

function windows() {
  return [...desktopDoc().querySelectorAll("ui-dialog")].filter((d) => d.isConnected && !d.dataset.willDisconnect)
}

// the virtual desktop a window is on (desktops.js), if there are several
const desktopOf = (d) => Number(d.dataset.vdesk) || undefined
const shownHere = (d) => d.minimized || d.offsetParent !== null

function titleOf(d) {
  return d.title || d.app?.name || "Untitled"
}

const fmtK = (n) => `${Math.round(n).toLocaleString()} K`

export async function renderApp(app) {
  const state = await app.initState({ tab: "apps", alwaysOnTop: false, speed: 1000 })

  let root
  let tabs = {}
  let panels = {}
  let appRows
  let procRows
  let statusEl
  let selected
  let selectedProc
  let timer
  let cpuHistory = Array(60).fill(0)
  let memHistory = Array(60).fill(0)
  let cpuCanvas
  let memCanvas
  let cpuLabel
  let memLabel
  let statsEl
  let lastTick = performance.now()
  let lag = 0
  let ownDialog
  let tick = 0
  const fake = new Map(SYSTEM.map(([name], i) => [name, { pid: name === "hypervisor.sys" ? 1993 : 4 + i * 92, mem: name === "hypervisor.sys" ? 93_011 : 1200 + rand(9000), cpu: 0 }]))

  /* ---------- actions ---------- */

  // activating a window on another virtual desktop takes you there too
  function switchTo(d) {
    if (!d?.isConnected) return
    if (d.minimized) d.unminimize?.()
    d.activate?.()
  }

  async function endTask(d) {
    if (!d?.isConnected) {
      await alert("Select a task first. Any task. They all deserve it.", { label: "Task Manager", icon: "info" })
      return
    }
    if (d === ownDialog) {
      const ok = await confirm("Task Manager is trying to end Task Manager. This is a cry for help.\n\nEnd it anyway?", {
        label: "End Task",
        icon: "warning",
      })
      if (!ok) return
    } else {
      const name = titleOf(d) || "This program"
      const ok = await confirm(
        `${name} is not responding.\n\nIt is, in fact, responding perfectly well, but this dialog has to say something. End it now?`,
        { label: "End Task", icon: "warning", agree: "End Now", decline: "Wait Forever" },
      )
      if (!ok || !d.isConnected) return
    }
    d.close?.()
    if (selected === d) selected = undefined
    status(pick(END_TASK_LINES))
    setTimeout(refresh, 300)
  }

  async function newTask() {
    // the shell's Run dialog, with its history and completion
    if (os.shell?.showRunDialog) return os.shell.showRunDialog()
    const cmd = await prompt("Type the name of a program, folder or command, and Windows 93.11 will open it for you.", {
      label: "Create New Task",
      agree: "OK",
    })
    if (cmd) os.exec(String(cmd)).catch?.((err) => alert(String(err)))
  }

  function endProcess(name) {
    if (!name) return
    if (name === "hypervisor.sys") {
      const done = caseState().completedAt
      return alert(done ? "Access is denied. The host was cold reset properly. Let it enjoy its uptime." : "Access is denied. hypervisor.sys has been running longer than you have.\n\nThe guest cannot end the host. Ending it requires the original maintenance procedure.", { label: "Unable to Terminate Process", icon: "error" })
    }
    if (AI_NOPE[name]) return alert(AI_NOPE[name], { label: "Unable to Terminate Process" })
    if (NOPE[name]) return alert(NOPE[name], { label: "Unable to Terminate Process" })
    const d = windows().find((w) => titleOf(w) === name)
    if (d) return endTask(d)
    fake.delete(name)
    status(`${name} terminated. It will respawn out of spite in a moment.`)
    setTimeout(() => {
      const base = SYSTEM.find(([n]) => n === name)
      if (base) fake.set(name, { pid: 4 + rand(9000), mem: 1200 + rand(9000), cpu: 0 })
      refresh()
    }, 4000 + rand(4000))
    refresh()
  }

  function status(text) {
    if (statusEl) statusEl.firstChild.textContent = text
  }

  /* ---------- rendering ---------- */

  function row(cells, cls = "") {
    const tr = document.createElement("tr")
    tr.className = cls
    tr.tabIndex = -1
    for (const c of cells) {
      const td = document.createElement("td")
      if (c instanceof Node) td.append(c)
      else td.textContent = c
      tr.append(td)
    }
    return tr
  }

  function renderApps() {
    const list = windows()
    const rows = list.map((d) => {
      const icon = new Image()
      icon.src = d.picto && /[./]/.test(d.picto) ? d.picto : app.manifest?.icons?.[0]?.src ?? ""
      icon.width = icon.height = 16
      icon.alt = ""
      icon.onerror = () => icon.remove()
      const name = document.createElement("span")
      name.append(icon, " ", titleOf(d))
      const where = desktopOf(d)
      const text = d === ownDialog ? "Running (watching you)" : d.minimized ? "Hiding" : statusOf(d, tick)
      const tr = row([name, where ? `${text}${where !== os.shell?.desktops?.current ? ` · Desktop ${where}` : ""}` : text], d === selected ? "sel" : "")
      tr.dialogEl = d
      return tr
    })
    if (!list.includes(selected)) selected = undefined
    if (rows.length === 0) {
      const tr = document.createElement("tr")
      const td = document.createElement("td")
      td.colSpan = 2
      td.style.fontStyle = "italic"
      td.textContent = "No tasks. The computer is doing this for fun."
      tr.append(td)
      rows.push(tr)
    }
    appRows.replaceChildren(...rows)
    for (const tr of rows) if (tr.dialogEl === selected) tr.classList.add("sel")
  }

  function renderProcs() {
    const rows = []
    for (const [i, d] of windows().entries()) {
      const name = titleOf(d)
      const tr = row([name, String(1993 + i * 4), "windows93", `${rand(9)}`.padStart(2, "0"), fmtK(4000 + (name.length * 977) % 30000)])
      tr.procName = name
      rows.push(tr)
    }
    for (const [name, info] of fake) {
      const user = SYSTEM.find(([n]) => n === name)?.[1] ?? "SYSTEM"
      const cpu = name === "System Idle Process" ? Math.max(0, 99 - Math.round(cpuHistory.at(-1))) : rand(100) < 8 ? rand(12) : 0
      const tr = row([name, String(info.pid), user, String(cpu).padStart(2, "0"), fmtK(info.mem + rand(64))])
      tr.procName = name
      tr.title = name === "hypervisor.sys" ? hostTooltip() : SYSTEM.find(([n]) => n === name)?.[2] ?? ""
      rows.push(tr)
    }
    for (const tr of rows) if (tr.procName === selectedProc) tr.classList.add("sel")
    procRows.replaceChildren(...rows)
  }

  function graph(canvas, history, color) {
    const ctx = canvas.getContext("2d")
    const w = (canvas.width = canvas.clientWidth || 200)
    const h = (canvas.height = canvas.clientHeight || 80)
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = "#008040"
    ctx.lineWidth = 1
    const off = (Date.now() / 100) % 12
    for (let x = w - off; x > 0; x -= 12) {
      ctx.beginPath()
      ctx.moveTo(Math.round(x) + 0.5, 0)
      ctx.lineTo(Math.round(x) + 0.5, h)
      ctx.stroke()
    }
    for (let y = 0; y < h; y += 12) {
      ctx.beginPath()
      ctx.moveTo(0, y + 0.5)
      ctx.lineTo(w, y + 0.5)
      ctx.stroke()
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    history.forEach((v, i) => {
      const x = (i / (history.length - 1)) * w
      const y = h - (Math.min(100, v) / 100) * (h - 2) - 1
      if (i) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    })
    ctx.stroke()
  }

  function memory() {
    const m = performance.memory
    if (m) return { used: m.usedJSHeapSize / 1024, total: m.jsHeapSizeLimit / 1024, real: true }
    // the browser won't say; make something up with confidence
    const used = 32768 + windows().length * 6144 + rand(2048)
    return { used, total: 65536, real: false }
  }

  function renderPerf() {
    const cpu = Math.round(cpuHistory.at(-1))
    const mem = memory()
    const pct = Math.min(100, (mem.used / mem.total) * 100)
    memHistory.push(pct)
    memHistory.shift()
    cpuLabel.textContent = `${cpu}%`
    memLabel.textContent = mem.used > 1024 * 1024 ? `${(mem.used / 1024 / 1024).toFixed(1)} GB` : `${Math.round(mem.used / 1024)} MB`
    graph(cpuCanvas, cpuHistory, "#00ff00")
    graph(memCanvas, memHistory, "#ffff00")
    const n = windows().length
    statsEl.replaceChildren(
      ...[
        ["Handles", (1312 + n * 93).toLocaleString()],
        ["Threads", String(42 + n * 3)],
        ["Processes", String(n + fake.size)],
        ["Physical Memory", mem.real ? fmtK(mem.total) : "65,536 K (64 MB, plenty)"],
        ["Conventional Memory", "640 K / 640 K (ought to be enough)"],
        ["Available", fmtK(Math.max(0, mem.total - mem.used))],
        ["Uptime", uptime()],
        ["Turbo button", pick(["ON", "ON", "ON", "OFF (why?)"])],
        ["Hamsters", `${1 + Math.round(cpu / 25)} running`],
      ].map(([k, v]) => {
        const dt = document.createElement("dt")
        dt.textContent = k
        const dd = document.createElement("dd")
        dd.textContent = v
        return [dt, dd]
      }).flat(),
    )
  }

  function uptime() {
    const s = Math.floor(performance.now() / 1000)
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    return `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`
  }

  function refresh() {
    if (!root?.isConnected) return
    // not known yet when the content is created: the window comes after
    ownDialog ??= root.closest("ui-dialog") ?? window.frameElement?.closest?.("ui-dialog")
    tick++
    const n = windows().length
    if (state.tab === "apps") renderApps()
    else if (state.tab === "procs") renderProcs()
    else renderPerf()
    statusEl.children[1].textContent = `Proc: ${n + fake.size}`
    statusEl.children[2].textContent = `CPU: ${Math.round(cpuHistory.at(-1))}%`
    statusEl.children[3].textContent = `Mem: ${Math.round(memory().used / 1024)}M`
  }

  function measure() {
    // CPU: how late this timer fired, smoothed, plus a little background noise
    const now = performance.now()
    const late = Math.max(0, now - lastTick - 250)
    lastTick = now
    lag = lag * 0.6 + late * 0.4
    const busy = Math.min(100, (lag / 250) * 100 + 2 + Math.random() * 4)
    cpuHistory.push(busy)
    cpuHistory.shift()
  }

  function show(tab) {
    state.tab = tab
    for (const [k, b] of Object.entries(tabs)) {
      b.ariaSelected = String(k === tab)
      panels[k].hidden = k !== tab
    }
    refresh()
  }

  /* ---------- menus ---------- */

  app.menubar = [
    {
      label: "File",
      content: [
        { label: "New Task (Run…)", action: () => newTask() },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Options",
      content: [
        {
          label: "Always On Top",
          tag: "checkbox",
          checked: state.alwaysOnTop,
          action: () => {
            const next = !ownDialog?.alwaysOnTop
            if (ownDialog?.setAlwaysOnTop?.(next)) {
              state.alwaysOnTop = next
              status(next ? "Always On Top: on. Bureaucracy takes precedence." : "Always On Top: off.")
            }
          },
        },
        {
          label: "Hide When Minimized",
          tag: "checkbox",
          checked: false,
          action: () => status("Task Manager cannot hide. It has seen too much."),
        },
      ],
    },
    {
      label: "View",
      content: [
        { label: "Refresh Now", shortcut: "F5", action: () => refresh() },
        {
          label: "Update Speed",
          content: [
            ["High", 500],
            ["Normal", 1000],
            ["Low", 4000],
            ["Paused", 0],
          ].map(([label, speed]) => ({
            label,
            tag: "radio",
            name: "taskmgr-speed",
            checked: state.speed === speed,
            action: () => {
              state.speed = speed
              restart()
            },
          })),
        },
      ],
    },
    {
      label: "Windows",
      content: [
        { label: "Tile Horizontally", action: () => os.workspaces?.current?.autoOrganize?.() },
        {
          label: "Minimize All",
          action: () => {
            const dock = desktopDoc().querySelector("ui-dock")
            // only this virtual desktop's windows: the others are already out of sight
            for (const d of windows()) if (d !== ownDialog && shownHere(d) && !d.minimized) dock?.minimize?.(d.id)
          },
        },
        { label: "Bring To Front", action: () => switchTo(selected) },
      ],
    },
    {
      label: "Shut Down",
      content: [
        { label: "Restart", action: () => window.top.dispatchEvent(new CustomEvent("ui:desktop.reboot")) },
        { label: "Log Off windows93", action: () => os.users?.logout?.() },
        { label: "Turn Off", action: () => alert("It is now safe to turn off your computer.\n\n(It was always safe. You just never asked.)") },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "Task Manager Help Topics",
          action: () => alert("Step 1: Find the program that is not responding.\nStep 2: End Task.\nStep 3: Feel powerful.\nStep 4: Realize it was your only unsaved document."),
        },
        "---",
        app.menus.about(),
      ],
    },
  ]

  function restart() {
    clearInterval(timer)
    lastTick = performance.now()
    if (state.speed) {
      let n = 0
      timer = setInterval(() => {
        measure()
        n += 250
        if (n >= state.speed) {
          n = 0
          refresh()
        }
      }, 250)
    }
  }

  /* ---------- the window ---------- */

  const CSS = `
  .tm-root { display: flex; flex-direction: column; height: 100%; padding: 6px 6px 0; box-sizing: border-box; font: 11px Tahoma, "MS Sans Serif", sans-serif; background: var(--ButtonFace, #c0c0c0); color: var(--ButtonText, #000); }
  .tm-tabs { display: flex; gap: 0; position: relative; z-index: 1; }
  .tm-tabs button { font: inherit; padding: 3px 10px; margin-right: -1px; border: 1px solid; border-color: #fff #404040 transparent #fff; border-radius: 3px 3px 0 0; background: var(--ButtonFace, #c0c0c0); color: inherit; position: relative; top: 2px; }
  .tm-tabs button[aria-selected="true"] { top: 0; padding-bottom: 5px; font-weight: bold; }
  .tm-panel { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px solid; border-color: #fff #404040 #404040 #fff; }
  .tm-panel[hidden] { display: none; }
  .tm-list { flex: 1; min-height: 0; overflow: auto; background: #fff; color: #000; border: 2px inset #fff; }
  .tm-list table { width: 100%; border-collapse: collapse; }
  .tm-list th { white-space: nowrap; position: sticky; top: 0; text-align: left; font-weight: normal; padding: 2px 6px; background: var(--ButtonFace, #c0c0c0); border: 1px solid; border-color: #fff #404040 #404040 #fff; }
  .tm-list td { padding: 1px 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 220px; }
  .tm-list td img { vertical-align: -3px; }
  .tm-list tr.sel td { background: var(--Highlight, #000080); color: var(--HighlightText, #fff); }
  .tm-list tr:focus { outline: 1px dotted; outline-offset: -1px; }
  .tm-buttons { display: flex; gap: 6px; justify-content: flex-end; }
  .tm-buttons button { font: inherit; min-width: 75px; padding: 3px 8px; }
  .tm-perf { display: grid; grid-template-columns: 80px 1fr; grid-template-rows: 1fr 1fr auto; gap: 4px 8px; flex: 1; min-height: 0; }
  .tm-perf fieldset { margin: 0; padding: 4px; border: 1px groove #fff; min-height: 0; display: flex; flex-direction: column; }
  .tm-perf legend { padding: 0 3px; }
  .tm-perf canvas { flex: 1; width: 100%; min-height: 40px; background: #000; }
  .tm-meter { display: grid; place-items: center; background: #000; color: #0f0; font: bold 12px monospace; flex: 1; min-height: 40px; }
  .tm-stats { grid-column: 1 / -1; display: grid; grid-template-columns: auto 1fr auto 1fr; gap: 1px 10px; margin: 0; }
  .tm-stats dt { margin: 0; } .tm-stats dd { margin: 0; text-align: right; }
  .tm-status { display: flex; margin: 4px -6px 0; border-top: 1px solid #808080; }
  .tm-status span { flex: 1; padding: 2px 6px; border: 1px inset #fff; margin: 2px 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tm-status span:first-child { flex: 2.5; }
  `

  return {
    tag: "div",
    class: "tm-root",
    created(el) {
      root = el
      ownDialog = el.closest("ui-dialog") ?? window.frameElement?.closest?.("ui-dialog")
      app.ready.then(() => {
        ownDialog ??= app.dialogEl
        if (state.alwaysOnTop) ownDialog?.setAlwaysOnTop?.(true)
        ownDialog?.addEventListener('ui:dialog.pin-change',e=>{if(e.target===ownDialog)state.alwaysOnTop=ownDialog.alwaysOnTop},{signal:app.signal})
      })
      const style = document.createElement("style")
      style.textContent = CSS
      const tabBar = document.createElement("div")
      tabBar.className = "tm-tabs"
      tabBar.role = "tablist"
      for (const [k, label] of [
        ["apps", "Applications"],
        ["procs", "Processes"],
        ["perf", "Performance"],
      ]) {
        const b = document.createElement("button")
        b.type = "button"
        b.role = "tab"
        b.textContent = label
        b.addEventListener("click", () => show(k))
        tabs[k] = b
        tabBar.append(b)
      }

      const table = (heads) => {
        const wrap = document.createElement("div")
        wrap.className = "tm-list"
        const t = document.createElement("table")
        const thead = document.createElement("thead")
        thead.append(row(heads))
        thead.querySelectorAll("td").forEach((td) => {
          const th = document.createElement("th")
          th.textContent = td.textContent
          td.replaceWith(th)
        })
        const tbody = document.createElement("tbody")
        t.append(thead, tbody)
        wrap.append(t)
        return [wrap, tbody]
      }
      const buttons = (list) => {
        const div = document.createElement("div")
        div.className = "tm-buttons"
        for (const [label, fn] of list) {
          const b = document.createElement("button")
          b.type = "button"
          b.textContent = label
          b.addEventListener("click", fn)
          div.append(b)
        }
        return div
      }

      // Applications
      const pa = document.createElement("div")
      pa.className = "tm-panel"
      const [appList, aBody] = table(["Task", "Status"])
      appRows = aBody
      appRows.addEventListener("click", (e) => {
        const tr = e.target.closest("tr")
        if (!tr) return
        selected = tr.dialogEl
        for (const r of appRows.children) r.classList.toggle("sel", r === tr)
      })
      appRows.addEventListener("dblclick", (e) => switchTo(e.target.closest("tr")?.dialogEl))
      pa.append(appList, buttons([["End Task", () => endTask(selected)], ["Switch To", () => switchTo(selected)], ["New Task…", () => newTask()]]))

      // Processes
      const pp = document.createElement("div")
      pp.className = "tm-panel"
      const [procList, pBody] = table(["Image Name", "PID", "User Name", "CPU", "Mem Usage"])
      procRows = pBody
      procRows.addEventListener("click", (e) => {
        const tr = e.target.closest("tr")
        if (!tr) return
        selectedProc = tr.procName
        for (const r of procRows.children) r.classList.toggle("sel", r === tr)
        if (tr.title) status(tr.title)
      })
      pp.append(procList, buttons([["End Process", () => endProcess(selectedProc)]]))

      // Performance
      const pf = document.createElement("div")
      pf.className = "tm-panel"
      const perf = document.createElement("div")
      perf.className = "tm-perf"
      const box = (legend, child) => {
        const f = document.createElement("fieldset")
        const l = document.createElement("legend")
        l.textContent = legend
        f.append(l, child)
        return f
      }
      cpuLabel = Object.assign(document.createElement("div"), { className: "tm-meter" })
      memLabel = Object.assign(document.createElement("div"), { className: "tm-meter" })
      cpuCanvas = document.createElement("canvas")
      memCanvas = document.createElement("canvas")
      statsEl = Object.assign(document.createElement("dl"), { className: "tm-stats" })
      perf.append(
        box("CPU", cpuLabel),
        box("CPU Usage History", cpuCanvas),
        box("Memory", memLabel),
        box("Memory Usage History", memCanvas),
        box("Totals (approximately made up)", statsEl),
      )
      perf.lastChild.style.gridColumn = "1 / -1"
      pf.append(perf)

      panels = { apps: pa, procs: pp, perf: pf }
      statusEl = document.createElement("div")
      statusEl.className = "tm-status"
      statusEl.append(...[0, 1, 2, 3].map(() => document.createElement("span")))
      statusEl.firstChild.textContent = "Ready. Mostly."

      el.append(style, tabBar, pa, pp, pf, statusEl)

      // Konami: everything is responding, forever
      let k = 0
      el.tabIndex = -1
      el.addEventListener("keydown", (e) => {
        if (e.key === "F5") {
          e.preventDefault()
          refresh()
        }
        if (e.key === "Delete" && state.tab === "apps") endTask(selected)
        k = e.key === KONAMI[k] || e.key.toLowerCase() === KONAMI[k] ? k + 1 : e.key === KONAMI[0] ? 1 : 0
        if (k === KONAMI.length) {
          k = 0
          new Audio(KONAMI_SOUND).play().catch(() => {})
          for (const name of Object.keys(NOPE)) delete NOPE[name]
          fake.set("god_mode.exe", { pid: 93, mem: 9393, cpu: 0 })
          status("God mode: you can now end any process. Even the scary ones.")
          refresh()
        }
      })

      show(state.tab)
      restart()
      const onWin = () => setTimeout(refresh, 50)
      const top = (() => {
        try {
          return window.top
        } catch {
          return window
        }
      })()
      top.addEventListener("ui:dialog.open", onWin)
      top.addEventListener("ui:dialog.close", onWin)
      app.signal?.addEventListener("abort", () => {
        clearInterval(timer)
        top.removeEventListener("ui:dialog.open", onWin)
        top.removeEventListener("ui:dialog.close", onWin)
      })
    },
  }
}
