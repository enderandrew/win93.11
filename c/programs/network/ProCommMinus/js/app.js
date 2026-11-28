// ProComm Minus: the screen, the dialing directory, the pretend modem and the
// dialogs. The Windows 93.11 menubar (ProComm.js) drives it through window.procomm.

import { Terminal } from "./terminal.js"
import { TelnetLink, LocalLink, proxyURL } from "./telnet.js"
import { DolphinsLair, WOPR } from "./demo.js"
import { toCP437 } from "./cp437.js"
import { achieve, unlock } from "./demo.js"

const $ = (s, el = document) => el.querySelector(s)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

/* ---------------- settings and the dialing directory ---------------- */

export const DEFAULT_PROXIES = [
  "wss://p-us-west.ftelnet.ca/{host}/{port}",
  "wss://p-us-east.ftelnet.ca/{host}/{port}",
  "wss://p-eu.ftelnet.ca/{host}/{port}",
  "wss://p-au.ftelnet.ca/{host}/{port}",
  "wss://proxy-nl.ftelnet.ca/{host}/{port}",
]

const DEFAULTS = {
  baud: 57600,
  latency: 0,
  noise: false,
  sound: true,
  charset: "cp437",
  enter: "crlf",
  ice: false,
  crt: true,
  proxies: DEFAULT_PROXIES,
  elite: false,
  billMinutes: 0,
}

const DIRECTORY = [
  { name: "The Dolphin's Lair (built-in demo)", host: "dolphin.lair", port: 23, kind: "demo", notes: "A pretend BBS inside ProComm Minus. Always answers. No internet needed." },
  { name: "Vertrauen", host: "vert.synchro.net", port: 23, notes: "Home of Synchronet BBS software." },
  { name: "Black Flag", host: "blackflag.acid.org", port: 23, notes: "The ACiD Productions board. ANSI art heaven." },
  { name: "Reality Check BBS", host: "realitycheckbbs.org", port: 23, notes: "" },
  { name: "The Cave BBS", host: "cavebbs.homeip.net", port: 23, notes: "" },
  { name: "Level 29", host: "bbs.fozztexx.com", port: 23, notes: "Retro computing board. Also speaks PETSCII to Commodores." },
  { name: "20 For Beers", host: "20forbeers.com", port: 1337, notes: "" },
  { name: "Xibalba", host: "xibalba.l33t.codes", port: 44510, notes: "" },
  { name: "ConstructiveChaos", host: "conchaos.synchro.net", port: 23, notes: "" },
  { name: "The X-Bit", host: "x-bit.org", port: 23, notes: "" },
  { name: "NE BBS", host: "nebbs.servehttp.com", port: 9223, notes: "" },
  { name: "Acid Burn", host: "cidburn.ddns.net", port: 23, notes: "" },
  { name: "America Offline", host: "aol.example", port: 23, kind: "busy", notes: "All lines are busy. All lines have always been busy." },
  { name: "WOPR (NORAD)", host: "wopr.norad.mil", port: 23, kind: "wopr", notes: "Shall we play a game?" },
]

const SECRET = { name: "The Elite Dolphin Warez Den (0-day)", host: "31337.dolphin.lair", port: 31337, kind: "demo", notes: "You found it. Don't tell the SysOp. (It's the demo BBS, but elite.)" }

function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key))
    return v ?? fallback
  } catch {
    return fallback
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

const settings = { ...DEFAULTS, ...load("procomm.settings", {}) }
if (!Array.isArray(settings.proxies) || !settings.proxies.length) settings.proxies = DEFAULT_PROXIES
let directory = load("procomm.directory", null)
if (!Array.isArray(directory)) directory = DIRECTORY.map((e) => ({ ...e }))
const saveSettings = () => save("procomm.settings", settings)
const saveDirectory = () => save("procomm.directory", directory)

/* ---------------- the screen ---------------- */

const screenEl = $("#screen")
const statusEl = $("#status")
const term = new Terminal($("#term"))
new ResizeObserver(() => term.resize()).observe(screenEl)

let link = null
let online = false
let dialing = null
let connectedAt = 0
let localEcho = false
let modemLine = ""
let current = null // the directory entry we're talking to

function applySettings() {
  term.charset = settings.charset
  term.iceColors = settings.ice
  document.body.classList.toggle("crt", settings.crt)
  status()
}

// local text from the "modem" (not from the BBS)
function local(text) {
  term.write(text.replaceAll("\n", "\r\n"))
}

function encode(text) {
  if (settings.charset === "utf-8") return [...new TextEncoder().encode(text)]
  return [...text].map(toCP437)
}

function sendText(text) {
  const bytes = encode(text)
  if (online && link) {
    link.send(bytes)
    if (localEcho) term.write(text)
  }
}

/* ---------------- sounds ---------------- */

let audio
function beep(freq = 880, ms = 120, when = 0) {
  try {
    audio ??= new AudioContext()
    const o = audio.createOscillator()
    const g = audio.createGain()
    o.type = "square"
    o.frequency.value = freq
    g.gain.value = 0.05
    o.connect(g).connect(audio.destination)
    const t = audio.currentTime + when / 1000
    o.start(t)
    o.stop(t + ms / 1000)
  } catch {}
}
term.onBell = () => beep(800, 150)
term.onReply = (text) => link?.send(encode(text))

/* ---------------- status line ---------------- */

const fmtTime = (ms) => {
  const s = Math.floor(ms / 1000)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":")
}
const baudName = (b) => (b ? (b >= 1000 ? b.toLocaleString("en-US") : String(b)) : "UNLIMITED")

