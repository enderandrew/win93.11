import { alert as uiAlert } from "../../../../42/ui/layout/dialog.js"
import { extractBlocks, blocksToText, sanitize, runsToHTML, escapeHTML } from "./lib/content.js"
import { rtfToHTML, blocksToRTF } from "./lib/rtf.js"
import { parseDOCX, blocksToDOCX } from "./lib/docx.js"
import { parseDOC } from "./lib/doc.js"
import { parseODT, blocksToODT, isODT } from "./lib/odt.js"
import { CLIPART, svgDataURL, toPNG } from "./lib/clipart.js"
import {
  pick, replaceWords, Y1998, THESAURUS, WORDY, FILLER, TACKY_TRIGGERS, TACKY_TIPS, TEMPLATES, OBJECTS, SPELLING, PRINT_ERRORS,
} from "./lib/parody.js"
import { achievements } from "../../../../42/api/os/achievements.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achieve = (id) => achievements.unlock(id).catch(() => {})
const collect = (track, key) => achievements.collect(track, key).catch(() => {})

/* ------------------------------------------------------------------ */

const FONTS = [
  "Times New Roman", "Arial", "Courier New", "Comic Sans MS", "Georgia", "Impact", "Tahoma", "Trebuchet MS", "Verdana",
  "Wingdings", "Papyrus",
]
const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72]
const DEFAULT_FONT = "Times New Roman"
const DEFAULT_SIZE = 12
const COLORS = [
  ["Black", "#000000"], ["Maroon", "#800000"], ["Green", "#008000"], ["Olive", "#808000"], ["Navy", "#000080"],
  ["Purple", "#800080"], ["Teal", "#008080"], ["Gray", "#808080"], ["Silver", "#C0C0C0"], ["Red", "#FF0000"],
  ["Lime", "#00FF00"], ["Yellow", "#FFFF00"], ["Blue", "#0000FF"], ["Fuchsia", "#FF00FF"], ["Aqua", "#00FFFF"],
  ["White", "#FFFFFF"],
]

const ICONS = {
  new: `<path d="M3 1h7l3 3v11H3z" fill="#fff" stroke="#000"/><path d="M10 1v3h3" fill="none" stroke="#000"/>`,
  open: `<path d="M1 4h5l1 1h7v9H1z" fill="#ffd94a" stroke="#000"/><path d="M1 14l3-6h12l-2 6z" fill="#ffeb8a" stroke="#000"/>`,
  save: `<path d="M1 1h12l2 2v12H1z" fill="#2340a0" stroke="#000"/><rect x="4" y="1" width="8" height="5" fill="#ccc"/><rect x="3" y="9" width="10" height="6" fill="#fff"/>`,
  print: `<rect x="4" y="1" width="8" height="5" fill="#fff" stroke="#000"/><rect x="1" y="6" width="14" height="6" fill="#c0c0c0" stroke="#000"/><rect x="4" y="10" width="8" height="5" fill="#fff" stroke="#000"/><rect x="12" y="7" width="2" height="1" fill="#0a0"/>`,
  find: `<circle cx="6" cy="6" r="4.5" fill="#bdf" stroke="#000" stroke-width="1.5"/><path d="M9 9l5.5 5.5" stroke="#000" stroke-width="2.5"/>`,
  cut: `<circle cx="4" cy="12" r="2.5" fill="none" stroke="#000" stroke-width="1.4"/><circle cx="12" cy="12" r="2.5" fill="none" stroke="#000" stroke-width="1.4"/><path d="M5.5 10L11 1M10.5 10L5 1" stroke="#000" stroke-width="1.3"/>`,
  copy: `<path d="M1 1h6l2 2v8H1z" fill="#fff" stroke="#000"/><path d="M7 5h6l2 2v8H7z" fill="#fff" stroke="#000"/>`,
  paste: `<rect x="2" y="2" width="10" height="13" fill="#b07a3a" stroke="#000"/><rect x="5" y="1" width="4" height="3" fill="#ccc" stroke="#000"/><path d="M7 7h8v8H7z" fill="#fff" stroke="#000"/>`,
  undo: `<path d="M4 6h6a4 4 0 0 1 0 8H6" fill="none" stroke="#000" stroke-width="2"/><path d="M1 6l4-4v8z" fill="#000"/>`,
  date: `<rect x="1" y="3" width="14" height="12" fill="#fff" stroke="#000"/><rect x="1" y="3" width="14" height="3" fill="#c00"/><path d="M4 9h2v2H4zM7 9h2v2H7zM10 9h2v2h-2zM4 12h2v2H4z" fill="#000"/>`,
  bullets: `<circle cx="2.5" cy="3.5" r="1.5"/><circle cx="2.5" cy="8" r="1.5"/><circle cx="2.5" cy="12.5" r="1.5"/><path d="M6 3.5h9M6 8h9M6 12.5h9" stroke="#000"/>`,
  numbers: `<text x="0" y="5.5" font-size="5.5" font-family="Arial">1.</text><text x="0" y="10" font-size="5.5" font-family="Arial">2.</text><text x="0" y="14.5" font-size="5.5" font-family="Arial">3.</text><path d="M6 3.5h9M6 8h9M6 12.5h9" stroke="#000"/>`,
  left: `<path d="M1 2h14M1 5h9M1 8h14M1 11h9M1 14h14" stroke="#000"/>`,
  center: `<path d="M1 2h14M4 5h8M1 8h14M4 11h8M1 14h14" stroke="#000"/>`,
  right: `<path d="M1 2h14M6 5h9M1 8h14M6 11h9M1 14h14" stroke="#000"/>`,
  justify: `<path d="M1 2h14M1 5h14M1 8h14M1 11h14M1 14h8" stroke="#000"/>`,
  color: `<path d="M3 11L7 1h2l4 10h-2l-1-3H6l-1 3zM6.7 6.3h2.6L8 2.8z" fill="#000"/><rect x="1" y="12.5" width="14" height="3" fill="var(--wp-swatch, #f00)" stroke="#000" stroke-width=".5"/>`,
  highlight: `<path d="M9 1l5 5-6 6-5-5z" fill="#ffe600" stroke="#000"/><path d="M3 7l5 5-2 1-4-4z" fill="#555"/><rect x="1" y="13" width="14" height="2.5" fill="var(--wp-hl, #ff0)" stroke="#000" stroke-width=".5"/>`,
}
// Colors in the icons are written var(--name, fallback); fill them in here
const iconSVG = (name, vars = {}) => {
  const body = ICONS[name].replace(/var\((--[\w-]+),\s*([^)]+)\)/g, (m, v, fallback) => vars[v] ?? fallback)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">${body}</svg>`
}
const iconURL = (name, vars) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(iconSVG(name, vars))}")`

