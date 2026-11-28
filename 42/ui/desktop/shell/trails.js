// Frozen-window trails: drag a window and it leaves copies of itself behind,
// like a program that stopped answering in 1998. Off by default: turn it on
// from a window's menu (Effects > Window Trails).
//
// The copies are still pictures, the window itself is never touched, so what
// runs in it keeps running at full speed. The one costly step is taking the
// picture when the drag starts, so that is skipped for windows that are busy
// drawing: anything with a <canvas>, a <video>, playing audio, an embedded
// plugin or a frame from another site, and any app filed as a game, an
// emulator or a media player. Those leave empty window outlines instead:
// a few plain boxes, nothing is read back from the game or the video.
// A window can also opt out completely with data-trails="off".

import { snapshot } from "./snapshot.js"
import { getShellSettings } from "./settings.js"

const STEP = 14 // px moved between two copies
const MAX_COPIES = 60
const LINGER = 900 // ms the trail stays after the drag ends

const HEAVY_CATEGORY = /game|emulator|video|audio|player|music|3d|graphics/i
const HEAVY_SELECTOR = "canvas, video, object, embed"

let enabled = false
let current // { dialogEl, mode, image, last: {x, y}, copies: [] }
let allCopies = []
const removalTimers = new Map()
function removeCopy(copy) {
  clearTimeout(removalTimers.get(copy))
  removalTimers.delete(copy)
  copy.remove()
  const index = allCopies.indexOf(copy)
  if (index !== -1) allCopies.splice(index, 1)
  if (current) {
    const index = current.copies.indexOf(copy)
    if (index !== -1) current.copies.splice(index, 1)
  }
}
function resetTrails() {
  for (const copy of [...allCopies]) removeCopy(copy)
  current = undefined
}

function hasHeavyContent(root, depth = 0) {
  if (root.querySelector(HEAVY_SELECTOR)) return true
  for (const media of root.querySelectorAll("audio")) {
    if (!media.paused) return true
  }
  for (const frame of root.querySelectorAll("iframe")) {
    let doc
    try {
      doc = frame.contentDocument
    } catch {}
    // another origin: no way to know what it draws, assume the worst
    if (!doc) return true
    if (depth < 3 && hasHeavyContent(doc, depth + 1)) return true
  }
  return false
}

/** "image": picture copies, "outline": empty boxes, undefined: no trail. */
export function trailModeFor(dialogEl) {
  if (dialogEl.dataset.trails === "off") return
  if (dialogEl.dataset.trails === "outline") return "outline"
  const manifest = dialogEl.app?.manifest
  const categories = [manifest?.categories, manifest?.category, manifest?.type]
    .flat()
    .filter(Boolean)
    .join(" ")
  if (HEAVY_CATEGORY.test(categories)) return "outline"
  try {
    if (hasHeavyContent(dialogEl)) return "outline"
  } catch {
    return "outline"
  }
  return "image"
}

function stamp(state) {
  const { dialogEl } = state
  const parent = dialogEl.parentElement
  if (!parent) return
  const rect = dialogEl.getBoundingClientRect()
  const area = parent.getBoundingClientRect()

  const copy = document.createElement("div")
  copy.className = "ui-trail"
  copy.ariaHidden = "true"
  copy.style.width = `${rect.width}px`
  copy.style.height = `${rect.height}px`
  copy.style.translate = `${Math.round(rect.left - area.left)}px ${Math.round(rect.top - area.top)}px`
  copy.style.zIndex = String(Math.max(0, (Number(dialogEl.style.zIndex) || 1) - 1))

  if (state.mode === "image" && state.image) {
    copy.style.backgroundImage = `url("${state.image}")`
    copy.classList.add("ui-trail--image")
  } else {
    copy.classList.add("ui-trail--outline", "panel", "outset")
    const bar = document.createElement("div")
    bar.className = "ui-trail__title truncate"
    bar.textContent = dialogEl.title ?? ""
    copy.append(bar)
  }

  parent.insertBefore(copy, dialogEl)
  state.copies.push(copy)
  allCopies.push(copy)
  while (allCopies.length > MAX_COPIES) removeCopy(allCopies[0])
}

function clear(copies) {
  // oldest first, a few at a time: the trail is eaten from its tail
  copies.forEach((copy, i) => {
    if (!copy.isConnected || removalTimers.has(copy)) return
    removalTimers.set(copy, setTimeout(() => removeCopy(copy), LINGER + i * 12))
  })
}

export const trails = {
  get enabled() {
    return enabled
  },
  set enabled(value) {
    enabled = Boolean(value)
    getShellSettings().then((settings) => {
      if (settings.trails !== enabled) settings.trails = enabled
    })
    if (!enabled) {
      resetTrails()
    }
  },
  modeFor: trailModeFor,
}

export async function initTrails() {
  enabled = Boolean((await getShellSettings()).trails)
  document.addEventListener("visibilitychange", () => { if (document.hidden) resetTrails() })
  window.addEventListener("ui:screensaver.start", resetTrails)
  document.addEventListener("ui:dialog.close", ({ target }) => { if (current?.dialogEl === target) resetTrails() })

  document.addEventListener("ui:dialog.drag-start", (e) => {
    if (!enabled || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (current) resetTrails()
    const dialogEl = e.target
    if (dialogEl?.localName !== "ui-dialog") return
    const mode = trailModeFor(dialogEl)
    if (!mode) return
    const rect = dialogEl.getBoundingClientRect()
    current = { dialogEl, mode, image: undefined, last: { x: rect.left, y: rect.top }, copies: [] }
    if (mode === "image") {
      try {
        current.image = snapshot(dialogEl)
      } catch {}
      if (!current.image) current.mode = "outline"
    }
  })

  document.addEventListener("ui:dialog.dragging", (e) => {
    if (!current || current.dialogEl !== e.target) return
    const rect = current.dialogEl.getBoundingClientRect()
    if (Math.hypot(rect.left - current.last.x, rect.top - current.last.y) < STEP) return
    current.last = { x: rect.left, y: rect.top }
    stamp(current)
  })

  document.addEventListener("ui:dialog.drag-stop", (e) => {
    if (!current || current.dialogEl !== e.target) return
    clear(current.copies)
    current = undefined
  })
}