function status() {
  const parts = [
    ["Alt-Z FOR HELP"],
    [settings.charset === "utf-8" ? "UTF-8" : "ANSI-BBS"],
    [localEcho ? "HDX" : "FDX"],
    [`${baudName(settings.baud)} N81`],
    [settings.latency ? `LAG ${settings.latency}ms` : "LOG CLOSED"],
    [settings.noise ? "NOISY LINE" : "PRINT OFF"],
  ]
  if (settings.elite) parts.push(["31337", "elite"])
  if (online) parts.push([`ON-LINE ${fmtTime(Date.now() - connectedAt)}`, "online"])
  else if (dialing) parts.push(["DIALING…"])
  else parts.push(["OFF-LINE"])
  statusEl.innerHTML = parts.map(([t, cls]) => `<span${cls ? ` class="${cls}"` : ""}>${esc(t)}</span>`).join("")
  window.procomm?.onStatus?.({ online, name: current?.name })
}
setInterval(status, 1000)

/* ---------------- overlays ---------------- */

const overlays = []

function overlay(html, { className = "", onKey, onClose } = {}) {
  const wrap = document.createElement("div")
  wrap.className = "overlay"
  wrap.innerHTML = `<div class="box ${className}">${html}</div>`
  screenEl.append(wrap)
  const o = {
    el: wrap,
    box: wrap.firstElementChild,
    onKey,
    close(value) {
      const i = overlays.indexOf(o)
      if (i >= 0) overlays.splice(i, 1)
      wrap.remove()
      onClose?.(value)
      if (!overlays.length) screenEl.focus()
    },
  }
  overlays.push(o)
  wrap.addEventListener("mousedown", (e) => {
    if (e.target === wrap) e.preventDefault()
  })
  return o
}

const topOverlay = () => overlays.at(-1)
const closeAll = () => [...overlays].reverse().forEach((o) => o.close())

// a message box: buttons are [label, hotkey, value]
function message(title, html, buttons = [["OK", "Enter", true]]) {
  return new Promise((resolve) => {
    const keys = buttons.map(([label, key], i) => `<button data-i="${i}">[<b>${key}</b>] ${esc(label)}</button>`).join("  ")
    const o = overlay(`<h1>${esc(title)}</h1><div>${html}</div><div class="keys">${keys}</div>`, {
      onKey(e) {
        const hit = buttons.find(([, key]) => key.toLowerCase() === e.key.toLowerCase())
        if (hit) o.close(hit[2])
        else if (e.key === "Escape") o.close(buttons.at(-1)[2])
        return true
      },
      onClose: resolve,
    })
    o.box.querySelectorAll("button").forEach((b) => (b.onclick = () => o.close(buttons[b.dataset.i][2])))
    o.box.querySelector("button")?.focus()
  })
}

function form(title, fields, hint = "") {
  return new Promise((resolve) => {
    const rows = fields
      .map(([name, label, value = "", type = "text"]) =>
        type === "textarea"
          ? `<label for="f-${name}">${esc(label)}</label><textarea id="f-${name}" name="${name}" spellcheck="false">${esc(value)}</textarea>`
          : `<label for="f-${name}">${esc(label)}</label><input id="f-${name}" name="${name}" value="${esc(value)}" spellcheck="false" autocomplete="off">`,
      )
      .join("")
    const o = overlay(
      `<h1>${esc(title)}</h1><div class="form">${rows}${hint ? `<div class="hint">${hint}</div>` : ""}</div><div class="keys"><button data-ok>[<b>Enter</b>] Save</button>  <button data-cancel>[<b>Esc</b>] Cancel</button></div>`,
      {
        onKey(e) {
          if (e.key === "Escape") o.close(null)
          else if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") o.close(collect())
          else return false // let the inputs have the key
          return true
        },
        onClose: resolve,
      },
    )
    const collect = () => Object.fromEntries([...o.box.querySelectorAll("[name]")].map((el) => [el.name, el.value]))
    o.box.querySelector("[data-ok]").onclick = () => o.close(collect())
    o.box.querySelector("[data-cancel]").onclick = () => o.close(null)
    setTimeout(() => o.box.querySelector("input, textarea")?.focus(), 0)
  })
}

