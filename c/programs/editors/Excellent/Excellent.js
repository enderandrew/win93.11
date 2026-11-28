import { alert as uiAlert } from "../../../../42/ui/layout/dialog.js"
import { parseXLSX, writeXLSX } from "./lib/xlsx.js"
import { parseXLS } from "./lib/xls.js"
import { parseODS, writeODS } from "./lib/ods.js"
import { parseCSV, writeCSV } from "./lib/csv.js"
import { formatValue, isDateFmt, dateToSerial, serialToDate } from "./lib/numfmt.js"
import { key, rowOf, colOf, colName, addr, parseAddr, parseRange, newSheet, setCell, MAX_COLS } from "./lib/model.js"
import {
  pick, fakeFormula, FUNCTION_LIST, GUT, BUSY_HEADERS, BUSY_ROWS, MEMOS, SATURDAY, PRINT_ERRORS, STAPLER_TRIGGERS,
  STAPLER_TIPS, CHARTS, chartSVG, AUTOFORMATS, NUMBER_FORMATS,
} from "./lib/parody.js"
import { achievements } from "../../../../42/api/os/achievements.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achieve = (id) => achievements.unlock(id).catch(() => {})
const collect = (track, key) => achievements.collect(track, key).catch(() => {})

/* ------------------------------------------------------------------ */

const HEADER_W = 40
const HEADER_H = 20
const MAX_ROWS = 1048576
const FONT = "Arial"
const FONT_PT = 9 // a little smaller than Excel's 10pt Arial, so default-width columns fit their numbers
const COLORS = [
  ["Black", "000000"], ["Maroon", "800000"], ["Green", "008000"], ["Olive", "808000"], ["Navy", "000080"], ["Purple", "800080"],
  ["Teal", "008080"], ["Gray", "808080"], ["Silver", "C0C0C0"], ["Red", "FF0000"], ["Lime", "00FF00"], ["Yellow", "FFFF00"],
  ["Blue", "0000FF"], ["Fuchsia", "FF00FF"], ["Aqua", "00FFFF"], ["White", "FFFFFF"], ["Light Yellow", "FFFFCC"],
  ["Light Green", "CCFFCC"], ["Light Blue", "CCECFF"], ["Rose", "FFCCCC"],
]

const ICONS = {
  new: `<path d="M3 1h7l3 3v11H3z" fill="#fff" stroke="#000"/><path d="M5 6h6M5 8h6M5 10h6M5 12h6M8 5v8" stroke="#888" stroke-width=".7"/>`,
  open: `<path d="M1 4h5l1 1h7v9H1z" fill="#ffd94a" stroke="#000"/><path d="M1 14l3-6h12l-2 6z" fill="#ffeb8a" stroke="#000"/>`,
  save: `<path d="M1 1h12l2 2v12H1z" fill="#2340a0" stroke="#000"/><rect x="4" y="1" width="8" height="5" fill="#ccc"/><rect x="3" y="9" width="10" height="6" fill="#fff"/>`,
  print: `<rect x="4" y="1" width="8" height="5" fill="#fff" stroke="#000"/><rect x="1" y="6" width="14" height="6" fill="#c0c0c0" stroke="#000"/><rect x="4" y="10" width="8" height="5" fill="#fff" stroke="#000"/>`,
  cut: `<circle cx="4" cy="12" r="2.5" fill="none" stroke="#000" stroke-width="1.4"/><circle cx="12" cy="12" r="2.5" fill="none" stroke="#000" stroke-width="1.4"/><path d="M5.5 10L11 1M10.5 10L5 1" stroke="#000" stroke-width="1.3"/>`,
  copy: `<path d="M1 1h6l2 2v8H1z" fill="#fff" stroke="#000"/><path d="M7 5h6l2 2v8H7z" fill="#fff" stroke="#000"/>`,
  paste: `<rect x="2" y="2" width="10" height="13" fill="#b07a3a" stroke="#000"/><rect x="5" y="1" width="4" height="3" fill="#ccc" stroke="#000"/><path d="M7 7h8v8H7z" fill="#fff" stroke="#000"/>`,
  undo: `<path d="M4 6h6a4 4 0 0 1 0 8H6" fill="none" stroke="#000" stroke-width="2"/><path d="M1 6l4-4v8z" fill="#000"/>`,
  sum: `<path d="M13 3V1H3l5 7-5 7h10v-2" fill="none" stroke="#000" stroke-width="1.6"/>`,
  sortAsc: `<text x="0" y="7" font-size="7" font-family="Arial" font-weight="bold">A</text><text x="0" y="15" font-size="7" font-family="Arial" font-weight="bold">Z</text><path d="M12 2v12M9 11l3 3 3-3" stroke="#00c" fill="none" stroke-width="1.5"/>`,
  sortDesc: `<text x="0" y="7" font-size="7" font-family="Arial" font-weight="bold">Z</text><text x="0" y="15" font-size="7" font-family="Arial" font-weight="bold">A</text><path d="M12 2v12M9 11l3 3 3-3" stroke="#00c" fill="none" stroke-width="1.5"/>`,
  chart: `<rect x="1" y="1" width="14" height="14" fill="#fff" stroke="#000"/><rect x="3" y="9" width="3" height="5" fill="#00f"/><rect x="7" y="5" width="3" height="9" fill="#f00"/><rect x="11" y="7" width="3" height="7" fill="#ff0" stroke="#000" stroke-width=".5"/>`,
  left: `<path d="M1 2h14M1 5h9M1 8h14M1 11h9M1 14h14" stroke="#000"/>`,
  center: `<path d="M1 2h14M4 5h8M1 8h14M4 11h8M1 14h14" stroke="#000"/>`,
  right: `<path d="M1 2h14M6 5h9M1 8h14M6 11h9M1 14h14" stroke="#000"/>`,
  merge: `<rect x="1" y="3" width="14" height="10" fill="#fff" stroke="#000"/><path d="M3 8h10M3 8l2-2M3 8l2 2M13 8l-2-2M13 8l-2 2" stroke="#00c" fill="none"/>`,
  currency: `<text x="3" y="13" font-size="13" font-family="Arial" font-weight="bold" fill="#060">$</text>`,
  percent: `<text x="1" y="13" font-size="13" font-family="Arial" font-weight="bold">%</text>`,
  comma: `<text x="5" y="12" font-size="16" font-family="Arial" font-weight="bold">,</text>`,
  incDec: `<text x="0" y="7" font-size="6" font-family="Arial">←.0</text><text x="0" y="15" font-size="6" font-family="Arial">.00</text>`,
  decDec: `<text x="0" y="7" font-size="6" font-family="Arial">.00</text><text x="0" y="15" font-size="6" font-family="Arial">→.0</text>`,
  fill: `<path d="M7 1l6 6-5 5-6-6z" fill="#fff" stroke="#000"/><path d="M13 8c1 2 2 3 1 4s-2 0-1-4z" fill="#000"/><rect x="1" y="12.5" width="14" height="3" fill="#FILL" stroke="#000" stroke-width=".5"/>`,
  fontColor: `<path d="M3 11L7 1h2l4 10h-2l-1-3H6l-1 3zM6.7 6.3h2.6L8 2.8z" fill="#000"/><rect x="1" y="12.5" width="14" height="3" fill="#FONT" stroke="#000" stroke-width=".5"/>`,
}
const iconURL = (name, swap = {}) => {
  let body = ICONS[name]
  for (const [k, v] of Object.entries(swap)) body = body.replaceAll(k, v)
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">${body}</svg>`)}")`
}

const STAPLER_SVG = `<svg viewBox="0 0 72 60" aria-label="Stapleton the Stapler">
  <path d="M6 50 h60 v6 h-60z" fill="#333"/>
  <path d="M8 46 q2 -6 10 -6 h44 q4 0 4 4 v4 h-58z" fill="#7a0d0d"/>
  <path class="top" d="M6 40 q0 -14 16 -16 l40 -4 q6 0 6 6 v6 q0 4 -4 4 h-54z" fill="#d11" stroke="#000" stroke-width="2"/>
  <ellipse cx="34" cy="30" rx="6" ry="7" fill="#fff" stroke="#000" stroke-width="1.5"/><ellipse cx="48" cy="29" rx="6" ry="7" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle class="pupil" cx="35" cy="31" r="2.5"/><circle class="pupil" cx="49" cy="30" r="2.5"/>
  <path d="M27 21 l9 3 M55 20 l-8 3" stroke="#000" stroke-width="2"/>
