import { alert as uiAlert } from "../../../../42/ui/layout/dialog.js"
import { parsePPTX } from "./lib/pptx.js"
import { parseODP } from "./lib/odp.js"
import { parsePPT } from "./lib/ppt.js"
import { renderSlide, slideText } from "./lib/render.js"
import { writePPTX } from "./lib/pptxwrite.js"
import {
  FONTS, SIZES, COLORS, SHAPES, makePara, makeText, hasText, isPlaceholderText, makeEditable, readParas, selectedParas, formatAllRuns, allRuns,
} from "./lib/editing.js"
import { CLIPART, svgDataURL } from "./lib/clipart.js"
import {
  pick, shuffle, BUZZ_BULLETS, BINGO_WORDS, FILLER_SLIDES, TEMPLATES, TRANSITIONS, PROJECTA_TIPS, PROJECTA_REACTIONS, LENGTH_JOKES,
} from "./lib/parody.js"
import { achievements } from "../../../../42/api/os/achievements.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achieve = (id) => achievements.unlock(id).catch(() => {})
const collect = (track, key) => achievements.collect(track, key).catch(() => {})

/* ------------------------------------------------------------------ */

const ICONS = {
  new: `<path d="M3 1h7l3 3v11H3z" fill="#fff" stroke="#000"/><rect x="5" y="6" width="6" height="2" fill="#c00"/><path d="M5 10h6M5 12h4" stroke="#888"/>`,
  open: `<path d="M1 4h5l1 1h7v9H1z" fill="#ffd94a" stroke="#000"/><path d="M1 14l3-6h12l-2 6z" fill="#ffeb8a" stroke="#000"/>`,
  print: `<rect x="4" y="1" width="8" height="5" fill="#fff" stroke="#000"/><rect x="1" y="6" width="14" height="6" fill="#c0c0c0" stroke="#000"/><rect x="4" y="10" width="8" height="5" fill="#fff" stroke="#000"/>`,
  prev: `<path d="M11 2L4 8l7 6z" fill="#000080"/>`,
  next: `<path d="M5 2l7 6-7 6z" fill="#000080"/>`,
  normal: `<rect x="1" y="2" width="4" height="12" fill="#fff" stroke="#000"/><rect x="6" y="2" width="9" height="8" fill="#fff" stroke="#000"/><rect x="6" y="11" width="9" height="3" fill="#ffffc0" stroke="#000"/>`,
  sorter: `<rect x="1" y="1" width="6" height="6" fill="#fff" stroke="#000"/><rect x="9" y="1" width="6" height="6" fill="#fff" stroke="#000"/><rect x="1" y="9" width="6" height="6" fill="#fff" stroke="#000"/><rect x="9" y="9" width="6" height="6" fill="#fff" stroke="#000"/>`,
  show: `<rect x="1" y="2" width="14" height="9" fill="#1084d0" stroke="#000"/><path d="M8 11v3M5 15h6" stroke="#000"/><path d="M6 4l5 2.5L6 9z" fill="#fff"/>`,
  bullets: `<circle cx="2.5" cy="3.5" r="1.5"/><circle cx="2.5" cy="8" r="1.5"/><circle cx="2.5" cy="12.5" r="1.5"/><path d="M6 3.5h9M6 8h9M6 12.5h9" stroke="#000"/><path d="M12 10v5M9.5 12.5h5" stroke="#0a0" stroke-width="2"/>`,
  clipart: `<circle cx="8" cy="8" r="7" fill="#ffe500" stroke="#000"/><circle cx="5.5" cy="6" r="1"/><circle cx="10.5" cy="6" r="1"/><path d="M4.5 9.5q3.5 4 7 0" stroke="#000" fill="none"/>`,
  bingo: `<rect x="1" y="1" width="14" height="14" fill="#fff" stroke="#000"/><path d="M1 5.7h14M1 10.3h14M5.7 1v14M10.3 1v14" stroke="#000" stroke-width=".6"/><circle cx="8" cy="8" r="2" fill="#c00"/><circle cx="3.3" cy="3.3" r="1.6" fill="#c00"/><circle cx="12.7" cy="12.7" r="1.6" fill="#c00"/>`,
  star: `<path d="M8 1l2 5h5l-4 3 1.5 5L8 11l-4.5 3L5 9 1 6h5z" fill="#ffd200" stroke="#000"/>`,
  notes: `<rect x="2" y="1" width="12" height="14" fill="#ffffc0" stroke="#000"/><path d="M4 4h8M4 7h8M4 10h6" stroke="#888"/>`,
  undo: `<path d="M4 6h6a4 4 0 0 1 0 8H6" fill="none" stroke="#000" stroke-width="2"/><path d="M1 6l4-4v8z" fill="#000"/>`,
  save: `<path d="M1 1h12l2 2v12H1z" fill="#2340a0" stroke="#000"/><rect x="4" y="1" width="8" height="5" fill="#ccc"/><rect x="3" y="9" width="10" height="6" fill="#fff"/>`,
  textbox: `<rect x="1" y="3" width="14" height="10" fill="#fff" stroke="#000" stroke-dasharray="2 1"/><path d="M5 6h6M8 6v5" stroke="#000" stroke-width="1.5"/>`,
  picture: `<rect x="1" y="2" width="14" height="12" fill="#bdf" stroke="#000"/><path d="M1 12l4-5 3 3 2-2 5 6H1z" fill="#3a3"/><circle cx="11" cy="5" r="1.5" fill="#ff0"/>`,
  shape: `<rect x="1" y="6" width="8" height="8" fill="#6af" stroke="#000"/><circle cx="10.5" cy="5.5" r="4.5" fill="#fc3" stroke="#000"/>`,
  left: `<path d="M1 2h14M1 5h9M1 8h14M1 11h9M1 14h14" stroke="#000"/>`,
  center: `<path d="M1 2h14M4 5h8M1 8h14M4 11h8M1 14h14" stroke="#000"/>`,
  right: `<path d="M1 2h14M6 5h9M1 8h14M6 11h9M1 14h14" stroke="#000"/>`,
  dot: `<circle cx="2.5" cy="4" r="1.5"/><circle cx="2.5" cy="11" r="1.5"/><path d="M6 4h9M6 11h9" stroke="#000"/>`,
  outdent: `<path d="M7 2h8M7 6h8M7 10h8M1 14h14" stroke="#000"/><path d="M5 4L1 7l4 3z"/>`,
  indent: `<path d="M7 2h8M7 6h8M7 10h8M1 14h14" stroke="#000"/><path d="M1 4l4 3-4 3z"/>`,
  color: `<path d="M3 11L7 1h2l4 10h-2l-1-3H6l-1 3zM6.7 6.3h2.6L8 2.8z" fill="#000"/><rect x="1" y="12.5" width="14" height="3" fill="var(--sw, #f00)" stroke="#000" stroke-width=".5"/>`,
  fill: `<path d="M3 7l5-5 5 5-5 5z" fill="#fff" stroke="#000"/><path d="M13 8q2 3 0 4q-2-1 0-4" fill="#08f"/><rect x="1" y="12.5" width="14" height="3" fill="var(--sw, #ff0)" stroke="#000" stroke-width=".5"/>`,
  outline: `<rect x="2" y="2" width="12" height="9" fill="none" stroke="var(--sw, #000)" stroke-width="2"/><rect x="1" y="12.5" width="14" height="3" fill="var(--sw, #000)" stroke="#000" stroke-width=".5"/>`,
  front: `<rect x="1" y="1" width="9" height="9" fill="#ccc" stroke="#000"/><rect x="6" y="6" width="9" height="9" fill="#6af" stroke="#000"/>`,
  back: `<rect x="6" y="6" width="9" height="9" fill="#ccc" stroke="#000"/><rect x="1" y="1" width="9" height="9" fill="#6af" stroke="#000"/>`,
  laser: `<rect x="1" y="9" width="9" height="3" rx="1" fill="#333" transform="rotate(-35 5 10)"/><circle cx="13" cy="4" r="2.2" fill="#f00"/><circle cx="13" cy="4" r="3.5" fill="#f00" opacity=".3"/>`,
}
// colors in an icon are written var(--name, fallback); fill them in here
const iconURL = (name, vars = {}) => {
  const body = ICONS[name].replace(/var\((--[\w-]+),\s*([^)]+)\)/g, (m, v, fallback) => vars[v] ?? fallback)
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">${body}</svg>`)}")`
}

const PROJECTA_SVG = `<svg viewBox="0 0 70 72" aria-label="Projecta the Overhead Projector">
  <rect x="6" y="46" width="58" height="22" rx="3" fill="#7a7a7a" stroke="#000" stroke-width="2"/>
  <rect x="10" y="42" width="50" height="6" fill="#b8e0ff" stroke="#000" stroke-width="1.5"/>
  <path d="M52 44 V14" stroke="#333" stroke-width="4"/>
  <g class="head"><rect x="36" y="4" width="28" height="16" rx="3" fill="#555" stroke="#000" stroke-width="2"/><circle cx="40" cy="12" r="5" fill="#ffffaa" stroke="#000" stroke-width="1.5"/></g>
  <ellipse cx="25" cy="57" rx="6" ry="6.5" fill="#fff" stroke="#000" stroke-width="1.5"/><ellipse cx="44" cy="57" rx="6" ry="6.5" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle class="pupil" cx="26" cy="58" r="2.5"/><circle class="pupil" cx="45" cy="58" r="2.5"/>