/* ---------------- the dialing directory ---------------- */

let sel = 0

function showDirectory() {
  if (topOverlay()?.box.classList.contains("dir")) return
  const o = overlay("", {
    className: "dir",
    onKey(e) {
      const k = e.key.toLowerCase()
      if (e.key === "ArrowDown") move(1)
      else if (e.key === "ArrowUp") move(-1)
      else if (e.key === "PageDown") move(8)
      else if (e.key === "PageUp") move(-8)
      else if (e.key === "Home") move(-999)
      else if (e.key === "End") move(999)
      else if (e.key === "Enter" || k === "d") dialSelected()
      else if (k === "a") addEntry()
      else if (k === "e") editEntry()
      else if (k === "r" || e.key === "Delete") removeEntry()
      else if (k === "m") manualDial()
      else if (e.key === "Escape") o.close()
      else return false
      return true
    },
  })
  const move = (d) => {
    sel = Math.max(0, Math.min(directory.length - 1, sel + d))
    draw()
  }
  const dialSelected = () => {
    const entry = directory[sel]
    if (!entry) return
    o.close()
    dial(entry)
  }
  const addEntry = async () => {
    const v = await entryForm("Add Entry", { name: "", host: "", port: 23, ws: "", notes: "" })
    if (!v) return
    unlock("addentry")
    directory.push(v)
    sel = directory.length - 1
    saveDirectory()
    draw()
  }
  const editEntry = async () => {
    const entry = directory[sel]
    if (!entry) return
    const v = await entryForm("Edit Entry", entry)
    if (!v) return
    directory[sel] = { ...entry, ...v }
    saveDirectory()
    draw()
  }
  const removeEntry = async () => {
    const entry = directory[sel]
    if (!entry) return
    const ok = await message("Remove Entry", `<p>Remove <span class="white">${esc(entry.name)}</span> from the directory?</p>`, [["Yes", "Y", true], ["No", "N", false]])
    if (!ok) return
    directory.splice(sel, 1)
    sel = Math.min(sel, directory.length - 1)
    saveDirectory()
    draw()
  }

  function draw() {
    const rows = directory
      .map(
        (e, i) => `<tr data-i="${i}" class="${i === sel ? "sel" : ""}"><td class="num">${i + 1}</td><td>${esc(e.name)}</td><td class="addr">${esc(e.host)}${e.port && e.port !== 23 ? ":" + e.port : ""}</td><td class="num">${e.calls ?? 0}</td><td>${esc(e.last ?? "--/--/--")}</td></tr>`,
      )
      .join("")
    o.box.innerHTML = `<h1>PROCOMM MINUS DIALING DIRECTORY</h1>
      <div class="list"><table><thead><tr><th class="num">#</th><th>NAME</th><th>TELNET ADDRESS</th><th class="num">CALLS</th><th>LAST CALL</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="note">${esc(directory[sel]?.notes || " ")}</div>
      <div class="keys"><button data-k="Enter">[<b>Enter</b>] Dial</button>  <button data-k="a">[<b>A</b>]dd</button>  <button data-k="e">[<b>E</b>]dit</button>  <button data-k="r">[<b>R</b>]emove</button>  <button data-k="m">[<b>M</b>]anual dial</button>  <button data-k="Escape">[<b>Esc</b>] Terminal</button></div>`
    o.box.querySelectorAll("tr[data-i]").forEach((tr) => {
      tr.onclick = () => {
        sel = Number(tr.dataset.i)
        draw()
      }
      tr.ondblclick = () => {
        sel = Number(tr.dataset.i)
        dialSelected()
      }
    })
    o.box.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => o.onKey({ key: b.dataset.k })))
    o.box.querySelector("tr.sel")?.scrollIntoView({ block: "nearest" })
  }
  draw()
}

async function entryForm(title, e) {
  const v = await form(
    title,
    [
      ["name", "Name", e.name],
      ["host", "Address", e.host],
      ["port", "Port", e.port ?? 23],
      ["ws", "WebSocket URL", e.ws ?? ""],
      ["notes", "Notes", e.notes ?? ""],
    ],
    "WebSocket URL is optional: for boards that accept WebSockets directly (e.g. wss://bbs.example.com:11235). Otherwise the proxy servers are used.",
  )
  if (!v) return null
  const parsed = parseAddress(v.host)
  return {
    name: v.name.trim() || parsed?.host || "Unnamed BBS",
    host: parsed?.host ?? v.host.trim(),
    port: Number(v.port) || parsed?.port || 23,
    ws: v.ws.trim(),
    notes: v.notes.trim(),
    kind: e.kind,
    calls: e.calls,
    last: e.last,
  }
}

function parseAddress(text) {
  const m = String(text ?? "").trim().match(/^(?:telnet:\/\/)?([^/:\s]+)(?::(\d+))?\/?$/i)
  return m ? { host: m[1], port: Number(m[2]) || 23 } : null
}