const CSS = `
.wp93 { display:flex; flex-direction:column; block-size:100%; min-block-size:0; background:#c0c0c0; font: 12px Tahoma, "MS Sans Serif", Arial, sans-serif; color:#000; position:relative; }
.wp93 * { box-sizing: border-box; }
/* Windows 93.11 styles every <button> and <svg> globally, so the toolbar is built from spans */
.wp93 .wp-bar { display:flex; align-items:center; gap:2px; padding:2px 3px; min-block-size:28px; overflow:visible; border-bottom:1px solid #808080; box-shadow: inset 0 1px #fff; flex:0 0 auto; flex-wrap:wrap; }
.wp93 .wp-bar[hidden], .wp93 .wp-ruler[hidden], .wp93 .wp-status[hidden], .wp93 .wp-find[hidden] { display:none !important; }
.wp93 .wp-btn { display:inline-grid; place-items:center; flex:0 0 auto; box-sizing:border-box; inline-size:23px; block-size:22px; margin:0; padding:0;
  line-height:1; border:1px solid transparent; background: transparent no-repeat center / 16px 16px; color:#000; cursor:default; user-select:none; }
.wp93 .wp-btn:hover { border-color:#fff #808080 #808080 #fff; }
.wp93 .wp-btn:active, .wp93 .wp-btn.on { border-color:#808080 #fff #fff #808080; background-color:#e0e0e0; }
.wp93 .wp-btn b, .wp93 .wp-btn i, .wp93 .wp-btn u { font: bold 14px/1 "Times New Roman", serif; }
.wp93 .wp-btn i { font-weight:normal; font-style:italic; }
.wp93 .wp-btn u { font-weight:normal; text-decoration: underline; }
.wp93 .wp-sep { inline-size:2px; block-size:20px; margin:0 3px; border-left:1px solid #808080; border-right:1px solid #fff; }
.wp93 .wp-bar select { block-size:21px; font: 12px Tahoma, Arial, sans-serif; }
.wp93 .wp-bar select { flex:0 0 auto !important; min-inline-size:0 !important; max-inline-size:none !important; margin:0 !important; }
.wp93 .wp-bar select.wp-font { inline-size:150px !important; }
.wp93 .wp-bar select.wp-size { inline-size:52px !important; }
.wp93 .wp-ruler { flex:0 0 auto; block-size:22px; position:relative; overflow:hidden; background:#c0c0c0; border-bottom:1px solid #808080; }
.wp93 .wp-ruler-strip { position:absolute; inset:3px 0 3px var(--ruler-left, 20px); inline-size: var(--ruler-width, 624px); background:#fff; border:1px solid #808080;
  background-image: repeating-linear-gradient(90deg, #000 0 1px, transparent 1px 96px), repeating-linear-gradient(90deg, #000 0 1px, transparent 1px 12px);
  background-size: 100% 100%, 100% 4px; background-repeat: no-repeat, repeat-x; background-position: 0 0, 0 100%; }
.wp93 .wp-ruler-strip span { position:absolute; top:0; font: 9px Arial, sans-serif; transform: translateX(-50%); }
.wp93 .wp-ruler-strip .wp-tri { position:absolute; bottom:-1px; inline-size:0; block-size:0; border:5px solid transparent; border-bottom-color:#000; transform: translateX(-5px); }
.wp93 .wp-scroll { flex:1 1 0; min-block-size:0; overflow:auto; background:#808080; border:2px inset #fff; border-color:#808080 #fff #fff #808080; }
.wp93 .wp-page { min-block-size:100%; background:#fff; padding: 8px 20px 40px; outline:none; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 48px;
  font-family: "${DEFAULT_FONT}", serif; font-size:${DEFAULT_SIZE}pt; line-height:1.15; color:#000; cursor:text; }
.wp93.ruler-wrap .wp-page { inline-size: calc(var(--ruler-width, 624px) + 40px); min-block-size:100%; margin:0; box-shadow: 2px 2px 0 #404040; }
.wp93.page-view .wp-scroll { padding:16px; }
.wp93.page-view .wp-page { inline-size: calc(var(--ruler-width, 624px) + 120px); padding: 60px; margin: 0 auto; min-block-size: 1056px; box-shadow: 3px 3px 0 #000; }
.wp93 .wp-page p, .wp93 .wp-page div { margin:0; }
.wp93 .wp-page h1 { font-size: 20pt; margin: 6px 0; }
.wp93 .wp-page h2 { font-size: 16pt; margin: 6px 0; }
.wp93 .wp-page h3, .wp93 .wp-page h4, .wp93 .wp-page h5, .wp93 .wp-page h6 { font-size: 13pt; margin: 4px 0; }
.wp93 .wp-page ul, .wp93 .wp-page ol { margin: 0; padding-inline-start: 36px; }
.wp93 .wp-page img { max-inline-size:100%; vertical-align: bottom; }
.wp93 .wp-page img.wp-picked { outline: 2px dashed #000080; }
.wp93 .wp-page a { color:#0000ff; }
.wp93 .wp-page hr { border:0; border-top:1px solid #000; margin: 6px 0; }
.wp93 .wp-page table { border-collapse: collapse; }
.wp93 .wp-page td, .wp93 .wp-page th { border:1px solid #808080; padding: 2px 4px; }
.wp93 .wp-page .wp-blink { animation: wp-blink 1s steps(1) infinite; }
@keyframes wp-blink { 50% { visibility: hidden; } }
.wp93 .wp-page.wp-comic, .wp93 .wp-page.wp-comic * { font-family: "Comic Sans MS", "Comic Sans", "Chalkboard SE", cursive !important; }
.wp93 .wp-status { flex:0 0 auto; display:flex; gap:2px; padding:2px; font-size:11px; }
.wp93 .wp-status > div { border:1px solid; border-color:#808080 #fff #fff #808080; padding:1px 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.wp93 .wp-status .wp-msg { flex:1 1 auto; }
.wp93 .wp-status .wp-caps { inline-size:40px; text-align:center; }
.wp93 .wp-find { display:flex; gap:4px; align-items:center; padding:3px 4px; border-bottom:1px solid #808080; flex:0 0 auto; flex-wrap:wrap; }
.wp93 .wp-find input[type=text] { inline-size: 130px; block-size:20px; }
.wp93 .wp-find button { block-size:21px; padding:0 6px; min-inline-size:0; }
.wp93 .wp-find .wp-x { margin-inline-start:auto; inline-size:21px; }
.wp93 .wp-swatches { display:grid; grid-template-columns: repeat(8, 18px); gap:3px; padding:4px; }
.wp93 .wp-swatches button { inline-size:18px; block-size:18px; min-inline-size:0; padding:0; border:1px solid #000; }
.wp93 .wp-pop { position:absolute; z-index:20; background:#c0c0c0; border:2px outset #fff; box-shadow: 2px 2px 0 #000; }
/* dialogs drawn inside the window */
.wp93 .wp-modal { position:absolute; inset:0; z-index:30; display:grid; place-items:center; background: rgb(0 0 0 / 0.15); }
.wp93 .wp-dialog { background:#c0c0c0; border:2px outset #fff; box-shadow: 2px 2px 0 #000; min-inline-size: 260px; max-inline-size: 92%; max-block-size: 92%; display:flex; flex-direction:column; }
.wp93 .wp-dialog header { background: linear-gradient(90deg, #000080, #1084d0); color:#fff; font-weight:bold; padding: 3px 6px; display:flex; justify-content:space-between; align-items:center; }
.wp93 .wp-dialog header button { inline-size:16px; block-size:14px; min-inline-size:0; padding:0; font: bold 10px Arial; line-height: 1; }
.wp93 .wp-dialog .wp-body { padding: 8px; overflow:auto; display:flex; flex-direction:column; gap:6px; }
.wp93 .wp-dialog footer { display:flex; gap:6px; justify-content:flex-end; padding: 0 8px 8px; }
.wp93 .wp-dialog footer button { min-inline-size: 72px; }
.wp93 .wp-list { background:#fff; border:2px inset #fff; border-color:#808080 #fff #fff #808080; min-block-size: 120px; max-block-size: 220px; overflow:auto; }
.wp93 .wp-list div { padding: 1px 4px; cursor:default; white-space:nowrap; }
.wp93 .wp-list div.sel { background:#000080; color:#fff; }
.wp93 .wp-gallery { display:grid; grid-template-columns: repeat(3, 110px); gap:6px; background:#fff; border:2px inset #fff; padding:6px; max-block-size: 280px; overflow:auto; }
.wp93 .wp-gallery button { block-size: 104px; min-inline-size:0; padding: 4px; display:flex; flex-direction:column; align-items:center; gap:2px; background:#fff; border:1px solid transparent; box-shadow:none; font-size:10px; }
.wp93 .wp-gallery button:hover, .wp93 .wp-gallery button:focus { border:1px dotted #000; background:#e8e8ff; }
.wp93 .wp-gallery img { max-inline-size: 90px; max-block-size: 72px; }
/* Tacky the Thumbtack */
.wp93 .wp-tacky { position:absolute; right:22px; bottom:30px; z-index:15; display:flex; align-items:flex-end; gap:4px; pointer-events:none; }
.wp93 .wp-tacky > * { pointer-events:auto; }
.wp93 .wp-tacky .bubble { position:relative; inline-size: 210px; background:#ffffc8; border:1px solid #000; border-radius:8px; padding:8px; font-size:11px; white-space:pre-wrap; box-shadow: 2px 2px 0 rgb(0 0 0 / .4); animation: wp-pop .25s ease-out; }
.wp93 .wp-tacky .bubble::after { content:""; position:absolute; right:-9px; bottom:18px; border:8px solid transparent; border-left-color:#000; border-right:0; }
.wp93 .wp-tacky .bubble button { display:block; inline-size:100%; margin-top:4px; text-align:left; font-size:11px; }
.wp93 .wp-tacky svg { inline-size:56px; block-size:72px; animation: wp-bob 2.4s ease-in-out infinite; cursor:pointer; filter: drop-shadow(2px 3px 0 rgb(0 0 0 / .35)); }
@keyframes wp-bob { 50% { transform: translateY(-4px) rotate(-4deg); } }
@keyframes wp-pop { from { transform: scale(.6); opacity:0; } }
@media print { .wp93 { display:none } }
`

const TACKY_SVG = `<svg viewBox="0 0 56 72" aria-label="Tacky the Thumbtack">
  <path d="M28 44 L28 70" stroke="#888" stroke-width="3" stroke-linecap="round"/>
  <path d="M10 40 h36 l-6 -8 h-24z" fill="#b00" stroke="#000" stroke-width="2"/>
  <path d="M18 32 L20 12 h16 l2 20z" fill="#e22" stroke="#000" stroke-width="2"/>
  <ellipse cx="28" cy="10" rx="13" ry="7" fill="#f44" stroke="#000" stroke-width="2"/>
  <ellipse cx="23" cy="22" rx="4.5" ry="5.5" fill="#fff" stroke="#000" stroke-width="1.5"/><ellipse cx="34" cy="22" rx="4.5" ry="5.5" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle class="pupil" cx="24" cy="23" r="2"/><circle class="pupil" cx="35" cy="23" r="2"/>
  <path d="M19 15 l7 2 M38 15 l-7 2" stroke="#000" stroke-width="1.5"/>
</svg>`

/* Read a file's bytes, however this version of the file agent provides them */
async function readBinary(fileAgent) {
  for (const m of ["getArrayBuffer", "arrayBuffer"]) {
    if (typeof fileAgent[m] === "function") return fileAgent[m]()
  }
  for (const m of ["getBlob", "blob", "getFile"]) {
    if (typeof fileAgent[m] === "function") return (await fileAgent[m]()).arrayBuffer()
  }
  if (typeof fileAgent.getText === "function") return new TextEncoder().encode(await fileAgent.getText()).buffer
  throw new Error("Don't know how to read this file.")
}

const extOf = (path) => (/\.([a-z0-9]+)$/i.exec(String(path ?? ""))?.[1] ?? "").toLowerCase()

