// Icon polish: drop shadows under icons, and a hover tip for every file and
// folder, with the same brutally honest verdicts as Properties.
//
// Themes can change the shadows with --icon-shadow / --icon-shadow-small
// (any CSS filter, or "none"), and the tip's colors with --tooltip-bg / -fg.

import { fileIndex } from "../../../api/fileIndex.js"
import { getBasename } from "../../../lib/syntax/path/getBasename.js"
import { pick, hash, verdictFor, NONSENSE } from "./properties.js"

const CSS = /* css */ `
html {
  --icon-shadow-default: drop-shadow(2px 2px 1px rgb(0 0 0 / 0.45));
  --icon-shadow-small-default: drop-shadow(1px 1px 0 rgb(0 0 0 / 0.3));
}
html ui-icon .ui-icon__image {
  filter: var(--icon-shadow, var(--icon-shadow-default));
}
html ui-icon[small] .ui-icon__image {
  filter: var(--icon-shadow-small, var(--icon-shadow-small-default));
}
html ui-icon:is(.dragover, [aria-pressed="true"], [aria-selected="true"]) .ui-icon__image {
  filter: grayscale(100%) contrast(30%) brightness(90%) contrast(250%) var(--icon-shadow, var(--icon-shadow-default));
}
html ui-icon[small]:is(.dragover, [aria-pressed="true"], [aria-selected="true"]) .ui-icon__image {
  filter: grayscale(100%) contrast(30%) brightness(90%) contrast(250%) var(--icon-shadow-small, var(--icon-shadow-small-default));
}

.ui-hovertip {
  position: fixed;
  z-index: 100002;
  max-width: 280px;
  padding: 3px 6px 4px;
  background: var(--tooltip-bg, #ffffe1);
  color: var(--tooltip-fg, #000);
  border: 1px solid #000;
  box-shadow: 2px 2px 0 rgb(0 0 0 / 0.3);
  font: 11px/1.35 Tahoma, "MS Sans Serif", Arial, sans-serif;
  pointer-events: none;
  animation: ui-hovertip-in 0.12s ease-out;
}
.ui-hovertip[hidden] { display: none; }
.ui-hovertip b { display: block; font-weight: bold; overflow-wrap: anywhere; }
.ui-hovertip .ui-hovertip__type { opacity: 0.75; }
.ui-hovertip .ui-hovertip__verdict { margin-top: 3px; font-style: italic; }
.ui-hovertip .ui-hovertip__fact { opacity: 0.75; }
@keyframes ui-hovertip-in { from { opacity: 0; transform: translateY(3px) } }
@media (prefers-reduced-motion: reduce) { .ui-hovertip { animation: none; } }
`

// extra things a tip can say, on top of Properties' verdicts
const HOVER_QUIPS = [
  "Hovering detected. The file is flattered.",
  "Click it. It's been waiting all day.",
  "Double-click to find out. Single-click to wonder.",
  "Last opened: emotionally, never.",
  "It knows you're looking.",
  "Right-click > Properties for the full, unflattering profile.",
  "This tooltip was not reviewed by a tooltip committee.",
  "Do not hover for more than 30 seconds. Or do. We're not your mom.",
]

const FOLDER_FACTS = [
  ["Tidiness", "questionable"],
  ["Secrets", "at least 3"],
  ["Smells like", "1997"],
  ["Ghosts", "probably just thumbs.db"],
]

const DELAY = 650

let tipEl
let timer
let current

function ensure() {
  if (tipEl) return tipEl
  const style = document.createElement("style")
  style.id = "ui-icon-polish-style"
  style.textContent = CSS
  document.head.append(style)
  tipEl = document.createElement("div")
  tipEl.className = "ui-hovertip"
  tipEl.role = "tooltip"
  tipEl.hidden = true
  document.body.append(tipEl)
  return tipEl
}

function line(cls, text, tag = "div") {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  el.textContent = text
  return el
}

function describe(icon) {
  const path = icon.value
  const isFolder = path.endsWith("/")
  const name = icon.labelEl?.textContent?.replaceAll("​", "") || getBasename(path) || path
  const seed = hash(path)

  let type = icon.ariaDescription || (isFolder ? "folder" : "file")
  if (type === "shortcut" && icon.command) type = `Shortcut to ${icon.command}`
  else if (icon.mime?.description) type = icon.mime.description
  else if (typeof icon.mime === "string") type = icon.mime
  type = type.charAt(0).toUpperCase() + type.slice(1)

  let count
  if (isFolder) {
    try {
      count = fileIndex.readDir(path)?.length
    } catch {}
  }
  const ext = /\.([^./]+)$/.exec(path)?.[1] ?? ""
  const mimeType = icon.mime?.type ?? (typeof icon.mime === "string" ? icon.mime.split("/")[0] : undefined)
  const verdict =
    Math.random() < 0.2
      ? pick(HOVER_QUIPS, seed + Date.now())
      : verdictFor(path, { ext, mime: { type: mimeType } }, { count })
  const [factName, factValue] = isFolder ? pick(FOLDER_FACTS, seed) : pick(NONSENSE, seed)

  return [
    line("", name, "b"),
    line("ui-hovertip__type", type),
    line("ui-hovertip__verdict", verdict),
    line("ui-hovertip__fact", `${factName}: ${factValue}`),
  ]
}

function show(icon, x, y) {
  const el = ensure()
  el.replaceChildren(...describe(icon))
  el.hidden = false
  // near the pointer, kept on screen
  const r = el.getBoundingClientRect()
  let left = x + 12
  let top = y + 20
  if (left + r.width > innerWidth - 4) left = Math.max(4, x - r.width - 8)
  if (top + r.height > innerHeight - 4) top = Math.max(4, y - r.height - 12)
  el.style.left = `${left}px`
  el.style.top = `${top}px`
}

function hide() {
  clearTimeout(timer)
  current = undefined
  if (tipEl) tipEl.hidden = true
}

let started = false
export function initIconPolish() {
  if (started) return
  started = true
  ensure()

  let lastX = 0
  let lastY = 0
  document.addEventListener(
    "pointerover",
    (e) => {
      if (e.pointerType === "touch" || e.buttons) return
      const icon = e.target.closest?.("ui-icon")
      if (!icon || icon === current || !icon.value || icon.value === "transparent") return
      hide()
      current = icon
      lastX = e.clientX
      lastY = e.clientY
      timer = setTimeout(() => {
        if (current === icon && icon.isConnected && icon.matches(":hover")) show(icon, lastX, lastY)
      }, DELAY)
    },
    { passive: true },
  )
  document.addEventListener(
    "pointermove",
    (e) => {
      lastX = e.clientX
      lastY = e.clientY
    },
    { passive: true },
  )
  document.addEventListener(
    "pointerout",
    (e) => {
      if (!current) return
      if (e.relatedTarget && current.contains(e.relatedTarget)) return
      if (e.target.closest?.("ui-icon") === current) hide()
    },
    { passive: true },
  )
  for (const type of ["pointerdown", "keydown", "wheel", "contextmenu", "dragstart"]) {
    addEventListener(type, hide, { passive: true, capture: true })
  }
  addEventListener("blur", hide)
}