async function manualDial() {
  const v = await form("Manual Dial", [["addr", "telnet://", ""]], "Type an address like vert.synchro.net or bbs.example.com:2323")
  const a = parseAddress(v?.addr)
  if (!a) return
  closeAll()
  dialAddress(a.host, a.port)
}

function dialAddress(host, port = 23) {
  const known = directory.find((e) => e.host.toLowerCase() === host.toLowerCase() && (e.port ?? 23) === port)
  dial(known ?? { name: host, host, port })
}

/* ---------------- dialing ---------------- */

async function typeLocal(text, ms = 25) {
  for (const ch of text) {
    local(ch)
    await sleep(ms)
  }
}

function connectString() {
  const b = settings.baud
  if (!b) return "CONNECT 4294967295/FIBER/WHAT YEAR IS IT"
  if (b >= 57600) return "CONNECT 57600/ARQ/V90/LAPM/V42BIS"
  if (b >= 28800) return `CONNECT ${b}/ARQ/V34/LAPM/V42BIS`
  if (b >= 9600) return `CONNECT ${b}/ARQ/V32/LAPM`
  return `CONNECT ${b}`
}

async function dial(entry) {
  if (dialing) return
  if (online) await hangup(true)
  closeAll()
  const attempt = { cancelled: false }
  dialing = attempt
  current = entry
  status()

  const number = `${entry.host}${entry.port && entry.port !== 23 ? ":" + entry.port : ""}`
  local("\x1b[0m\x1b[2J\x1b[H")
  local("\x1b[1;33m")
  await typeLocal("ATZ\n", 18)
  local("OK\n")
  await typeLocal(`ATDT ${number}\n`, 22)
  local("\x1b[0m")

  // the dialing box
  const started = Date.now()
  let note = "Dialing…"
  const box = overlay("", {
    onKey(e) {
      if (e.key === "Escape") cancel()
      else if (e.key === " " || e.key === "Enter") skipSound?.()
      return true
    },
  })
  const drawBox = () => {
    box.box.innerHTML = `<h1>DIALING</h1>
      <p>Calling: <span class="white">${esc(entry.name)}</span></p>
      <p>Number : <span class="hi">${esc(number)}</span></p>
      <p>Time   : <span class="white">${fmtTime(Date.now() - started)}</span></p>
      <p>Status : <span class="green">${esc(note)}</span></p>
      <div class="keys"><button data-k="Escape">[<b>Esc</b>] Cancel</button>  <button data-k=" ">[<b>Space</b>] Skip the noise</button></div>`
    box.box.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => box.onKey({ key: b.dataset.k })))
  }
  drawBox()
  const tick = setInterval(drawBox, 500)

  let skipSound
  const sound = new Promise((resolve) => {
    skipSound = resolve
    if (!settings.sound) return setTimeout(resolve, 1500)
    const a = new Audio(new URL("../sounds/dial_up.mp3", import.meta.url))
    a.volume = 0.6
    a.onended = resolve
    a.onerror = () => setTimeout(resolve, 1200)
    a.play().catch(() => setTimeout(resolve, 1200))
    setTimeout(resolve, 9000)
    attempt.audio = a
  })

  function cancel() {
    attempt.cancelled = true
    attempt.audio?.pause()
    skipSound?.()
  }

  // connect while the modem sings
  let held = true
  let opened = null
  let failure = ""
  const options = {
    modem: () => ({ baud: settings.baud, latency: settings.latency, noise: settings.noise }),
    hold: () => held,
    onData: (bytes) => term.writeBytes(bytes),
    onEcho: (on) => {
      localEcho = on
      status()
    },
    onClose: () => lost(),
  }
  const connecting = (async () => {
    if (entry.kind === "busy") {
      await sleep(2500)
      failure = "BUSY"
      return
    }
    if (entry.kind === "demo" || entry.kind === "wopr") {
      opened = new LocalLink(options, entry.kind === "wopr" ? WOPR : DolphinsLair)
      return
    }
    const urls = [entry.ws, ...settings.proxies.map((t) => proxyURL(t, entry.host, entry.port || 23))].filter(Boolean)
    for (let i = 0; i < urls.length && !attempt.cancelled; i++) {
      const host = urls[i].replace(/^wss?:\/\/([^/:]+).*$/, "$1")
      note = urls[i] === entry.ws ? "Trying the board's WebSocket…" : `Via proxy ${host} (${i + 1 - (entry.ws ? 1 : 0)}/${settings.proxies.length})…`
      const l = new TelnetLink({ ...options, url: urls[i] })
      try {
        await l.connect()
        const verdict = await Promise.race([l.gotData.then(() => "data"), l.wentAway.then(() => "closed"), sleep(3000).then(() => "quiet")])
        if (verdict === "closed") {
          failure = "the proxy answered, but couldn't reach the BBS"
          continue
        }
        if (attempt.cancelled) {
          l.ws.onclose = null
          l.ws.close()
          return
        }
        opened = l
        return
      } catch (err) {
        failure = err.message
      }
    }
  })()

  await Promise.all([sound, connecting])
  clearInterval(tick)
  box.close()
  dialing = null

  if (attempt.cancelled) {
    opened?.close?.()
    local("\r\n\x1b[1;31mNO DIALTONE\x1b[0m (cancelled)\r\n")
    current = null
    return status()
  }
  if (!opened) {
    const busy = failure === "BUSY"
    local(`\r\n\x1b[1;31m${busy ? "BUSY" : "NO CARRIER"}\x1b[0m\r\n`)
    current = null
    status()
    if (busy) unlock("busy")
    if (busy) return message("BUSY", `<p>${esc(entry.notes || "The line is busy.")}</p><p>Try again in 1997.</p>`)
    const again = await message(
      "NO CARRIER",
      `<p>Couldn't reach <span class="white">${esc(number)}</span>.</p>
       <p>Browsers can't speak telnet directly, so ProComm Minus calls through a
WebSocket-to-telnet proxy. The BBS may be down, or the proxies may be.</p>
       <p>Fix: <span class="hi">Options → Proxy Servers…</span> to use your own proxy
(see proxy/README.md), or give this board a WebSocket URL with
<span class="hi">E</span>dit in the dialing directory.</p>`,
      [["Redial", "R", "redial"], ["Proxy Servers", "P", "proxy"], ["OK", "Enter", null]],
    )
    if (again === "redial") return dial(entry)
    if (again === "proxy") return proxySettings()
    return
  }

  // CONNECT!
  link = opened
  if (link instanceof LocalLink) await link.connect()
  online = true
  connectedAt = Date.now()
  localEcho = false
  local(`\x1b[1;32m${connectString()}\x1b[0m\r\n\r\n`)
  held = false
  if (link.closed) lost()
  unlock("connect")
  if (entry.host === SECRET.host) unlock("elite")
  else if (entry.kind === "wopr") unlock("wopr")
  else if (entry.kind === "demo") unlock("dolphin")
  else {
    unlock("realbbs")
    achieve("collect", "procomm.boards", `${entry.host}:${entry.port || 23}`.toLowerCase())
  }
  if (settings.baud === 300) unlock("baud300")
  entry.calls = (entry.calls ?? 0) + 1
  entry.last = new Date().toLocaleDateString(undefined, { month: "2-digit", day: "2-digit", year: "2-digit" })
  if (directory.includes(entry)) saveDirectory()
  status()
  screenEl.focus()
}