/** Work out what a file is from its first bytes (falling back to its name) and turn it into editor HTML */
export async function fileToHTML(buffer, path = "") {
  const bytes = new Uint8Array(buffer)
  const head = String.fromCharCode(...bytes.subarray(0, 8))
  const ext = extOf(path)
  if (head.startsWith("{\\rtf")) return { html: rtfToHTML(new TextDecoder("windows-1252").decode(bytes)), format: "rtf" }
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    if (isODT(bytes)) return { html: runsToHTML(await parseODT(buffer)), format: "odt" }
    return { html: runsToHTML(await parseDOCX(buffer)), format: "docx" }
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) return { html: runsToHTML(parseDOC(buffer)), format: "doc" }
  let text
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    text = new TextDecoder("windows-1252").decode(bytes)
  }
  text = text.replace(/^\uFEFF/, "")
  if (ext === "html" || ext === "htm" || /^\s*<(!doctype|html|body|p|div|h\d)\b/i.test(text)) {
    return { html: normalizeHTML(sanitize(text)), format: "html" }
  }
  const html = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => `<p>${line ? escapeHTML(line) : "<br>"}</p>`)
    .join("")
  return { html, format: "txt" }
}

// HTML files carry indentation and newlines that pre-wrap would show; collapse them
function normalizeHTML(html) {
  const div = document.createElement("div")
  div.innerHTML = html
  const walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT)
  const empty = []
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.parentElement?.closest("pre")) continue
    n.nodeValue = n.nodeValue.replace(/\s+/g, " ")
    if (n.nodeValue === " " && (!n.previousSibling || !n.nextSibling || /^(P|DIV|UL|OL|LI|TABLE|TR|TD|TH|TBODY|H\d|BR)$/.test(n.previousSibling?.nodeName ?? "") || /^(P|DIV|UL|OL|LI|TABLE|TR|TD|TH|TBODY|H\d)$/.test(n.nextSibling?.nodeName ?? ""))) empty.push(n)
  }
  empty.forEach((n) => n.remove())
  return div.innerHTML
}

/* ------------------------------------------------------------------ */

/**
 * @param {import("42/api/os/App.js").App} app
 */