</svg>`

const CSS = `
.pp93 { display:flex; flex-direction:column; block-size:100%; min-block-size:0; background:#c0c0c0; font: 12px Tahoma, Arial, sans-serif; color:#000; position:relative; }
.pp93 * { box-sizing:border-box; }
.pp93 [hidden] { display:none !important; }
.pp93 .pp-bar { display:flex; align-items:center; gap:2px; padding:2px 3px; min-block-size:28px; border-bottom:1px solid #808080; box-shadow: inset 0 1px #fff; flex:0 0 auto; flex-wrap:wrap; }
.pp93 .pp-btn { display:inline-grid; place-items:center; flex:0 0 auto; inline-size:23px; block-size:22px; margin:0; padding:0; border:1px solid transparent; background: transparent no-repeat center / 16px 16px; cursor:default; user-select:none; }
.pp93 .pp-btn:hover { border-color:#fff #808080 #808080 #fff; }
.pp93 .pp-btn:active, .pp93 .pp-btn.on { border-color:#808080 #fff #fff #808080; background-color:#e0e0e0; }
.pp93 .pp-sep { inline-size:2px; block-size:20px; margin:0 3px; border-left:1px solid #808080; border-right:1px solid #fff; flex:0 0 auto; }
.pp93 .pp-label { padding:0 6px; font-size:11px; white-space:nowrap; }
.pp93 .pp-main { flex:1 1 0; min-block-size:0; display:flex; border-top:1px solid #808080; }
.pp93 .pp-thumbs { flex:0 0 150px; overflow-y:auto; overflow-x:hidden; background:#fff; border-right:2px groove #fff; padding:6px 4px; display:flex; flex-direction:column; gap:8px; }
.pp93 .pp-thumb { display:flex; gap:4px; align-items:flex-start; cursor:default; }
.pp93 .pp-thumb .n { inline-size:16px; text-align:right; font-size:10px; flex:0 0 auto; }
.pp93 .pp-thumb .frame { position:relative; overflow:hidden; border:1px solid #808080; flex:0 0 auto; background:#fff; }
.pp93 .pp-thumb.on .frame { outline:2px solid #000080; outline-offset:1px; }
.pp93 .pp-thumb.hidden-slide .frame { opacity:.45; }
.pp93 .pp-thumb .frame > .ppt-slide { transform-origin:0 0; pointer-events:none; }
.pp93 .pp-stagewrap { flex:1 1 0; min-inline-size:0; display:flex; flex-direction:column; }
.pp93 .pp-stage { flex:1 1 0; min-block-size:0; position:relative; overflow:hidden; background:#808080; display:grid; place-items:center; }
.pp93 .pp-stage .holder { position:relative; box-shadow: 4px 4px 0 #000; }
.pp93 .pp-stage .holder > .ppt-slide { position:absolute; inset:0 auto auto 0; transform-origin:0 0; }
.pp93 .pp-notes { flex:0 0 72px; overflow:auto; background:#fff; border-top:2px groove #fff; padding:4px 8px; font: 12px Arial, sans-serif; white-space:pre-wrap; color:#333; }
.pp93 .pp-notes { outline:none; }
.pp93 .pp-notes:empty::before { content:"Click to add notes. Write down everything you'll say, then read it off the slide anyway."; color:#999; font-style:italic; }
/* editing */
.pp93 .pp-bar.fmt { min-block-size:27px; }
.pp93 .pp-bar select { block-size:21px; font: 12px Tahoma, Arial, sans-serif; flex:0 0 auto !important; min-inline-size:0 !important; max-inline-size:none !important; margin:0 !important; }
.pp93 .pp-bar select.font { inline-size:140px !important; }
.pp93 .pp-bar select.size { inline-size:50px !important; }
.pp93 .pp-btn b, .pp93 .pp-btn i, .pp93 .pp-btn u, .pp93 .pp-btn s { font: bold 14px/1 "Times New Roman", serif; }
.pp93 .pp-btn i, .pp93 .pp-btn u, .pp93 .pp-btn s { font-weight:normal; }
.pp93 .pp-btn i { font-style:italic; }
.pp93 .pp-btn u { text-decoration:underline; }
.pp93 .pp-btn s { text-decoration:line-through; }
.pp93 .pp-btn.off { opacity:.4; pointer-events:none; }
.pp93 .pp-stage:focus, .pp93 .pp-sorter:focus, .pp93 .pp-thumbs:focus { outline:none; }
.pp93 .pp-stage .ppt-slide { cursor:default; }
.pp93 .pp-stage .ppt-shape { cursor:move; }
.pp93 .pp-stage .ppt-shape.empty-ph { outline:1px dashed #999; }
.pp93 .ppt-text.editing { outline:none; cursor:text; user-select:text; -webkit-user-select:text; }
.pp93 .ppt-text.editing p[data-bullet]::before { content: attr(data-bullet); display:inline-block; inline-size:var(--hang, 24px); margin-inline-start:calc(-1 * var(--hang, 24px)); color:var(--buc, currentColor); }
.pp93 .pp-selbox { position:absolute; pointer-events:none; outline: calc(1px * var(--px, 1)) dashed #000080; z-index:50; }
.pp93 .pp-selbox.edit { outline: calc(3px * var(--px, 1)) solid rgb(0 0 128 / .35); outline-offset: calc(1px * var(--px, 1)); }
.pp93 .pp-selbox i { position:absolute; inline-size:calc(8px * var(--px, 1)); block-size:calc(8px * var(--px, 1)); background:#fff; border: calc(1px * var(--px, 1)) solid #000; translate:-50% -50%; pointer-events:auto; }
.pp93 .pp-selbox.edit i { display:none; }
.pp93 .pp-selbox i[data-h=nw], .pp93 .pp-selbox i[data-h=se] { cursor:nwse-resize; }
.pp93 .pp-selbox i[data-h=ne], .pp93 .pp-selbox i[data-h=sw] { cursor:nesw-resize; }
.pp93 .pp-selbox i[data-h=n], .pp93 .pp-selbox i[data-h=s] { cursor:ns-resize; }
.pp93 .pp-selbox i[data-h=e], .pp93 .pp-selbox i[data-h=w] { cursor:ew-resize; }
.pp93 .pp-palette { position:absolute; z-index:40; background:#c0c0c0; border:2px outset #fff; box-shadow:2px 2px 0 #000; padding:4px; display:grid; grid-template-columns:repeat(8, 16px); gap:2px; }
.pp93 .pp-palette span { inline-size:16px; block-size:16px; border:1px solid #000; cursor:default; }
.pp93 .pp-palette span:hover { outline:1px solid #fff; outline-offset:-3px; }
.pp93 .pp-palette .none { grid-column: 1 / -1; inline-size:auto; border:1px solid #808080; background:#fff; font-size:11px; text-align:center; line-height:14px; }
.pp93 .pp-sorter { flex:1 1 0; overflow:auto; background:#fff; padding:12px; display:flex; flex-wrap:wrap; gap:16px; align-content:flex-start; }
.pp93 .pp-sorter .pp-thumb { flex-direction:column; align-items:center; }
.pp93 .pp-status { flex:0 0 auto; display:flex; gap:2px; padding:2px; font-size:11px; }
.pp93 .pp-status > div { border:1px solid; border-color:#808080 #fff #fff #808080; padding:1px 6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.pp93 .pp-status .msg { flex:1 1 auto; }
.pp93 .ppt-slide.comic, .pp93 .ppt-slide.comic * { font-family:'Comic Sans MS','Comic Sans','Chalkboard SE',cursive !important; }
.pp93 .ppt-shape.pop .ppt-text span { font-family: Impact, 'Arial Black', sans-serif !important; font-style:italic; background: linear-gradient(90deg, #f00, #f80, #ff0, #0c0, #00f, #a0f); -webkit-background-clip:text; background-clip:text; color:transparent !important; filter: drop-shadow(3px 3px 0 rgb(0 0 0 / .5)); }
.pp93 .ppt-shape.pop { animation: pp-wobble 2.5s ease-in-out infinite; }
@keyframes pp-wobble { 0%,100% { rotate:-1.5deg } 50% { rotate:1.5deg } }
.pp93 .projector .ppt-slide, .pp93.projector-on .pp-show .ppt-slide { filter: contrast(.72) brightness(1.18) saturate(.55) sepia(.18) blur(.4px); }
.pp93 .projector .holder, .pp93.projector-on .pp-show .holder { transform: perspective(900px) rotateX(9deg) scaleX(1.04); animation: pp-flicker 4s steps(1) infinite; }
@keyframes pp-flicker { 0%, 100% { opacity:1 } 37% { opacity:.86 } 38% { opacity:1 } 71% { opacity:.92; filter: hue-rotate(40deg) } 72% { opacity:1; filter:none } }
/* slide show */
.pp93 .pp-show { position:fixed; inset:0; z-index:2147483000; background:#000; display:grid; place-items:center; outline:none; cursor:none; }
.pp93 .pp-show.cursor { cursor:default; }
.pp93 .pp-show .holder { position:relative; }
.pp93 .pp-show .holder > .ppt-slide { position:absolute; inset:0 auto auto 0; transform-origin:0 0; }
.pp93 .pp-show .end { color:#fff; font: 16px Arial, sans-serif; position:absolute; top:24px; left:24px; }
.pp93 .pp-laser { position:absolute; inline-size:12px; block-size:12px; border-radius:50%; background:#f00; box-shadow: 0 0 8px 3px rgb(255 0 0 / .7); pointer-events:none; z-index:5; translate:-50% -50%; }
.pp93 .ppt-p.pending { visibility:hidden; }
.pp93 .ppt-p.fly { animation: pp-fly .45s cubic-bezier(.2,.9,.3,1.2); }
@keyframes pp-fly { from { transform: translateX(-120vw) rotate(-8deg) } }
.pp93 .t-in { z-index:2; }
.pp93 .t-fade { animation: t-fade .7s ease backwards; }
@keyframes t-fade { from { opacity:0 } }
.pp93 .t-wipe { animation: t-wipe .7s ease backwards; }
@keyframes t-wipe { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0 0 0) } }
.pp93 .t-dissolve { animation: t-dissolve .9s steps(9) backwards; }
@keyframes t-dissolve { from { opacity:0; filter: blur(6px) contrast(4) } to { opacity:1; filter:none } }
.pp93 .t-star { animation: t-star 1.4s ease-in backwards; }
@keyframes t-star {
  from { clip-path: polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%, 50% 50%, 50% 50%, 50% 50%, 50% 50%, 50% 50%, 50% 50%) }
  to { clip-path: polygon(50% -210%, 111% -34%, 297% -30%, 149% 82%, 203% 260%, 50% 154%, -103% 260%, -49% 82%, -197% -30%, -11% -34%) }
}
.pp93 .t-spin { animation: t-spin 1s cubic-bezier(.5,0,.3,1) backwards; }
@keyframes t-spin { from { transform: rotate(720deg) scale(0) } to { transform: rotate(0) scale(1) } }
.pp93 .t-bounce { animation: t-bounce 1s cubic-bezier(.3,1.6,.6,1) backwards; }
@keyframes t-bounce { from { transform: translateY(-110%) } }
.pp93 .t-newspaper { animation: t-news 1.1s ease-out backwards; }
@keyframes t-news { from { transform: rotate(-1080deg) scale(.02) } to { transform: rotate(0) scale(1) } }
/* bingo */
.pp93 .pp-bingo { position:absolute; top:60px; right:12px; z-index:16; background:#c0c0c0; border:2px outset #fff; box-shadow: 2px 2px 0 #000; inline-size:260px; }
.pp93 .pp-bingo header { background: linear-gradient(90deg, #000080, #1084d0); color:#fff; font-weight:bold; padding:3px 6px; display:flex; justify-content:space-between; cursor:default; }
.pp93 .pp-bingo .grid { display:grid; grid-template-columns: repeat(5, 1fr); gap:2px; padding:4px; }
.pp93 .pp-bingo .cell { background:#fff; border:1px solid #808080; min-block-size:42px; display:grid; place-items:center; text-align:center; font: 9px/1.1 Arial, sans-serif; padding:2px; cursor:default; user-select:none; }
.pp93 .pp-bingo .cell.hit { background: radial-gradient(circle, #f33 0 45%, #fff 46%); color:#fff; font-weight:bold; text-shadow: 0 0 2px #000; }
/* dialogs */
.pp93 .pp-modal { position:absolute; inset:0; z-index:30; display:grid; place-items:center; background: rgb(0 0 0 / .15); }
.pp93 .pp-dialog { background:#c0c0c0; border:2px outset #fff; box-shadow: 2px 2px 0 #000; min-inline-size:260px; max-inline-size:92%; max-block-size:92%; display:flex; flex-direction:column; }
.pp93 .pp-dialog header { background: linear-gradient(90deg, #000080, #1084d0); color:#fff; font-weight:bold; padding:3px 6px; display:flex; justify-content:space-between; gap:8px; }
.pp93 .pp-dialog header span.x { inline-size:16px; block-size:14px; background:#c0c0c0; color:#000; border:1px outset #fff; font: bold 10px/12px Arial; text-align:center; cursor:default; }
.pp93 .pp-dialog .body { padding:8px; overflow:auto; display:flex; flex-direction:column; gap:6px; }
.pp93 .pp-dialog footer { display:flex; gap:6px; justify-content:flex-end; padding:0 8px 8px; }
.pp93 .pp-dialog footer button { min-inline-size:72px; }
.pp93 .pp-list { background:#fff; border:2px inset #fff; border-color:#808080 #fff #fff #808080; min-block-size:120px; max-block-size:240px; overflow:auto; outline:none; }
.pp93 .pp-list div { padding:1px 4px; cursor:default; white-space:nowrap; }
.pp93 .pp-list div.sel { background:#000080; color:#fff; }
.pp93 .pp-gallery { display:grid; grid-template-columns: repeat(3, 100px); gap:6px; background:#fff; border:2px inset #fff; padding:6px; max-block-size:280px; overflow:auto; }
.pp93 .pp-gallery span { block-size:96px; display:flex; flex-direction:column; align-items:center; gap:2px; font-size:10px; text-align:center; border:1px solid transparent; cursor:default; }
.pp93 .pp-gallery span:hover { border:1px dotted #000; background:#e8e8ff; }
.pp93 .pp-gallery img { max-inline-size:84px; max-block-size:64px; }
/* Projecta */
.pp93 .pp-buddy { position:absolute; right:16px; bottom:30px; z-index:15; display:flex; align-items:flex-end; gap:4px; pointer-events:none; }
.pp93 .pp-buddy > * { pointer-events:auto; }
.pp93 .pp-buddy .bubble { position:relative; inline-size:220px; background:#ffffc8; border:1px solid #000; border-radius:8px; padding:8px; font-size:11px; white-space:pre-wrap; box-shadow: 2px 2px 0 rgb(0 0 0 / .4); animation: pp-pop .25s ease-out; }
.pp93 .pp-buddy .bubble::after { content:""; position:absolute; right:-9px; bottom:18px; border:8px solid transparent; border-left-color:#000; border-right:0; }
.pp93 .pp-buddy .bubble button { display:block !important; inline-size:100% !important; margin:4px 0 0 !important; padding:2px 6px !important; min-block-size:0 !important; min-inline-size:0 !important; block-size:auto !important; text-align:left !important; font:11px Tahoma, Arial, sans-serif !important; }
.pp93 .pp-buddy svg { inline-size:66px; block-size:68px; cursor:pointer; filter: drop-shadow(2px 3px 0 rgb(0 0 0 / .35)); }
.pp93 .pp-buddy svg .head { transform-origin: 52px 16px; animation: pp-look 5s ease-in-out infinite; }
@keyframes pp-look { 0%, 100% { transform:none } 40% { transform: rotate(-8deg) } 60% { transform: rotate(5deg) } }
@keyframes pp-pop { from { transform: scale(.6); opacity:0 } }
`

async function readBinary(fileAgent) {
  for (const m of ["getArrayBuffer", "arrayBuffer"]) if (typeof fileAgent[m] === "function") return fileAgent[m]()
  for (const m of ["getBlob", "blob", "getFile"]) if (typeof fileAgent[m] === "function") return (await fileAgent[m]()).arrayBuffer()
  throw new Error("Don't know how to read this file.")
}

/** Work out what a file is from its first bytes and read it */
export async function openPresentation(buffer) {
  const bytes = new Uint8Array(buffer)
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const head = new TextDecoder("latin1").decode(bytes.subarray(0, 100))
    if (head.includes("mimetypeapplication/vnd.oasis.opendocument.presentation")) return { pres: await parseODP(buffer), format: "odp" }
    if (head.includes("mimetypeapplication/vnd.oasis.opendocument")) throw new Error("That's an OpenDocument file, but not a presentation. Try WordPad 93 or Excellent 93.")
    return { pres: await parsePPTX(buffer), format: "pptx" }
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) return { pres: parsePPT(buffer), format: "ppt" }
  throw new Error("This doesn't look like a presentation.\n\nPowerPointless 93 opens .pptx, .ppt and .odp files.")
}

/* a simple generated slide: title plus bullets */
function makeSlide(pres, title, bullets = [], { subtitle = null } = {}) {
  const W = pres.width
  const H = pres.height
  const para = (text, size, opts = {}) => ({ level: 0, align: opts.align ?? "left", marL: opts.bullet ? 30 : 0, indent: opts.bullet ? -24 : 0, bullet: opts.bullet ? "•" : null, spaceBefore: 6, size, runs: [{ text, size, color: opts.color ?? "000000", b: !!opts.b }] })
  const shapes = []
  if (subtitle !== null) {
    shapes.push({ kind: "shape", ph: "ctrTitle", x: W * 0.08, y: H * 0.3, w: W * 0.84, h: H * 0.2, geom: "rect", fill: null, line: null, text: { anchor: "bottom", insets: [10, 5, 10, 5], wrap: true, scale: 1, paras: [para(title, 44, { align: "center" })] } })
    shapes.push({ kind: "shape", ph: "subTitle", x: W * 0.15, y: H * 0.55, w: W * 0.7, h: H * 0.2, geom: "rect", fill: null, line: null, text: { anchor: "top", insets: [10, 5, 10, 5], wrap: true, scale: 1, paras: [para(subtitle, 28, { align: "center", color: "666666" })] } })
  } else {
    shapes.push({ kind: "shape", ph: "title", x: W * 0.05, y: H * 0.04, w: W * 0.9, h: H * 0.17, geom: "rect", fill: null, line: null, text: { anchor: "middle", insets: [10, 5, 10, 5], wrap: true, scale: 1, paras: [para(title, 40, { align: "center" })] } })
    shapes.push({ kind: "shape", ph: "body", x: W * 0.05, y: H * 0.24, w: W * 0.9, h: H * 0.68, geom: "rect", fill: null, line: null, text: { anchor: "top", insets: [10, 5, 10, 5], wrap: true, scale: 1, paras: bullets.map((b) => para(b, 28, { bullet: true })) } })
  }
  return { bg: "FFFFFF", shapes, notes: "", hidden: false }
}

/* ------------------------------------------------------------------ */

/**
 * @param {import("42/api/os/App.js").App} app
 */
export async function renderApp(app) {
  const state = await app.initState({
    view: "normal",
    notes: true,
    transition: "fade",
    sounds: true,
    flyIn: false,
    laser: false,
    projector: false,
    comic: false,
    projecta: true,
    greeted: false,
  })

  let pres = { width: 960, height: 720, slides: [] }
  let original = null
  let current = 0
  let template = null
  let root
  let thumbsEl
  let stageEl
  let holderEl
  let notesEl
  let sorterEl
  let mainEl
  let statusMsg
  let statusSlide
  let buddyEl
  let bingoEl = null
  const bingoHits = new Set()
  const toolButtons = {}

  // editing
  let sel = null // index of the selected shape on the current slide
  let editing = null // { i, el } while a text box is being typed in
  let stageScale = 1
  let savedRange = null
  let clipboard = null
  let fmtBar
  let fontSel
  let sizeSel
  const history = []
  let dirty = false

  const alertModal = async (message, options = {}) => {
    const fn = uiAlert || window.sys42?.alert
    if (fn) {
      await fn(
        { tag: "div", style: "white-space: pre-wrap; line-height: 1.4", content: message },
        { label: options.label ?? "PowerPointless 93", icon: options.icon ?? "info", signal: app.signal, width: options.width ?? 360 },
      )
    } else window.alert(message)
  }

  const status = (text, ms = 5000) => {
    if (!statusMsg) return
    statusMsg.textContent = text
    clearTimeout(status.timer)
    if (ms) status.timer = setTimeout(() => (statusMsg.textContent = "Ready to present (are you?)"), ms)
  }

  function modal(title, content, buttons = [{ label: "OK", value: true }]) {
    return new Promise((resolve) => {
      const wrap = document.createElement("div")
      wrap.className = "pp-modal"
      const dlg = document.createElement("div")
      dlg.className = "pp-dialog"
      dlg.setAttribute("role", "dialog")
      dlg.setAttribute("aria-label", title)
      const header = document.createElement("header")
      const x = Object.assign(document.createElement("span"), { className: "x", textContent: "✕" })
      header.append(title, x)
      const body = document.createElement("div")
      body.className = "body"
      body.append(content)
      const footer = document.createElement("footer")
      const done = (v) => {
        wrap.remove()
        resolve(v)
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
      dlg.append(header, body, footer)
      wrap.append(dlg)
      wrap.done = done
      root.append(wrap)
      ;(dlg.querySelector("[autofocus]") ?? footer.querySelector("button"))?.focus()
    })
  }
  function listPicker(title, items, okLabel = "OK") {
    const list = document.createElement("div")
    list.className = "pp-list"
    list.tabIndex = 0
    list.setAttribute("autofocus", "")
    let selected = 0
    const mark = (i) => {
      list.querySelector(".sel")?.classList.remove("sel")
      selected = i
      list.children[i]?.classList.add("sel")
      list.children[i]?.scrollIntoView({ block: "nearest" })
    }
    items.forEach(([label], i) => {
      const row = document.createElement("div")
      row.textContent = label
      row.addEventListener("click", () => mark(i))
      row.addEventListener("dblclick", () => list.closest(".pp-modal")?.done(items[i][1]))
      list.append(row)
    })
    queueMicrotask(() => mark(0))
    list.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        mark(Math.max(0, Math.min(items.length - 1, selected + (e.key === "ArrowDown" ? 1 : -1))))
      } else if (e.key === "Enter") list.closest(".pp-modal")?.done(items[selected][1])
    })
    return modal(title, list, [{ label: okLabel, value: () => items[selected][1] ?? "__none__" }, { label: "Cancel", value: false }])
  }

  /* ---------------- rendering ---------------- */

  // the slide as it should look right now: design template applied
  function styled(slide) {
    if (!template) return slide
    const color = (s) => (s.ph === "title" || s.ph === "ctrTitle" ? template.title : template.body)
    return {
      ...slide,
      shapes: slide.shapes.map((s) =>
        s.text && s.kind === "shape" && !s.fill
          ? { ...s, text: { ...s.text, paras: s.text.paras.map((p) => ({ ...p, buColor: color(s), runs: p.runs.map((r) => (r.br ? r : { ...r, color: color(s) })) })) } }
          : s,
      ),
    }
  }
  const draw = (slide) => renderSlide(pres, styled(slide), { template, comic: state.comic })

  function renderThumbs() {
    const target = state.view === "sorter" ? sorterEl : thumbsEl
    target.textContent = ""
    const tw = state.view === "sorter" ? 180 : 120
    const scale = tw / pres.width
    pres.slides.forEach((slide, i) => {
      const t = document.createElement("div")
      t.className = `pp-thumb${i === current ? " on" : ""}${slide.hidden ? " hidden-slide" : ""}`
      t.title = slideText(slide)[0] ?? `Slide ${i + 1}`
      const n = Object.assign(document.createElement("span"), { className: "n", textContent: i + 1 })
      const frame = document.createElement("div")
      frame.className = "frame"
      frame.style.inlineSize = `${tw}px`
      frame.style.blockSize = `${pres.height * scale}px`
      const el = draw(slide)
      el.style.transform = `scale(${scale})`
      frame.append(el)
      t.append(n, frame)
      t.addEventListener("click", () => {
        go(i)
        target.focus({ preventScroll: true }) // so Delete and the arrow keys reach the slide list
      })
      t.addEventListener("dblclick", () => {
        if (state.view === "sorter") setView("normal")
      })
      target.append(t)
    })
  }

  function renderStage() {
    holderEl.textContent = ""
    const slide = pres.slides[current]
    if (!slide) {
      holderEl.style.inlineSize = "0px"
      return
    }
    if (sel !== null && !slide.shapes[sel]) sel = null
    const el = draw(slide)
    // each shape's element knows which shape it is
    ;[...el.children].forEach((child, i) => {
      child.dataset.i = i
      const shape = slide.shapes[i]
      if (shape?.kind === "shape" && !shape.fill && !shape.line && !hasText(shape.text)) child.classList.add("empty-ph")
    })
    holderEl.append(el)
    if (editing) {
      const textEl = el.children[editing.i]?.querySelector(".ppt-text")
      if (textEl) {
        makeEditable(textEl)
        editing.el = textEl
      } else editing = null
    }
    drawSelection()
    fitStage()
    if (document.activeElement !== notesEl) notesEl.textContent = slide.notes ?? ""
    statusSlide.textContent = `Slide ${current + 1} of ${pres.slides.length}${slide.hidden ? " (hidden)" : ""}`
    markBingo(slide)
    updateFormatBar()
  }
  function fitStage() {
    const el = holderEl.firstElementChild
    if (!el) return
    const box = stageEl.getBoundingClientRect()
    const scale = Math.max(0.05, Math.min((box.width - 24) / pres.width, (box.height - 24) / pres.height))
    stageScale = scale
    holderEl.style.inlineSize = `${pres.width * scale}px`
    holderEl.style.blockSize = `${pres.height * scale}px`
    el.style.transform = `scale(${scale})`
    el.style.setProperty("--px", String(1 / scale)) // handles stay the same size on screen
  }

  /* ---------------- editing: selection, moving, resizing ---------------- */

  const slideEl = () => holderEl.querySelector(".ppt-slide")
  const shapeEl = (i) => slideEl()?.children[i] ?? null
  const selected = () => (sel === null ? null : pres.slides[current]?.shapes[sel] ?? null)
  const isTextShape = (shape) => shape?.kind === "shape"

  function snapshot() {
    history.push(JSON.stringify({ pres, current }))
    if (history.length > 40) history.shift()
    dirty = true
  }
  function undo() {
    commitEdit()
    const last = history.pop()
    if (!last) return status("Nothing to undo. You can't undo the meeting, either.")
    const state = JSON.parse(last)
    pres = state.pres
    current = Math.min(state.current, pres.slides.length - 1)
    sel = null
    refresh()
    status("Undone.")
  }

  function drawSelection() {
    const el = slideEl()
    el?.querySelector(".pp-selbox")?.remove()
    const shape = selected()
    if (!el || !shape) return
    const box = document.createElement("div")
    box.className = `pp-selbox${editing ? " edit" : ""}`
    box.style.cssText = `left:${shape.x}px;top:${shape.y}px;width:${Math.max(1, shape.w)}px;height:${Math.max(1, shape.h)}px;${shape.rot ? `transform:rotate(${shape.rot}deg);` : ""}`
    for (const [h, x, y] of [["nw", 0, 0], ["n", 50, 0], ["ne", 100, 0], ["e", 100, 50], ["se", 100, 100], ["s", 50, 100], ["sw", 0, 100], ["w", 0, 50]]) {
      const handle = document.createElement("i")
      handle.dataset.h = h
      handle.style.cssText = `left:${x}%;top:${y}%`
      box.append(handle)
    }
    el.append(box)
  }

  function select(i) {
    if (editing && editing.i !== i) commitEdit(true)
    sel = i
    drawSelection()
    updateFormatBar()
  }

  // slide coordinates of a pointer event
  function toSlide(e) {
    const box = slideEl().getBoundingClientRect()
    return { x: (e.clientX - box.left) / stageScale, y: (e.clientY - box.top) / stageScale }
  }

  function onStagePointerDown(e) {
    if (e.button !== 0 || show || state.view !== "normal") return
    const el = slideEl()
    if (!el) return
    if (editing && editing.el.contains(e.target)) return // clicking around inside the text being edited
    const handle = e.target.closest(".pp-selbox i")
    const target = handle ? null : e.target.closest(".ppt-slide > [data-i]")
    if (editing) commitEdit(true)
    if (!handle && !target) {
      if (sel !== null) {
        sel = null
        drawSelection()
        updateFormatBar()
      }
      return
    }
    e.preventDefault()
    stageEl.focus({ preventScroll: true })
    const i = handle ? sel : Number(target.dataset.i)
    if (i === null || !pres.slides[current]?.shapes[i]) return
    const wasSelected = sel === i
    select(i)
    const shape = selected()
    const start = toSlide(e)
    const orig = { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
    const hEl = shapeEl(i)
    let moved = false
    holderEl.setPointerCapture(e.pointerId)
    const move = (ev) => {
      const now = toSlide(ev)
      let dx = now.x - start.x
      let dy = now.y - start.y
      if (!moved && Math.hypot(dx, dy) * stageScale < 3) return
      if (!moved) snapshot()
      moved = true
      if (handle) {
        const h = handle.dataset.h
        let { x, y, w, h: hh } = orig
        if (h.includes("e")) w = Math.max(8, orig.w + dx)
        if (h.includes("s")) hh = Math.max(8, orig.h + dy)
        if (h.includes("w")) (w = Math.max(8, orig.w - dx)), (x = orig.x + orig.w - w)
        if (h.includes("n")) (hh = Math.max(8, orig.h - dy)), (y = orig.y + orig.h - hh)
        // corners keep a picture's shape; Shift keeps anything's shape
        if ((ev.shiftKey || shape.kind === "image") && h.length === 2) {
          const ratio = orig.w / orig.h
          if (w / hh > ratio) w = hh * ratio
          else hh = w / ratio
          if (h.includes("w")) x = orig.x + orig.w - w
          if (h.includes("n")) y = orig.y + orig.h - hh
        }
        Object.assign(shape, { x, y, w, h: hh })
      } else {
        if (ev.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0)
        shape.x = Math.round(orig.x + dx)
        shape.y = Math.round(orig.y + dy)
      }
      if (hEl) Object.assign(hEl.style, { left: `${shape.x}px`, top: `${shape.y}px`, width: `${shape.w}px`, height: `${shape.h}px` })
      drawSelection()
    }
    const up = (ev) => {
      holderEl.removeEventListener("pointermove", move)
      holderEl.removeEventListener("pointerup", up)
      holderEl.removeEventListener("pointercancel", up)
      if (moved) return refresh()
      // a click (not a drag) on a text box puts the cursor in it, like PowerPoint
      if (!handle && isTextShape(shape) && (hasText(shape.text) || wasSelected || shape.textbox || !shape.fill)) startEdit(i, ev)
    }
    holderEl.addEventListener("pointermove", move)
    holderEl.addEventListener("pointerup", up)
    holderEl.addEventListener("pointercancel", up)
  }

  function startEdit(i, at = null) {
    const slide = pres.slides[current]
    const shape = slide?.shapes[i]
    if (!isTextShape(shape)) return
    snapshot()
    if (!shape.text || !shape.text.paras?.length) shape.text = makeText([makePara("", 24, { align: "center" })], "middle")
    sel = i
    editing = { i, el: null }
    renderStage()
    const textEl = editing?.el
    if (!textEl) return
    textEl.focus({ preventScroll: true })
    const s = document.getSelection()
    s.removeAllRanges()
    if (isPlaceholderText(shape.text)) {
      // typing replaces "Click to add title"
      const r = document.createRange()
      r.selectNodeContents(textEl.querySelector("p") ?? textEl)
      s.addRange(r)
    } else if (at && document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(at.clientX, at.clientY)
      if (r && textEl.contains(r.startContainer)) s.addRange(r)
      else placeAtEnd(textEl)
    } else placeAtEnd(textEl)
    rememberSelection()
    updateFormatBar()
    status("Typing on a slide. Remember: no more than six words per bullet, and no more than forty bullets.", 4000)
  }
  function placeAtEnd(el) {
    const r = document.createRange()
    r.selectNodeContents(el.lastElementChild ?? el)
    r.collapse(false)
    const s = document.getSelection()
    s.removeAllRanges()
    s.addRange(r)
  }

  // read the text being edited back into the slide; `rerender` redraws the stage
  function commitEdit(rerender = false) {
    if (!editing) return
    const { i, el } = editing
    editing = null
    savedRange = null
    const slide = pres.slides[current]
    const shape = slide?.shapes[i]
    if (shape && el) {
      const templateColor = template ? (shape.ph === "title" || shape.ph === "ctrTitle" ? template.title : template.body) : null
      shape.text.paras = readParas(el, shape.text, { templateColor })
      // an empty text box goes away, as in PowerPoint
      if (shape.textbox && !hasText(shape.text)) {
        slide.shapes.splice(i, 1)
        sel = null
      }
    }
    if (rerender) refresh()
  }

  function rememberSelection() {
    if (!editing?.el) return
    const s = document.getSelection()
    if (s.rangeCount && editing.el.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange()
  }
  function restoreSelection() {
    if (!editing?.el) return
    // still typing in the box: the live selection is the right one
    const live = document.getSelection()
    if (document.activeElement === editing.el && live.rangeCount && editing.el.contains(live.anchorNode)) return
    editing.el.focus({ preventScroll: true })
    if (!savedRange) return
    const s = document.getSelection()
    s.removeAllRanges()
    s.addRange(savedRange)
  }
  document.addEventListener("selectionchange", rememberSelection, { signal: app.signal })

  /* ---------------- editing: formatting ---------------- */

  // apply to the selected text while typing, or to the whole box when it's just selected
  function format(kind, value) {
    const shape = selected()
    if (!shape) return status("Select a text box first. Click on one. Any one.")
    if (editing?.el) {
      restoreSelection()
      document.execCommand("styleWithCSS", false, true)
      if (kind === "size") setEditSize(value)
      else if (kind === "font") document.execCommand("fontName", false, value)
      else if (kind === "color") document.execCommand("foreColor", false, `#${value}`)
      else if (kind === "align") document.execCommand({ left: "justifyLeft", center: "justifyCenter", right: "justifyRight" }[value])
      else if (kind === "bullets" || kind === "level") paraFormat(kind, value)
      else document.execCommand(kind) // bold, italic, underline, strikeThrough
      rememberSelection()
      updateFormatBar()
      return
    }
    if (!isTextShape(shape) || !shape.text) return status("That has no text to format. It's a picture. Pictures are worth a thousand words, none of them bold.")
    snapshot()
    const runs = allRuns(shape.text)
    const key = { bold: "b", italic: "i", underline: "u", strikeThrough: "s" }[kind]
    if (key) {
      const on = !runs.every((r) => r[key])
      formatAllRuns(shape.text, (r) => (r[key] = on))
    } else if (kind === "size") formatAllRuns(shape.text, (r, p) => ((r.size = value), (p.size = value)))
    else if (kind === "font") formatAllRuns(shape.text, (r) => (r.font = value))
    else if (kind === "color") formatAllRuns(shape.text, (r) => (r.color = value))
    else if (kind === "align") for (const p of shape.text.paras) p.align = value
    else if (kind === "bullets") {
      const on = !shape.text.paras.every((p) => p.bullet)
      for (const p of shape.text.paras) Object.assign(p, on ? { bullet: "•", marL: 30 + (p.level ?? 0) * 36, indent: -24 } : { bullet: null, marL: (p.level ?? 0) * 36, indent: 0 })
    } else if (kind === "level") {
      for (const p of shape.text.paras) {
        p.level = Math.max(0, Math.min(4, (p.level ?? 0) + value))
        p.marL = (p.bullet ? 30 : 0) + p.level * 36
      }
    }
    refresh()
  }

  function setEditSize(pt) {
    const shape = selected()
    const px = (pt * 4 * (shape?.text?.scale || 1)) / 3
    document.execCommand("styleWithCSS", false, false)
    document.execCommand("fontSize", false, "7")
    const made = []
    for (const font of editing.el.querySelectorAll('font[size="7"]')) {
      const span = document.createElement("span")
      span.style.fontSize = `${px}px`
      span.append(...font.childNodes)
      font.replaceWith(span)
      span.querySelectorAll("[style*='font-size']").forEach((x) => (x.style.fontSize = ""))
      made.push(span)
    }
    for (const x of editing.el.querySelectorAll("[style*='xxx-large']")) x.style.fontSize = `${px}px`
    if (made.length) {
      const r = document.createRange()
      r.setStartBefore(made[0])
      r.setEndAfter(made.at(-1))
      const s = document.getSelection()
      s.removeAllRanges()
      s.addRange(r)
    }
  }

  // bullets and indent levels, for the paragraphs the cursor is in
  function paraFormat(kind, value) {
    const ps = selectedParas(editing.el)
    if (!ps.length) return
    const on = kind === "bullets" ? !ps.every((p) => p.dataset.bullet) : null
    for (const p of ps) {
      let level = Number(p.dataset.level ?? 0)
      if (kind === "level") level = Math.max(0, Math.min(4, level + value))
      p.dataset.level = level
      if (kind === "bullets") {
        if (on) {
          p.dataset.bullet = "•"
          p.style.setProperty("--hang", "24px")
        } else delete p.dataset.bullet
      }
      p.style.paddingLeft = `${(p.dataset.bullet ? 30 : 0) + level * 36}px`
    }
  }

  function updateFormatBar() {
    if (!fmtBar) return
    const shape = selected()
    const textual = isTextShape(shape)
    for (const name of ["b", "i", "u", "s", "left", "center", "right", "dot", "outdent", "indent", "color"]) toolButtons[name]?.classList.toggle("off", !textual)
    for (const name of ["fill", "outline", "front", "back"]) toolButtons[name]?.classList.toggle("off", !shape)
    fontSel.disabled = sizeSel.disabled = !textual
    if (!textual) return
    // show what's under the cursor (or the box's first run)
    let font = ""
    let size = ""
    if (editing?.el && document.getSelection().rangeCount) {
      const node = document.getSelection().anchorNode
      const el = node?.nodeType === 3 ? node.parentElement : node
      if (el && editing.el.contains(el)) {
        const cs = getComputedStyle(el)
        size = String(Math.round((parseFloat(cs.fontSize) * 3) / 4 / (shape.text?.scale || 1)))
        const fam = cs.fontFamily.split(",")[0].replace(/['"]/g, "").trim()
        font = FONTS.includes(fam) ? fam : ""
        for (const [cmd, name] of [["bold", "b"], ["italic", "i"], ["underline", "u"], ["strikeThrough", "s"]]) toolButtons[name]?.classList.toggle("on", document.queryCommandState(cmd))
      }
    } else {
      const run = allRuns(shape.text)[0]
      size = String(run?.size ?? shape.text?.paras[0]?.size ?? 18)
      font = FONTS.includes(run?.font) ? run.font : ""
      for (const [k, name] of [["b", "b"], ["i", "i"], ["u", "u"], ["s", "s"]]) toolButtons[name]?.classList.toggle("on", Boolean(run?.[k]))
    }
    fontSel.value = font
    if (![...sizeSel.options].some((o) => o.value === size)) sizeSel.add(new Option(size, size))
    sizeSel.value = size
  }

  // a little color grid under a toolbar button
  function palette(anchor, onPick, { none = null } = {}) {
    root.querySelector(".pp-palette")?.remove()
    const pop = document.createElement("div")
    pop.className = "pp-palette"
    for (const [name, hex] of COLORS) {
      const sw = document.createElement("span")
      sw.title = name
      sw.style.background = `#${hex}`
      sw.addEventListener("mousedown", (e) => e.preventDefault())
      sw.addEventListener("click", () => (pop.remove(), onPick(hex)))
      pop.append(sw)
    }
    if (none) {
      const n = Object.assign(document.createElement("span"), { className: "none", textContent: none })
      n.addEventListener("mousedown", (e) => e.preventDefault())
      n.addEventListener("click", () => (pop.remove(), onPick(null)))
      pop.append(n)
    }
    const a = anchor.getBoundingClientRect()
    const r = root.getBoundingClientRect()
    pop.style.left = `${a.left - r.left}px`
    pop.style.top = `${a.bottom - r.top + 2}px`
    root.append(pop)
    setTimeout(() => document.addEventListener("mousedown", (e) => !pop.contains(e.target) && pop.remove(), { once: true, signal: app.signal }), 0)
  }

  function shapeFill(color) {
    const shape = selected()
    if (!shape) return
    commitEdit()
    snapshot()
    if (shape.kind === "line") shape.line = { ...(shape.line ?? { width: 1 }), color: color ?? "000000" }
    else shape.fill = color
    refresh()
  }
  function shapeOutline(color) {
    const shape = selected()
    if (!shape) return
    commitEdit()
    snapshot()
    shape.line = color ? { color, width: shape.line?.width ?? 2, dash: shape.line?.dash } : null
    refresh()
  }
  function reorder(where) {
    const slide = pres.slides[current]
    const shape = selected()
    if (!shape) return
    commitEdit()
    snapshot()
    slide.shapes.splice(sel, 1)
    if (where === "front") slide.shapes.push(shape)
    else slide.shapes.unshift(shape)
    sel = slide.shapes.indexOf(shape)
    refresh()
  }

  /* ---------------- editing: shapes and slides ---------------- */

  function addShape(shape, { edit = false } = {}) {
    const slide = pres.slides[current]
    if (!slide) return
    commitEdit()
    snapshot()
    slide.shapes.push(shape)
    sel = slide.shapes.length - 1
    refresh()
    if (edit) startEdit(sel)
  }

  function insertTextBox() {
    const w = pres.width * 0.5
    const h = 60
    // below the middle, stepping down so new boxes don't pile up on each other
    const boxes = pres.slides[current]?.shapes.filter((s) => s.textbox).length ?? 0
    const y = Math.min(pres.height - h - 10, pres.height * 0.62 + (boxes % 4) * 70)
    addShape({ kind: "shape", geom: "rect", fill: null, line: null, textbox: true, x: (pres.width - w) / 2, y, w, h, text: makeText([makePara("", 24)], "top") }, { edit: true })
  }

  function insertShape(geom) {
    const size = Math.min(pres.width, pres.height) * 0.3
    const w = geom.includes("Arrow") || geom === "chevron" ? size * 1.5 : size
    addShape({
      kind: "shape", geom, fill: "1084D0", line: { color: "000080", width: 2 },
      x: (pres.width - w) / 2, y: (pres.height - size) / 2, w, h: size,
      text: makeText([makePara("", 20, { align: "center", color: "FFFFFF" })], "middle"),
    })
    status("Shape inserted. Click it to type on it. A shape with words on it is called 'synergy'.")
  }

  async function insertWordArt() {
    const input = Object.assign(document.createElement("input"), { type: "text", value: "Synergy!" })
    input.setAttribute("autofocus", "")
    input.addEventListener("keydown", (e) => e.key === "Enter" && input.closest(".pp-modal")?.done(input.value))
    queueMicrotask(() => input.select())
    const text = await modal("Insert WordArt", input, [{ label: "OK", value: () => input.value }, { label: "Cancel", value: false }])
    if (!text?.trim()) return
    const w = pres.width * 0.8
    addShape({ kind: "shape", geom: "rect", fill: null, line: null, extra: "pop", x: (pres.width - w) / 2, y: pres.height * 0.35, w, h: pres.height * 0.25, text: makeText([makePara(text.trim(), 60, { align: "center", b: true })], "middle") })
    achieve("powerpointless.wordart")
    status("WordArt inserted. The rainbow is on the screen. In the saved file it is just bold, out of respect for the audience.")
  }

  function insertPicture() {
    const input = Object.assign(document.createElement("input"), { type: "file", accept: "image/*" })
    input.addEventListener("change", () => {
      const file = input.files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        const img = new Image()
        img.onload = () => {
          const fit = Math.min(1, (pres.width * 0.6) / img.naturalWidth, (pres.height * 0.6) / img.naturalHeight)
          const w = Math.max(16, img.naturalWidth * fit)
          const h = Math.max(16, img.naturalHeight * fit)
          addShape({ kind: "image", src: reader.result, x: (pres.width - w) / 2, y: (pres.height - h) / 2, w, h, rot: 0 })
          status("Picture inserted. It is slightly pixelated, as is tradition.")
        }
        img.onerror = () => alertModal("That picture could not be read.", { icon: "error" })
        img.src = reader.result
      }
      reader.readAsDataURL(file)
    })
    input.click()
  }

  function deleteSelected() {
    const slide = pres.slides[current]
    if (sel === null || !slide) return
    commitEdit()
    snapshot()
    slide.shapes.splice(sel, 1)
    sel = null
    refresh()
  }
  function copySelected(cut = false) {
    const shape = selected()
    if (!shape) return
    commitEdit()
    clipboard = JSON.parse(JSON.stringify(shape))
    if (cut) deleteSelected()
    status(cut ? "Cut. It's on the clipboard, waiting." : "Copied.")
  }
  function pasteShape() {
    if (!clipboard) return status("The clipboard is empty. Like the conference room after 4:59.")
    const copy = JSON.parse(JSON.stringify(clipboard))
    copy.x += 20
    copy.y += 20
    clipboard = JSON.parse(JSON.stringify(copy))
    addShape(copy)
  }
  function duplicateSelected() {
    const shape = selected()
    if (!shape) return
    commitEdit()
    const copy = JSON.parse(JSON.stringify(shape))
    copy.x += 20
    copy.y += 20
    addShape(copy)
  }
  function nudge(dx, dy) {
    const shape = selected()
    if (!shape) return
    snapshot()
    shape.x += dx
    shape.y += dy
    refresh()
  }

  const LAYOUTS = [
    ["Title Slide", (P) => makeSlide(P, "Click to add title", [], { subtitle: "Click to add subtitle" })],
    ["Title and Text", (P) => makeSlide(P, "Click to add title", ["Click to add text"])],
    ["Title Only", (P) => ({ ...makeSlide(P, "Click to add title", []), shapes: [makeSlide(P, "Click to add title", []).shapes[0]] })],
    ["Blank", () => ({ bg: "FFFFFF", shapes: [], notes: "", hidden: false })],
  ]
  function newSlide(make = LAYOUTS[1][1]) {
    commitEdit()
    snapshot()
    pres.slides.splice(current + 1, 0, make(pres))
    sel = null
    refresh()
    go(current + 1, { react: false })
  }
  function deleteSlide() {
    if (!pres.slides.length) return
    commitEdit()
    snapshot()
    pres.slides.splice(current, 1)
    if (!pres.slides.length) pres.slides.push(LAYOUTS[0][1](pres))
    sel = null
    current = Math.min(current, pres.slides.length - 1)
    refresh()
    status("Slide deleted. The meeting is now 2 minutes shorter. Nobody noticed.")
  }
  function duplicateSlide() {
    const slide = pres.slides[current]
    if (!slide) return
    commitEdit()
    snapshot()
    pres.slides.splice(current + 1, 0, JSON.parse(JSON.stringify(slide)))
    refresh()
    go(current + 1, { react: false })
  }
  function moveSlide(d) {
    const to = current + d
    if (to < 0 || to >= pres.slides.length) return
    commitEdit()
    snapshot()
    const [slide] = pres.slides.splice(current, 1)
    pres.slides.splice(to, 0, slide)
    current = to
    refresh()
  }
  async function slideBackground() {
    const items = [["White", "FFFFFF"], ...COLORS.filter(([, h]) => h !== "FFFFFF"), ["Gradient Like It's 1997", "__grad"]]
    const choice = await listPicker("Slide Background", items, "Apply")
    if (!choice || choice === "__none__") return
    commitEdit()
    snapshot()
    pres.slides[current].bg = choice === "__grad" ? { gradient: "linear-gradient(180deg, #000080, #1084d0)", color: "000080" } : choice
    refresh()
  }

  function go(i, { react = true } = {}) {
    if (!pres.slides.length) return
    if (i !== current) {
      commitEdit()
      sel = null
    }
    current = Math.max(0, Math.min(pres.slides.length - 1, i))
    renderStage()
    for (const [k, t] of [...(state.view === "sorter" ? sorterEl : thumbsEl).children].entries()) t.classList.toggle("on", k === current)
    ;(state.view === "sorter" ? sorterEl : thumbsEl).children[current]?.scrollIntoView({ block: "nearest" })
    if (react) projectaReact(pres.slides[current])
  }
  function refresh() {
    commitEdit()
    renderThumbs()
    renderStage()
  }
  function setView(view) {
    state.view = view
    mainEl.hidden = view === "sorter"
    sorterEl.hidden = view !== "sorter"
    toolButtons.normal?.classList.toggle("on", view === "normal")
    toolButtons.sorter?.classList.toggle("on", view === "sorter")
    renderThumbs()
    if (view === "normal") requestAnimationFrame(() => renderStage())
  }
  function applyView() {
    notesEl.hidden = !state.notes
    stageEl.classList.toggle("projector", state.projector)
    root.classList.toggle("projector-on", state.projector)
    fitStage()
  }

  /* ---------------- sounds (synthesized, no files needed) ---------------- */

  let audio
  function sound(kind) {
    if (!state.sounds) return
    try {
      audio ??= new AudioContext()
      const t = audio.currentTime
      if (kind === "whoosh") {
        const len = 0.5
        const buf = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate)
        const data = buf.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / data.length)
        const src = audio.createBufferSource()
        src.buffer = buf
        const filter = audio.createBiquadFilter()
        filter.type = "bandpass"
        filter.frequency.setValueAtTime(300, t)
        filter.frequency.exponentialRampToValueAtTime(3000, t + len)
        const gain = audio.createGain()
        gain.gain.value = 0.25
        src.connect(filter).connect(gain).connect(audio.destination)
        src.start()
      } else {
        const osc = audio.createOscillator()
        const gain = audio.createGain()
        osc.type = kind === "ding" ? "sine" : "square"
        osc.frequency.setValueAtTime(kind === "ding" ? 1320 : 220, t)
        gain.gain.setValueAtTime(0.18, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + (kind === "ding" ? 0.6 : 0.12))
        osc.connect(gain).connect(audio.destination)
        osc.start(t)
        osc.stop(t + 0.7)
      }
    } catch {}
  }

  /* ---------------- slide show ---------------- */

  let show = null
  function startShow(from = 0) {
    if (show) return
    if (!pres.slides.length) return status("There are no slides to show. A bold minimalist presentation.")
    const el = document.createElement("div")
    el.className = "pp-show"
    el.tabIndex = 0
    const holder = document.createElement("div")
    holder.className = "holder"
    el.append(holder)
    root.append(el)
    show = { el, holder, index: -1, pending: [], laser: null, ended: false }
    if (state.laser) {
      const dot = document.createElement("div")
      dot.className = "pp-laser"
      dot.hidden = true
      el.append(dot)
      show.laser = dot
      let mx = 0
      let my = 0
      el.addEventListener("mousemove", (e) => {
        mx = e.clientX
        my = e.clientY
        dot.hidden = false
      })
      // a nervous presenter's hand
      show.jitter = setInterval(() => {
        dot.style.left = `${mx + (Math.random() - 0.5) * 14}px`
        dot.style.top = `${my + (Math.random() - 0.5) * 14}px`
      }, 40)
    } else el.addEventListener("mousemove", () => {
      el.classList.add("cursor")
      clearTimeout(show?.cursorTimer)
      if (show) show.cursorTimer = setTimeout(() => el.classList.remove("cursor"), 1500)
    })
    el.addEventListener("click", () => advance(1))
    el.addEventListener("contextmenu", (e) => (e.preventDefault(), advance(-1)))
    el.addEventListener("keydown", (e) => {
      e.stopPropagation()
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter", "n"].includes(e.key)) (e.preventDefault(), advance(1))
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace", "p"].includes(e.key)) (e.preventDefault(), advance(-1))
      else if (e.key === "Home") showSlide(nextVisible(-1, 1))
      else if (e.key === "End") showSlide(nextVisible(pres.slides.length, -1))
      else if (e.key === "Escape") endShow()
      else if (e.key === "b" || e.key === ".") el.style.background = el.style.background === "rgb(0, 0, 0)" ? "" : "#000"
    })
    const onResize = () => fitShow()
    window.addEventListener("resize", onResize)
    show.onResize = onResize
    el.requestFullscreen?.().catch(() => {})
    document.addEventListener(
      "fullscreenchange",
      (show.onFs = () => {
        if (!document.fullscreenElement && show) endShow()
      }),
    )
    el.focus()
    showSlide(nextVisible(from - 1, 1), true)
    status("Slide show running. Press Esc to escape. (If only meetings had that.)", 0)
  }
  const nextVisible = (from, dir) => {
    for (let i = from + dir; i >= 0 && i < pres.slides.length; i += dir) if (!pres.slides[i].hidden) return i
    return dir > 0 ? pres.slides.length : -1
  }
  function fitShow() {
    if (!show) return
    const scale = Math.min(window.innerWidth / pres.width, window.innerHeight / pres.height)
    show.holder.style.inlineSize = `${pres.width * scale}px`
    show.holder.style.blockSize = `${pres.height * scale}px`
    for (const s of show.holder.children) if (s.classList.contains("ppt-slide")) s.style.transform = `scale(${scale})`
    show.scale = scale
  }
  function showSlide(i, first = false) {
    if (!show) return
    if (i >= pres.slides.length) {
      // the famous black slide
      show.holder.textContent = ""
      show.ended = true
      show.index = pres.slides.length
      // made it to the end of the show
      achieve("powerpointless.show")
      if (pres.slides.length >= 30) achieve("powerpointless.marathon")
      if (state.laser) achieve("powerpointless.laser")
      const end = Object.assign(document.createElement("div"), { className: "end", textContent: "End of slide show, click to exit." })
      show.el.querySelector(".end")?.remove()
      show.el.append(end)
      return
    }
    if (i < 0) return
    show.el.querySelector(".end")?.remove()
    show.ended = false
    show.index = i
    current = i
    const el = draw(pres.slides[i])
    const scale = Math.min(window.innerWidth / pres.width, window.innerHeight / pres.height)
    // stacked, so the incoming slide can transition over the outgoing one
    Object.assign(el.style, { position: "absolute", left: "0", top: "0", transform: `scale(${scale})` })
    show.holder.style.inlineSize = `${pres.width * scale}px`
    show.holder.style.blockSize = `${pres.height * scale}px`
    let kind = state.transition
    if (kind === "random") kind = pick(["fade", "wipe", "dissolve", "star", "spin", "bounce", "newspaper"])
    const old = [...show.holder.children]
    if (!first && kind !== "none") {
      el.classList.add("t-in", `t-${kind}`)
      sound("whoosh")
      el.addEventListener("animationend", () => old.forEach((o) => o.remove()), { once: true })
      setTimeout(() => old.forEach((o) => o.remove()), 1500)
    } else old.forEach((o) => o.remove())
    show.holder.append(el)
    // Fly In Every Bullet: body paragraphs wait for a click each
    show.pending = []
    if (state.flyIn) {
      for (const shape of el.querySelectorAll(".ppt-shape")) {
        if (/ph-(title|ctrTitle)/.test(shape.className)) continue
        const paras = [...shape.querySelectorAll(".ppt-p")].filter((p) => p.textContent.trim())
        if (paras.length > 1 || shape.querySelector(".ppt-bullet")) {
          paras.forEach((p) => p.classList.add("pending"))
          show.pending.push(...paras)
        }
      }
    }
    markBingo(pres.slides[i])
  }
  function advance(dir) {
    if (!show) return
    if (show.ended && dir > 0) return endShow()
    if (dir > 0 && show.pending.length) {
      const p = show.pending.shift()
      p.classList.remove("pending")
      p.classList.add("fly")
      sound("click")
      achieve("powerpointless.flyin")
      return
    }
    const next = show.ended && dir < 0 ? nextVisible(pres.slides.length, -1) : nextVisible(show.index, dir)
    if (next < 0) return
    showSlide(next)
  }
  function endShow() {
    if (!show) return
    const s = show
    show = null
    clearInterval(s.jitter)
    window.removeEventListener("resize", s.onResize)
    document.removeEventListener("fullscreenchange", s.onFs)
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    s.el.remove()
    go(Math.min(current, pres.slides.length - 1), { react: false })
    status(pick(["Slide show over. Smattering of polite applause.", "Presentation complete. 3 people were checking email.", "Show's over. Someone asked if the slides will be shared."]))
  }

  /* ---------------- Projecta ---------------- */

  const told = new Set()
  function projectaSay(text, actions = []) {
    if (!state.projecta || !buddyEl) return
    buddyEl.querySelector(".bubble")?.remove()
    const bubble = document.createElement("div")
    bubble.className = "bubble"
    bubble.textContent = text
    for (const [label, fn] of actions.length ? actions : [["OK", null]]) {
      const b = Object.assign(document.createElement("button"), { textContent: label })
      b.addEventListener("click", () => {
        bubble.remove()
        fn?.()
      })
      bubble.append(b)
    }
    buddyEl.prepend(bubble)
    buddyEl.hidden = false
  }
  const hideProjecta = () => {
    collect("office.goaway", "projecta")
    state.projecta = false
    buddyEl.hidden = true
  }
  function projectaReact(slide) {
    if (!state.projecta || !slide) return
    const lines = slideText(slide)
    const info = { text: lines.join(" "), words: (lines.join(" ").match(/\S+/g) || []).length, bullets: slide.shapes.reduce((n, s) => n + (s.text?.paras.filter((p) => p.bullet).length ?? 0), 0) }
    for (const [test, say] of PROJECTA_REACTIONS) {
      const line = say(info)
      if (test(info) && !told.has(line)) {
        told.add(line)
        return projectaSay(line, [["Thanks, Projecta", null], ["Go away, Projecta", hideProjecta]])
      }
    }
  }

  /* ---------------- Buzzword Bingo ---------------- */

  function toggleBingo() {
    if (bingoEl) {
      bingoEl.remove()
      bingoEl = null
      return
    }
    bingoHits.clear()
    const words = shuffle(BINGO_WORDS).slice(0, 24)
    words.splice(12, 0, "FREE: synergy")
    bingoEl = document.createElement("div")
    bingoEl.className = "pp-bingo"
    const header = document.createElement("header")
    const x = Object.assign(document.createElement("span"), { textContent: "✕", style: "cursor:default" })
    x.addEventListener("click", toggleBingo)
    header.append("Buzzword Bingo", x)
    const grid = document.createElement("div")
    grid.className = "grid"
    words.forEach((w, i) => {
      const cell = Object.assign(document.createElement("div"), { className: "cell", textContent: w })
      cell.dataset.word = w
      if (i === 12) (cell.classList.add("hit"), bingoHits.add(12))
      cell.addEventListener("click", () => {
        cell.classList.toggle("hit")
        if (cell.classList.contains("hit")) bingoHits.add(i)
        else bingoHits.delete(i)
        checkBingo()
      })
      grid.append(cell)
    })
    bingoEl.append(header, grid)
    root.append(bingoEl)
    markBingo(pres.slides[current])
    status("Buzzword Bingo: squares fill in automatically when a slide says the word. First to five in a row may leave the meeting.")
  }
  function markBingo(slide) {
    if (!bingoEl || !slide) return
    const text = slideText(slide).join(" ").toLowerCase()
    bingoEl.querySelectorAll(".cell").forEach((cell, i) => {
      if (i !== 12 && text.includes(cell.dataset.word.toLowerCase()) && !cell.classList.contains("hit")) {
        cell.classList.add("hit")
        bingoHits.add(i)
      }
    })
    checkBingo()
  }
  let bingoCalled = false
  function checkBingo() {
    const lines = []
    for (let r = 0; r < 5; r++) lines.push([0, 1, 2, 3, 4].map((c) => r * 5 + c))
    for (let c = 0; c < 5; c++) lines.push([0, 1, 2, 3, 4].map((r) => r * 5 + c))
    lines.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20])
    if (!bingoCalled && lines.some((l) => l.every((i) => bingoHits.has(i)))) {
      bingoCalled = true
      achieve("powerpointless.bingo")
      sound("ding")
      status("🎉 BINGO! You may now leave the meeting. (You may not.)", 10000)
      projectaSay("BINGO!\n\nPlease don't shout it. Your manager is presenting.")
    }
  }

  /* ---------------- parody actions ---------------- */

  const titleShape = (slide) =>
    slide.shapes.find((s) => s.ph === "title" || s.ph === "ctrTitle") ??
    slide.shapes.filter((s) => s.text?.paras.some((p) => p.runs.some((r) => r.text?.trim()))).sort((a, b) => (b.text.paras[0]?.size ?? 0) - (a.text.paras[0]?.size ?? 0))[0]

  function addBullets() {
    const slide = pres.slides[current]
    if (!slide) return
    let body = slide.shapes.find((s) => s.text && (["body", "obj", "outline"].includes(s.ph) || s.text.paras.some((p) => p.bullet)))
    const extra = shuffle(BUZZ_BULLETS).slice(0, 3)
    if (!body) {
      body = { kind: "shape", ph: "body", x: pres.width * 0.08, y: pres.height * 0.62, w: pres.width * 0.84, h: pres.height * 0.34, geom: "rect", fill: null, line: null, text: { anchor: "top", insets: [10, 5, 10, 5], wrap: true, scale: 1, paras: [] } }
      slide.shapes.push(body)
    }
    const model = [...body.text.paras].reverse().find((p) => p.runs.some((r) => r.text)) ?? { level: 0, align: "left", marL: 30, indent: -24, size: 24, runs: [{}] }
    const run = model.runs.find((r) => r.text) ?? {}
    for (const text of extra) body.text.paras.push({ ...model, bullet: model.bullet || "•", marL: model.marL || 30, indent: model.indent || -24, runs: [{ ...run, text, b: false, i: false, u: false }] })
    // squeeze to fit, like PowerPoint's AutoFit does
    body.text.scale = Math.max(0.4, (body.text.scale || 1) * 0.9)
    refresh()
    status(`Added ${extra.length} bullet points. The slide now has ${body.text.paras.filter((p) => p.bullet).length}. Nobody will read them.`)
    projectaReact(slide)
  }

  function deathByPowerPoint() {
    const filler = FILLER_SLIDES.map(([t, b]) => makeSlide(pres, t, b))
    pres.slides.splice(current + 1, 0, ...filler)
    refresh()
    go(current + 1, { react: false })
    status(`Added ${filler.length} slides. The presentation now runs ${Math.round(pres.slides.length * 2.5)} minutes. Plus questions. There will be no questions.`)
    projectaSay(`I added ${filler.length} slides.\n\nYou're welcome. The audience is not.`)
    achieve("powerpointless.death")
  }

  function makeItPop() {
    let n = 0
    for (const slide of pres.slides) {
      const t = titleShape(slide)
      if (t) (t.extra = t.extra === "pop" ? "" : "pop"), n++
    }
    refresh()
    if (n) achieve("powerpointless.pop")
    status(n ? "Titles now POP. The rainbow italic Impact was always the answer." : "No titles found to pop. Everything is already popping, apparently.")
  }

  function clipArtEverywhere() {
    for (const slide of pres.slides) {
      const art = pick(CLIPART)
      const size = Math.min(pres.width, pres.height) * 0.22
      const corner = pick([[0.03, 0.03], [0.97, 0.03], [0.03, 0.97], [0.97, 0.97]])
      slide.shapes.push({ kind: "image", src: svgDataURL(art.svg), x: corner[0] * pres.width - (corner[0] > 0.5 ? size : 0), y: corner[1] * pres.height - (corner[1] > 0.5 ? size : 0), w: size, h: size, rot: (Math.random() - 0.5) * 30 })
    }
    refresh()
    status("Clip art added to every slide. The deck is now 40% more professional.")
    achieve("powerpointless.clipart")
  }

  async function insertClipArt() {
    const gallery = document.createElement("div")
    gallery.className = "pp-gallery"
    for (const art of CLIPART) {
      const item = document.createElement("span")
      const img = Object.assign(document.createElement("img"), { src: svgDataURL(art.svg), alt: "" })
      item.append(img, art.name)
      item.addEventListener("click", () => gallery.closest(".pp-modal")?.done(art))
      gallery.append(item)
    }
    const art = await modal("Insert Clip Art", gallery, [{ label: "Close", value: false }])
    if (!art || !pres.slides[current]) return
    const size = Math.min(pres.width, pres.height) * 0.3
    pres.slides[current].shapes.push({ kind: "image", src: svgDataURL(art.svg), x: (pres.width - size) / 2, y: (pres.height - size) / 2, w: size, h: size, rot: 0 })
    refresh()
  }

  function readAloud() {
    const slide = pres.slides[current]
    if (!slide) return
    const text = slideText(slide).join(". ")
    if (!text) return status("This slide has no words. Reading it aloud: [awkward silence].")
    if (!("speechSynthesis" in window)) return alertModal(text, { label: "Reading Slide Aloud" })
    const u = new SpeechSynthesisUtterance(text)
    u.rate = 0.8
    u.pitch = 0.9
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
    status("Reading the slide aloud, word for word, like a real presenter.")
    achieve("powerpointless.readaloud")
  }

  function newPresentation() {
    editing = null
    sel = null
    history.length = 0
    dirty = false
    pres = { width: 960, height: 720, slides: [makeSlide({ width: 960, height: 720 }, "Click to add title", [], { subtitle: "Click to add subtitle" })] }
    original = JSON.parse(JSON.stringify(pres))
    current = 0
    refresh()
    status("New presentation. Click to add title. (Clicking will not add a title.)")
  }

  /* ---------------- printing ---------------- */

  function printHandouts() {
    if (!pres.slides.length) return
    const frame = document.createElement("iframe")
    frame.style.cssText = "position:fixed;inline-size:0;block-size:0;border:0;right:0;bottom:0"
    document.body.append(frame)
    const d = frame.contentDocument
    d.open()
    d.write(`<!DOCTYPE html><html><head><title>Handouts</title><style>@page{margin:.4in}body{margin:0;font:10pt Arial}.s{width:${pres.width}px;height:${pres.height}px;transform:scale(${(7 * 96) / pres.width / 2});transform-origin:0 0}.cell{width:${(7 * 96) / 2}px;height:${((7 * 96) / 2) * (pres.height / pres.width)}px;overflow:hidden;border:1px solid #999;margin:6px;display:inline-block;vertical-align:top}</style></head><body><p>${pres.slides.length} slides · Printed with PowerPointless 93 · Please recycle (the ideas)</p></body></html>`)
    d.close()
    for (const slide of pres.slides) {
      const cell = d.createElement("div")
      cell.className = "cell"
      const el = draw(slide)
      el.classList.add("s")
      cell.append(d.importNode(el, true))
      d.body.append(cell)
    }
    setTimeout(() => {
      frame.contentWindow.focus()
      frame.contentWindow.print()
      setTimeout(() => frame.remove(), 1000)
    }, 200)
  }

  /* ---------------- file handling ---------------- */

  app
    .on("decode", async (fileAgent) => {
      root?.setAttribute("aria-busy", "true")
      status("Loading… warming up the projector bulb…", 0)
      try {
        const { pres: next, format } = await openPresentation(await readBinary(fileAgent))
        editing = null
        sel = null
        history.length = 0
        dirty = false
        pres = next
        original = JSON.parse(JSON.stringify(pres))
        current = 0
        template = null
        refresh()
        const notes = {
          pptx: "Opened PowerPoint presentation.",
          ppt: "Opened PowerPoint 97-2003 presentation. Fancy effects stayed in 1997.",
          odp: "Opened OpenDocument presentation.",
        }
        status(`${notes[format]} ${pres.slides.length} slides. Estimated attention span: ${Math.max(1, Math.round(pres.slides.length / 4))}.`)
        if (pres.slides.length > 30) projectaSay(`${pres.slides.length} slides!\n\nWould you like me to book the room for the whole afternoon?`)
      } catch (err) {
        status("Could not open the file.")
        await alertModal(`PowerPointless 93 could not open this file.\n\n${err.message}`, { icon: "error" })
      } finally {
        root?.removeAttribute("aria-busy")
      }
    })
    .on("encode", async (path) => {
      commitEdit(true)
      // save what's on the screen: the design template is part of the slides
      const out = {
        ...pres,
        slides: pres.slides.map((slide) => {
          const s = JSON.parse(JSON.stringify(styled(slide)))
          if (template?.bg) s.bg = template.bg
          return s
        }),
      }
      const name = String(path ?? "Presentation").split("/").pop()
      const blob = await writePPTX(out, { title: name.replace(/\.[^.]+$/, "") })
      dirty = false
      const ext = (/\.([a-z0-9]+)$/i.exec(name)?.[1] ?? "pptx").toLowerCase()
      status(ext === "pptx" ? `Saved. ${pres.slides.length} slides, ready to be skimmed by people who were not at the meeting.` : `Saved in PowerPoint 2007 (.pptx) format, wearing a .${ext} name tag. PowerPointless 93 will still open it.`)
      return blob
    })

  /* ---------------- menus ---------------- */

  app.menubar = [
    app.menus.FileMenu(),
    {
      label: "Edit",
      content: [
        app.registerAction({ label: "Undo", shortcut: "Ctrl+Z", action: () => (editing ? document.execCommand("undo") : undo()) }),
        "---",
        { label: "Cut", action: () => (editing ? document.execCommand("cut") : copySelected(true)) },
        { label: "Copy", action: () => (editing ? document.execCommand("copy") : copySelected()) },
        { label: "Paste", action: () => (editing ? status("Use Ctrl+V to paste text. The browser insists.") : pasteShape()) },
        { label: "Duplicate", action: duplicateSelected },
        { label: "Delete Object", action: deleteSelected },
        "---",
        { label: "Delete Slide", action: deleteSlide },
        { label: "Duplicate Slide", action: duplicateSlide },
        { label: "Move Slide Up", action: () => moveSlide(-1) },
        { label: "Move Slide Down", action: () => moveSlide(1) },
        "---",
        {
          label: "Find…",
          action: async () => {
            const input = Object.assign(document.createElement("input"), { type: "text" })
            input.setAttribute("autofocus", "")
            input.addEventListener("keydown", (e) => e.key === "Enter" && input.closest(".pp-modal")?.done(input.value))
            const needle = await modal("Find", input, [{ label: "Find Next", value: () => input.value }, { label: "Cancel", value: false }])
            if (!needle) return
            const n = needle.toLowerCase()
            for (let k = 1; k <= pres.slides.length; k++) {
              const i = (current + k) % pres.slides.length
              if (slideText(pres.slides[i]).join(" ").toLowerCase().includes(n) || pres.slides[i].notes?.toLowerCase().includes(n)) return go(i)
            }
            status(`"${needle}" isn't on any slide. It was probably in the speaker's head.`)
          },
        },
        {
          label: "Go to Slide…",
          action: async () => {
            const n = await listPicker("Go to Slide", pres.slides.map((s, i) => [`${i + 1}. ${slideText(s)[0] ?? "(untitled)"}`, i + 1]), "Go")
            if (n) go(n - 1)
          },
        },
        "---",
        {
          label: "Revert to Original Deck",
          action: () => {
            if (!original) return
            commitEdit()
            snapshot()
            sel = null
            pres = JSON.parse(JSON.stringify(original))
            template = null
            current = Math.min(current, pres.slides.length - 1)
            refresh()
            status("Reverted. All bullet points, filler slides and clip art have been removed. Boring.")
          },
        },
      ],
    },
    {
      label: "View",
      content: [
        ...[["normal", "Normal"], ["sorter", "Slide Sorter"]].map(([value, label]) => ({ tag: "radio", name: "pp-view", value, label, checked: () => state.view === value, onchange: () => setView(value) })),
        { tag: "checkbox", name: "pp-notes", label: "Notes Pane", value: () => state.notes, action: (e, t) => ((state.notes = t.checked), applyView()) },
        "---",
        { tag: "checkbox", name: "pp-projector", label: "Conference Room Projector", value: () => state.projector, action: (e, t) => ((state.projector = t.checked), applyView(), t.checked && achieve("powerpointless.projector"), t.checked && status("Projector on. Colors washed out, image keystoned, bulb flickering. Just like the real thing.")) },
        { tag: "checkbox", name: "pp-comic", label: "Comic Sans Everything", value: () => state.comic, action: (e, t) => ((state.comic = t.checked), t.checked && collect("office.comic", "powerpointless"), refresh()) },
        "---",
        app.menus.fullscreen(),
      ],
    },
    {
      label: "Insert",
      content: [
        app.registerAction({ label: "New Slide", shortcut: "Ctrl+M", action: () => newSlide() }),
        { label: "New Slide With Layout", content: LAYOUTS.map(([label, make]) => ({ label, action: () => newSlide(make) })) },
        { label: "Filler Slide", action: () => { const [t, b] = pick(FILLER_SLIDES); newSlide(() => makeSlide(pres, t, b)) } },
        { label: "\"Any Questions?\" Slide", action: () => { commitEdit(); snapshot(); pres.slides.push(makeSlide(pres, "Any Questions?", [], { subtitle: "(Please say no. It's almost lunch.)" })); refresh(); go(pres.slides.length - 1); achieve("powerpointless.questions") } },
        "---",
        { label: "Text Box", action: insertTextBox },
        { label: "Picture From File…", action: insertPicture },
        { label: "Shape", content: SHAPES.map(([label, geom]) => ({ label, action: () => insertShape(geom) })) },
        { label: "WordArt…", action: insertWordArt },
        { label: "Clip Art…", action: insertClipArt },
        {
          label: "Chart",
          action: () => {
            const slide = pres.slides[current]
            if (!slide) return
            commitEdit()
            snapshot()
            slide.shapes.push({ kind: "chart", x: pres.width * 0.55, y: pres.height * 0.3, w: pres.width * 0.4, h: pres.height * 0.4 })
            sel = slide.shapes.length - 1
            refresh()
          },
        },
      ],
    },
    {
      label: "Format",
      content: [
        {
          label: "Apply Design Template…",
          action: async () => {
            const choice = await listPicker("Apply Design Template", TEMPLATES, "Apply")
            if (choice === false) return
            template = choice === "__none__" ? null : choice
            refresh()
            status(template ? "Design template applied. The 1997 sales conference called; it wants its slides back." : "Original design restored.")
          },
        },
        { label: "Make It Pop", action: makeItPop },
        "---",
        { label: "Font", content: FONTS.map((f) => ({ label: f, action: () => format("font", f) })) },
        { label: "Font Size", content: SIZES.map((n) => ({ label: String(n), action: () => format("size", n) })) },
        { label: "Font Color", content: COLORS.map(([name, hex]) => ({ label: name, action: () => format("color", hex) })) },
        app.registerAction({ label: "Bold", shortcut: "Ctrl+B", action: () => format("bold") }),
        app.registerAction({ label: "Italic", shortcut: "Ctrl+I", action: () => format("italic") }),
        app.registerAction({ label: "Underline", shortcut: "Ctrl+U", action: () => format("underline") }),
        { label: "Strikethrough", action: () => format("strikeThrough") },
        { label: "Alignment", content: [["Left", "left"], ["Center", "center"], ["Right", "right"]].map(([label, v]) => ({ label, action: () => format("align", v) })) },
        { label: "Bullets On/Off", action: () => format("bullets") },
        "---",
        { label: "Shape Fill", content: [...COLORS.map(([name, hex]) => ({ label: name, action: () => shapeFill(hex) })), "---", { label: "No Fill", action: () => shapeFill(null) }] },
        { label: "Shape Outline", content: [...COLORS.map(([name, hex]) => ({ label: name, action: () => shapeOutline(hex) })), "---", { label: "No Outline", action: () => shapeOutline(null) }] },
        { label: "Bring to Front", action: () => reorder("front") },
        { label: "Send to Back", action: () => reorder("back") },
        "---",
        { label: "Slide Background…", action: slideBackground },
      ],
    },
    {
      label: "Slide Show",
      content: [
        app.registerAction({ label: "View Show", shortcut: "F5", action: () => startShow(0) }),
        { label: "From Current Slide", action: () => startShow(current) },
        "---",
        {
          label: "Slide Transition",
          content: TRANSITIONS.map(([label, value]) => ({ tag: "radio", name: "pp-transition", value, label, checked: () => state.transition === value, onchange: () => ((state.transition = value), value === "star" && achieve("powerpointless.star"), status(value === "star" ? "Star Wipe selected. Truly the transition of executives." : `Transition: ${label}.`)) })),
        },
        { tag: "checkbox", name: "pp-flyin", label: "Fly In Every Bullet", value: () => state.flyIn, action: (e, t) => (state.flyIn = t.checked) },
        { tag: "checkbox", name: "pp-sounds", label: "Transition Sounds", value: () => state.sounds, action: (e, t) => (state.sounds = t.checked) },
        { tag: "checkbox", name: "pp-laser", label: "Nervous Laser Pointer", value: () => state.laser, action: (e, t) => (state.laser = t.checked) },
        "---",
        {
          label: "Hide Slide",
          action: () => {
            const s = pres.slides[current]
            if (!s) return
            s.hidden = !s.hidden
            if (s.hidden) achieve("powerpointless.hide")
            refresh()
            status(s.hidden ? "Slide hidden. The audience will never know about Q3." : "Slide unhidden. The truth is out.")
          },
        },
        {
          label: "Rehearse Timings",
          action: () => {
            const n = pres.slides.length
            alertModal(pick(LENGTH_JOKES)(n, Math.round(n * 1.5) + 7), { label: "Rehearse Timings", icon: "warning" })
          },
        },
      ],
    },
    {
      label: "PowerPointless 93",
      content: [
        { label: "Add More Bullet Points", action: addBullets },
        { label: "Death by PowerPoint", action: deathByPowerPoint },
        { label: "Make It Pop", action: makeItPop },
        { label: "Clip Art Everywhere", action: clipArtEverywhere },
        "---",
        { label: "Buzzword Bingo", action: toggleBingo },
        { label: "Read Slide Aloud (Word for Word)", action: readAloud },
        { label: "Estimate Presentation Length", action: () => alertModal(pick(LENGTH_JOKES)(pres.slides.length, Math.round(pres.slides.length * 1.5) + 7), { label: "Presentation Length" }) },
        "---",
        { tag: "checkbox", name: "pp-projecta", label: "Show Projecta the Projector", value: () => state.projecta, action: (e, t) => ((state.projecta = t.checked), (buddyEl.hidden = !t.checked), t.checked ? projectaSay(pick(PROJECTA_TIPS)) : collect("office.goaway", "projecta")) },
        { label: "Ask Projecta", action: () => ((state.projecta = true), projectaSay(pick(PROJECTA_TIPS))) },
        { label: "Print Handouts", action: printHandouts },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "Help Topics",
          action: () =>
            alertModal(
              "PowerPointless 93 Help\n\n• Opens .pptx, .ppt and .odp presentations. Saves .pptx.\n• Click a text box to type in it. Drag a box to move it, drag its handles to resize it (Shift keeps its shape). Esc stops typing.\n• With a box selected: Delete removes it, arrow keys nudge it, Ctrl+D duplicates it.\n• Insert → Text Box, Picture, Shape, WordArt. Ctrl+M adds a slide.\n• F5 starts the slide show. Click, Space or → to advance; Esc to stop.\n• Slide Show → Fly In Every Bullet makes each bullet fly in, one click at a time, the way the presenter intended and the audience feared.",
              { label: "Help Topics", width: 380 },
            ),
        },
        "---",
        app.menus.about(),
      ],
    },
  ]

  /* ---------------- build ---------------- */

  function button(name, title, action, label = null) {
    const b = document.createElement("span")
    b.className = "pp-btn"
    b.title = title
    b.setAttribute("role", "button")
    b.setAttribute("aria-label", title)
    if (label) b.innerHTML = label
    else b.style.backgroundImage = iconURL(name)
    b.addEventListener("mousedown", (e) => e.preventDefault())
    b.addEventListener("click", action)
    toolButtons[name] = b
    return b
  }
  const sep = () => Object.assign(document.createElement("span"), { className: "pp-sep" })

  function build(el) {
    root = el
    collect("office.suite", "powerpointless")
    if (!document.getElementById("pp93-style")) {
      const style = document.createElement("style")
      style.id = "pp93-style"
      style.textContent = CSS
      document.head.append(style)
    }
    const bar = document.createElement("div")
    bar.className = "pp-bar"
    bar.append(
      button("new", "New Presentation", newPresentation),
      button("open", "Open", () => app.openFile?.()),
      button("save", "Save", () => app.saveFile?.()),
      button("print", "Print Handouts", printHandouts),
      button("undo", "Undo", () => (editing ? document.execCommand("undo") : undo())),
      sep(),
      button("prev", "Previous Slide", () => go(current - 1)),
      button("next", "Next Slide", () => go(current + 1)),
      sep(),
      button("normal", "Normal View", () => setView("normal")),
      button("sorter", "Slide Sorter View", () => setView("sorter")),
      button("notes", "Notes Pane", () => ((state.notes = !state.notes), applyView())),
      button("show", "Slide Show (F5)", () => startShow(current)),
      sep(),
      button("textbox", "Insert Text Box", insertTextBox),
      button("picture", "Insert Picture", insertPicture),
      button("shape", "Insert Shape", async () => {
        const geom = await listPicker("Insert Shape", SHAPES, "Insert")
        if (geom && geom !== "__none__") insertShape(geom)
      }),
      sep(),
      button("bullets", "Add More Bullet Points", addBullets),
      button("star", "Make It Pop", makeItPop),
      button("clipart", "Insert Clip Art", insertClipArt),
      button("bingo", "Buzzword Bingo", toggleBingo),
      button("laser", "Nervous Laser Pointer", () => {
        state.laser = !state.laser
        toolButtons.laser.classList.toggle("on", state.laser)
        status(state.laser ? "Nervous laser pointer armed for the next slide show." : "Laser pointer holstered.")
      }),
    )
    toolButtons.laser.classList.toggle("on", state.laser)

    // the formatting bar
    fmtBar = document.createElement("div")
    fmtBar.className = "pp-bar fmt"
    const keepSelection = (el) => el.addEventListener("mousedown", () => rememberSelection())
    fontSel = document.createElement("select")
    fontSel.className = "font"
    fontSel.title = "Font"
    fontSel.add(new Option("", ""))
    for (const f of FONTS) fontSel.add(new Option(f, f))
    fontSel.addEventListener("change", () => fontSel.value && format("font", fontSel.value))
    keepSelection(fontSel)
    sizeSel = document.createElement("select")
    sizeSel.className = "size"
    sizeSel.title = "Font Size"
    for (const n of SIZES) sizeSel.add(new Option(String(n), String(n)))
    sizeSel.addEventListener("change", () => format("size", Number(sizeSel.value)))
    keepSelection(sizeSel)
    let fontColor = "FF0000"
    let fillColor = "FFFF00"
    let lineColor = "000000"
    fmtBar.append(
      fontSel,
      sizeSel,
      sep(),
      button("b", "Bold (Ctrl+B)", () => format("bold"), "<b>B</b>"),
      button("i", "Italic (Ctrl+I)", () => format("italic"), "<i>I</i>"),
      button("u", "Underline (Ctrl+U)", () => format("underline"), "<u>U</u>"),
      button("s", "Strikethrough", () => format("strikeThrough"), "<s>S</s>"),
      button("color", "Font Color (click the arrow… there is no arrow)", (e) => {
        if (e.shiftKey || e.detail === 0) return format("color", fontColor)
        palette(toolButtons.color, (hex) => {
          fontColor = hex ?? fontColor
          toolButtons.color.style.backgroundImage = iconURL("color", { "--sw": `#${fontColor}` })
          format("color", fontColor)
        })
      }),
      sep(),
      button("left", "Align Left", () => format("align", "left")),
      button("center", "Center", () => format("align", "center")),
      button("right", "Align Right", () => format("align", "right")),
      sep(),
      button("dot", "Bullets", () => format("bullets")),
      button("outdent", "Promote (Shift+Tab)", () => format("level", -1)),
      button("indent", "Demote (Tab)", () => format("level", 1)),
      sep(),
      button("fill", "Shape Fill", () =>
        palette(toolButtons.fill, (hex) => {
          if (hex) fillColor = hex
          toolButtons.fill.style.backgroundImage = iconURL("fill", { "--sw": `#${fillColor}` })
          shapeFill(hex)
        }, { none: "No Fill" }),
      ),
      button("outline", "Shape Outline", () =>
        palette(toolButtons.outline, (hex) => {
          if (hex) lineColor = hex
          toolButtons.outline.style.backgroundImage = iconURL("outline", { "--sw": `#${lineColor}` })
          shapeOutline(hex)
        }, { none: "No Outline" }),
      ),
      button("front", "Bring to Front", () => reorder("front")),
      button("back", "Send to Back", () => reorder("back")),
    )

    mainEl = document.createElement("div")
    mainEl.className = "pp-main"
    thumbsEl = document.createElement("div")
    thumbsEl.className = "pp-thumbs"
    const stageWrap = document.createElement("div")
    stageWrap.className = "pp-stagewrap"
    stageEl = document.createElement("div")
    stageEl.className = "pp-stage"
    stageEl.tabIndex = 0
    holderEl = document.createElement("div")
    holderEl.className = "holder"
    stageEl.append(holderEl)
    notesEl = document.createElement("div")
    notesEl.className = "pp-notes"
    stageWrap.append(stageEl, notesEl)
    mainEl.append(thumbsEl, stageWrap)
    sorterEl = document.createElement("div")
    sorterEl.className = "pp-sorter"
    sorterEl.tabIndex = 0
    thumbsEl.tabIndex = 0
    sorterEl.hidden = true

    holderEl.addEventListener("pointerdown", onStagePointerDown)
    // clicking the gray around the slide deselects too
    stageEl.addEventListener("pointerdown", (e) => {
      if (e.target === stageEl && (sel !== null || editing)) {
        commitEdit(true)
        sel = null
        renderStage()
      }
    })
    notesEl.contentEditable = "plaintext-only"
    notesEl.spellcheck = false
    notesEl.addEventListener("focus", () => commitEdit(true))
    notesEl.addEventListener("input", () => {
      const slide = pres.slides[current]
      if (slide) (slide.notes = notesEl.innerText.replace(/\n$/, "")), (dirty = true)
    })
    root.addEventListener("keydown", (e) => {
      if (show || e.target.closest?.(".pp-modal")) return
      if (e.target === notesEl || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return
      if (editing) {
        if (e.key === "Escape") {
          e.preventDefault()
          commitEdit(true)
          stageEl.focus({ preventScroll: true })
        } else if (e.key === "Tab") {
          e.preventDefault()
          format("level", e.shiftKey ? -1 : 1)
        }
        return // everything else is typing
      }
      if (sel !== null && state.view === "normal") {
        const step = e.shiftKey ? 10 : 1
        const arrows = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
        if (arrows[e.key]) return (e.preventDefault(), nudge(...arrows[e.key]))
        if (e.key === "Delete" || e.key === "Backspace") return (e.preventDefault(), deleteSelected())
        if (e.key === "Escape") return (e.preventDefault(), (sel = null), renderStage())
        if (e.key === "Enter" || e.key === "F2") return (e.preventDefault(), startEdit(sel))
        if (e.ctrlKey || e.metaKey) {
          const k = e.key.toLowerCase()
          if (k === "c") return (e.preventDefault(), copySelected())
          if (k === "x") return (e.preventDefault(), copySelected(true))
          if (k === "d") return (e.preventDefault(), duplicateSelected())
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v" && clipboard) return (e.preventDefault(), pasteShape())
      if ((state.view === "sorter" || e.target === thumbsEl) && e.key === "Delete") return (e.preventDefault(), deleteSlide())
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key)) (e.preventDefault(), go(current + 1))
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) (e.preventDefault(), go(current - 1))
      else if (e.key === "Home") go(0)
      else if (e.key === "End") go(pres.slides.length - 1)
      else if (e.key === "F5" && e.shiftKey) (e.preventDefault(), startShow(current))
    })

    const statusbar = document.createElement("div")
    statusbar.className = "pp-status"
    statusMsg = Object.assign(document.createElement("div"), { className: "msg", textContent: "Ready to present (are you?)" })
    statusSlide = document.createElement("div")
    statusbar.append(statusSlide, statusMsg)

    buddyEl = document.createElement("div")
    buddyEl.className = "pp-buddy"
    buddyEl.innerHTML = PROJECTA_SVG
    buddyEl.hidden = !state.projecta
    buddyEl.querySelector("svg").addEventListener("click", () => projectaSay(pick(PROJECTA_TIPS), [["Thanks, Projecta", null], ["Go away, Projecta", hideProjecta]]))
    root.addEventListener("mousemove", (e) => {
      if (buddyEl.hidden) return
      const box = buddyEl.querySelector("svg").getBoundingClientRect()
      const dx = Math.max(-2, Math.min(2, (e.clientX - (box.left + 35)) / 50))
      const dy = Math.max(-2, Math.min(2, (e.clientY - (box.top + 58)) / 50))
      buddyEl.querySelectorAll(".pupil").forEach((p) => p.setAttribute("transform", `translate(${dx} ${dy})`))
    })

    root.append(bar, fmtBar, mainEl, sorterEl, statusbar, buddyEl)
    new ResizeObserver(() => fitStage()).observe(stageEl)
    applyView()
    if (!app.file) newPresentation()
    setView(state.view)
    if (!app.file && state.projecta && !state.greeted) {
      state.greeted = true
      setTimeout(() => projectaSay("Hi! I'm Projecta the Overhead Projector.\n\nI'll be here all meeting. And the next one.", [["Hi, Projecta!", null], ["Please go away", hideProjecta]]), 400)
    }
  }

  return {
    tag: "div",
    class: { pp93: true },
    aria: { busy: Boolean(app.file) },
    created(el) {
      build(el)
    },
  }
}