function lost() {
  if (!online) return
  settings.billMinutes += (Date.now() - connectedAt) / 60000
  saveSettings()
  achieve("progress", "procomm.minutes", Math.floor(settings.billMinutes))
  online = false
  link = null
  current = null
  localEcho = false
  local("\r\n\x1b[0m\x1b[1;31mNO CARRIER\x1b[0m\r\n")
  status()
}

async function hangup(quiet = false) {
  if (dialing) {
    dialing.cancelled = true
    dialing.audio?.pause()
    return
  }
  if (!online) {
    if (!quiet) local("\x1b[1;33mATH0\r\nOK\x1b[0m\r\n")
    return
  }
  local("\x1b[0m\r\n\x1b[1;33m+++")
  await sleep(quiet ? 100 : 900)
  local("\r\nOK\r\nATH0\r\n\x1b[0m")
  link?.close()
  await sleep(100)
  lost()
}

/* ---------------- an offline Hayes modem ---------------- */

function modemKey(e) {
  if (e.key === "Enter") {
    local("\r\n")
    const line = modemLine.trim()
    modemLine = ""
    if (!line) return
    const cmd = line.toUpperCase()
    if (!cmd.startsWith("AT")) return local("\x1b[1;31mERROR\x1b[0m  (the modem only speaks AT. Try ATDT vert.synchro.net, or Alt-D)\r\n")
    const dialTo = line.match(/^at\s*d[tp]?\s*(.+)$/i)
    if (dialTo) {
      const a = parseAddress(dialTo[1].trim())
      if (a) return dialAddress(a.host, a.port)
      return local("\x1b[1;31mNO DIALTONE\x1b[0m\r\n")
    }
    if (/^ATI\d?$/.test(cmd)) unlock("ati")
    if (/^ATI\d?$/.test(cmd)) return local("ProComm Minus Virtual Modem 56K\r\nHayes compatible-ish. Certified safe by Dr. Marburg.\r\nOK\r\n")
    if (/^AT\s*H/.test(cmd)) return local("OK\r\n")
    if (/^ATM0/.test(cmd)) {
      settings.sound = false
      saveSettings()
      return local("OK  (speaker off. The neighbors thank you.)\r\n")
    }
    if (/^ATM[12]/.test(cmd)) {
      settings.sound = true
      saveSettings()
      return local("OK  (speaker on)\r\n")
    }
    if (/^AT&F|^ATZ|^AT$|^ATL\d|^ATE\d|^ATQ\d|^ATV\d|^ATS\d/.test(cmd)) return local("OK\r\n")
    return local("\x1b[1;31mERROR\x1b[0m\r\n")
  }
  if (e.key === "Backspace") {
    if (modemLine) {
      modemLine = modemLine.slice(0, -1)
      local("\b \b")
    }
    return
  }
  if (e.key.length === 1 && modemLine.length < 70) {
    modemLine += e.key
    local(e.key)
  }
}