export async function renderApp(app) {
  let root
  let page
  let scroller
  let statusMsg
  let statusWords
  let statusCaps
  let fontSel
  let sizeSel
  let findBar
  let tackyEl
  let savedRange = null
  const toolButtons = {}

  const state = await app.initState({
    toolbar: true,
    formatbar: true,
    ruler: true,
    statusbar: true,
    wrap: "window", // window | ruler | page
    tacky: true,
    comic: false,
    greeted: false,
    color: "#FF0000",
    highlight: "#FFFF00",
  })

  const alertModal = async (message, options = {}) => {
    const fn = uiAlert || window.sys42?.alert
    if (fn) {
      await fn(
        { tag: "div", style: "white-space: pre-wrap; line-height: 1.4", content: message },
        { label: options.label ?? "WordPad 93", icon: options.icon ?? "info", opener: page, signal: app.signal, width: options.width ?? 360 },
      )
    } else window.alert(message)
    page?.focus()
  }

  const status = (text, ms = 4000) => {
    if (!statusMsg) return
    statusMsg.textContent = text
    clearTimeout(status.timer)
    if (ms) status.timer = setTimeout(() => (statusMsg.textContent = "For Help, press F1. For no help, press F2."), ms)
  }

  /* ---------------- selection helpers ---------------- */

  const inPage = (node) => node && page.contains(node.nodeType === 1 ? node : node.parentNode)
  function rememberSelection() {
    const sel = page.ownerDocument.getSelection()
    if (sel.rangeCount && inPage(sel.anchorNode)) savedRange = sel.getRangeAt(0).cloneRange()
  }
  function restoreSelection() {
    page.focus({ preventScroll: true })
    if (!savedRange) return
    const sel = page.ownerDocument.getSelection()
    sel.removeAllRanges()
    sel.addRange(savedRange)
  }
  const exec = (cmd, value = null, css = true) => {
    restoreSelection()
    page.ownerDocument.execCommand("styleWithCSS", false, css)
    const ok = page.ownerDocument.execCommand(cmd, false, value)
    rememberSelection()
    updateUI()
    return ok
  }

  function setFontSize(pt) {
    restoreSelection()
    const doc = page.ownerDocument
    doc.execCommand("styleWithCSS", false, false)
    doc.execCommand("fontSize", false, "7")
    const made = []
    for (const font of page.querySelectorAll('font[size="7"]')) {
      const span = doc.createElement("span")
      made.push(span)
      span.style.fontSize = `${pt}pt`
      span.append(...font.childNodes)
      font.replaceWith(span)
      // nested sizes inside the new span would win; drop them
      span.querySelectorAll("[style*='font-size']").forEach((el) => (el.style.fontSize = ""))
    }
    for (const el of page.querySelectorAll("[style*='xxx-large']")) el.style.fontSize = `${pt}pt`
    // the <font> tags the selection pointed into are gone: select the new spans
    if (made.length) {
      const r = doc.createRange()
      r.setStartBefore(made[0])
      r.setEndAfter(made[made.length - 1])
      const sel = doc.getSelection()
      sel.removeAllRanges()
      sel.addRange(r)
    }
    rememberSelection()
    updateUI()
  }

  function setFontName(name) {
    exec("fontName", name)
  }

  /* Transform the selected text (or the whole document if nothing is selected).
     fn(textNode) changes text in place; or, given perChar, returns a node per character.
     Goes through insertHTML so Edit → Undo can take it back. */
  function transformText(fn, { whole = false } = {}) {
    restoreSelection()
    const doc = page.ownerDocument
    const sel = doc.getSelection()
    if (!sel.rangeCount || !inPage(sel.anchorNode) || sel.isCollapsed || whole) {
      const r = doc.createRange()
      r.selectNodeContents(page)
      sel.removeAllRanges()
      sel.addRange(r)
    }
    const range = sel.getRangeAt(0)
    const all = range.toString().length >= page.textContent.length && page.textContent.length > 0
    const holder = doc.createElement("div")
    holder.append(range.cloneContents())
    const texts = []
    const walker = doc.createTreeWalker(holder, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n)
    texts.forEach(fn)
    if (!holder.textContent.trim() && !holder.querySelector("img")) {
      status("Select some text first. Or type some. Typing is the main thing.")
      return
    }
    if (all) {
      // Replacing everything: keep paragraphs intact
      doc.execCommand("selectAll")
    }
    doc.execCommand("styleWithCSS", false, true)
    doc.execCommand("insertHTML", false, holder.innerHTML)
    rememberSelection()
    updateUI()
    countWords()
  }

  const mapText = (fn) => (node) => (node.nodeValue = fn(node.nodeValue))

  // Split a text node into one span per letter, styled by style(char, index)
  function perLetter(style) {
    let k = 0
    return (node) => {
      const frag = node.ownerDocument.createDocumentFragment()
      for (const ch of node.nodeValue) {
        if (/\s/.test(ch)) {
          frag.append(ch)
          continue
        }
        const span = node.ownerDocument.createElement("span")
        const look = style(ch, k++)
        // change the letter itself, so the case survives saving
        span.textContent = look.upper === undefined ? ch : look.upper ? ch.toUpperCase() : ch.toLowerCase()
        delete look.upper
        Object.assign(span.style, look)
        frag.append(span)
      }
      node.replaceWith(frag)
    }
  }

  /* ---------------- dialogs drawn inside the window ---------------- */

  function modal(title, body, buttons = [{ label: "OK", value: true }], { width } = {}) {
    return new Promise((resolve) => {
      const wrap = document.createElement("div")
      wrap.className = "wp-modal"
      const dlg = document.createElement("div")
      dlg.className = "wp-dialog"
      dlg.setAttribute("role", "dialog")
      dlg.setAttribute("aria-label", title)
      if (width) dlg.style.inlineSize = `${width}px`
      const header = document.createElement("header")
      const close = Object.assign(document.createElement("button"), { textContent: "✕", title: "Close" })
      header.append(title, close)
      const bodyEl = document.createElement("div")
      bodyEl.className = "wp-body"
      if (typeof body === "string") bodyEl.style.whiteSpace = "pre-wrap", (bodyEl.textContent = body)
      else bodyEl.append(body)
      const footer = document.createElement("footer")
      const done = (value) => {
        wrap.remove()
        restoreSelection()
        resolve(value)
      }
      for (const b of buttons) {
        const btn = Object.assign(document.createElement("button"), { textContent: b.label })
        btn.addEventListener("click", () => done(typeof b.value === "function" ? b.value() : b.value))
        footer.append(btn)
      }
      close.addEventListener("click", () => done(false))
      wrap.addEventListener("keydown", (e) => {
        if (e.key === "Escape") e.stopPropagation(), done(false)
      })
      dlg.append(header, bodyEl, footer)
      wrap.append(dlg)
      root.append(wrap)
      ;(dlg.querySelector("[autofocus]") ?? footer.querySelector("button"))?.focus()
      wrap.done = done
    })
  }

  function listPicker(title, items, okLabel = "OK") {
    const list = document.createElement("div")
    list.className = "wp-list"
    list.tabIndex = 0
    let selected = 0
    items.forEach(([label], i) => {
      const row = document.createElement("div")
      row.textContent = label
      row.className = i === 0 ? "sel" : ""
      row.addEventListener("click", () => {
        list.querySelector(".sel")?.classList.remove("sel")
        row.classList.add("sel")
        selected = i
      })
      row.addEventListener("dblclick", () => list.closest(".wp-modal")?.done(items[i][1]))
      list.append(row)
    })
    list.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        selected = Math.max(0, Math.min(items.length - 1, selected + (e.key === "ArrowDown" ? 1 : -1)))
        list.querySelector(".sel")?.classList.remove("sel")
        list.children[selected].classList.add("sel")
        list.children[selected].scrollIntoView({ block: "nearest" })
      } else if (e.key === "Enter") list.closest(".wp-modal")?.done(items[selected][1])
    })
    list.setAttribute("autofocus", "")
    return modal(title, list, [{ label: okLabel, value: () => items[selected][1] }, { label: "Cancel", value: false }])
  }

  /* ---------------- file handling ---------------- */

  function loadHTML(html) {
    page.innerHTML = html || "<p><br></p>"
    page.scrollTop = 0
    savedRange = null
    countWords()
  }

  app
    .on("decode", async (fileAgent) => {
      root?.setAttribute("aria-busy", "true")
      status("Loading… (please do not unplug the modem)", 0)
      try {
        const path = fileAgent.path ?? fileAgent.getName?.() ?? ""
        const { html, format } = await fileToHTML(await readBinary(fileAgent), path)
        loadHTML(html)
        const notes = {
          rtf: "Opened Rich Text Format document.",
          docx: "Opened Word document. Some fancy bits may have stayed in Word.",
          odt: "Opened OpenDocument Text. Some fancy bits may have stayed in LibreOffice.",
          doc: "Opened Word 97-2003 document. Pictures and tables stayed home.",
          html: "Opened web page. Scripts were removed for your safety and our sanity.",
          txt: "Opened text document. It's very plain. You could fix that.",
        }
        status(notes[format])
      } catch (err) {
        loadHTML("")
        status("Could not open the file.")
        await alertModal(`WordPad 93 could not open this file.\n\n${err.message}`, { icon: "error" })
      } finally {
        root?.removeAttribute("aria-busy")
      }
    })
    .on("encode", async (path) => {
      const ext = extOf(path) || "rtf"
      collect("wordpad.formats", ext === "htm" ? "html" : ext)
      const blocks = extractBlocks(page)
      const title = String(path ?? "Document").split("/").pop()
      switch (ext) {
        case "docx":
          status("Saved as Word document.")
          return blocksToDOCX(blocks, { defaultFont: DEFAULT_FONT, defaultSize: DEFAULT_SIZE, title })
        case "odt":
          status("Saved as OpenDocument Text. Very open. Very documented.")
          return blocksToODT(blocks, { defaultFont: DEFAULT_FONT, defaultSize: DEFAULT_SIZE, title })
        case "txt":
          status("Saved as text. All that lovely formatting is gone. Gone!")
          return blocksToText(blocks)
        case "html":
        case "htm":
          status("Saved as a home page. Don't forget the guestbook.")
          return `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>${escapeHTML(title)}</title>\n<meta name="generator" content="WordPad 93">\n</head>\n<body style="font-family:'${DEFAULT_FONT}',serif;font-size:${DEFAULT_SIZE}pt;white-space:pre-wrap">\n${page.innerHTML}\n</body>\n</html>\n`
        case "doc":
          status("Saved as RTF wearing a .doc costume. Word will open it just fine.")
          return blocksToRTF(blocks, { defaultFont: DEFAULT_FONT })
        default:
          status("Saved as Rich Text Format.")
          return blocksToRTF(blocks, { defaultFont: DEFAULT_FONT })
      }
    })

  /* ---------------- toolbar state ---------------- */

  function updateUI() {
    if (!page) return
    const doc = page.ownerDocument
    const sel = doc.getSelection()
    if (!sel.rangeCount || !inPage(sel.anchorNode)) return
    const el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement
    const cs = getComputedStyle(el)
    const font = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim()
    if (fontSel && document.activeElement !== fontSel) {
      if (![...fontSel.options].some((o) => o.value === font)) fontSel.append(new Option(font, font))
      fontSel.value = font
    }
    const pt = Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2
    if (sizeSel && document.activeElement !== sizeSel) {
      if (![...sizeSel.options].some((o) => Number(o.value) === pt)) sizeSel.append(new Option(String(pt), String(pt)))
      sizeSel.value = String(pt)
    }
    for (const [name, cmd] of [["bold", "bold"], ["italic", "italic"], ["underline", "underline"], ["bullets", "insertUnorderedList"], ["numbers", "insertOrderedList"]]) {
      toolButtons[name]?.classList.toggle("on", doc.queryCommandState(cmd))
    }
    const block = el.closest("p,div,li,h1,h2,h3,h4,h5,h6") ?? page
    const align = getComputedStyle(block).textAlign
    for (const a of ["left", "center", "right", "justify"]) {
      toolButtons[a]?.classList.toggle("on", a === align || (a === "left" && (align === "start" || align === "-webkit-auto")))
    }
  }

  let wordTimer
  let wroteLots = false
  function countWords() {
    clearTimeout(wordTimer)
    wordTimer = setTimeout(() => {
      const text = page.innerText || ""
      const words = (text.match(/\S+/g) || []).length
      if (words >= 1000 && !wroteLots) (wroteLots = true), achieve("wordpad.words")
      if (statusWords) statusWords.textContent = `${words.toLocaleString()} word${words === 1 ? "" : "s"} · Page 1 of ${Math.max(1, Math.ceil(words / 250))}`
    }, 150)
  }

  /* ---------------- Tacky the Thumbtack ---------------- */

  const hideTacky = () => {
    state.tacky = false
    tackyEl.hidden = true
    collect("office.goaway", "tacky")
  }
  const tackyDismissed = new Set()
  function tackySay(text, actions = []) {
    if (!state.tacky || !tackyEl) return
    const bubble = document.createElement("div")
    bubble.className = "bubble"
    bubble.textContent = text
    for (const [label, fn] of actions) {
      const b = Object.assign(document.createElement("button"), { textContent: label })
      b.addEventListener("click", () => {
        bubble.remove()
        fn?.()
        page.focus()
      })
      bubble.append(b)
    }
    if (!actions.length) {
      const b = Object.assign(document.createElement("button"), { textContent: "OK" })
      b.addEventListener("click", () => bubble.remove())
      bubble.append(b)
    }
    tackyEl.querySelector(".bubble")?.remove()
    tackyEl.prepend(bubble)
    tackyEl.hidden = false
  }
  function insertTemplate(name) {
    if (!TEMPLATES[name]) return
    const doc = page.ownerDocument
    const sel = doc.getSelection()
    // replace the paragraph that triggered Tacky
    if (sel.rangeCount) {
      const el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement
      const block = el.closest("p,div,li")
      if (block && block !== page && page.contains(block)) {
        const r = doc.createRange()
        r.selectNodeContents(block)
        sel.removeAllRanges()
        sel.addRange(r)
      }
    }
    doc.execCommand("insertHTML", false, TEMPLATES[name])
    countWords()
    achieve("wordpad.tacky")
  }
  function checkTacky() {
    if (!state.tacky) return
    const sel = page.ownerDocument.getSelection()
    if (!sel.rangeCount || !sel.isCollapsed || sel.anchorNode.nodeType !== 3) return
    const before = sel.anchorNode.nodeValue.slice(0, sel.anchorOffset).slice(-40)
    for (const t of TACKY_TRIGGERS) {
      if (tackyDismissed.has(t.template ?? t.say)) continue
      if (t.re.test(before)) {
        tackyDismissed.add(t.template ?? t.say)
        const actions = t.template
          ? [
              ["Get help with it", () => insertTemplate(t.template)],
              ["Just type it without help", null],
              ["Go away, Tacky", hideTacky],
            ]
          : []
        tackySay(t.say, actions)
        return
      }
    }
  }

  /* ---------------- find & replace ---------------- */

  function textNodes() {
    const out = []
    const walker = page.ownerDocument.createTreeWalker(page, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) out.push(n)
    return out
  }
  function findNext(needle, { matchCase = false, from = null } = {}) {
    if (!needle) return false
    const nodes = textNodes()
    const norm = (s) => (matchCase ? s : s.toLowerCase())
    const n = norm(needle)
    const sel = page.ownerDocument.getSelection()
    let startNode = from?.node ?? (sel.rangeCount && inPage(sel.focusNode) ? sel.getRangeAt(0).endContainer : null)
    let startOffset = from?.offset ?? (sel.rangeCount && inPage(sel.focusNode) ? sel.getRangeAt(0).endOffset : 0)
    let i = Math.max(0, nodes.indexOf(startNode))
    if (startNode && startNode.nodeType !== 3) (i = 0), (startOffset = 0)
    for (let pass = 0; pass < 2; pass++) {
      for (; i < nodes.length; i++) {
        const at = norm(nodes[i].nodeValue).indexOf(n, i === nodes.indexOf(startNode) && pass === 0 ? startOffset : 0)
        if (at >= 0) {
          const r = page.ownerDocument.createRange()
          r.setStart(nodes[i], at)
          r.setEnd(nodes[i], at + needle.length)
          sel.removeAllRanges()
          sel.addRange(r)
          savedRange = r.cloneRange()
          nodes[i].parentElement.scrollIntoView({ block: "nearest" })
          return true
        }
      }
      i = 0
      startNode = null
    }
    return false
  }

  function showFind(replace = false) {
    findBar.hidden = false
    findBar.classList.toggle("replace", replace)
    findBar.querySelectorAll(".wp-rep").forEach((el) => (el.hidden = !replace))
    const input = findBar.querySelector("input[name=find]")
    const sel = page.ownerDocument.getSelection()
    if (sel.rangeCount && !sel.isCollapsed && inPage(sel.anchorNode)) input.value = sel.toString().slice(0, 80)
    input.focus()
    input.select()
  }

  async function paste() {
    try {
      const text = await navigator.clipboard.readText()
      exec("insertText", text)
    } catch {
      status("Use Ctrl+V to paste. Your browser is being protective.")
    }
  }

  /* ---------------- printing ---------------- */

  function printDocument() {
    const frame = document.createElement("iframe")
    frame.style.cssText = "position:fixed;inline-size:0;block-size:0;border:0;right:0;bottom:0"
    document.body.append(frame)
    const d = frame.contentDocument
    d.open()
    d.write(`<!DOCTYPE html><html><head><title>WordPad 93</title><style>body{font-family:'${DEFAULT_FONT}',serif;font-size:${DEFAULT_SIZE}pt;white-space:pre-wrap;margin:1in}p{margin:0}img{max-width:100%}</style></head><body>${page.innerHTML}</body></html>`)
    d.close()
    setTimeout(() => {
      frame.contentWindow.focus()
      frame.contentWindow.print()
      setTimeout(() => frame.remove(), 1000)
    }, 100)
  }

  /* ---------------- pictures ---------------- */

  async function insertImage(src, label = "Picture") {
    try {
      const png = await toPNG(src)
      exec("insertHTML", `<img src="${png.src}" width="${png.width}" height="${png.height}" alt="${escapeHTML(label)}">`)
      countWords()
    } catch (err) {
      alertModal(err.message, { icon: "error" })
    }
  }

  function choosePicture() {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/*"
    input.addEventListener("change", () => {
      const file = input.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => insertImage(reader.result, file.name)
      reader.readAsDataURL(file)
    })
    input.click()
  }

  async function clipArtGallery() {
    const gallery = document.createElement("div")
    gallery.className = "wp-gallery"
    const intro = document.createElement("div")
    intro.textContent = "Microsoft-Adjacent Clip Gallery 93 · 9 of 100,000 clips installed (CD-ROM 2 of 14 required for the rest)"
    intro.style.fontSize = "11px"
    let chosen = null
    for (const art of CLIPART) {
      const b = document.createElement("button")
      const img = document.createElement("img")
      img.src = svgDataURL(art.svg)
      img.alt = ""
      b.append(img, art.name)
      b.addEventListener("click", () => {
        chosen = art
        gallery.closest(".wp-modal")?.done(art)
      })
      gallery.append(b)
    }
    const body = document.createElement("div")
    body.style.display = "contents"
    body.append(intro, gallery)
    const art = await modal("Insert Clip Art", body, [{ label: "Close", value: false }])
    if (art || chosen) insertImage(svgDataURL((art || chosen).svg), (art || chosen).name)
  }

  /* ---------------- date & time ---------------- */

  async function insertDateTime() {
    const now = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    const year = now.getFullYear()
    const startOfYear = new Date(year, 0, 1)
    const dayOfYear = Math.floor((now - startOfYear) / 864e5) + 1
    const swatchBeats = Math.floor((((now.getUTCHours() + 1) % 24) * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds()) / 86.4)
    const items = [
      [now.toLocaleDateString(), now.toLocaleDateString()],
      [now.toLocaleDateString(undefined, { dateStyle: "long" }), now.toLocaleDateString(undefined, { dateStyle: "long" })],
      [now.toLocaleDateString(undefined, { dateStyle: "full" }), now.toLocaleDateString(undefined, { dateStyle: "full" })],
      [`${year}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, `${year}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`],
      [now.toLocaleTimeString(), now.toLocaleTimeString()],
      [now.toLocaleString(), now.toLocaleString()],
      [`${pad(now.getMonth() + 1)}/${pad(now.getDate())}/${String(year).slice(2)}  (Y2K-unsafe!)`, `${pad(now.getMonth() + 1)}/${pad(now.getDate())}/${String(year).slice(2)}`],
      [`@${swatchBeats} .beats (Swatch Internet Time)`, `@${swatchBeats}`],
      [`Stardate ${year - 1946}${String(Math.floor((dayOfYear / 366) * 1000)).padStart(3, "0")}.${now.getHours()}`, `Stardate ${year - 1946}${String(Math.floor((dayOfYear / 366) * 1000)).padStart(3, "0")}.${now.getHours()}`],
      [`${Math.floor(now / 1000)} (Unix time, for robots)`, String(Math.floor(now / 1000))],
      [`${dayOfYear} days since New Year. You've got this.`, `Day ${dayOfYear}`],
      ["Approximately now", "approximately now"],
    ]
    const value = await listPicker("Date and Time", items)
    if (value) exec("insertText", value)
    if (String(value).startsWith("Stardate")) achieve("wordpad.stardate")
  }

  /* ---------------- parody actions ---------------- */

  const WORDART = {
    rainbow: (ch, k) => ({ color: `hsl(${(k * 32) % 360} 90% 45%)`, fontFamily: "Impact, 'Arial Black', sans-serif", fontWeight: "bold", fontSize: "28pt", fontStyle: "italic" }),
    fire: (ch, k) => ({ color: ["#ffd000", "#ffa000", "#ff6a00", "#ff2a00", "#d00000"][k % 5], fontFamily: "Impact, sans-serif", fontSize: "28pt", backgroundColor: "#000000" }),
    chrome: (ch, k) => ({ color: ["#202020", "#606060", "#a0a0a0", "#d0d0d0", "#a0a0a0", "#606060"][k % 6], fontFamily: "'Arial Black', Arial, sans-serif", fontWeight: "bold", fontSize: "26pt" }),
    vapor: (ch, k) => ({ color: ["#ff71ce", "#01cdfe", "#05ffa1", "#b967ff", "#fffb96"][k % 5], fontFamily: "'Times New Roman', serif", fontStyle: "italic", fontSize: "24pt" }),
    corporate: (ch, k) => ({ color: k % 2 ? "#000080" : "#0000C0", fontFamily: "'Times New Roman', serif", fontWeight: "bold", fontSize: "22pt", textDecoration: "underline" }),
  }

  const RANSOM_FONTS = ["Impact", "Times New Roman", "Courier New", "Comic Sans MS", "Arial", "Georgia", "Verdana", "Trebuchet MS"]
  const ransom = () => ({
    fontFamily: `'${pick(RANSOM_FONTS)}'`,
    fontSize: `${pick([12, 14, 16, 18, 20, 24, 28])}pt`,
    fontWeight: Math.random() < 0.5 ? "bold" : "normal",
    fontStyle: Math.random() < 0.3 ? "italic" : "normal",
    color: pick(["#000000", "#000000", "#800000", "#000080", "#008000", "#FF0000", "#800080"]),
    backgroundColor: pick(["#FFFFFF", "#FFFF00", "#C0C0C0", "#00FFFF", "#FF00FF", "#FFFFFF", "#00FF00"]),
    upper: Math.random() < 0.5,
  })

  async function padWordCount() {
    const before = (page.innerText.match(/\S+/g) || []).length
    let fillerTurn = 0
    transformText(
      mapText((text) => {
        let out = replaceWords(text, WORDY)
        out = out.replace(/(^|[.!?]\s+)([A-Z])(?=[a-z'’ ])/g, (m, lead, cap, at, all) => {
          // lowercase the old sentence start, except for "I"
          const word = /^[A-Za-z'’]+/.exec(all.slice(at + lead.length))?.[0] ?? ""
          if (fillerTurn++ % 2) return m
          const f = pick(FILLER)
          return `${lead}${f} ${word === "I" || word.startsWith("I'") || word.startsWith("I’") ? cap : cap.toLowerCase()}`
        })
        return out
      }),
    )
    const after = (page.innerText.match(/\S+/g) || []).length
    const pct = before ? Math.round(((after - before) / before) * 100) : 0
    if (before >= 20 && pct >= 50) achieve("wordpad.pad")
    await alertModal(
      `Word count padded.\n\nBefore: ${before.toLocaleString()} words\nAfter: ${after.toLocaleString()} words\nIncrease: ${pct}%\n\nYour teacher will never notice. (Your teacher will notice.)`,
      { label: "Pad Word Count", icon: "info" },
    )
  }

  async function documentStatistics() {
    const text = page.innerText || ""
    const words = (text.match(/\S+/g) || []).length
    const chars = text.replace(/\n/g, "").length
    const sentences = Math.max(words ? 1 : 0, (text.match(/[.!?]+(\s|$)/g) || []).length)
    const paragraphs = page.querySelectorAll("p,li,h1,h2,h3,div").length || 1
    const minutes = words / 230
    const long = text.match(/\S+/g)?.reduce((a, b) => (b.length > a.length ? b : a), "") ?? ""
    const bytes = new Blob([page.innerHTML]).size
    await alertModal(
      [
        `Words: ${words.toLocaleString()}`,
        `Characters: ${chars.toLocaleString()}`,
        `Sentences: ${sentences.toLocaleString()}`,
        `Paragraphs: ${paragraphs.toLocaleString()}`,
        `Longest word: ${long.slice(0, 40) || "(none yet)"}`,
        "",
        `Reading time: ${minutes < 1 ? "under a minute" : `${Math.round(minutes)} min`}`,
        `Reading time (auctioneer): ${Math.max(1, Math.round(words / 4))} seconds`,
        `Pages in 72pt Comic Sans: ${Math.max(1, Math.ceil(chars / 60))}`,
        `Floppy disks required: ${Math.max(1, Math.ceil(bytes / 1474560))} (1.44 MB each)`,
        `Download time at 28.8k: ${Math.max(1, Math.round((bytes * 8) / 28800))} seconds`,
        `Billable hours at $275/hr: ${Math.max(1, Math.round(words * 0.4)).toLocaleString()}`,
      ].join("\n"),
      { label: "Document Statistics", icon: "info", width: 320 },
    )
  }

  async function spellCheck() {
    const words = (page.innerText.match(/[A-Za-z]{4,}/g) || [])
    if (!words.length) {
      return alertModal("The spelling check is complete.\n\nThere is nothing to check. Flawless. Not a single mistake. Truly your best work.", { label: "Spelling" })
    }
    await alertModal(pick(SPELLING)(pick(words)), { label: "Spelling and Grammar", icon: "warning" })
  }

  /* ---------------- menus ---------------- */

  const colorSubmenu = (kind) =>
    COLORS.map(([name, hex]) => ({
      label: name,
      action: () => {
        if (kind === "fore") (state.color = hex), exec("foreColor", hex), paintSwatches()
        else (state.highlight = hex), exec("hiliteColor", hex), paintSwatches()
      },
    }))

  app.menubar = [
    app.menus.FileMenu(),
    {
      label: "Edit",
      content: [
        // Ctrl+Z / Ctrl+Y already work in the page itself; binding them again would undo twice
        { label: "Undo", action: () => exec("undo") },
        { label: "Redo", action: () => exec("redo") },
        "---",
        { label: "Cut", action: () => exec("cut") },
        { label: "Copy", action: () => exec("copy") },
        { label: "Paste", action: () => paste() },
        {
          label: "Paste Special…",
          action: () => alertModal("Everything you paste is special.\n\nJust the way you are.", { label: "Paste Special" }),
        },
        { label: "Clear", action: () => exec("delete") },
        { label: "Select All", action: () => exec("selectAll") },
        "---",
        app.registerAction({ label: "Find…", shortcut: "Ctrl+F", action: () => showFind(false) }),
        app.registerAction({
          label: "Find Next",
          shortcut: "F3",
          action: () => {
            const needle = findBar.querySelector("input[name=find]").value
            if (!needle) return showFind(false)
            if (!findNext(needle, { matchCase: findBar.querySelector("input[name=case]").checked })) status(`Finished searching the document. "${needle}" is not here. Have you tried the couch cushions?`)
          },
        }),
        app.registerAction({ label: "Replace…", shortcut: "Ctrl+H", action: () => showFind(true) }),
        "---",
        {
          label: "Links…",
          action: () => alertModal("Links:\n\n• Zelda (1987)\n• Golf (18 of them)\n• Sausage (tasty)\n\nNo OLE links in this document.", { label: "Links" }),
        },
        {
          label: "Object Properties",
          action: () => alertModal("This object has no properties.\n\nIt's renting.", { label: "Object Properties" }),
        },
      ],
    },
    {
      label: "View",
      content: [
        {
          tag: "checkbox",
          name: "wp-toolbar",
          label: "Toolbar",
          value: () => state.toolbar,
          action: (e, target) => ((state.toolbar = target.checked), applyView()),
        },
        {
          tag: "checkbox",
          name: "wp-formatbar",
          label: "Format Bar",
          value: () => state.formatbar,
          action: (e, target) => ((state.formatbar = target.checked), applyView()),
        },
        {
          tag: "checkbox",
          name: "wp-ruler",
          label: "Ruler",
          value: () => state.ruler,
          action: (e, target) => ((state.ruler = target.checked), applyView()),
        },
        {
          tag: "checkbox",
          name: "wp-statusbar",
          label: "Status Bar",
          value: () => state.statusbar,
          action: (e, target) => ((state.statusbar = target.checked), applyView()),
        },
        "---",
        {
          label: "Word Wrap",
          content: [
            ["window", "Wrap to Window"],
            ["ruler", "Wrap to Ruler"],
            ["page", "Page View (fancy)"],
          ].map(([value, label]) => ({
            tag: "radio",
            name: "wp-wrap",
            value,
            label,
            checked: () => state.wrap === value,
            onchange: () => ((state.wrap = value), applyView()),
          })),
        },
        {
          tag: "checkbox",
          name: "wp-dark",
          label: "Dark Mode",
          value: () => false,
          action: (e, target) => {
            if (target) target.checked = false
            achieve("wordpad.dark")
            alertModal("Dark Mode has not been invented yet.\n\nPlease turn off the lights in your room and try again.", { label: "Dark Mode" })
          },
        },
        "---",
        app.menus.fullscreen(),
        {
          label: "Options…",
          action: () =>
            alertModal("Options:\n\n☑ Measure in inches\n☐ Measure in centimeters\n☐ Measure in bananas\n☐ Measure in football fields\n\nThese options cannot be changed. They are load-bearing.", { label: "Options" }),
        },
      ],
    },
    {
      label: "Insert",
      content: [
        { label: "Date and Time…", action: insertDateTime },
        { label: "Picture…", action: choosePicture },
        { label: "Clip Art…", action: clipArtGallery },
        { label: "Horizontal Line", action: () => exec("insertHorizontalRule") },
        "---",
        {
          label: "Object…",
          action: async () => {
            const msg = await listPicker("Insert Object", OBJECTS)
            if (msg) alertModal(msg, { label: "Insert Object", icon: pick(["info", "warning", "error"]) })
          },
        },
        {
          label: "Blinking Text",
          action: () => {
            restoreSelection()
            const sel = page.ownerDocument.getSelection()
            const text = sel.toString() || "UNDER CONSTRUCTION"
            exec("insertHTML", `<span class="wp-blink">${escapeHTML(text)}</span>&#8203;`)
            status("Blinking text is shown here only. Real documents are too dignified for it.")
            achieve("wordpad.blink")
          },
        },
        {
          label: "Hit Counter",
          action: () => exec("insertText", `You are visitor #${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}!`),
        },
        {
          label: "Legal Disclaimer",
          action: () =>
            exec(
              "insertHTML",
              `<p style="font-size:7pt;color:#808080">This document is provided "as is" without warranty of any kind. Not valid in Quebec. Objects in document are closer than they appear. Void where prohibited. Do not taunt this document. Contents may have settled during shipping. No animals were harmed in the writing of this document, except that one squirrel.</p>`,
            ),
        },
      ],
    },
    {
      label: "Format",
      content: [
        { label: "Bold", action: () => exec("bold") },
        { label: "Italic", action: () => exec("italic") },
        { label: "Underline", action: () => exec("underline") },
        { label: "Strikethrough", action: () => exec("strikeThrough") },
        { label: "Superscript", action: () => exec("superscript") },
        { label: "Subscript", action: () => exec("subscript") },
        { label: "Text Color", content: colorSubmenu("fore") },
        { label: "Highlight", content: colorSubmenu("back") },
        "---",
        { label: "Bullet Style", action: () => exec("insertUnorderedList") },
        { label: "Numbering", action: () => exec("insertOrderedList") },
        {
          label: "Paragraph",
          content: [
            { label: "Align Left", action: () => exec("justifyLeft") },
            { label: "Center", action: () => exec("justifyCenter") },
            { label: "Align Right", action: () => exec("justifyRight") },
            { label: "Justify", action: () => exec("justifyFull") },
            "---",
            { label: "Indent", action: () => exec("indent") },
            { label: "Outdent", action: () => exec("outdent") },
          ],
        },
        {
          label: "Tabs…",
          action: () => alertModal("Tab stops: every 0.5 inches.\n\nYou have 0 browser tabs open, because it's 1998 and browsers don't have tabs.", { label: "Tabs" }),
        },
        "---",
        { label: "Clear Formatting", action: () => exec("removeFormat") },
      ],
    },
    {
      label: "Format 93",
      content: [
        {
          label: "WordArt 93",
          content: [
            ["rainbow", "Rainbow Italic Impact"],
            ["fire", "Flames of Synergy"],
            ["chrome", "Chrome (Shiny)"],
            ["vapor", "V A P O R"],
            ["corporate", "Corporate Memo Blue"],
          ].map(([style, label]) => ({ label, action: () => (transformText(perLetter(WORDART[style])), collect("wordpad.wordarts", style)) })),
        },
        { label: "Ransom Note", action: () => (transformText(perLetter(ransom)), achieve("wordpad.ransom")) },
        {
          label: "Auto-Correct to 1998",
          action: () => {
            transformText(mapText((t) => replaceWords(t, Y1998)))
            status("Auto-Corrected to 1998. Please rewind your text before returning it.")
            achieve("wordpad.y2k")
          },
        },
        {
          label: "Pompous Thesaurus",
          action: () => {
            transformText(mapText((t) => replaceWords(t, THESAURUS)))
            status("Your document has been rendered exceedingly erudite.")
            achieve("wordpad.thesaurus")
          },
        },
        { label: "Pad Word Count", action: padWordCount },
        "---",
        {
          label: "SHOUT",
          action: () => transformText(mapText((t) => t.toUpperCase().replace(/\./g, "!!!"))),
        },
        {
          label: "whisper",
          action: () => transformText(mapText((t) => t.toLowerCase().replace(/!+/g, "."))),
        },
        {
          label: "SpOnGeBoB CaSe",
          action: () => {
            let k = 0
            transformText(mapText((t) => t.replace(/[a-z]/gi, (c) => (k++ % 2 ? c.toUpperCase() : c.toLowerCase()))))
          },
        },
        {
          label: "To 1337-Speak",
          action: () => {
            const map = { a: "4", e: "3", i: "1", o: "0", t: "7", s: "5", g: "9" }
            transformText(mapText((t) => t.replace(/[aeiotsg]/gi, (c) => map[c.toLowerCase()] ?? c)))
          },
        },
        {
          label: "Redact (Classified)",
          action: () => {
            let k = 0
            transformText(mapText((t) => t.replace(/\S+/g, (w) => (k++ % 3 === 0 ? "█".repeat(Math.max(3, w.length)) : w))))
          },
        },
        "---",
        {
          tag: "checkbox",
          name: "wp-comic",
          label: "Comic Sans Everything",
          value: () => state.comic,
          action: (e, target) => {
            state.comic = target.checked
            page.classList.toggle("wp-comic", state.comic)
            if (state.comic) status("Professionalism disabled."), collect("office.comic", "wordpad")
          },
        },
      ],
    },
    {
      label: "Office 93",
      content: [
        {
          tag: "checkbox",
          name: "wp-tacky",
          label: "Show Tacky the Thumbtack",
          value: () => state.tacky,
          action: (e, target) => {
            state.tacky = target.checked
            tackyEl.hidden = !state.tacky
            if (state.tacky) tackySay(pick(TACKY_TIPS))
            else collect("office.goaway", "tacky")
          },
        },
        {
          label: "Ask Tacky for a Tip",
          action: () => {
            state.tacky = true
            tackySay(pick(TACKY_TIPS))
          },
        },
        "---",
        { label: "Spelling and Grammar…", shortcut: "F7", action: spellCheck },
        { label: "Document Statistics…", action: documentStatistics },
        "---",
        { label: "Print…", action: printDocument },
        { label: "Print to Dot-Matrix…", action: () => collect("office.printers", "wordpad") && alertModal(pick(PRINT_ERRORS), { label: "Printer Error", icon: "error" }) },
        {
          label: "Send to Fax…",
          action: () =>
            collect("office.fax", "wordpad") &&
            alertModal("Dialing… BEEEEEEP. KSSHHHHHHH. Bwee-bwee-bwee. Krrrrrrr.\n\nFax sent to 1-800-FAX-HOLE.\n\nRecipient fax machine reports: \"Who still has a fax machine?\"", { label: "Send to Fax", icon: "info" }),
        },
        {
          label: "Send to Floppy (A:)…",
          action: () => alertModal("A:\\ is not accessible.\n\nThe device is not ready.\n\nAbort, Retry, Fail?", { label: "Floppy Disk", icon: "error" }),
        },
        {
          label: "Mail Merge…",
          action: () => alertModal("Mail Merge complete!\n\nYour document has been sent to 9,000 strangers.\n\nThey have replied: \"Unsubscribe.\"", { label: "Mail Merge" }),
        },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "Help Topics",
          action: () =>
            alertModal(
              "WordPad 93 Help\n\n• To write, type words.\n• To save, use File → Save. RTF keeps formatting; .docx makes Word happy; .odt makes LibreOffice happy; .txt is for monks.\n• To open: RTF, Word (.docx, .doc), OpenDocument (.odt), HTML and text files are supported.\n• To get help, you are already here. Congratulations.\n• To stop getting help, close this box.",
              { label: "Help Topics", width: 380 },
            ),
        },
        "---",
        app.menus.about(),
      ],
    },
  ]

  /* ---------------- view ---------------- */

  function applyView() {
    if (!root) return
    root.querySelector(".wp-toolbar").hidden = !state.toolbar
    root.querySelector(".wp-formatbar").hidden = !state.formatbar
    root.querySelector(".wp-ruler").hidden = !state.ruler
    root.querySelector(".wp-status").hidden = !state.statusbar
    root.classList.toggle("ruler-wrap", state.wrap === "ruler")
    root.classList.toggle("page-view", state.wrap === "page")
    page.classList.toggle("wp-comic", state.comic)
    positionRuler()
  }

  function positionRuler() {
    const ruler = root?.querySelector(".wp-ruler")
    const strip = root?.querySelector(".wp-ruler-strip")
    if (!strip || !page) return
    const pageBox = page.getBoundingClientRect()
    const rulerBox = root.querySelector(".wp-ruler").getBoundingClientRect()
    const pad = parseFloat(getComputedStyle(page).paddingLeft) || 0
    const padR = parseFloat(getComputedStyle(page).paddingRight) || 0
    strip.style.setProperty("--ruler-left", `${pageBox.left - rulerBox.left + pad}px`)
    // Wrap to Window: the ruler is as wide as the text; otherwise it's the 6.5" page
    const width = state.wrap === "window" ? Math.max(48, page.clientWidth - pad - padR) : 624
    if (strip.dataset.width === String(width)) return
    strip.dataset.width = width
    strip.style.inlineSize = `${width}px`
    strip.textContent = ""
    for (let inch = 1; inch * 96 < width - 12; inch++) {
      const n = document.createElement("span")
      n.textContent = inch
      n.style.left = `${inch * 96}px`
      strip.append(n)
    }
    for (const x of [0, width]) {
      const tri = document.createElement("i")
      tri.className = "wp-tri"
      tri.style.left = `${x}px`
      strip.append(tri)
    }
    const inches = width / 96
    ruler.title = `Ruler (${inches.toFixed(2)} inches, or ${(inches / 63360).toFixed(5)} miles)`
  }

  /* ---------------- build the window ---------------- */

  // Toolbar buttons are plain spans with the icon as a background picture, so
  // Windows 93.11's global <button> and <svg> styles can't move or clip them
  function button(name, title, action, html) {
    const b = document.createElement("span")
    b.className = "wp-btn"
    b.title = title
    b.tabIndex = -1
    b.setAttribute("role", "button")
    b.setAttribute("aria-label", title)
    if (html) b.innerHTML = html
    else b.style.backgroundImage = iconURL(name)
    b.addEventListener("mousedown", (e) => e.preventDefault()) // keep the text selection
    b.addEventListener("click", action)
    toolButtons[name] = b
    return b
  }
  function paintSwatches() {
    if (toolButtons.color) toolButtons.color.style.backgroundImage = iconURL("color", { "--wp-swatch": state.color })
    if (toolButtons.highlight) toolButtons.highlight.style.backgroundImage = iconURL("highlight", { "--wp-hl": state.highlight })
  }
  const sep = () => Object.assign(document.createElement("span"), { className: "wp-sep" })

  function build(el) {
    root = el
    collect("office.suite", "wordpad")
    if (!document.getElementById("wp93-style")) {
      const style = document.createElement("style")
      style.id = "wp93-style"
      style.textContent = CSS
      document.head.append(style)
    }
    root.style.setProperty("--wp-swatch", state.color)
    root.style.setProperty("--wp-hl", state.highlight)
    queueMicrotask(paintSwatches)

    /* toolbar */
    const toolbar = document.createElement("div")
    toolbar.className = "wp-bar wp-toolbar"
    toolbar.append(
      button("new", "New", () => {
        loadHTML("")
        status("New document. Fresh as a 1.44 MB floppy.")
        page.focus()
      }),
      button("open", "Open", () => app.openFile?.()),
      button("save", "Save", () => app.saveFile?.()),
      sep(),
      button("print", "Print", printDocument),
      button("find", "Find", () => showFind(false)),
      sep(),
      button("cut", "Cut", () => exec("cut")),
      button("copy", "Copy", () => exec("copy")),
      button("paste", "Paste", () => paste()),
      button("undo", "Undo", () => exec("undo")),
      sep(),
      button("date", "Date/Time", insertDateTime),
    )
    /* format bar */
    const formatbar = document.createElement("div")
    formatbar.className = "wp-bar wp-formatbar"
    fontSel = document.createElement("select")
    fontSel.className = "wp-font"
    fontSel.title = "Font"
    for (const f of FONTS) {
      const o = new Option(f, f)
      o.style.fontFamily = f
      fontSel.append(o)
    }
    fontSel.value = DEFAULT_FONT
    fontSel.addEventListener("change", () => setFontName(fontSel.value))
    sizeSel = document.createElement("select")
    sizeSel.className = "wp-size"
    sizeSel.title = "Font Size"
    for (const s of SIZES) sizeSel.append(new Option(String(s), String(s)))
    sizeSel.value = String(DEFAULT_SIZE)
    sizeSel.addEventListener("change", () => setFontSize(Number(sizeSel.value)))
    const keepSelection = () => rememberSelection()
    fontSel.addEventListener("mousedown", keepSelection)
    sizeSel.addEventListener("mousedown", keepSelection)

    const colorPop = (kind) => (e) => {
      root.querySelector(".wp-pop")?.remove()
      const pop = document.createElement("div")
      pop.className = "wp-pop wp-swatches"
      for (const [name, hex] of COLORS) {
        const b = document.createElement("button")
        b.title = name
        b.style.background = hex
        b.addEventListener("mousedown", (ev) => ev.preventDefault())
        b.addEventListener("click", () => {
          pop.remove()
          if (kind === "fore") (state.color = hex), root.style.setProperty("--wp-swatch", hex), paintSwatches(), exec("foreColor", hex)
          else (state.highlight = hex), root.style.setProperty("--wp-hl", hex), paintSwatches(), exec("hiliteColor", hex)
        })
        pop.append(b)
      }
      const r = e.currentTarget.getBoundingClientRect()
      const rr = root.getBoundingClientRect()
      pop.style.left = `${r.left - rr.left}px`
      pop.style.top = `${r.bottom - rr.top + 2}px`
      root.append(pop)
      setTimeout(() => document.addEventListener("mousedown", (ev) => !pop.contains(ev.target) && pop.remove(), { once: true }))
    }

    formatbar.append(
      fontSel,
      sizeSel,
      sep(),
      button("bold", "Bold (Ctrl+B)", () => exec("bold"), "<b>B</b>"),
      button("italic", "Italic (Ctrl+I)", () => exec("italic"), "<i>I</i>"),
      button("underline", "Underline (Ctrl+U)", () => exec("underline"), "<u>U</u>"),
      button("color", "Text Color", colorPop("fore")),
      button("highlight", "Highlight", colorPop("back")),
      sep(),
      button("left", "Align Left", () => exec("justifyLeft")),
      button("center", "Center", () => exec("justifyCenter")),
      button("right", "Align Right", () => exec("justifyRight")),
      button("justify", "Justify", () => exec("justifyFull")),
      sep(),
      button("bullets", "Bullets", () => exec("insertUnorderedList")),
      button("numbers", "Numbering", () => exec("insertOrderedList")),
    )

    /* find bar */
    findBar = document.createElement("div")
    findBar.className = "wp-find"
    findBar.hidden = true
    findBar.innerHTML = `
      <label>Find: <input type="text" name="find"></label>
      <label class="wp-rep" hidden>Replace: <input type="text" name="replace"></label>
      <label><input type="checkbox" name="case"> Match case</label>
      <button name="next">Find Next</button>
      <button name="rep1" class="wp-rep" hidden>Replace</button>
      <button name="repall" class="wp-rep" hidden>Replace All</button>
      <button name="close" class="wp-x" title="Close">✕</button>`
    const fval = (n) => findBar.querySelector(`[name=${n}]`)
    const doFind = () => {
      const needle = fval("find").value
      if (!needle) return
      if (findNext(needle, { matchCase: fval("case").checked })) status(`Found "${needle}".`)
      else status(`"${needle}" was not found. It may be hiding.`)
    }
    fval("next").addEventListener("click", doFind)
    fval("find").addEventListener("keydown", (e) => {
      if (e.key === "Enter") e.preventDefault(), doFind()
      if (e.key === "Escape") findBar.hidden = true, page.focus()
    })
    fval("rep1").addEventListener("click", () => {
      const needle = fval("find").value
      const sel = page.ownerDocument.getSelection()
      const same = fval("case").checked ? sel.toString() === needle : sel.toString().toLowerCase() === needle.toLowerCase()
      if (needle && same && inPage(sel.anchorNode)) {
        page.ownerDocument.execCommand("insertText", false, fval("replace").value)
      }
      doFind()
    })
    fval("repall").addEventListener("click", () => {
      const needle = fval("find").value
      if (!needle) return
      const replacement = fval("replace").value
      let count = 0
      const sel = page.ownerDocument.getSelection()
      sel.removeAllRanges()
      let from = { node: textNodes()[0] ?? null, offset: 0 }
      while (count < 5000 && findNext(needle, { matchCase: fval("case").checked, from })) {
        const r = sel.getRangeAt(0)
        const node = r.startContainer
        const offset = r.startOffset
        if (count > 0 && node === from.node && offset < from.offset) break // wrapped around
        page.ownerDocument.execCommand("insertText", false, replacement)
        count++
        const after = sel.getRangeAt(0)
        from = { node: after.endContainer, offset: after.endOffset }
        if (from.node.nodeType !== 3) break
      }
      status(`Replaced ${count} occurrence${count === 1 ? "" : "s"}.`)
      countWords()
    })
    fval("close").addEventListener("click", () => {
      findBar.hidden = true
      page.focus()
    })

    /* ruler */
    const ruler = document.createElement("div")
    ruler.className = "wp-ruler"
    const strip = document.createElement("div")
    strip.className = "wp-ruler-strip"
    ruler.append(strip)

    /* page */
    scroller = document.createElement("div")
    scroller.className = "wp-scroll"
    page = document.createElement("div")
    page.className = "wp-page"
    page.contentEditable = "true"
    page.spellcheck = false
    page.setAttribute("role", "textbox")
    page.setAttribute("aria-multiline", "true")
    page.setAttribute("aria-label", "Document")
    page.innerHTML = "<p><br></p>"
    scroller.append(page)
    scroller.addEventListener("scroll", () => {
      ruler.scrollLeft = scroller.scrollLeft
    })

    page.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        const li = page.ownerDocument.getSelection().anchorNode?.parentElement?.closest("li")
        if (li) page.ownerDocument.execCommand(e.shiftKey ? "outdent" : "indent")
        else page.ownerDocument.execCommand("insertText", false, "\t")
      }
      if (e.key === "F7") (e.preventDefault(), spellCheck())
      if (e.key === "F1") (e.preventDefault(), alertModal("You pressed F1.\n\nHelp is on the way. Estimated arrival: 3–5 business days.", { label: "Help" }))
      if (e.key === "F2") (e.preventDefault(), status("No help. As requested."))
      if (statusCaps) statusCaps.textContent = e.getModifierState?.("CapsLock") ? "CAP" : ""
    })
    page.addEventListener("input", () => {
      countWords()
      checkTacky()
      // A completely empty page loses its paragraph; put one back so typing gets one
      if (!page.firstChild) page.innerHTML = "<p><br></p>"
    })
    page.addEventListener("paste", (e) => {
      const html = e.clipboardData?.getData("text/html")
      if (!html) return
      e.preventDefault()
      page.ownerDocument.execCommand("insertHTML", false, normalizeHTML(sanitize(html.replace(/<!--(?:Start|End)Fragment-->/g, ""))))
    })
    page.addEventListener("click", (e) => {
      page.querySelectorAll("img.wp-picked").forEach((img) => img.classList.remove("wp-picked"))
      if (e.target.tagName === "IMG") e.target.classList.add("wp-picked")
      if (e.target.closest("a") && (e.ctrlKey || e.metaKey)) window.open(e.target.closest("a").href, "_blank", "noopener")
    })
    page.ownerDocument.addEventListener(
      "selectionchange",
      () => {
        const sel = page.ownerDocument.getSelection()
        if (sel.rangeCount && inPage(sel.anchorNode)) {
          rememberSelection()
          updateUI()
        }
      },
      { signal: app.signal },
    )

    /* status bar */
    const statusbar = document.createElement("div")
    statusbar.className = "wp-status"
    statusMsg = document.createElement("div")
    statusMsg.className = "wp-msg"
    statusMsg.textContent = "For Help, press F1. For no help, press F2."
    statusWords = document.createElement("div")
    statusWords.textContent = "0 words · Page 1 of 1"
    statusCaps = document.createElement("div")
    statusCaps.className = "wp-caps"
    statusbar.append(statusMsg, statusWords, statusCaps)

    /* Tacky */
    tackyEl = document.createElement("div")
    tackyEl.className = "wp-tacky"
    tackyEl.innerHTML = TACKY_SVG
    tackyEl.hidden = !state.tacky
    tackyEl.querySelector("svg").addEventListener("click", () => tackySay(pick(TACKY_TIPS), [["Thanks, Tacky", null], ["Go away, Tacky", hideTacky]]))
    root.addEventListener("mousemove", (e) => {
      // Tacky's eyes follow the mouse pointer
      if (tackyEl.hidden) return
      const box = tackyEl.querySelector("svg").getBoundingClientRect()
      const dx = Math.max(-1.5, Math.min(1.5, (e.clientX - (box.left + 28)) / 60))
      const dy = Math.max(-1.5, Math.min(1.5, (e.clientY - (box.top + 22)) / 60))
      tackyEl.querySelectorAll(".pupil").forEach((p) => p.setAttribute("transform", `translate(${dx} ${dy})`))
    })

    root.append(toolbar, formatbar, findBar, ruler, scroller, statusbar, tackyEl)
    applyView()
    const resized = new ResizeObserver(positionRuler)
    resized.observe(scroller)
    resized.observe(page)
    countWords()

    if (!app.file) {
      setTimeout(() => {
        page.focus()
        if (state.tacky && !state.greeted) {
          state.greeted = true
          tackySay("Hi! I'm Tacky the Thumbtack.\n\nI'm here to help you write. Mostly by interrupting.", [
            ["Hi, Tacky!", null],
            ["Please go away", hideTacky],
          ])
        }
      }, 400)
    }
  }

  return {
    tag: "div",
    class: { wp93: true },
    aria: { busy: Boolean(app.file) },
    created(el) {
      build(el)
    },
  }
}