</svg>`

const CSS = `
.xl93 { display:flex; flex-direction:column; block-size:100%; min-block-size:0; background:#c0c0c0; font: 12px Tahoma, Arial, sans-serif; color:#000; position:relative; }
.xl93 * { box-sizing:border-box; }
.xl93 .xl-bar { display:flex; align-items:center; gap:2px; padding:2px 3px; min-block-size:28px; border-bottom:1px solid #808080; box-shadow: inset 0 1px #fff; flex:0 0 auto; flex-wrap:wrap; overflow:visible; }
.xl93 [hidden] { display:none !important; }
.xl93 .xl-btn { display:inline-grid; place-items:center; flex:0 0 auto; inline-size:23px; block-size:22px; margin:0; padding:0; line-height:1; border:1px solid transparent; background: transparent no-repeat center / 16px 16px; color:#000; cursor:default; user-select:none; font: bold 14px/1 "Times New Roman", serif; }
.xl93 .xl-btn:hover { border-color:#fff #808080 #808080 #fff; }
.xl93 .xl-btn:active, .xl93 .xl-btn.on { border-color:#808080 #fff #fff #808080; background-color:#e0e0e0; }
.xl93 .xl-btn.i { font-style:italic; font-weight:normal; }
.xl93 .xl-btn.u { text-decoration:underline; font-weight:normal; }
.xl93 .xl-sep { inline-size:2px; block-size:20px; margin:0 3px; border-left:1px solid #808080; border-right:1px solid #fff; flex:0 0 auto; }
.xl93 .xl-fbar { display:flex; align-items:center; gap:4px; padding:2px 3px; flex:0 0 auto; border-bottom:1px solid #808080; }
.xl93 .xl-fbar input { block-size:20px; font: 12px Arial, sans-serif; border:2px inset #fff; border-color:#808080 #fff #fff #808080; padding:0 3px; margin:0; background:#fff; min-inline-size:0; }
.xl93 .xl-name { inline-size:76px !important; flex:0 0 auto; }
.xl93 .xl-formula { flex:1 1 auto; inline-size:auto !important; }
.xl93 .xl-fx { font: italic bold 13px "Times New Roman", serif; padding:0 4px; color:#000080; cursor:default; user-select:none; flex:0 0 auto; }
.xl93 .xl-grid { flex:1 1 0; min-block-size:0; display:grid; grid-template-columns: ${HEADER_W}px 1fr; grid-template-rows: ${HEADER_H}px 1fr; background:#fff; border:2px inset #fff; border-color:#808080 #fff #fff #808080; position:relative; }
.xl93 .xl-corner { background:#c0c0c0; border-right:1px solid #808080; border-bottom:1px solid #808080; cursor:default; }
.xl93 .xl-colhead, .xl93 .xl-rowhead { position:relative; overflow:hidden; background:#c0c0c0; user-select:none; }
.xl93 .xl-colhead { border-bottom:1px solid #808080; }
.xl93 .xl-rowhead { border-right:1px solid #808080; }
.xl93 .xl-colhead > div, .xl93 .xl-rowhead > div { position:absolute; inset:0 auto auto 0; }
.xl93 .xl-h { position:absolute; display:grid; place-items:center; font: 11px Arial, sans-serif; border-right:1px solid #808080; border-bottom:1px solid #808080; box-shadow: inset 1px 1px #fff; overflow:hidden; white-space:nowrap; cursor:default; }
.xl93 .xl-h.sel { background:#a0a0a0; font-weight:bold; }
.xl93 .xl-colhead .xl-grip { position:absolute; top:0; inline-size:6px; block-size:100%; cursor:col-resize; transform:translateX(-3px); z-index:2; }
.xl93 .xl-body { position:relative; overflow:auto; outline:none; }
.xl93 .xl-sizer { position:relative; }
.xl93 .xl-layer { position:absolute; inset:0; }
.xl93 .xl-gl { position:absolute; background:#d0d0d0; }
.xl93.no-grid .xl-gl { display:none; }
.xl93 .xl-c { position:absolute; overflow:hidden; white-space:pre; font-family:${FONT}, sans-serif; display:flex; align-items:flex-end; padding:0 2px 1px; line-height:1.15; }
.xl93 .xl-c.wrap { white-space:pre-wrap; overflow-wrap:anywhere; }
.xl93 .xl-c.top { align-items:flex-start; }
.xl93 .xl-c.middle { align-items:center; }
.xl93 .xl-c > span { flex:1 1 auto; min-inline-size:0; }
.xl93 .xl-c.spill { overflow:visible; z-index:1; }
.xl93 .xl-c.spill > span { flex:0 0 auto; background:var(--cell-bg, #fff); overflow:hidden; }
.xl93 .xl-c.merged { z-index:1; background:#fff; border-right:1px solid #d0d0d0; border-bottom:1px solid #d0d0d0; }
.xl93.no-grid .xl-c.merged { border-color:transparent; }
.xl93 .xl-selrect { position:absolute; border:2px solid #000; pointer-events:none; z-index:3; background: rgb(0 0 128 / 0.12); }
.xl93 .xl-active { position:absolute; border:2px solid #000; pointer-events:none; z-index:4; }
.xl93 .xl-active::after { content:""; position:absolute; right:-4px; bottom:-4px; inline-size:5px; block-size:5px; background:#000; border:1px solid #fff; }
.xl93 .xl-edit { position:absolute; z-index:6; font-family:${FONT}, sans-serif; border:2px solid #000; padding:0 2px; margin:0; outline:none; background:#fff; min-inline-size:40px; block-size:auto; }
.xl93 .xl-chart { position:absolute; z-index:5; background:#fff; border:1px solid #000; box-shadow: 3px 3px 0 rgb(0 0 0 / .35); cursor:move; }
.xl93 .xl-chart img { display:block; inline-size:300px; block-size:200px; pointer-events:none; }
.xl93 .xl-chart .x { position:absolute; top:2px; right:2px; inline-size:16px; block-size:14px; background:#c0c0c0; border:1px outset #fff; font: bold 10px/12px Arial; text-align:center; cursor:default; }
.xl93 .xl-note { position:absolute; inset:20px; display:grid; place-items:center; font: italic 13px Georgia, serif; color:#555; text-align:center; pointer-events:none; }
.xl93 .xl-tabs { display:flex; align-items:flex-start; flex:0 0 auto; block-size:22px; background:#c0c0c0; overflow:hidden; padding-left:4px; gap:0; }
.xl93 .xl-tab { padding:2px 12px 3px; margin-right:-4px; background:#c0c0c0; border:1px solid #808080; border-top:0; clip-path: polygon(0 0, 100% 0, calc(100% - 8px) 100%, 8px 100%); cursor:default; white-space:nowrap; font: 11px Arial, sans-serif; position:relative; }
.xl93 .xl-tab.on { background:#fff; font-weight:bold; z-index:1; }
.xl93 .xl-tab.add { color:#000080; font-weight:bold; }
.xl93 .xl-tab input { font: 11px Arial; inline-size:90px; block-size:15px; padding:0 2px; margin:0; border:1px solid #000; }
.xl93 .xl-status { flex:0 0 auto; display:flex; gap:2px; padding:2px; font-size:11px; }
.xl93 .xl-status > div { border:1px solid; border-color:#808080 #fff #fff #808080; padding:1px 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.xl93 .xl-status .xl-msg { flex:1 1 auto; }
.xl93 .xl-pop { position:absolute; z-index:20; background:#c0c0c0; border:2px outset #fff; box-shadow: 2px 2px 0 #000; display:grid; grid-template-columns: repeat(5, 18px); gap:3px; padding:4px; }
.xl93 .xl-pop span { inline-size:18px; block-size:18px; border:1px solid #000; cursor:default; }
.xl93 .xl-findbar { display:flex; gap:4px; align-items:center; padding:3px 4px; border-bottom:1px solid #808080; flex:0 0 auto; }
.xl93 .xl-findbar input[type=text] { inline-size:140px; block-size:20px; }
.xl93 .xl-findbar button { padding:0 8px !important; min-block-size:0 !important; block-size:21px !important; min-inline-size:0 !important; display:inline-block !important; font:12px Tahoma, Arial, sans-serif !important; }
.xl93 .xl-modal { position:absolute; inset:0; z-index:30; display:grid; place-items:center; background: rgb(0 0 0 / 0.15); }
.xl93 .xl-dialog { background:#c0c0c0; border:2px outset #fff; box-shadow: 2px 2px 0 #000; min-inline-size:260px; max-inline-size:92%; max-block-size:92%; display:flex; flex-direction:column; }
.xl93 .xl-dialog header { background: linear-gradient(90deg, #000080, #1084d0); color:#fff; font-weight:bold; padding:3px 6px; display:flex; justify-content:space-between; align-items:center; gap:8px; }
.xl93 .xl-dialog header span.x { inline-size:16px; block-size:14px; background:#c0c0c0; color:#000; border:1px outset #fff; font: bold 10px/12px Arial; text-align:center; cursor:default; }
.xl93 .xl-dialog .xl-dbody { padding:8px; overflow:auto; display:flex; flex-direction:column; gap:6px; }
.xl93 .xl-dialog footer { display:flex; gap:6px; justify-content:flex-end; padding:0 8px 8px; }
.xl93 .xl-dialog footer button { min-inline-size:72px; }
.xl93 .xl-list { background:#fff; border:2px inset #fff; border-color:#808080 #fff #fff #808080; min-block-size:120px; max-block-size:240px; overflow:auto; outline:none; }
.xl93 .xl-list div { padding:1px 4px; cursor:default; white-space:nowrap; }
.xl93 .xl-list div.sel { background:#000080; color:#fff; }
.xl93 .xl-buddy { position:absolute; right:24px; bottom:46px; z-index:15; display:flex; align-items:flex-end; gap:4px; pointer-events:none; }
.xl93 .xl-buddy > * { pointer-events:auto; }
.xl93 .xl-buddy .bubble { position:relative; inline-size:220px; background:#ffffc8; border:1px solid #000; border-radius:8px; padding:8px; font-size:11px; white-space:pre-wrap; box-shadow: 2px 2px 0 rgb(0 0 0 / .4); animation: xl-pop .25s ease-out; }
.xl93 .xl-buddy .bubble::after { content:""; position:absolute; right:-9px; bottom:16px; border:8px solid transparent; border-left-color:#000; border-right:0; }
.xl93 .xl-buddy .bubble button { display:block !important; inline-size:100% !important; margin:4px 0 0 !important; padding:2px 6px !important; min-block-size:0 !important; min-inline-size:0 !important; block-size:auto !important; text-align:left !important; font:11px Tahoma, Arial, sans-serif !important; }
.xl93 .xl-buddy svg { inline-size:72px; block-size:60px; cursor:pointer; filter: drop-shadow(2px 3px 0 rgb(0 0 0 / .35)); }
.xl93 .xl-buddy svg .top { transform-origin: 62px 32px; animation: xl-chomp 3.2s ease-in-out infinite; }
@keyframes xl-chomp { 0%, 80%, 100% { transform:none } 86% { transform: rotate(6deg) } 90% { transform:none } }
@keyframes xl-pop { from { transform: scale(.6); opacity:0 } }
`

/* Read a file's bytes, however this version of the file agent provides them */
async function readBinary(fileAgent) {
  for (const m of ["getArrayBuffer", "arrayBuffer"]) if (typeof fileAgent[m] === "function") return fileAgent[m]()
  for (const m of ["getBlob", "blob", "getFile"]) if (typeof fileAgent[m] === "function") return (await fileAgent[m]()).arrayBuffer()
  if (typeof fileAgent.getText === "function") return new TextEncoder().encode(await fileAgent.getText()).buffer
  throw new Error("Don't know how to read this file.")
}

const extOf = (path) => (/\.([a-z0-9]+)$/i.exec(String(path ?? ""))?.[1] ?? "").toLowerCase()

/** Work out what a file is from its first bytes and read it */
export async function openWorkbook(buffer, path = "") {
  const bytes = new Uint8Array(buffer)
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const head = new TextDecoder("latin1").decode(bytes.subarray(0, 120))
    if (head.includes("mimetypeapplication/vnd.oasis.opendocument.spreadsheet")) return { wb: await parseODS(buffer), format: "ods" }
    try {
      return { wb: await parseXLSX(buffer), format: "xlsx" }
    } catch (err) {
      if (/word\/|document\.xml|no xl\/workbook/.test(err.message)) {
        try {
          return { wb: await parseODS(buffer), format: "ods" }
        } catch {}
      }
      throw err
    }
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) return { wb: parseXLS(buffer), format: "xls" }
  let text
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    text = new TextDecoder("windows-1252").decode(bytes)
  }
  const name = String(path).split("/").pop().replace(/\.[^.]+$/, "") || "Sheet1"
  return { wb: parseCSV(text, name.slice(0, 31)), format: "csv" }
}

/* ------------------------------------------------------------------ */

/**
 * @param {import("42/api/os/App.js").App} app
 */
export async function renderApp(app) {
  const state = await app.initState({
    formulaBar: true,
    statusBar: true,
    gridlines: true,
    zoom: 100,
    stapler: true,
    greeted: false,
    fill: "FFFF00",
    fontColor: "FF0000",
  })

  let wb = { sheets: [newSheet("Sheet1"), newSheet("Sheet2"), newSheet("Sheet3")], date1904: false }
  let active = 0
  let sel = { r1: 0, c1: 0, r2: 0, c2: 0, ar: 0, ac: 0 }
  let undoStack = []
  let redoStack = []
  const charts = new Map() // sheet → [{kind, x, y}]

  let root
  let body
  let sizer
  let layer
  let colHeadInner
  let rowHeadInner
  let nameBox
  let formulaInput
  let tabsEl
  let statusMsg
  let statusSel
  let buddyEl
  let findBar
  let editor = null
  let noteEl
  const toolButtons = {}

  const sheet = () => wb.sheets[active]
  const z = () => state.zoom / 100

  /* ---------------- dialogs ---------------- */

  const alertModal = async (message, options = {}) => {
    const fn = uiAlert || window.sys42?.alert
    if (fn) {
      await fn(
        { tag: "div", style: "white-space: pre-wrap; line-height: 1.4", content: message },
        { label: options.label ?? "Excellent 93", icon: options.icon ?? "info", opener: body, signal: app.signal, width: options.width ?? 360 },
      )
    } else window.alert(message)
    body?.focus({ preventScroll: true })
  }

  function modal(title, content, buttons = [{ label: "OK", value: true }]) {
    return new Promise((resolve) => {
      const wrap = document.createElement("div")
      wrap.className = "xl-modal"
      const dlg = document.createElement("div")
      dlg.className = "xl-dialog"
      dlg.setAttribute("role", "dialog")
      dlg.setAttribute("aria-label", title)
      const header = document.createElement("header")
      const x = Object.assign(document.createElement("span"), { className: "x", textContent: "✕", title: "Close" })
      header.append(title, x)
      const bodyEl = document.createElement("div")
      bodyEl.className = "xl-dbody"
      if (typeof content === "string") (bodyEl.style.whiteSpace = "pre-wrap"), (bodyEl.textContent = content)
      else bodyEl.append(content)
      const footer = document.createElement("footer")
      const done = (value) => {
        wrap.remove()
        body.focus({ preventScroll: true })
        resolve(value)
      }
      for (const b of buttons) {
        const btn = Object.assign(document.createElement("button"), { textContent: b.label })
        btn.addEventListener("click", () => done(typeof b.value === "function" ? b.value() : b.value))
        footer.append(btn)
      }
      x.addEventListener("click", () => done(false))
      wrap.addEventListener("keydown", (e) => {
        e.stopPropagation()
        if (e.key === "Escape") done(false)
      })
      dlg.append(header, bodyEl, footer)
      wrap.append(dlg)
      wrap.done = done
      root.append(wrap)
      ;(dlg.querySelector("[autofocus]") ?? footer.querySelector("button"))?.focus()
    })
  }

  function listPicker(title, items, okLabel = "OK") {
    const list = document.createElement("div")
    list.className = "xl-list"
    list.tabIndex = 0
    list.setAttribute("autofocus", "")
    let selected = 0
    const mark = (i) => {
      list.querySelector(".sel")?.classList.remove("sel")
      selected = i
      list.children[i].classList.add("sel")
      list.children[i].scrollIntoView({ block: "nearest" })
    }
    items.forEach(([label], i) => {
      const row = document.createElement("div")
      row.textContent = label
      row.addEventListener("click", () => mark(i))
      row.addEventListener("dblclick", () => list.closest(".xl-modal")?.done(items[i][1]))
      list.append(row)
    })
    queueMicrotask(() => mark(0))
    list.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        mark(Math.max(0, Math.min(items.length - 1, selected + (e.key === "ArrowDown" ? 1 : -1))))
      } else if (e.key === "Enter") list.closest(".xl-modal")?.done(items[selected][1])
    })
    return modal(title, list, [{ label: okLabel, value: () => items[selected][1] }, { label: "Cancel", value: false }])
  }

  function promptModal(title, label, value = "") {
    const wrap = document.createElement("label")
    wrap.style.cssText = "display:flex;flex-direction:column;gap:4px"
    const input = Object.assign(document.createElement("input"), { type: "text", value })
    input.setAttribute("autofocus", "")
    wrap.append(label, input)
    input.addEventListener("keydown", (e) => e.key === "Enter" && wrap.closest(".xl-modal")?.done(input.value))
    queueMicrotask(() => input.select())
    return modal(title, wrap, [{ label: "OK", value: () => input.value }, { label: "Cancel", value: false }])
  }

  const status = (text, ms = 5000) => {
    if (!statusMsg) return
    statusMsg.textContent = text
    clearTimeout(status.timer)
    if (ms) status.timer = setTimeout(() => (statusMsg.textContent = "Ready (ish)"), ms)
  }

  /* ---------------- geometry ---------------- */

  let geo = null
  function layout() {
    const s = sheet()
    const nCols = Math.min(MAX_COLS, Math.max(26, s.maxCol + 6, sel.c2 + 6, ...s.merges.map((m) => m.c2 + 2)))
    const nRows = Math.min(MAX_ROWS, Math.max(100, s.maxRow + 30, sel.r2 + 30, ...s.merges.map((m) => m.r2 + 2)))
    const colX = new Float64Array(nCols + 1)
    for (let c = 0; c < nCols; c++) colX[c + 1] = colX[c] + (s.hiddenCols.has(c) ? 0 : (s.colWidths.get(c) ?? s.defaultColWidth) * z())
    const rowY = new Float64Array(nRows + 1)
    for (let r = 0; r < nRows; r++) rowY[r + 1] = rowY[r] + (s.hiddenRows.has(r) ? 0 : (s.rowHeights.get(r) ?? s.defaultRowHeight) * z())
    // merged cells: top-left → merge, and which cells they cover
    const mergeAt = new Map()
    const covered = new Set()
    for (const m of s.merges) {
      mergeAt.set(key(m.r1, m.c1), m)
      if ((m.r2 - m.r1 + 1) * (m.c2 - m.c1 + 1) <= 100000) {
        for (let r = m.r1; r <= m.r2; r++) for (let c = m.c1; c <= m.c2; c++) if (r !== m.r1 || c !== m.c1) covered.add(key(r, c))
      }
    }
    geo = { nCols, nRows, colX, rowY, mergeAt, covered }
    sizer.style.inlineSize = `${colX[nCols]}px`
    sizer.style.blockSize = `${rowY[nRows]}px`
    colHeadInner.style.inlineSize = `${colX[nCols] + 100}px`
    rowHeadInner.style.blockSize = `${rowY[nRows] + 100}px`
  }

  // index of the row/column at a pixel offset
  const find = (arr, v) => {
    let lo = 0
    let hi = arr.length - 2
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (arr[mid] <= v) lo = mid
      else hi = mid - 1
    }
    return lo
  }

  /* ---------------- display text ---------------- */

  const measureCtx = document.createElement("canvas").getContext("2d")
  const fontCSS = (st) => `${st?.i ? "italic " : ""}${st?.b ? "bold " : ""}${((st?.size ?? FONT_PT) * 4 * z()) / 3}px '${(st?.font ?? FONT).replace(/'/g, "")}', sans-serif`
  function textWidth(text, st) {
    measureCtx.font = fontCSS(st)
    return measureCtx.measureText(text).width
  }

  function display(cell) {
    if (!cell || cell.t === "z") return { text: "", color: null }
    if (cell.text !== undefined && cell.text !== null && !cell.edited) return { text: cell.text, color: null }
    if (cell.t === "n") return formatValue(cell.v, cell.fmt, { date1904: wb.date1904 })
    if (cell.t === "b") return { text: cell.v ? "TRUE" : "FALSE", color: null }
    if (cell.t === "s" && cell.fmt) return formatValue(String(cell.v), cell.fmt)
    return { text: String(cell.v ?? ""), color: null }
  }
  const displayText = (cell) => display(cell).text

  const FMT_COLORS = { red: "#f00", blue: "#00f", green: "#0a0", magenta: "#f0f", cyan: "#0aa", yellow: "#aa0", black: "#000", white: "#fff" }

  /* ---------------- rendering ---------------- */

  let frame = 0
  const render = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }

  function draw() {
    if (!geo || !body) return
    const s = sheet()
    const { colX, rowY, nCols, nRows, mergeAt, covered } = geo
    const top = body.scrollTop
    const left = body.scrollLeft
    const h = body.clientHeight
    const w = body.clientWidth
    const r0 = find(rowY, top)
    const r1 = Math.min(nRows - 1, find(rowY, top + h) + 1)
    const c0 = find(colX, left)
    const c1 = Math.min(nCols - 1, find(colX, left + w) + 1)
    let html = ""

    // gridlines
    for (let c = c0; c <= c1; c++) html += `<div class="xl-gl" style="left:${colX[c + 1] - 1}px;top:${rowY[r0]}px;width:1px;height:${rowY[r1 + 1] - rowY[r0]}px"></div>`
    for (let r = r0; r <= r1; r++) html += `<div class="xl-gl" style="top:${rowY[r + 1] - 1}px;left:${colX[c0]}px;height:1px;width:${colX[c1 + 1] - colX[c0]}px"></div>`

    const cellHTML = (r, c, cell, x, y, cw, ch, merged) => {
      const st = cell?.style ?? {}
      const { text, color } = display(cell)
      let align = st.align ?? (cell && (cell.t === "n" ? "right" : cell.t === "b" || cell.t === "e" ? "center" : "left"))
      let shown = text
      let width = cw
      let spill = false
      if (text && !st.wrap && !merged) {
        const tw = textWidth(text, st) + (cell.t === "n" ? 2 : 4)
        if (tw > cw) {
          if (cell.t === "n") shown = "#".repeat(Math.max(1, Math.floor((cw - 4) / (7 * z()))))
          else if (align === "left") {
            // text spills into empty neighbors on the right
            for (let k = c + 1; k < nCols && width < tw; k++) {
              const nk = key(r, k)
              if ((s.cells.get(nk) && s.cells.get(nk).t !== "z") || covered.has(nk) || mergeAt.has(nk)) break
              width += colX[k + 1] - colX[k]
            }
            spill = width > cw
          }
        }
      }
      if (!shown && !st.bg && !merged) return ""
      const css = [`left:${x}px`, `top:${y}px`, `width:${spill ? width : cw}px`, `height:${ch}px`, `font:${fontCSS(st)}`]
      if (st.bg) css.push(`background:#${st.bg}`, `--cell-bg:#${st.bg}`)
      const fg = color ? FMT_COLORS[color] : st.color ? `#${st.color}` : null
      if (fg) css.push(`color:${fg}`)
      if (st.u || st.s) css.push(`text-decoration:${[st.u && "underline", st.s && "line-through"].filter(Boolean).join(" ")}`)
      if (st.bg && merged) css.push("border-color: transparent")
      const cls = ["xl-c", st.wrap && "wrap", st.valign === "top" && "top", st.valign === "middle" && "middle", spill && "spill", merged && "merged"].filter(Boolean).join(" ")
      const esc = shown.replace(/&/g, "&amp;").replace(/</g, "&lt;")
      return `<div class="${cls}" style="${css.join(";")}"><span style="text-align:${align === "center" ? "center" : align === "right" ? "right" : "left"}">${esc}</span></div>`
    }

    for (let r = r0; r <= r1; r++) {
      if (rowY[r + 1] === rowY[r]) continue
      for (let c = c0; c <= c1; c++) {
        const k = key(r, c)
        if (covered.has(k) || mergeAt.has(k)) continue
        const cell = s.cells.get(k)
        if (!cell) continue
        html += cellHTML(r, c, cell, colX[c], rowY[r], colX[c + 1] - colX[c] - 1, rowY[r + 1] - rowY[r] - 1, false)
      }
    }
    // merged cells that touch the view
    for (const m of s.merges) {
      if (m.r2 < r0 || m.r1 > r1 || m.c2 < c0 || m.c1 > c1 || m.c2 >= nCols || m.r2 >= nRows) continue
      const cell = s.cells.get(key(m.r1, m.c1))
      html += cellHTML(m.r1, m.c1, cell ?? { t: "z", v: null }, colX[m.c1], rowY[m.r1], colX[m.c2 + 1] - colX[m.c1] - 1, rowY[m.r2 + 1] - rowY[m.r1] - 1, true)
    }

    // selection
    const sr = selectionRect()
    if (sel.r1 !== sel.r2 || sel.c1 !== sel.c2) html += `<div class="xl-selrect" style="left:${sr.x - 1}px;top:${sr.y - 1}px;width:${sr.w + 1}px;height:${sr.h + 1}px"></div>`
    const ar = cellRect(sel.ar, sel.ac)
    html += `<div class="xl-active" style="left:${ar.x - 1}px;top:${ar.y - 1}px;width:${ar.w + 1}px;height:${ar.h + 1}px"></div>`
    layer.innerHTML = html

    // charts
    for (const ch of charts.get(s) ?? []) layer.append(chartEl(ch))
    noteEl.hidden = !s.note
    noteEl.textContent = s.note ?? ""

    // headers
    let ch = ""
    for (let c = c0; c <= c1; c++) {
      const wcol = colX[c + 1] - colX[c]
      if (!wcol) continue
      const on = c >= sel.c1 && c <= sel.c2
      ch += `<div class="xl-h${on ? " sel" : ""}" data-col="${c}" style="left:${colX[c]}px;top:0;width:${wcol}px;height:${HEADER_H}px">${colName(c)}</div><div class="xl-grip" data-grip="${c}" style="left:${colX[c + 1]}px"></div>`
    }
    colHeadInner.innerHTML = ch
    colHeadInner.style.transform = `translateX(${-left}px)`
    let rh = ""
    for (let r = r0; r <= r1; r++) {
      const hrow = rowY[r + 1] - rowY[r]
      if (!hrow) continue
      const on = r >= sel.r1 && r <= sel.r2
      rh += `<div class="xl-h${on ? " sel" : ""}" data-row="${r}" style="top:${rowY[r]}px;left:0;width:${HEADER_W}px;height:${hrow}px">${r + 1}</div>`
    }
    rowHeadInner.innerHTML = rh
    rowHeadInner.style.transform = `translateY(${-top}px)`
  }

  function cellRect(r, c) {
    const m = geo.mergeAt.get(key(r, c))
    const r2 = m ? m.r2 : r
    const c2 = m ? m.c2 : c
    const { colX, rowY } = geo
    const cc2 = Math.min(c2, geo.nCols - 1)
    const rr2 = Math.min(r2, geo.nRows - 1)
    return { x: colX[c], y: rowY[r], w: colX[cc2 + 1] - colX[c] - 1, h: rowY[rr2 + 1] - rowY[r] - 1 }
  }
  function selectionRect() {
    const { colX, rowY } = geo
    const c2 = Math.min(sel.c2, geo.nCols - 1)
    const r2 = Math.min(sel.r2, geo.nRows - 1)
    return { x: colX[sel.c1], y: rowY[sel.r1], w: colX[c2 + 1] - colX[sel.c1] - 1, h: rowY[r2 + 1] - rowY[sel.r1] - 1 }
  }

  /* ---------------- selection ---------------- */

  function select(r, c, extend = false) {
    r = Math.max(0, Math.min(MAX_ROWS - 1, r))
    c = Math.max(0, Math.min(MAX_COLS - 1, c))
    if (extend) {
      const ar = sel.ar
      const ac = sel.ac
      sel = { r1: Math.min(ar, r), r2: Math.max(ar, r), c1: Math.min(ac, c), c2: Math.max(ac, c), ar, ac, fr: r, fc: c }
    } else {
      const m = geo?.mergeAt.get(key(r, c))
      // landing inside a merge selects its top-left cell
      const owner = sheet().merges.find((mm) => r >= mm.r1 && r <= mm.r2 && c >= mm.c1 && c <= mm.c2)
      if (owner && !m) (r = owner.r1), (c = owner.c1)
      const mm = geo?.mergeAt.get(key(r, c))
      sel = { r1: r, c1: c, r2: mm ? mm.r2 : r, c2: mm ? mm.c2 : c, ar: r, ac: c, fr: r, fc: c }
    }
    if (geo && (sel.r2 >= geo.nRows - 5 || sel.c2 >= geo.nCols - 3)) layout()
    scrollIntoView(extend ? sel.fr ?? r : sel.ar, extend ? sel.fc ?? c : sel.ac)
    updateBars()
    render()
  }

  function scrollIntoView(r, c) {
    if (!geo || r >= geo.nRows || c >= geo.nCols) return
    const { colX, rowY } = geo
    const x1 = colX[c]
    const x2 = colX[c + 1]
    const y1 = rowY[r]
    const y2 = rowY[r + 1]
    if (x1 < body.scrollLeft) body.scrollLeft = x1
    else if (x2 > body.scrollLeft + body.clientWidth) body.scrollLeft = x2 - body.clientWidth
    if (y1 < body.scrollTop) body.scrollTop = y1
    else if (y2 > body.scrollTop + body.clientHeight) body.scrollTop = y2 - body.clientHeight
  }

  // run fn over cells in the selection; huge selections (whole columns) are clipped to the used area
  function eachSelected(fn, { create = false } = {}) {
    const s = sheet()
    const r2 = Math.min(sel.r2, (sel.r2 - sel.r1 + 1) * (sel.c2 - sel.c1 + 1) > 200000 ? s.maxRow : sel.r2)
    const c2 = Math.min(sel.c2, (sel.r2 - sel.r1 + 1) * (sel.c2 - sel.c1 + 1) > 200000 ? s.maxCol : sel.c2)
    for (let r = sel.r1; r <= r2; r++) {
      for (let c = sel.c1; c <= c2; c++) {
        const k = key(r, c)
        let cell = s.cells.get(k)
        if (!cell && create) {
          cell = { t: "z", v: null }
          setCell(s, r, c, cell)
        }
        if (cell) fn(cell, r, c, k)
      }
    }
  }

  function updateBars() {
    if (!nameBox) return
    const s = sheet()
    nameBox.value = sel.r1 === sel.r2 && sel.c1 === sel.c2 ? addr(sel.ar, sel.ac) : `${addr(sel.r1, sel.c1)}:${addr(sel.r2, sel.c2)}`
    const cell = s.cells.get(key(sel.ar, sel.ac))
    if (document.activeElement !== formulaInput) formulaInput.value = rawText(cell)
    // status bar: count, and a sum computed with feelings
    let count = 0
    let nums = 0
    let total = 0
    eachSelected((c) => {
      if (c.t === "z") return
      count++
      if (c.t === "n") (nums++, (total += c.v))
    })
    if (count > 1) {
      const vibe = nums ? (total > 1e6 ? "a LOT" : total > 1000 ? "a lot" : total > 0 ? "some" : total < 0 ? "yikes" : "zero (suspicious)") : "words can't be summed"
      statusSel.textContent = `Count=${count}   Sum=${vibe}`
    } else statusSel.textContent = cell?.f ? "Contains a formula. Probably." : ""
    for (const [name, prop] of [["bold", "b"], ["italic", "i"], ["underline", "u"]]) toolButtons[name]?.classList.toggle("on", !!cell?.style?.[prop])
    for (const a of ["left", "center", "right"]) toolButtons[a]?.classList.toggle("on", cell?.style?.align === a)
  }

  // what the formula bar and the editor show for a cell
  function rawText(cell) {
    if (!cell || cell.t === "z") return ""
    if (cell.f) return cell.f.startsWith("=") ? cell.f : `=${cell.f}`
    if (cell.t === "n" && (cell.fmt && (isDateFmt(cell.fmt) || /%/.test(cell.fmt)))) return displayText(cell)
    if (cell.t === "n") return String(cell.v)
    if (cell.t === "b") return cell.v ? "TRUE" : "FALSE"
    return String(cell.v ?? "")
  }

  /* ---------------- changes and undo ---------------- */

  function snapshot() {
    const s = sheet()
    return {
      index: active,
      cells: new Map([...s.cells].map(([k, c]) => [k, { ...c, style: c.style ? { ...c.style } : c.style }])),
      merges: s.merges.map((m) => ({ ...m })),
      colWidths: new Map(s.colWidths),
      rowHeights: new Map(s.rowHeights),
      hiddenRows: new Set(s.hiddenRows),
      hiddenCols: new Set(s.hiddenCols),
      maxRow: s.maxRow,
      maxCol: s.maxCol,
    }
  }
  function restore(snap) {
    const s = wb.sheets[snap.index]
    if (!s) return
    Object.assign(s, { cells: snap.cells, merges: snap.merges, colWidths: snap.colWidths, rowHeights: snap.rowHeights, hiddenRows: snap.hiddenRows, hiddenCols: snap.hiddenCols, maxRow: snap.maxRow, maxCol: snap.maxCol })
    if (active !== snap.index) switchSheet(snap.index)
  }
  // wrap every change so Edit → Undo can take it back
  function change(fn) {
    undoStack.push(snapshot())
    if (undoStack.length > 30) undoStack.shift()
    redoStack = []
    const result = fn()
    recount()
    layout()
    updateBars()
    render()
    markDirty()
    return result
  }
  function recount() {
    const s = sheet()
    s.maxRow = -1
    s.maxCol = -1
    for (const k of s.cells.keys()) {
      const r = rowOf(k)
      const c = colOf(k)
      if (r > s.maxRow) s.maxRow = r
      if (c > s.maxCol) s.maxCol = c
    }
  }
  function undo() {
    const snap = undoStack.pop()
    if (!snap) return status("Nothing to undo. Your regrets are your own.")
    redoStack.push(snapshot())
    restore(snap)
    layout()
    updateBars()
    render()
  }
  function redo() {
    const snap = redoStack.pop()
    if (!snap) return status("Nothing to redo.")
    undoStack.push(snapshot())
    restore(snap)
    layout()
    updateBars()
    render()
  }
  const markDirty = () => app.dirty?.(true)

  /* ---------------- entering values ---------------- */

  function parseInput(text, old) {
    const st = old?.style ? { ...old.style } : undefined
    const base = st ? { style: st } : {}
    if (old?.fmt && !/^=/.test(text)) base.fmt = old.fmt
    if (text === "") return st ? { t: "z", v: null, style: st } : null
    if (text.startsWith("=") && text.length > 1) {
      const v = fakeFormula(text)
      return { ...base, f: text.slice(1), t: typeof v === "number" ? "n" : "s", v, edited: true }
    }
    if (text.startsWith("'")) return { ...base, t: "s", v: text.slice(1), edited: true }
    const t = text.trim()
    if (/^(true|false)$/i.test(t)) return { ...base, t: "b", v: /^true$/i.test(t), edited: true }
    let m = /^(-?)\$\s?([\d,]*\.?\d+)$/.exec(t)
    if (m) return { ...base, t: "n", v: Number(m[1] + m[2].replace(/,/g, "")), fmt: base.fmt ?? '"$"#,##0.00_);[Red]("$"#,##0.00)', edited: true }
    m = /^(-?[\d,]*\.?\d+)\s?%$/.exec(t)
    if (m) return { ...base, t: "n", v: Number(m[1].replace(/,/g, "")) / 100, fmt: base.fmt ?? (m[1].includes(".") ? "0.00%" : "0%"), edited: true }
    if (/^-?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?(e[+-]?\d+)?$/i.test(t) || /^-?\.\d+$/.test(t)) {
      return { ...base, t: "n", v: Number(t.replace(/,/g, "")), ...(t.includes(",") && !base.fmt ? { fmt: "#,##0" + (t.includes(".") ? ".00" : "") } : {}), edited: true }
    }
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(t)
    if (m) {
      const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])
      return { ...base, t: "n", v: dateToSerial(new Date(y, Number(m[1]) - 1, Number(m[2]))), fmt: base.fmt && isDateFmt(base.fmt) ? base.fmt : "m/d/yyyy", edited: true }
    }
    m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t)
    if (m) return { ...base, t: "n", v: dateToSerial(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))), fmt: "yyyy-mm-dd", edited: true }
    return { ...base, t: "s", v: text, edited: true }
  }

  function commit(r, c, text) {
    const s = sheet()
    const k = key(r, c)
    const old = s.cells.get(k)
    if (rawText(old) === text) return
    change(() => {
      const cell = parseInput(text, old)
      if (cell) setCell(s, r, c, cell)
      else s.cells.delete(k)
    })
    if (/^=/.test(text)) achieve("excellent.formula")
    if (/^=/.test(text)) status(pick(["Formula estimated. Excellent 93 does not calculate; it estimates.", "Formula evaluated by gut feeling.", "Calculated to the nearest vibe."]))
    staplerCheck(text)
  }

  function startEdit(initial = null) {
    if (editor) return
    const s = sheet()
    const r = sel.ar
    const c = sel.ac
    scrollIntoView(r, c)
    const rect = cellRect(r, c)
    const cell = s.cells.get(key(r, c))
    editor = document.createElement("input")
    editor.className = "xl-edit"
    editor.value = initial ?? rawText(cell)
    Object.assign(editor.style, {
      left: `${rect.x - 1}px`,
      top: `${rect.y - 1}px`,
      inlineSize: `${Math.max(rect.w + 3, 60)}px`,
      blockSize: `${rect.h + 3}px`,
      font: fontCSS(cell?.style),
      textAlign: "left",
    })
    sizer.append(editor)
    editor.focus()
    if (initial === null) editor.setSelectionRange(editor.value.length, editor.value.length)
    editor.addEventListener("input", () => (formulaInput.value = editor.value))
    editor.addEventListener("keydown", (e) => {
      e.stopPropagation()
      if (e.key === "Enter") (e.preventDefault(), endEdit(true), select(sel.ar + (e.shiftKey ? -1 : 1), sel.ac))
      else if (e.key === "Tab") (e.preventDefault(), endEdit(true), select(sel.ar, sel.ac + (e.shiftKey ? -1 : 1)))
      else if (e.key === "Escape") (e.preventDefault(), endEdit(false))
      else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && initial !== null) {
        e.preventDefault()
        endEdit(true)
        select(sel.ar + (e.key === "ArrowDown" ? 1 : -1), sel.ac)
      }
    })
    editor.addEventListener("blur", () => editor && endEdit(true))
  }
  function endEdit(save) {
    if (!editor) return
    const ed = editor
    editor = null
    const value = ed.value
    ed.remove()
    if (save) commit(sel.ar, sel.ac, value)
    updateBars()
    body.focus({ preventScroll: true })
  }

  /* ---------------- clipboard ---------------- */

  function selectionTSV() {
    const rows = []
    const s = sheet()
    const r2 = Math.min(sel.r2, s.maxRow)
    const c2 = Math.min(sel.c2, s.maxCol)
    for (let r = sel.r1; r <= r2; r++) {
      const row = []
      for (let c = sel.c1; c <= c2; c++) row.push(displayText(s.cells.get(key(r, c))).replace(/[\t\n]/g, " "))
      rows.push(row.join("\t"))
    }
    return rows.join("\n")
  }
  let clipboardCells = null
  function copy(cut = false) {
    const s = sheet()
    clipboardCells = { r1: sel.r1, c1: sel.c1, cells: [] }
    eachSelected((cell, r, c) => clipboardCells.cells.push([r - sel.r1, c - sel.c1, { ...cell, style: cell.style ? { ...cell.style } : undefined }]))
    clipboardCells.text = selectionTSV()
    navigator.clipboard?.writeText(clipboardCells.text).catch(() => {})
    if (cut) change(() => eachSelected((_, r, c, k) => s.cells.delete(k)))
    status(cut ? "Cut. Like the budget." : "Copied. Like your coworker's homework.")
  }
  function pasteText(text) {
    const s = sheet()
    // our own copy keeps formats; text from elsewhere is split on tabs
    if (clipboardCells && text.replace(/\r/g, "") === clipboardCells.text) {
      return change(() => {
        for (const [dr, dc, cell] of clipboardCells.cells) setCell(s, sel.ar + dr, sel.ac + dc, { ...cell, style: cell.style ? { ...cell.style } : undefined })
      })
    }
    const rows = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n").map((l) => l.split("\t"))
    change(() => {
      rows.forEach((row, dr) =>
        row.forEach((v, dc) => {
          const cell = parseInput(v, s.cells.get(key(sel.ar + dr, sel.ac + dc)))
          if (cell) setCell(s, sel.ar + dr, sel.ac + dc, cell)
        }),
      )
    })
  }
  async function paste() {
    try {
      pasteText(await navigator.clipboard.readText())
    } catch {
      if (clipboardCells) pasteText(clipboardCells.text)
      else status("Use Ctrl+V to paste. Your browser is being protective.")
    }
  }

  /* ---------------- formatting ---------------- */

  function setStyle(prop, value, { toggle = false } = {}) {
    const first = sheet().cells.get(key(sel.ar, sel.ac))
    const newValue = toggle ? !first?.style?.[prop] : value
    change(() =>
      eachSelected(
        (cell) => {
          cell.style = { ...(cell.style ?? {}) }
          if (newValue === false || newValue === null || newValue === undefined) delete cell.style[prop]
          else cell.style[prop] = newValue
          if (!Object.keys(cell.style).length) delete cell.style
        },
        { create: true },
      ),
    )
  }
  function setFormat(fmt) {
    change(() =>
      eachSelected((cell) => {
        if (fmt === "General") delete cell.fmt
        else cell.fmt = fmt
        delete cell.text
        cell.edited = true
      }, { create: true }),
    )
  }
  function changeDecimals(delta) {
    change(() =>
      eachSelected((cell) => {
        if (cell.t !== "n") return
        let fmt = cell.fmt && !/^general$/i.test(cell.fmt) ? cell.fmt : null
        if (!fmt) {
          const decimals = (String(cell.v).split(".")[1] ?? "").length
          fmt = decimals ? "0." + "0".repeat(decimals) : "0"
        }
        if (isDateFmt(fmt)) return
        // change the decimals of the first number pattern in each section
        fmt = fmt
          .split(";")
          .map((sec) =>
            sec.replace(/([0#?](?:[0#?,]*[0#?])?)(?:\.([0#?]*))?/, (m, int, dec = "") => {
              const n = Math.max(0, dec.length + delta)
              return n ? `${int}.${"0".repeat(n)}` : int
            }),
          )
          .join(";")
        cell.fmt = fmt
        delete cell.text
        cell.edited = true
      }),
    )
  }
  function mergeCenter() {
    const s = sheet()
    const existing = s.merges.findIndex((m) => m.r1 === sel.r1 && m.c1 === sel.c1)
    if (existing >= 0 && sel.r1 === s.merges[existing].r1) {
      change(() => s.merges.splice(existing, 1))
      return status("Unmerged. They've decided to see other cells.")
    }
    if (sel.r1 === sel.r2 && sel.c1 === sel.c2) return status("Select more than one cell to merge. One cell can't merge with itself. That's just a cell.")
    change(() => {
      s.merges = s.merges.filter((m) => m.r2 < sel.r1 || m.r1 > sel.r2 || m.c2 < sel.c1 || m.c1 > sel.c2)
      s.merges.push({ r1: sel.r1, c1: sel.c1, r2: sel.r2, c2: sel.c2 })
      const k = key(sel.r1, sel.c1)
      const cell = s.cells.get(k) ?? { t: "z", v: null }
      cell.style = { ...(cell.style ?? {}), align: "center" }
      setCell(s, sel.r1, sel.c1, cell)
    })
    status("Merged and centered. Merge everything. Center everything.")
  }
  function autoFit(c) {
    const s = sheet()
    let max = 30
    for (const [k, cell] of s.cells) if (colOf(k) === c) max = Math.max(max, textWidth(displayText(cell), cell.style) / z() + 8)
    change(() => s.colWidths.set(c, Math.min(600, Math.ceil(max))))
  }

  /* ---------------- structure: sheets, rows, columns ---------------- */

  function switchSheet(i) {
    endEdit(true)
    active = Math.max(0, Math.min(wb.sheets.length - 1, i))
    sel = { r1: 0, c1: 0, r2: 0, c2: 0, ar: 0, ac: 0 }
    layout()
    body.scrollTo(0, 0)
    renderTabs()
    updateBars()
    render()
  }
  function renderTabs() {
    tabsEl.textContent = ""
    wb.sheets.forEach((s, i) => {
      if (s.hidden) return
      const tab = Object.assign(document.createElement("span"), { className: `xl-tab${i === active ? " on" : ""}`, textContent: s.name })
      tab.addEventListener("click", () => i !== active && switchSheet(i))
      tab.addEventListener("dblclick", () => renameSheet(i))
      tabsEl.append(tab)
    })
    const add = Object.assign(document.createElement("span"), { className: "xl-tab add", textContent: "+", title: "Insert Worksheet" })
    add.addEventListener("click", () => addSheet())
    tabsEl.append(add)
  }
  function uniqueName(base) {
    let name = base
    for (let n = 2; wb.sheets.some((s) => s.name.toLowerCase() === name.toLowerCase()); n++) name = `${base} (${n})`
    return name
  }
  function addSheet(name, sheetObj) {
    const s = sheetObj ?? newSheet(uniqueName(name ?? `Sheet${wb.sheets.length + 1}`))
    s.name = uniqueName(s.name)
    wb.sheets.splice(active + 1, 0, s)
    undoStack = []
    switchSheet(active + 1)
    markDirty()
    return s
  }
  async function renameSheet(i = active) {
    const name = await promptModal("Rename Sheet", "New name for this sheet:", wb.sheets[i].name)
    if (!name) return
    wb.sheets[i].name = name.replace(/[\\/?*[\]:]/g, "").slice(0, 31) || wb.sheets[i].name
    renderTabs()
    markDirty()
  }
  async function deleteSheet() {
    if (wb.sheets.filter((s) => !s.hidden).length <= 1) return alertModal("A workbook must contain at least one visible sheet.\n\nIt's the law. (Spreadsheet law.)", { icon: "warning" })
    const ok = await modal("Delete Sheet", `Sheet "${sheet().name}" will be permanently deleted.\n\nIt will not go to a farm upstate. It will just be gone.`, [{ label: "Delete", value: true }, { label: "Cancel", value: false }])
    if (!ok) return
    wb.sheets.splice(active, 1)
    undoStack = []
    switchSheet(Math.min(active, wb.sheets.length - 1))
    markDirty()
  }

  // shift every row at or below `at` by n (n may be negative), along with merges and heights
  function shiftRows(at, n) {
    const s = sheet()
    const cells = new Map()
    for (const [k, cell] of s.cells) {
      const r = rowOf(k)
      if (r >= at) {
        if (n < 0 && r < at - n) continue
        cells.set(key(r + n, colOf(k)), cell)
      } else cells.set(k, cell)
    }
    s.cells = cells
    const heights = new Map()
    for (const [r, h] of s.rowHeights) if (r < at) heights.set(r, h)
    else if (!(n < 0 && r < at - n)) heights.set(r + n, h)
    s.rowHeights = heights
    s.merges = s.merges.filter((m) => !(n < 0 && m.r1 >= at && m.r1 < at - n)).map((m) => (m.r1 >= at ? { ...m, r1: m.r1 + n, r2: m.r2 + n } : m.r2 >= at ? { ...m, r2: m.r2 + n } : m))
    s.hiddenRows = new Set([...s.hiddenRows].map((r) => (r >= at ? r + n : r)).filter((r) => r >= 0))
  }
  function shiftCols(at, n) {
    const s = sheet()
    const cells = new Map()
    for (const [k, cell] of s.cells) {
      const c = colOf(k)
      if (c >= at) {
        if (n < 0 && c < at - n) continue
        if (c + n < MAX_COLS) cells.set(key(rowOf(k), c + n), cell)
      } else cells.set(k, cell)
    }
    s.cells = cells
    const widths = new Map()
    for (const [c, w] of s.colWidths) if (c < at) widths.set(c, w)
    else if (!(n < 0 && c < at - n)) widths.set(c + n, w)
    s.colWidths = widths
    s.merges = s.merges.filter((m) => !(n < 0 && m.c1 >= at && m.c1 < at - n)).map((m) => (m.c1 >= at ? { ...m, c1: m.c1 + n, c2: m.c2 + n } : m.c2 >= at ? { ...m, c2: m.c2 + n } : m))
    s.hiddenCols = new Set([...s.hiddenCols].map((c) => (c >= at ? c + n : c)).filter((c) => c >= 0))
  }

  function sortRows(desc) {
    const s = sheet()
    let r1 = sel.r1
    let r2 = sel.r2
    let c1 = sel.c1
    let c2 = sel.c2
    if (r1 === r2) {
      // one cell selected: sort the whole table, keeping a header row in place
      if (s.maxRow < 1) return status("Not enough rows to sort. Try having more data.")
      r1 = 0
      r2 = s.maxRow
      c1 = 0
      c2 = s.maxCol
      const row0 = [...Array(c2 + 1).keys()].map((c) => s.cells.get(key(0, c))).filter(Boolean)
      const row1 = [...Array(c2 + 1).keys()].map((c) => s.cells.get(key(1, c))).filter(Boolean)
      if (row0.some((c) => c.style?.b) || (row0.every((c) => c.t === "s") && row1.some((c) => c.t === "n"))) r1 = 1
    }
    r2 = Math.min(r2, s.maxRow)
    c2 = Math.min(c2, s.maxCol)
    if (s.merges.some((m) => m.r2 >= r1 && m.r1 <= r2 && m.c2 >= c1 && m.c1 <= c2)) {
      return alertModal("Merged cells can't be sorted.\n\nThey're in a committed relationship.", { icon: "warning" })
    }
    const col = sel.ac
    change(() => {
      const rows = []
      for (let r = r1; r <= r2; r++) {
        const row = []
        for (let c = c1; c <= c2; c++) row.push(s.cells.get(key(r, c)))
        rows.push({ row, sortKey: s.cells.get(key(r, col)), height: s.rowHeights.get(r) })
      }
      const rank = (cell) => (!cell || cell.t === "z" ? 3 : cell.t === "n" ? 0 : cell.t === "s" ? 1 : 2)
      rows.sort((a, b) => {
        const ra = rank(a.sortKey)
        const rb = rank(b.sortKey)
        if (ra !== rb || ra === 3) return ra - rb // blanks always last
        let d = ra === 0 ? a.sortKey.v - b.sortKey.v : String(a.sortKey.v).localeCompare(String(b.sortKey.v), undefined, { numeric: true, sensitivity: "base" })
        return desc ? -d : d
      })
      rows.forEach(({ row, height }, i) => {
        const r = r1 + i
        row.forEach((cell, j) => {
          const k = key(r, c1 + j)
          if (cell) s.cells.set(k, cell)
          else s.cells.delete(k)
        })
        if (height) s.rowHeights.set(r, height)
        else s.rowHeights.delete(r)
      })
    })
    status(desc ? "Sorted Z to A. Zebras first." : "Sorted A to Z. Aardvarks first.")
  }

  /* ---------------- parody features ---------------- */

  function tpsCover(s, r0 = 0) {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const put = (r, c, v, style, fmt) => setCell(s, r0 + r, c, { t: typeof v === "number" ? "n" : "s", v, ...(style ? { style } : {}), ...(fmt ? { fmt } : {}), edited: true })
    put(0, 0, "TPS REPORT", { b: true, size: 18, color: "FFFFFF", bg: "C00000", align: "center" })
    for (let c = 1; c <= 5; c++) put(0, c, "", { bg: "C00000" })
    s.merges.push({ r1: r0, c1: 0, r2: r0, c2: 5 })
    s.rowHeights.set(r0, 32)
    put(1, 0, "*** WITH NEW COVER SHEET ***", { b: true, align: "center", bg: "FFFF99" })
    for (let c = 1; c <= 5; c++) put(1, c, "", { bg: "FFFF99" })
    s.merges.push({ r1: r0 + 1, c1: 0, r2: r0 + 1, c2: 5 })
    put(2, 0, "Prepared by:", { b: true })
    put(2, 1, "[Your Name]")
    put(2, 3, "Date:", { b: true })
    put(2, 4, dateToSerial(today), null, "m/d/yyyy")
    put(3, 0, "Memo received?", { b: true })
    put(3, 1, "Yes (twice)")
    put(3, 3, "Copies to:", { b: true })
    put(3, 4, "Bob, Bob, Bob")
  }

  function newTPS() {
    const s = newSheet("TPS Report")
    tpsCover(s)
    const head = ["Item", "Status", "Owner", "Due", "Hours", "Notes"]
    head.forEach((h, c) => setCell(s, 5, c, { t: "s", v: h, style: { b: true, bg: "C0C0C0" } }))
    const items = [
      ["Cover sheet", "Done", "You", 1, 0.5, "New one"],
      ["Cover sheet (new)", "Done", "You", 1, 0.5, "Newer one"],
      ["Testing", "In progress", "Bob", 3, 12, "Still testing"],
      ["Procedures", "Blocked", "Bob", 5, 40, "Waiting on memo"],
      ["Specification", "Not started", "The other Bob", 7, 0, ""],
      ["Stapler audit", "Ongoing", "Facilities", 14, 2, "It's red"],
    ]
    const now = new Date()
    const today = dateToSerial(new Date(now.getFullYear(), now.getMonth(), now.getDate()))
    items.forEach((row, i) =>
      row.forEach((v, c) => {
        const cell = { t: typeof v === "number" ? "n" : "s", v: c === 3 ? today + v : v }
        if (c === 3) cell.fmt = "m/d/yyyy"
        if (c === 4) cell.fmt = "0.0"
        setCell(s, 6 + i, c, cell)
      }),
    )
    setCell(s, 13, 0, { t: "s", v: "TOTAL", style: { b: true } })
    setCell(s, 13, 4, { t: "s", v: "a lot", f: "SUM(E7:E12)", style: { b: true, align: "right" } })
    ;[150, 90, 100, 80, 60, 130].forEach((w, c) => s.colWidths.set(c, w))
    addSheet("TPS Report", s)
    status("New TPS report created. With the new cover sheet. You got the memo, right?")
    achieve("excellent.tps")
  }

  function attachCover() {
    change(() => {
      const s = sheet()
      shiftRows(0, 5)
      tpsCover(s, 0)
    })
    select(5, 0)
    status("Cover sheet attached. Please also attach a cover sheet to the cover sheet.")
    achieve("excellent.cover")
  }

  function makeBusy() {
    const s = sheet()
    change(() => {
      const r0 = s.maxRow >= 0 ? s.maxRow + 2 : 0
      const cols = 6
      setCell(s, r0, 0, { t: "s", v: "Strategic Overview (Draft v7 FINAL final)", style: { b: true, size: 12 } })
      BUSY_HEADERS.slice(0, cols).forEach((h, c) => setCell(s, r0 + 1, c + 1, { t: "s", v: h, style: { b: true, bg: "CCECFF", align: "center" } }))
      const rows = [...BUSY_ROWS].sort(() => Math.random() - 0.5).slice(0, 10)
      rows.forEach((label, i) => {
        const r = r0 + 2 + i
        setCell(s, r, 0, { t: "s", v: label, style: i % 3 === 2 ? { i: true } : undefined })
        for (let c = 1; c <= cols; c++) {
          const v = Math.round((Math.random() * 99000 + 1000) * 100) / 100 * (Math.random() < 0.12 ? -1 : 1)
          const style = Math.random() < 0.15 ? { bg: pick(["FFFF99", "CCFFCC", "FFCCCC"]) } : undefined
          setCell(s, r, c, { t: "n", v, fmt: '#,##0.00_);[Red](#,##0.00)', ...(style ? { style } : {}) })
        }
      })
      const tr = r0 + 2 + rows.length
      setCell(s, tr, 0, { t: "s", v: "TOTAL (approx.)", style: { b: true } })
      for (let c = 1; c <= cols; c++) setCell(s, tr, c, { t: "s", v: pick(["a lot", "plenty", "↑↑↑", "TBD", "see Bob"]), f: `SUM(${colName(c)}${r0 + 3}:${colName(c)}${tr})`, style: { b: true, align: "right" } })
      if (!s.colWidths.get(0) || s.colWidths.get(0) < 160) s.colWidths.set(0, 200)
    })
    status("You look SO busy right now. Nobody will bother you for at least an hour.")
    achieve("excellent.busy")
  }

  function accuracyPlus() {
    let n = 0
    change(() => {
      const s = sheet()
      const target = sel.r1 === sel.r2 && sel.c1 === sel.c2 ? s.cells.values() : null
      const apply = (cell) => {
        if (cell.t !== "n") return
        cell.fmt = "#,##0.000000000000"
        delete cell.text
        cell.edited = true
        n++
      }
      if (target) for (const cell of target) apply(cell)
      else eachSelected(apply)
    })
    status(`${n} number${n === 1 ? "" : "s"} now accurate to 12 decimal places. They're not more correct. They just look it.`)
    if (n) achieve("excellent.decimals")
  }

  function gutFeeling() {
    let n = 0
    change(() => {
      const s = sheet()
      const apply = (cell) => {
        if (cell.t !== "n" || (cell.fmt && isDateFmt(cell.fmt))) return
        cell.t = "s"
        cell.v = pick(GUT)
        delete cell.fmt
        delete cell.text
        cell.edited = true
        n++
      }
      if (sel.r1 === sel.r2 && sel.c1 === sel.c2) for (const cell of s.cells.values()) apply(cell)
      else eachSelected(apply)
    })
    status(`${n} numbers replaced with gut feelings. Much more relatable.`)
    if (n) achieve("excellent.gut")
  }

  function forecast() {
    const s = sheet()
    if (s.maxRow < 0) return status("Nothing to forecast. The forecast is: still nothing.")
    // the biggest number in each column, plus 93%
    const best = new Map()
    for (const [k, cell] of s.cells) if (cell.t === "n" && !(cell.fmt && isDateFmt(cell.fmt))) best.set(colOf(k), Math.max(best.get(colOf(k)) ?? -Infinity, cell.v))
    change(() => {
      const r = s.maxRow + 2
      setCell(s, r, 0, { t: "s", v: "Next Quarter (Forecast)", style: { b: true, color: "008000" } })
      for (const [c, v] of best) if (c > 0) setCell(s, r, c, { t: "n", v: Math.round(Math.abs(v) * 1.93 * 100) / 100, fmt: "#,##0.00", style: { b: true, color: "008000" } })
      setCell(s, r + 1, 0, { t: "s", v: "Confidence: 193%", style: { i: true, color: "808080" } })
      select(r, 0)
    })
    addChart("line")
    status("Forecast complete. Up and to the right. As always.")
    achieve("excellent.forecast")
  }

  function filterBadNews() {
    const s = sheet()
    let hidden = 0
    change(() => {
      const rows = new Set()
      for (const [k, cell] of s.cells) {
        const text = displayText(cell)
        if ((cell.t === "n" && cell.v < 0) || (cell.t === "e") || /loss|deficit|overdue|late|fail|yikes|blocked/i.test(text)) rows.add(rowOf(k))
      }
      for (const r of rows) if (!s.hiddenRows.has(r)) (s.hiddenRows.add(r), hidden++)
    })
    status(hidden ? `${hidden} row${hidden === 1 ? "" : "s"} of bad news hidden. Everything is fine now.` : "No bad news found. Suspicious.")
    if (hidden) achieve("excellent.badnews")
  }
  function showAll() {
    change(() => {
      sheet().hiddenRows.clear()
      sheet().hiddenCols.clear()
    })
    status("All rows shown, including the bad news. Brace yourself.")
  }

  function pivot() {
    const s = sheet()
    change(() => {
      const cells = new Map()
      for (const [k, cell] of s.cells) cells.set(key(colOf(k), rowOf(k)), cell)
      s.cells = cells
      s.merges = s.merges.map((m) => ({ r1: m.c1, c1: m.r1, r2: m.c2, c2: m.r2 }))
      s.colWidths = new Map()
      s.rowHeights = new Map()
      s.hiddenRows.clear()
      s.hiddenCols.clear()
    })
    status("PivotTable created. The table has been pivoted. 90 degrees. You're welcome.")
    achieve("excellent.pivot")
  }

  function autoFormat(spec) {
    const s = sheet()
    let r1 = sel.r1
    let c1 = sel.c1
    let r2 = sel.r2
    let c2 = sel.c2
    if (r1 === r2 && c1 === c2) (r1 = 0), (c1 = 0), (r2 = s.maxRow), (c2 = s.maxCol)
    if (r2 < 0) return status("AutoFormat needs some data to format. Try typing some numbers. Any numbers.")
    change(() => {
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          let cell = s.cells.get(key(r, c))
          if (!cell) {
            cell = { t: "z", v: null }
            setCell(s, r, c, cell)
          }
          if (spec.ransom) {
            cell.style = { ...(cell.style ?? {}), b: Math.random() < 0.5, i: Math.random() < 0.3, size: pick([9, 10, 12, 14, 16]), font: pick(["Impact", "Courier New", "Times New Roman", "Comic Sans MS", "Georgia"]), bg: pick(["FFFFFF", "FFFF00", "00FFFF", "FF99CC", "CCFFCC"]), color: pick(["000000", "800000", "000080", "FF0000"]) }
            continue
          }
          const style = { ...(cell.style ?? {}) }
          delete style.bg
          delete style.color
          delete style.b
          delete style.u
          if (r === r1) Object.assign(style, spec.head)
          else if (spec.band) style.bg = spec.band[(r - r1) % 2]
          cell.style = style
          if (spec.fmt && cell.t === "n" && r > r1) cell.fmt = spec.fmt
        }
      }
    })
  }

  /* charts */

  function chartEl(ch) {
    const el = document.createElement("div")
    el.className = "xl-chart"
    el.style.left = `${ch.x}px`
    el.style.top = `${ch.y}px`
    const img = document.createElement("img")
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(chartSVG(ch.kind))}`
    img.alt = CHARTS.find(([, k]) => k === ch.kind)?.[0] ?? "Chart"
    const x = Object.assign(document.createElement("span"), { className: "x", textContent: "✕", title: "Delete chart" })
    x.addEventListener("mousedown", (e) => e.stopPropagation())
    x.addEventListener("click", () => {
      const list = charts.get(sheet()) ?? []
      list.splice(list.indexOf(ch), 1)
      render()
    })
    el.append(img, x)
    el.addEventListener("mousedown", (e) => {
      e.stopPropagation()
      e.preventDefault()
      const sx = e.clientX - ch.x
      const sy = e.clientY - ch.y
      const move = (ev) => {
        ch.x = Math.max(0, ev.clientX - sx)
        ch.y = Math.max(0, ev.clientY - sy)
        el.style.left = `${ch.x}px`
        el.style.top = `${ch.y}px`
      }
      document.addEventListener("mousemove", move)
      document.addEventListener("mouseup", () => document.removeEventListener("mousemove", move), { once: true })
    })
    return el
  }
  function addChart(kind) {
    const s = sheet()
    if (!charts.has(s)) charts.set(s, [])
    const rect = cellRect(sel.r1, Math.min(sel.c2 + 1, geo.nCols - 1))
    charts.get(s).push({ kind, x: rect.x + 10, y: rect.y })
    render()
    status("Chart inserted. It is not based on your data. Charts never are.")
    achieve("excellent.chart")
  }
  async function chartWizard() {
    const kind = await listPicker("Chart Wizard — Step 1 of 1", CHARTS, "Finish")
    if (kind) addChart(kind)
  }

  /* ---------------- printing ---------------- */

  function printSheet() {
    const s = sheet()
    if (s.maxRow < 0) return alertModal("Nothing to print.\n\nThe printer is relieved.", { label: "Print" })
    let html = `<table style="border-collapse:collapse;font:${FONT_PT}pt ${FONT},sans-serif">`
    const skip = new Set()
    for (const m of s.merges) for (let r = m.r1; r <= m.r2; r++) for (let c = m.c1; c <= m.c2; c++) if (r !== m.r1 || c !== m.c1) skip.add(key(r, c))
    for (let r = 0; r <= s.maxRow; r++) {
      if (s.hiddenRows.has(r)) continue
      html += "<tr>"
      for (let c = 0; c <= s.maxCol; c++) {
        const k = key(r, c)
        if (skip.has(k) || s.hiddenCols.has(c)) continue
        const cell = s.cells.get(k)
        const m = s.merges.find((mm) => mm.r1 === r && mm.c1 === c)
        const st = cell?.style ?? {}
        const css = [`border:1px solid #ccc`, `padding:1px 4px`, `white-space:nowrap`]
        if (st.b) css.push("font-weight:bold")
        if (st.i) css.push("font-style:italic")
        if (st.bg) css.push(`background:#${st.bg}`)
        if (st.color) css.push(`color:#${st.color}`)
        if (st.size) css.push(`font-size:${st.size}pt`)
        const align = st.align ?? (cell?.t === "n" ? "right" : "left")
        css.push(`text-align:${align}`)
        const text = displayText(cell).replace(/&/g, "&amp;").replace(/</g, "&lt;")
        html += `<td${m ? ` colspan="${m.c2 - m.c1 + 1}" rowspan="${m.r2 - m.r1 + 1}"` : ""} style="${css.join(";")}">${text}</td>`
      }
      html += "</tr>"
    }
    html += "</table>"
    const frame = document.createElement("iframe")
    frame.style.cssText = "position:fixed;inline-size:0;block-size:0;border:0;right:0;bottom:0"
    document.body.append(frame)
    const d = frame.contentDocument
    d.open()
    d.write(`<!DOCTYPE html><html><head><title>${s.name}</title><style>@page{margin:.5in}body{margin:0}</style></head><body><h3 style="font:bold 11pt Arial">${s.name}</h3>${html}</body></html>`)
    d.close()
    setTimeout(() => {
      frame.contentWindow.focus()
      frame.contentWindow.print()
      setTimeout(() => frame.remove(), 1000)
    }, 100)
  }

  /* ---------------- find / go to ---------------- */

  function findNext(needle) {
    if (!needle) return false
    const s = sheet()
    const n = needle.toLowerCase()
    const keys = [...s.cells.keys()].sort((a, b) => a - b)
    const start = key(sel.ar, sel.ac)
    const ordered = [...keys.filter((k) => k > start), ...keys.filter((k) => k <= start)]
    for (const k of ordered) {
      const cell = s.cells.get(k)
      if (displayText(cell).toLowerCase().includes(n) || String(cell.v ?? "").toLowerCase().includes(n)) {
        select(rowOf(k), colOf(k))
        return true
      }
    }
    return false
  }
  async function goTo() {
    const where = await promptModal("Go To", "Reference (like B7, or A1:C3):", addr(sel.ar, sel.ac))
    if (!where) return
    const range = parseRange(where)
    if (!range) return alertModal(`"${where}" is not a cell.\n\nIt might be a feeling.`, { icon: "warning" })
    select(range.r1, range.c1)
    if (range.r2 !== range.r1 || range.c2 !== range.c1) select(range.r2, range.c2, true)
  }

  /* ---------------- Stapleton the Stapler ---------------- */

  const said = new Set()
  function staplerSay(text, actions = []) {
    if (!state.stapler || !buddyEl) return
    buddyEl.querySelector(".bubble")?.remove()
    const bubble = document.createElement("div")
    bubble.className = "bubble"
    bubble.textContent = text
    const list = actions.length ? actions : [["OK", null]]
    for (const [label, fn] of list) {
      const b = Object.assign(document.createElement("button"), { textContent: label })
      b.addEventListener("click", () => {
        bubble.remove()
        fn?.()
        body.focus({ preventScroll: true })
      })
      bubble.append(b)
    }
    buddyEl.prepend(bubble)
    buddyEl.hidden = false
  }
  const hideStapler = () => {
    collect("office.goaway", "stapleton")
    state.stapler = false
    buddyEl.hidden = true
  }
  function staplerCheck(text) {
    if (!state.stapler) return
    for (const [re, line] of STAPLER_TRIGGERS) {
      if (!said.has(line) && re.test(text)) {
        said.add(line)
        staplerSay(line, [["Thanks, Stapleton", null], ["Go away, Stapleton", hideStapler]])
        return
      }
    }
  }

  /* ---------------- file handling ---------------- */

  function loadWorkbook(next) {
    if (!next.sheets.length) next.sheets.push(newSheet("Sheet1"))
    wb = next
    charts.clear()
    undoStack = []
    redoStack = []
    active = Math.max(0, wb.sheets.findIndex((s) => !s.hidden))
    switchSheet(active)
  }

  app
    .on("decode", async (fileAgent) => {
      root?.setAttribute("aria-busy", "true")
      status("Loading… crunching numbers… (the numbers are crunchy)", 0)
      try {
        const path = fileAgent.path ?? fileAgent.getName?.() ?? ""
        const { wb: next, format } = await openWorkbook(await readBinary(fileAgent), path)
        loadWorkbook(next)
        const cells = next.sheets.reduce((n, s) => n + s.cells.size, 0)
        const notes = {
          xlsx: "Opened Excel workbook.",
          xls: "Opened Excel 97-2003 workbook. Formulas show their last answer; we didn't ask how they got it.",
          ods: "Opened OpenDocument spreadsheet. Very open. Very documented.",
          csv: "Opened comma-separated values. The commas have been separated.",
        }
        status(`${notes[format]} ${cells.toLocaleString()} cells.`)
      } catch (err) {
        status("Could not open the file.")
        await alertModal(`Excellent 93 could not open this file.\n\n${err.message}`, { icon: "error" })
      } finally {
        root?.removeAttribute("aria-busy")
      }
    })
    .on("encode", async (path) => {
      endEdit(true)
      const ext = extOf(path)
      if (ext === "csv" || ext === "txt") {
        if (wb.sheets.length > 1) status(`Saved "${sheet().name}" as CSV. CSV can only hold one sheet; the others stayed behind.`)
        else status("Saved as CSV. All formatting has been separated, along with the commas.")
        return writeCSV(sheet(), displayText)
      }
      if (ext === "ods") {
        status("Saved as OpenDocument spreadsheet. Very open. Very documented. Charts stayed home.")
        return writeODS(wb, displayText)
      }
      status(ext === "xlsx" || !ext ? "Saved as Excel workbook." : `Saved in Excel (.xlsx) format. Charts are not saved; they were never real anyway.`)
      return writeXLSX(wb)
    })

  /* ---------------- menus ---------------- */

  const colorItems = (prop) =>
    COLORS.map(([name, hex]) => ({
      label: name,
      action: () => {
        if (prop === "bg") state.fill = hex
        else state.fontColor = hex
        paintSwatches()
        setStyle(prop, prop === "color" && hex === "000000" ? null : hex)
      },
    }))

  app.menubar = [
    app.menus.FileMenu(),
    {
      label: "Edit",
      content: [
        { label: "Undo", action: undo },
        { label: "Redo", action: redo },
        "---",
        { label: "Cut", action: () => copy(true) },
        { label: "Copy", action: () => copy(false) },
        { label: "Paste", action: paste },
        {
          label: "Paste Special…",
          action: () => alertModal("Paste Special options:\n\n• Values\n• Formats\n• Feelings\n• Regrets\n\nAll options are selected. They're all special.", { label: "Paste Special" }),
        },
        "---",
        { label: "Fill Down", action: fillDown },
        {
          label: "Clear",
          content: [
            { label: "All", action: () => change(() => eachSelected((_, r, c, k) => sheet().cells.delete(k))) },
            { label: "Contents", action: () => change(() => eachSelected((cell, r, c, k) => (cell.style ? Object.assign(cell, { t: "z", v: null, f: undefined, text: undefined }) : sheet().cells.delete(k)))) },
            { label: "Formats", action: () => change(() => eachSelected((cell) => (delete cell.style, delete cell.fmt))) },
          ],
        },
        "---",
        { label: "Select All", action: () => ((sel = { r1: 0, c1: 0, r2: MAX_ROWS - 1, c2: MAX_COLS - 1, ar: 0, ac: 0 }), updateBars(), render()) },
        app.registerAction({ label: "Find…", shortcut: "Ctrl+F", action: () => showFind() }),
        { label: "Go To…", action: goTo },
        "---",
        { label: "Rename Sheet…", action: () => renameSheet() },
        { label: "Delete Sheet", action: deleteSheet },
      ],
    },
    {
      label: "View",
      content: [
        { tag: "checkbox", name: "xl-formulabar", label: "Formula Bar", value: () => state.formulaBar, action: (e, t) => ((state.formulaBar = t.checked), applyView()) },
        { tag: "checkbox", name: "xl-statusbar", label: "Status Bar", value: () => state.statusBar, action: (e, t) => ((state.statusBar = t.checked), applyView()) },
        { tag: "checkbox", name: "xl-gridlines", label: "Gridlines", value: () => state.gridlines, action: (e, t) => ((state.gridlines = t.checked), applyView()) },
        "---",
        {
          label: "Zoom",
          content: [50, 75, 100, 150, 200].map((zoom) => ({
            tag: "radio",
            name: "xl-zoom",
            value: String(zoom),
            label: `${zoom}%${zoom === 200 ? " (for the back row)" : ""}`,
            checked: () => state.zoom === zoom,
            onchange: () => ((state.zoom = zoom), layout(), render()),
          })),
        },
        app.menus.fullscreen(),
        "---",
        { label: "Freeze Panes", action: () => alertModal("Panes frozen.\n\nPlease allow 4–6 hours to thaw before editing.", { label: "Freeze Panes" }) },
        { label: "Page Break Preview", action: () => alertModal("Page breaks:\n\nEverywhere. Especially between column G and column H.", { label: "Page Break Preview" }) },
      ],
    },
    {
      label: "Insert",
      content: [
        { label: "Rows", action: () => change(() => shiftRows(sel.r1, sel.r2 - sel.r1 + 1)) },
        { label: "Columns", action: () => change(() => shiftCols(sel.c1, Math.min(50, sel.c2 - sel.c1 + 1))) },
        { label: "Worksheet", action: () => addSheet() },
        "---",
        { label: "Chart…", action: chartWizard },
        {
          label: "Function…",
          action: async () => {
            const f = await listPicker("Paste Function", FUNCTION_LIST, "Insert")
            if (f) commit(sel.ar, sel.ac, f)
          },
        },
        {
          label: "Comment…",
          action: () => alertModal("Comment added:\n\n\"Per my last email…\"\n\n(All comments are this comment.)", { label: "Comment" }),
        },
      ],
    },
    {
      label: "Format",
      content: [
        {
          label: "Cells…",
          action: async () => {
            const fmt = await listPicker("Format Cells — Number", NUMBER_FORMATS, "Apply")
            if (fmt) setFormat(fmt)
          },
        },
        { label: "Bold", action: () => setStyle("b", true, { toggle: true }) },
        { label: "Italic", action: () => setStyle("i", true, { toggle: true }) },
        { label: "Underline", action: () => setStyle("u", true, { toggle: true }) },
        { label: "Strikethrough", action: () => setStyle("s", true, { toggle: true }) },
        { label: "Font Color", content: colorItems("color") },
        { label: "Fill Color", content: [...colorItems("bg"), "---", { label: "No Fill", action: () => setStyle("bg", null) }] },
        {
          label: "Alignment",
          content: [
            { label: "Left", action: () => setStyle("align", "left") },
            { label: "Center", action: () => setStyle("align", "center") },
            { label: "Right", action: () => setStyle("align", "right") },
            { label: "General", action: () => setStyle("align", null) },
            "---",
            { label: "Wrap Text", action: () => setStyle("wrap", true, { toggle: true }) },
            { label: "Merge and Center", action: mergeCenter },
          ],
        },
        {
          label: "Column",
          content: [
            {
              label: "Width…",
              action: async () => {
                const w = await promptModal("Column Width", "Width in pixels:", String(Math.round(sheet().colWidths.get(sel.ac) ?? sheet().defaultColWidth)))
                if (w && Number(w) >= 0) change(() => { for (let c = sel.c1; c <= Math.min(sel.c2, sel.c1 + 200); c++) sheet().colWidths.set(c, Math.min(2000, Number(w))) })
              },
            },
            { label: "AutoFit Selection", action: () => autoFit(sel.ac) },
            { label: "Hide", action: () => change(() => { for (let c = sel.c1; c <= Math.min(sel.c2, sel.c1 + 200); c++) sheet().hiddenCols.add(c) }) },
            { label: "Unhide", action: () => change(() => sheet().hiddenCols.clear()) },
          ],
        },
        {
          label: "Row",
          content: [
            {
              label: "Height…",
              action: async () => {
                const h = await promptModal("Row Height", "Height in pixels:", String(Math.round(sheet().rowHeights.get(sel.ar) ?? sheet().defaultRowHeight)))
                if (h && Number(h) >= 0) change(() => { for (let r = sel.r1; r <= Math.min(sel.r2, sel.r1 + 1000); r++) sheet().rowHeights.set(r, Math.min(800, Number(h))) })
              },
            },
            { label: "Hide", action: () => change(() => { for (let r = sel.r1; r <= Math.min(sel.r2, sel.r1 + 1000); r++) sheet().hiddenRows.add(r) }) },
            { label: "Unhide", action: () => change(() => sheet().hiddenRows.clear()) },
          ],
        },
        "---",
        {
          label: "AutoFormat…",
          action: async () => {
            const spec = await listPicker("AutoFormat", AUTOFORMATS, "Format")
            if (spec) autoFormat(spec)
          },
        },
      ],
    },
    {
      label: "Data",
      content: [
        { label: "Sort Ascending", action: () => sortRows(false) },
        { label: "Sort Descending", action: () => sortRows(true) },
        "---",
        { label: "Filter Out Bad News", action: filterBadNews },
        { label: "Show All (Including Bad News)", action: showAll },
        "---",
        { label: "PivotTable", action: pivot },
        {
          label: "Consolidate…",
          action: () => alertModal("Your 14 spreadsheets have been consolidated into one spreadsheet that nobody understands.\n\nCongratulations on your promotion.", { label: "Consolidate" }),
        },
        {
          label: "Get External Data",
          content: [
            { label: "From Fax…", action: () => collect("office.fax", "excellent") && alertModal("Waiting for fax…\n\nBEEEEP KSSSHHHH bwee-bwee KRRRRR\n\nReceived: 1 page, entirely black. It may be a spreadsheet. It may be a cat.", { label: "Fax" }) },
            { label: "From Gut…", action: gutFeeling },
            { label: "From Bob…", action: () => alertModal("Bob is out of the office until next Tuesday.\n\nBob is always out of the office until next Tuesday.", { label: "External Data" }) },
          ],
        },
      ],
    },
    {
      label: "TPS 93",
      content: [
        { label: "New TPS Report", action: newTPS },
        { label: "Attach New Cover Sheet", action: attachCover },
        { label: "Did You Get the Memo?", action: () => alertModal(pick(MEMOS), { label: "Memo", width: 380 }) },
        { label: "Come In on Saturday", action: () => (achieve("excellent.saturday"), alertModal(pick(SATURDAY), { label: "Calendar", icon: "warning" })) },
        "---",
        { label: "Make It Look Busy", action: makeBusy },
        { label: "Add More Decimal Places (Accuracy+)", action: accuracyPlus },
        { label: "Forecast Next Quarter", action: forecast },
        { label: "Replace Numbers with Gut Feeling", action: gutFeeling },
        {
          label: "Check for Circular References",
          action: () => {
            const cell = addr(Math.floor(Math.random() * Math.max(10, sheet().maxRow + 1)), Math.floor(Math.random() * Math.max(5, sheet().maxCol + 1)))
            achieve("excellent.circular")
            alertModal(`Circular reference found in cell ${cell}.\n\nThis spreadsheet refers to itself.\n\nIt is self-aware now.`, { label: "Circular Reference", icon: "warning" })
          },
        },
        "---",
        { tag: "checkbox", name: "xl-stapler", label: "Show Stapleton the Stapler", value: () => state.stapler, action: (e, t) => ((state.stapler = t.checked), (buddyEl.hidden = !t.checked), t.checked ? staplerSay(pick(STAPLER_TIPS)) : collect("office.goaway", "stapleton")) },
        {
          label: "Find My Stapler",
          action: () => {
            select(Math.floor(Math.random() * 40), Math.floor(Math.random() * 12))
            achieve("excellent.stapler")
            alertModal(`Stapler located in cell ${addr(sel.ar, sel.ac)}.\n\nIt's been moved to the basement. Along with your desk.`, { label: "Find My Stapler" })
          },
        },
        { label: "Print (Fits on One Page*)", action: () => collect("office.printers", "excellent") && alertModal(pick(PRINT_ERRORS) + "\n\n* It does not.", { label: "Print", icon: "error" }) },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "Help Topics",
          action: () =>
            alertModal(
              "Excellent 93 Help\n\n• Opens .xlsx, .xls, .ods and .csv files.\n• Saves as .xlsx, .ods or .csv.\n• Type in a cell to change it. Formulas are estimated, not calculated.\n• Double-click a sheet tab to rename it.\n• Drag the line between column letters to resize columns.\n• For anything else, there's a TPS report for that.",
              { label: "Help Topics", width: 380 },
            ),
        },
        { label: "Ask Stapleton", action: () => ((state.stapler = true), staplerSay(pick(STAPLER_TIPS))) },
        "---",
        app.menus.about(),
      ],
    },
  ]

  function fillDown() {
    if (sel.r1 === sel.r2) return status("Select a range to fill down into. Fill Down needs somewhere to go. Down, specifically.")
    const s = sheet()
    change(() => {
      for (let c = sel.c1; c <= Math.min(sel.c2, s.maxCol); c++) {
        const src = s.cells.get(key(sel.r1, c))
        for (let r = sel.r1 + 1; r <= Math.min(sel.r2, s.maxRow + 1000); r++) {
          if (src) setCell(s, r, c, { ...src, style: src.style ? { ...src.style } : undefined })
          else s.cells.delete(key(r, c))
        }
      }
    })
  }

  function showFind() {
    findBar.hidden = false
    const input = findBar.querySelector("input")
    input.focus()
    input.select()
  }

  function applyView() {
    if (!root) return
    root.querySelector(".xl-fbar").hidden = !state.formulaBar
    root.querySelector(".xl-status").hidden = !state.statusBar
    root.classList.toggle("no-grid", !state.gridlines)
    render()
  }

  /* ---------------- build ---------------- */

  function button(name, title, action, text) {
    const b = document.createElement("span")
    b.className = "xl-btn"
    b.title = title
    b.setAttribute("role", "button")
    b.setAttribute("aria-label", title)
    if (text) b.textContent = text
    else b.style.backgroundImage = iconURL(name)
    b.addEventListener("mousedown", (e) => e.preventDefault())
    b.addEventListener("click", action)
    toolButtons[name] = b
    return b
  }
  const sep = () => Object.assign(document.createElement("span"), { className: "xl-sep" })
  function paintSwatches() {
    if (toolButtons.fill) toolButtons.fill.style.backgroundImage = iconURL("fill", { "#FILL": `#${state.fill}` })
    if (toolButtons.fontColor) toolButtons.fontColor.style.backgroundImage = iconURL("fontColor", { "#FONT": `#${state.fontColor}` })
  }
  function swatchPop(prop) {
    return (e) => {
      root.querySelector(".xl-pop")?.remove()
      const pop = document.createElement("div")
      pop.className = "xl-pop"
      for (const [name, hex] of [...COLORS, ["No Fill / Automatic", null]]) {
        const sw = document.createElement("span")
        sw.title = name
        sw.style.background = hex ? `#${hex}` : "repeating-linear-gradient(45deg,#fff 0 3px,#f00 3px 4px)"
        sw.addEventListener("mousedown", (ev) => ev.preventDefault())
        sw.addEventListener("click", () => {
          pop.remove()
          if (hex) {
            if (prop === "bg") state.fill = hex
            else state.fontColor = hex
            paintSwatches()
          }
          setStyle(prop, hex)
        })
        pop.append(sw)
      }
      const r = e.currentTarget.getBoundingClientRect()
      const rr = root.getBoundingClientRect()
      pop.style.left = `${Math.min(r.left - rr.left, rr.width - 120)}px`
      pop.style.top = `${r.bottom - rr.top + 2}px`
      root.append(pop)
      setTimeout(() => document.addEventListener("mousedown", (ev) => !pop.contains(ev.target) && pop.remove(), { once: true }))
    }
  }

  function build(el) {
    root = el
    collect("office.suite", "excellent")
    if (!document.getElementById("xl93-style")) {
      const style = document.createElement("style")
      style.id = "xl93-style"
      style.textContent = CSS
      document.head.append(style)
    }

    /* toolbar */
    const toolbar = document.createElement("div")
    toolbar.className = "xl-bar"
    toolbar.append(
      button("new", "New Workbook", () => {
        loadWorkbook({ sheets: [newSheet("Sheet1"), newSheet("Sheet2"), newSheet("Sheet3")], date1904: false })
        status("New workbook. So many empty cells. So much potential.")
      }),
      button("open", "Open", () => app.openFile?.()),
      button("save", "Save", () => app.saveFile?.()),
      button("print", "Print", printSheet),
      sep(),
      button("cut", "Cut", () => copy(true)),
      button("copy", "Copy", () => copy(false)),
      button("paste", "Paste", paste),
      button("undo", "Undo", undo),
      sep(),
      button("sum", "AutoSum", () => {
        // sums the selection (or the numbers above the active cell), with feeling
        const c = sel.ac
        let top = sel.r1
        let bottom = sel.r2
        if (top === bottom) {
          bottom = top - 1
          top = bottom
          while (top > 0 && sheet().cells.get(key(top - 1, c))?.t === "n") top--
          if (bottom < 0) return status("Nothing above to add up. The sum of nothing is still a lot of nothing.")
        }
        const r = bottom + 1
        select(r, c)
        commit(r, c, `=SUM(${colName(c)}${top + 1}:${colName(c)}${bottom + 1})`)
      }),
      button("sortAsc", "Sort Ascending", () => sortRows(false)),
      button("sortDesc", "Sort Descending", () => sortRows(true)),
      button("chart", "Chart Wizard", chartWizard),
      sep(),
      button("bold", "Bold (Ctrl+B)", () => setStyle("b", true, { toggle: true }), "B"),
      button("italic", "Italic (Ctrl+I)", () => setStyle("i", true, { toggle: true }), "I"),
      button("underline", "Underline (Ctrl+U)", () => setStyle("u", true, { toggle: true }), "U"),
      sep(),
      button("left", "Align Left", () => setStyle("align", "left")),
      button("center", "Center", () => setStyle("align", "center")),
      button("right", "Align Right", () => setStyle("align", "right")),
      button("merge", "Merge and Center", mergeCenter),
      sep(),
      button("currency", "Currency Style", () => setFormat('"$"#,##0.00_);[Red]("$"#,##0.00)')),
      button("percent", "Percent Style", () => setFormat("0%")),
      button("comma", "Comma Style", () => setFormat("#,##0.00")),
      button("incDec", "Increase Decimal", () => changeDecimals(1)),
      button("decDec", "Decrease Decimal", () => changeDecimals(-1)),
      sep(),
      button("fill", "Fill Color", swatchPop("bg")),
      button("fontColor", "Font Color", swatchPop("color")),
    )
    toolButtons.italic.classList.add("i")
    toolButtons.underline.classList.add("u")
    paintSwatches()

    /* formula bar */
    const fbar = document.createElement("div")
    fbar.className = "xl-fbar"
    nameBox = Object.assign(document.createElement("input"), { className: "xl-name", title: "Name Box" })
    nameBox.addEventListener("keydown", (e) => {
      e.stopPropagation()
      if (e.key !== "Enter") return
      const range = parseRange(nameBox.value)
      if (range) {
        select(range.r1, range.c1)
        if (range.r2 !== range.r1 || range.c2 !== range.c1) select(range.r2, range.c2, true)
      } else status(`"${nameBox.value}" is not a cell. Excellent 93 does not do named ranges. It barely does unnamed ones.`)
      body.focus()
    })
    const fx = Object.assign(document.createElement("span"), { className: "xl-fx", textContent: "fx", title: "Insert Function" })
    fx.addEventListener("click", async () => {
      const f = await listPicker("Paste Function", FUNCTION_LIST, "Insert")
      if (f) commit(sel.ar, sel.ac, f)
    })
    formulaInput = Object.assign(document.createElement("input"), { className: "xl-formula", title: "Formula Bar", spellcheck: false })
    formulaInput.addEventListener("keydown", (e) => {
      e.stopPropagation()
      if (e.key === "Enter") {
        commit(sel.ar, sel.ac, formulaInput.value)
        select(sel.ar + 1, sel.ac)
        body.focus()
      } else if (e.key === "Escape") {
        updateBars()
        body.focus()
      }
    })
    fbar.append(nameBox, fx, formulaInput)

    /* find bar */
    findBar = document.createElement("div")
    findBar.className = "xl-findbar"
    findBar.hidden = true
    findBar.innerHTML = `<label>Find: <input type="text"></label><button type="button" name="next">Find Next</button><button type="button" name="close">Close</button>`
    const fInput = findBar.querySelector("input")
    const doFind = () => {
      if (!findNext(fInput.value)) status(`"${fInput.value}" was not found. Have you checked the other spreadsheet?`)
    }
    findBar.querySelector("[name=next]").addEventListener("click", doFind)
    findBar.querySelector("[name=close]").addEventListener("click", () => ((findBar.hidden = true), body.focus()))
    fInput.addEventListener("keydown", (e) => {
      e.stopPropagation()
      if (e.key === "Enter") doFind()
      if (e.key === "Escape") (findBar.hidden = true), body.focus()
    })

    /* grid */
    const grid = document.createElement("div")
    grid.className = "xl-grid"
    const corner = Object.assign(document.createElement("div"), { className: "xl-corner", title: "Select All" })
    corner.addEventListener("click", () => ((sel = { r1: 0, c1: 0, r2: MAX_ROWS - 1, c2: MAX_COLS - 1, ar: 0, ac: 0 }), updateBars(), render()))
    const colHead = Object.assign(document.createElement("div"), { className: "xl-colhead" })
    colHeadInner = document.createElement("div")
    colHead.append(colHeadInner)
    const rowHead = Object.assign(document.createElement("div"), { className: "xl-rowhead" })
    rowHeadInner = document.createElement("div")
    rowHead.append(rowHeadInner)
    body = Object.assign(document.createElement("div"), { className: "xl-body", tabIndex: 0 })
    body.setAttribute("role", "grid")
    body.setAttribute("aria-label", "Spreadsheet")
    sizer = Object.assign(document.createElement("div"), { className: "xl-sizer" })
    layer = Object.assign(document.createElement("div"), { className: "xl-layer" })
    sizer.append(layer)
    body.append(sizer)
    noteEl = Object.assign(document.createElement("div"), { className: "xl-note", hidden: true })
    grid.append(corner, colHead, rowHead, body, noteEl)
    body.addEventListener("scroll", render)

    // pointer: select cells, drag to extend
    const cellAt = (e) => {
      const box = body.getBoundingClientRect()
      const x = e.clientX - box.left + body.scrollLeft
      const y = e.clientY - box.top + body.scrollTop
      return { r: find(geo.rowY, y), c: find(geo.colX, x) }
    }
    body.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || e.target === editor) return
      const box = body.getBoundingClientRect()
      if (e.clientX - box.left > body.clientWidth || e.clientY - box.top > body.clientHeight) return // scrollbar
      endEdit(true)
      root.querySelector(".xl-pop")?.remove()
      const { r, c } = cellAt(e)
      select(r, c, e.shiftKey)
      body.focus({ preventScroll: true })
      const move = (ev) => {
        const p = cellAt(ev)
        if (p.r !== sel.fr || p.c !== sel.fc) select(p.r, p.c, true)
      }
      document.addEventListener("mousemove", move)
      document.addEventListener("mouseup", () => document.removeEventListener("mousemove", move), { once: true })
    })
    body.addEventListener("dblclick", (e) => {
      if (e.target.closest(".xl-chart")) return
      startEdit()
    })
    colHead.addEventListener("mousedown", (e) => {
      const grip = e.target.closest("[data-grip]")
      if (grip) {
        // drag to resize the column
        e.preventDefault()
        const c = Number(grip.dataset.grip)
        const startX = e.clientX
        const startW = sheet().colWidths.get(c) ?? sheet().defaultColWidth
        undoStack.push(snapshot())
        const move = (ev) => {
          sheet().colWidths.set(c, Math.max(0, Math.round(startW + (ev.clientX - startX) / z())))
          layout()
          render()
        }
        document.addEventListener("mousemove", move)
        document.addEventListener("mouseup", () => (document.removeEventListener("mousemove", move), markDirty()), { once: true })
        return
      }
      const h = e.target.closest("[data-col]")
      if (!h) return
      const c = Number(h.dataset.col)
      if (e.shiftKey) sel = { ...sel, c1: Math.min(sel.ac, c), c2: Math.max(sel.ac, c), r1: 0, r2: MAX_ROWS - 1 }
      else sel = { r1: 0, r2: MAX_ROWS - 1, c1: c, c2: c, ar: 0, ac: c }
      updateBars()
      render()
      body.focus({ preventScroll: true })
    })
    colHead.addEventListener("dblclick", (e) => {
      const grip = e.target.closest("[data-grip]")
      if (grip) autoFit(Number(grip.dataset.grip))
    })
    rowHead.addEventListener("mousedown", (e) => {
      const h = e.target.closest("[data-row]")
      if (!h) return
      const r = Number(h.dataset.row)
      if (e.shiftKey) sel = { ...sel, r1: Math.min(sel.ar, r), r2: Math.max(sel.ar, r), c1: 0, c2: MAX_COLS - 1 }
      else sel = { r1: r, r2: r, c1: 0, c2: MAX_COLS - 1, ar: r, ac: 0 }
      updateBars()
      render()
      body.focus({ preventScroll: true })
    })

    // keyboard
    body.addEventListener("keydown", (e) => {
      if (editor) return
      const ctrl = e.ctrlKey || e.metaKey
      const page = Math.max(1, Math.floor(body.clientHeight / (sheet().defaultRowHeight * z())) - 1)
      const from = e.shiftKey ? { r: sel.fr ?? sel.ar, c: sel.fc ?? sel.ac } : { r: sel.ar, c: sel.ac }
      const mm = geo.mergeAt.get(key(sel.ar, sel.ac))
      const moves = {
        ArrowUp: [-1, 0], ArrowDown: [mm && !e.shiftKey ? mm.r2 - mm.r1 + 1 : 1, 0],
        ArrowLeft: [0, -1], ArrowRight: [0, mm && !e.shiftKey ? mm.c2 - mm.c1 + 1 : 1],
        PageUp: [-page, 0], PageDown: [page, 0],
      }
      if (moves[e.key]) {
        e.preventDefault()
        let [dr, dc] = moves[e.key]
        if (ctrl) {
          // Ctrl+arrow: jump to the edge of the data
          const s = sheet()
          if (dr > 0) dr = s.maxRow - from.r
          if (dr < 0) dr = -from.r
          if (dc > 0) dc = s.maxCol - from.c
          if (dc < 0) dc = -from.c
        }
        return select(from.r + dr, from.c + dc, e.shiftKey)
      }
      if (e.key === "Home") return (e.preventDefault(), select(ctrl ? 0 : sel.ar, 0))
      if (e.key === "End" && ctrl) return (e.preventDefault(), select(sheet().maxRow, sheet().maxCol))
      if (e.key === "Enter") return (e.preventDefault(), select(sel.ar + (e.shiftKey ? -1 : 1), sel.ac))
      if (e.key === "Tab") return (e.preventDefault(), select(sel.ar, sel.ac + (e.shiftKey ? -1 : 1)))
      if (e.key === "F2") return (e.preventDefault(), startEdit())
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault()
        if (e.key === "Backspace") return startEdit("")
        return change(() => eachSelected((cell, r, c, k) => (cell.style ? Object.assign(cell, { t: "z", v: null, f: undefined, text: undefined }) : sheet().cells.delete(k))))
      }
      if (ctrl) {
        const k = e.key.toLowerCase()
        if (k === "z") return (e.preventDefault(), undo())
        if (k === "y") return (e.preventDefault(), redo())
        if (k === "b") return (e.preventDefault(), setStyle("b", true, { toggle: true }))
        if (k === "i") return (e.preventDefault(), setStyle("i", true, { toggle: true }))
        if (k === "u") return (e.preventDefault(), setStyle("u", true, { toggle: true }))
        if (k === "c") return copy(false)
        if (k === "x") return copy(true)
        if (k === "a") return (e.preventDefault(), (sel = { r1: 0, c1: 0, r2: MAX_ROWS - 1, c2: MAX_COLS - 1, ar: 0, ac: 0 }), updateBars(), render())
        if (k === "pagedown") return (e.preventDefault(), switchSheet((active + 1) % wb.sheets.length))
        if (k === "pageup") return (e.preventDefault(), switchSheet((active - 1 + wb.sheets.length) % wb.sheets.length))
        return
      }
      if (e.key.length === 1 && !e.altKey) {
        e.preventDefault()
        startEdit(e.key)
      }
    })
    body.addEventListener("paste", (e) => {
      if (editor) return
      e.preventDefault()
      pasteText(e.clipboardData.getData("text/plain"))
    })
    body.addEventListener("copy", (e) => {
      if (editor) return
      e.preventDefault()
      e.clipboardData.setData("text/plain", selectionTSV())
    })

    /* tabs and status */
    tabsEl = document.createElement("div")
    tabsEl.className = "xl-tabs"
    const statusbar = document.createElement("div")
    statusbar.className = "xl-status"
    statusMsg = Object.assign(document.createElement("div"), { className: "xl-msg", textContent: "Ready (ish)" })
    statusSel = document.createElement("div")
    const numEl = Object.assign(document.createElement("div"), { textContent: "NUM" })
    statusbar.append(statusMsg, statusSel, numEl)

    /* Stapleton */
    buddyEl = document.createElement("div")
    buddyEl.className = "xl-buddy"
    buddyEl.innerHTML = STAPLER_SVG
    buddyEl.hidden = !state.stapler
    buddyEl.querySelector("svg").addEventListener("click", () => staplerSay(pick(STAPLER_TIPS), [["Thanks, Stapleton", null], ["Go away, Stapleton", hideStapler]]))
    root.addEventListener("mousemove", (e) => {
      if (buddyEl.hidden) return
      const box = buddyEl.querySelector("svg").getBoundingClientRect()
      const dx = Math.max(-2, Math.min(2, (e.clientX - (box.left + 40)) / 50))
      const dy = Math.max(-2, Math.min(2, (e.clientY - (box.top + 30)) / 50))
      buddyEl.querySelectorAll(".pupil").forEach((p) => p.setAttribute("transform", `translate(${dx} ${dy})`))
    })

    root.append(toolbar, fbar, findBar, grid, tabsEl, statusbar, buddyEl)
    new ResizeObserver(render).observe(body)
    applyView()
    loadWorkbook(wb)
    if (!app.file && state.stapler && !state.greeted) {
      state.greeted = true
      setTimeout(() => staplerSay("Hi! I'm Stapleton the Stapler.\n\nI hold your TPS reports together. And I'm watching your numbers.", [["Hi, Stapleton!", null], ["Please go away", hideStapler]]), 400)
    }
    setTimeout(() => body.focus({ preventScroll: true }), 50)
  }

  return {
    tag: "div",
    class: { xl93: true },
    aria: { busy: Boolean(app.file) },
    created(el) {
      build(el)
    },
  }
}