/* ---------------- keyboard ---------------- */

const KEYS = {
  Backspace: "\b", Tab: "\t", Escape: "\x1b", Delete: "\x7f", Insert: "\x1b[@",
  ArrowUp: "\x1b[A", ArrowDown: "\x1b[B", ArrowRight: "\x1b[C", ArrowLeft: "\x1b[D",
  Home: "\x1b[H", End: "\x1b[K", PageUp: "\x1b[V", PageDown: "\x1b[U",
  F1: "\x1bOP", F2: "\x1bOQ", F3: "\x1bOR", F4: "\x1bOS", F5: "\x1bOt", F6: "\x1b[17~",
  F7: "\x1b[18~", F8: "\x1b[19~", F9: "\x1b[20~", F10: "\x1b[21~", F11: "\x1b[23~", F12: "\x1b[24~",
}

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
let konamiAt = 0

function konami() {
  unlock("konami")
  try {
    new Audio(KONAMI_SOUND).play().catch(() => {})
  } catch {}
  settings.elite = true
  saveSettings()
  if (!directory.some((e) => e.host === SECRET.host)) {
    directory.push({ ...SECRET })
    saveDirectory()
  }
  status()
  const dir = topOverlay()?.box.classList.contains("dir")
  if (dir) {
    topOverlay().close()
    sel = directory.findIndex((e) => e.host === SECRET.host)
    showDirectory()
  }
  message(
    "31337 MODE",
    `<p class="hi">You are now ELITE.</p><p>Unlocked: a secret board in the dialing directory, and the
T3 line (Modem → Baud Rate → 31,337,000).</p><p class="red">Greetz to all the dolphins.</p>`,
  )
}

document.addEventListener("keydown", (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
  konamiAt = key === KONAMI[konamiAt] ? konamiAt + 1 : key === KONAMI[0] ? 1 : 0
  if (konamiAt === KONAMI.length) {
    konamiAt = 0
    if (!online) {
      e.preventDefault()
      return konami()
    }
    setTimeout(konami, 300) // online: the BBS still gets the keys
  }

  // Procomm's Alt keys
  if (e.altKey && !e.ctrlKey) {
    const k = e.key.toLowerCase()
    const action = { d: showDirectory, h: () => hangup(), z: help, m: manualDial, p: proxySettings }[k]
    if (action) {
      e.preventDefault()
      return action()
    }
  }

  const o = topOverlay()
  if (o) {
    if (o.onKey?.(e) !== false) e.preventDefault()
    return
  }

  // scrollback
  if (e.shiftKey && (e.key === "PageUp" || e.key === "PageDown")) {
    e.preventDefault()
    return term.scrollView(e.key === "PageUp" ? term.rows - 1 : -(term.rows - 1))
  }

  if (!online) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    return modemKey(e)
  }

  let text = null
  if (e.ctrlKey && !e.altKey && !e.metaKey && /^[a-z]$/i.test(e.key)) {
    if (e.key.toLowerCase() === "v") return // paste
    text = String.fromCharCode(e.key.toUpperCase().charCodeAt(0) - 64)
  } else if (e.key === "Enter") text = settings.enter === "cr" ? "\r" : "\r\n"
  else if (KEYS[e.key] && !e.ctrlKey && !e.metaKey) text = KEYS[e.key]
  else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) text = e.key
  if (text === null) return
  e.preventDefault()
  term.scrollView(-Infinity)
  if (link) {
    link.send(encode(text))
    if (localEcho && text.length === 1 && text >= " ") term.write(text)
  }
})

document.addEventListener("paste", (e) => {
  const text = e.clipboardData?.getData("text")
  if (!text || topOverlay()) return
  e.preventDefault()
  if (online) sendText(text.replace(/\r?\n/g, "\r"))
})

screenEl.addEventListener("wheel", (e) => {
  if (topOverlay()) return
  e.preventDefault()
  term.scrollView(e.deltaY < 0 ? 3 : -3)
}, { passive: false })

screenEl.addEventListener("mousedown", (e) => {
  if (!e.target.closest(".overlay")) {
    e.preventDefault()
    screenEl.focus()
  }
})

/* ---------------- parody features ---------------- */

async function pickUpPhone() {
  if (!online) return message("MOM", `<p class="white">"Who are you calling at this hour?"</p><p>You're not online, so nothing happens. This time.</p>`)
  unlock("mom")
  term.writeBytes(Uint8Array.from("ÿ~{}#$%^\x07&*`|\\¿¡±¬", (c) => c.charCodeAt(0) & 255))
  local("\r\n\x1b[1;37m\"Hello? HELLO? Is someone on the line? I need to call Grandma!\"\x1b[0m")
  await sleep(1400)
  link?.close()
  lost()
}

async function callWaiting() {
  beep(440, 200)
  beep(440, 200, 400)
  if (!online) return message("CALL WAITING", "<p>Beep beep! Someone's trying to call you.</p><p>Good thing you're not online.</p>")
  term.writeBytes(Uint8Array.from("#~ÿ", (c) => c.charCodeAt(0) & 255))
  await sleep(600)
  if (Math.random() < 0.5) {
    link?.close()
    lost()
    unlock("callwaiting")
    message("CALL WAITING", "<p>The call-waiting beep knocked you offline.</p><p>Next time, dial <span class=\"hi\">*70</span> first.</p>")
  } else local("\x1b[1;33m [call waiting: you survived] \x1b[0m")
}

async function pingOfDeath() {
  if (!online) return local("\x1b[1;33m+++ATH0\r\nOK\x1b[0m\r\n")
  local("\x1b[1;33m+++ATH0\x1b[0m")
  unlock("ath0")
  await sleep(700)
  link?.close()
  lost()
  message("+++ATH0", "<p>The classic. Your own modem heard that and hung up.</p><p>Back in the day, people sent this to other people. Rude.</p>")
}

function isdn() {
  unlock("isdn")
  return message(
    "UPGRADE TO ISDN",
    `<p><span class="hi">ISDN:</span> It Still Does Nothing.</p>
<p>128 kbps! Two channels! Only $93/month, plus $0.04 a minute,
plus installation ($300), plus the NT-1 box ($250).</p>
<p>The installer will arrive between 8am and 6pm,
sometime in 1997.</p>`,
    [["Maybe later", "Enter", null]],
  )
}

function phoneBill() {
  const minutes = settings.billMinutes + (online ? (Date.now() - connectedAt) / 60000 : 0)
  const rate = 0.25
  const total = minutes * rate + 19.95
  if (minutes > 60) unlock("dad")
  return message(
    "PHONE BILL",
    `<p>Monthly service ................... <span class="white">$19.95</span></p>
<p>Long distance (BBS calls)
  ${minutes.toFixed(1).padStart(7)} min × $0.25 .......... <span class="white">$${(minutes * rate).toFixed(2)}</span></p>
<p>Total due ......................... <span class="hi">$${total.toFixed(2)}</span></p>
<p class="red">${minutes > 60 ? "Your dad has seen this bill. Your dad wants to talk." : "Your dad hasn't seen this bill yet. Keep it that way."}</p>`,
  )
}

const TRANSFER_FAILS = [
  "Transfer aborted: somebody picked up the phone.",
  "Transfer aborted: CRC error. The file was certified safe anyway.",
  "Transfer aborted: the BBS sends files through its web site now. It's 2026.",
  "Transfer aborted: disk full. (Your disk is a 1.44 MB floppy.)",
  "Transfer aborted: the cat walked on the keyboard.",
]

async function transfer(direction = "download", protocol = "Zmodem") {
  if (!online) return message(`${protocol.toUpperCase()} ${direction.toUpperCase()}`, `<p>You're not connected.</p><p>Even ${esc(protocol)} needs a connection.</p>`)
  const name = direction === "upload" ? pick(["DOOM1_9.ZIP", "MYSONG.MOD", "HOMEWORK.DOC"]) : pick(["NETSCAPE.ZIP", "LORD402.ZIP", "DOLPHIN.GIF", "WIN93.EXE"])
  const cps = settings.baud ? Math.round((settings.baud / 10) * 0.97) : 999999
  const o = overlay("", { onKey: (e) => (e.key === "Escape" && (o.cancel = true), true) })
  let pct = 0
  const failAt = 35 + Math.random() * 55
  const special = protocol === "Kermit" ? "kermit" : protocol.startsWith("Carrier") ? "pigeon" : null
  while (pct < 100 && !o.cancel) {
    o.box.innerHTML = `<h1>${esc(protocol.toUpperCase())} ${direction.toUpperCase()}</h1>
      <p>File   : <span class="white">${name}</span></p>
      <p>Speed  : <span class="white">${special === "pigeon" ? "1 pigeon/hour" : cps.toLocaleString("en-US") + " CPS"}</span></p>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <p>${special === "kermit" && pct > 30 ? "Kermit says: \"It's not easy being green.\"" : `${Math.floor(pct)}% done`}</p>
      <div class="keys">[<b>Esc</b>] Abort</div>`
    await sleep(120)
    pct += protocol === "Xmodem" ? 1.5 : 4
    if (pct > failAt && direction === "download") break
  }
  o.close()
  if (o.cancel) return message("TRANSFER", "<p>Transfer aborted by the user. The user is always right.</p>")
  if (special === "pigeon") unlock("pigeon")
  else if (direction === "upload") unlock("upload")
  const why =
    special === "pigeon"
      ? "Transfer failed: RFC 1149 packet loss (1 pigeon, 1 hawk)."
      : direction === "upload"
        ? "Upload complete! The SysOp thanks you for copy #48 of that file."
        : pick(TRANSFER_FAILS)
  message("TRANSFER", `<p>${esc(why)}</p>`)
}

function help() {
  return message(
    "PROCOMM MINUS HELP",
    `<p><span class="hi">Alt-D</span>  Dialing directory      <span class="hi">Alt-H</span>  Hang up
<span class="hi">Alt-M</span>  Manual dial            <span class="hi">Alt-P</span>  Proxy servers
<span class="hi">Alt-Z</span>  This help              <span class="hi">Shift-PgUp/PgDn</span>  Scrollback

Offline, the screen talks to the modem: type <span class="white">ATDT vert.synchro.net</span>
and press Enter to dial. <span class="white">ATI</span> asks the modem about itself.

Everything else you type goes to the BBS.</p>`,
  )
}

function whatIsBBS() {
  return message(
    "WHAT IS A BBS?",
    `<p>A Bulletin Board System: one computer, one (or two) phone lines,
and a SysOp who ran it from a bedroom. You dialed in with a modem,
read messages, played door games, downloaded files at 2,400 baud,
and hung up so your mom could use the phone.</p>
<p>Hundreds still run today, reachable over telnet.
Most are happy to see a new caller.</p>`,
  )
}

async function proxySettings() {
  const v = await form(
    "PROXY SERVERS",
    [["proxies", "Proxies", settings.proxies.join("\n"), "textarea"]],
    "One per line, tried in order. {host} and {port} are filled in. The default ones are fTelnet's free public proxies. To run your own, see proxy/README.md (e.g. wss://your.server:8443/{host}/{port}). Leave empty to restore the defaults.",
  )
  if (!v) return
  const list = v.proxies.split(/\s*\n\s*/).map((s) => s.trim()).filter(Boolean)
  settings.proxies = list.length ? list : DEFAULT_PROXIES
  saveSettings()
}

/* ---------------- API for the Windows 93.11 menubar ---------------- */

window.procomm = {
  directory: showDirectory,
  manualDial,
  dialAddress,
  hangup: () => hangup(),
  help,
  whatIsBBS,
  proxySettings,
  pickUpPhone,
  callWaiting,
  pingOfDeath,
  isdn,
  phoneBill,
  transfer,
  online: () => online,
  get: (k) => settings[k],
  set(k, v) {
    if (k === "baud" && v === 31337000) unlock("t3")
    if (k === "baud" && v === 0) unlock("unlimited")
    settings[k] = v
    saveSettings()
    applySettings()
  },
  copyScreen: () => navigator.clipboard?.writeText(term.screenText()),
  async pasteClipboard() {
    const text = await navigator.clipboard?.readText?.().catch(() => "")
    if (text) sendText(text.replace(/\r?\n/g, "\r"))
  },
  screenBytes: () => Uint8Array.from(encode(term.screenANSI())),
  screenName: () => (current?.name ?? "screen").replace(/[^\w-]+/g, "_").slice(0, 40),
  resetDirectory() {
    directory = DIRECTORY.map((e) => ({ ...e }))
    saveDirectory()
  },
  onStatus: null,
  _term: term,
}

/* ---------------- start ---------------- */

applySettings()
local("\x1b[0m\x1b[2J\x1b[H")
local(`\x1b[1;36mProComm Minus\x1b[0;36m v2.4.93  \x1b[0;37m(C) 1993 Datastorm-ish Technologies\r\n`)
local(`\x1b[0;37mVirtual modem ready. \x1b[1;33mAlt-D\x1b[0;37m for the dialing directory, \x1b[1;33mAlt-Z\x1b[0;37m for help.\r\n\r\n\x1b[1;33mOK\x1b[0m\r\n`)
screenEl.focus()

// started as "telnet host [port]" or "procomm telnet://host:port"
const params = new URLSearchParams(location.search)
const startAt = params.get("dial")
if (startAt) {
  const a = parseAddress(startAt)
  if (a) dialAddress(a.host, Number(params.get("port")) || a.port)
} else {
  // open the dialing directory, unless we were started with an address to call
  setTimeout(() => {
    if (!dialing && !online && !overlays.length && !window.APP_INIT?.options?._?.length) showDirectory()
  }, 400)
}
window.dispatchEvent(new Event("procomm-ready"))
