import { EXTRA_ZONES, extraZoneRect, customZone } from "./windowPolicy.js"
// Aero Snap and Aero Shake.
//
// - drag a window to the left/right edge: it fills that half of the desktop
// - drag it to a corner: it fills that quarter
// - drag it to the top edge: it maximizes
// - drag a snapped window away: it gets its old size back, under the cursor
// - shake a window by its title bar: every other window minimizes (shake
//   again to bring them back)
// - Win+Arrows or Ctrl+Alt+Arrows snap the active window from the keyboard

const EDGE = 6 // px from the edge that triggers a snap
const CORNER = 0.25 // part of the height that counts as a corner

/** @type {WeakMap<HTMLElement, { width: string, height: string, x: number, y: number }>} */
const restoreGeometry = new WeakMap()

let previewEl
let current // { dialogEl, zone, shake }

function getArea(dialogEl) {
  const container = dialogEl.parentElement
  const rect = container.getBoundingClientRect()
  return {
    left: rect.left,
    top: rect.top,
    width: container.clientWidth,
    height: container.clientHeight,
  }
}

function zoneAt(px, py, area) {
  const x = px - area.left
  const y = py - area.top
  const atLeft = x <= EDGE
  const atRight = x >= area.width - EDGE
  const atTop = y <= EDGE
  if (atLeft || atRight) {
    const side = atLeft ? "left" : "right"
    if (y < area.height * CORNER) return `top-${side}`
    if (y > area.height * (1 - CORNER)) return `bottom-${side}`
    return side
  }
  if (atTop) return "top"
}

export function rectOf(zone, area) {
  const halfW = Math.round(area.width / 2)
  const halfH = Math.round(area.height / 2)
  switch (zone) {
    case "left":
      return { x: 0, y: 0, width: halfW, height: area.height }
    case "right":
      return { x: halfW, y: 0, width: area.width - halfW, height: area.height }
    case "top-left":
      return { x: 0, y: 0, width: halfW, height: halfH }
    case "top-right":
      return { x: halfW, y: 0, width: area.width - halfW, height: halfH }
    case "bottom-left":
      return { x: 0, y: halfH, width: halfW, height: area.height - halfH }
    case "bottom-right":
      return {
        x: halfW,
        y: halfH,
        width: area.width - halfW,
        height: area.height - halfH,
      }
    case "top":
      return { x: 0, y: 0, width: area.width, height: area.height }
    default: return extraZoneRect(zone, area)
  }
}

function showPreview(dialogEl, zone) {
  if (!zone) {
    previewEl?.classList.remove("ui-snap-preview--visible")
    return
  }
  const area = getArea(dialogEl)
  const r = rectOf(zone, area)
  if (!previewEl) {
    previewEl = document.createElement("div")
    previewEl.className = "ui-snap-preview"
    previewEl.ariaHidden = "true"
  }
  if (previewEl.parentElement !== dialogEl.parentElement) {
    dialogEl.parentElement.append(previewEl)
  }
  previewEl.style.zIndex = String(Math.max(0, (Number(dialogEl.style.zIndex) || 1) - 1))
  previewEl.style.translate = `${r.x}px ${r.y}px`
  previewEl.style.width = `${r.width}px`
  previewEl.style.height = `${r.height}px`
  // let the browser apply the start position before fading in
  requestAnimationFrame(() => previewEl.classList.add("ui-snap-preview--visible"))
}

function rememberGeometry(dialogEl) {
  if (dialogEl.hasAttribute("snapped")) return
  restoreGeometry.set(dialogEl, {
    width: dialogEl.style.width,
    height: dialogEl.style.height,
    maxWidth: dialogEl.style.maxWidth,
    maxHeight: dialogEl.style.maxHeight,
    x: dialogEl.x,
    y: dialogEl.y,
  })
}

// can this window go there at all? (no preview for what won't happen)
function canSnap(dialogEl, zone) {
  if (!zone || dialogEl.shaded || dialogEl.minimized || !dialogEl.parentElement) return false
  if (zone === "top") return Boolean(dialogEl.maximizable)
  if(dialogEl.resizable === false || dialogEl.plan?.resizable === false)return false
  const r=rectOf(zone,getArea(dialogEl))
  if(!r||r.width<=0||r.height<=0)return false
  const style=getComputedStyle(dialogEl)
  const minW=parseFloat(style.minWidth)||0,minH=parseFloat(style.minHeight)||0
  return r.width>=minW&&r.height>=minH
}

function applyZone(dialogEl, zone) {
  const r = rectOf(zone, getArea(dialogEl))
  if (!r || r.width <= 0 || r.height <= 0) return false
  dialogEl.setAttribute("snapped", zone)
  dialogEl.style.width = `${r.width}px`
  dialogEl.style.height = `${r.height}px`
  dialogEl.style.maxWidth = "none"
  dialogEl.style.maxHeight = "none"
  dialogEl.x = r.x
  dialogEl.y = r.y
  return true
}

const pendingRestore = new WeakMap()
export function snap(dialogEl, zone) {
  if (!dialogEl.isConnected || !canSnap(dialogEl, zone)) return false
  if (pendingRestore.has(dialogEl)) {
    pendingRestore.set(dialogEl, zone)
    return true
  }
  if (zone === "top") {
    if(!dialogEl.maximized)dialogEl.maximize()
    return true
  }
  if (dialogEl.maximized) {
    pendingRestore.set(dialogEl, zone)
    dialogEl.addEventListener("ui:dialog.restore", () => {
      const next = pendingRestore.get(dialogEl)
      pendingRestore.delete(dialogEl)
      if (next && !dialogEl.maximized) snap(dialogEl, next)
    }, {once:true, signal:dialogEl.signal})
    dialogEl.restore()
    return true
  }
  rememberGeometry(dialogEl)
  if (!applyZone(dialogEl, zone)) return false
  dialogEl.dispatchEvent(new CustomEvent("ui:dialog.snap", { bubbles: true, detail: { zone } }))
  return true
}

export async function customSnap(dialogEl) {
  const [{prompt,alert},{getShellSettings}]=await Promise.all([import("../../layout/dialog.js"),import("./settings.js")])
  if(!dialogEl.isConnected||dialogEl.closed)return false
  const state=await getShellSettings()
  const previous=customZone(state.customSnapZone)?state.customSnapZone:"0, 0, 60, 100"
  const answer=await prompt("Enter left, top, width and height as whole percentages of the desktop (0–100). Example: 0, 0, 60, 100.", {label:"Custom snap zone",value:previous})
  if(answer===undefined||!dialogEl.isConnected||dialogEl.closed)return false
  const zone=customZone(answer)
  if(!zone||!canSnap(dialogEl,zone)){await alert("Invalid zone or the window's minimum size will not fit.",{label:"Snap layouts"});return false}
  if(!enabled)return false
  if(snap(dialogEl,zone)){state.customSnapZone=zone.slice(7).replaceAll(":",", ");return true}
  return false
}
export function snapMenuItems(dialogEl) {
  const zones = [["left","Left half"],["right","Right half"],["top-left","Top left quarter"],["top-right","Top right quarter"],["bottom-left","Bottom left quarter"],["bottom-right","Bottom right quarter"],...EXTRA_ZONES]
  return [...zones.map(([zone,label])=>({label,disabled:!enabled||!canSnap(dialogEl,zone),action:()=>snap(dialogEl,zone)})), {label:"Custom zone…",disabled:!enabled||dialogEl.shaded||dialogEl.minimized||dialogEl.plan?.resizable===false,action:()=>customSnap(dialogEl)}, "---", {label:"Restore unsnapped size",disabled:!dialogEl.hasAttribute("snapped")||dialogEl.maximized,action:()=>unsnap(dialogEl)}]
}

// the desktop changed size: snapped windows keep filling their half/quarter
export function refitSnapped() {
  for (const dialogEl of document.querySelectorAll("ui-dialog[snapped]")) {
    const zone = dialogEl.getAttribute("snapped")
    if (!zone || zone === "top" || !dialogEl.parentElement || dialogEl.maximized || dialogEl.minimized) continue
    try {
      if(!dialogEl.parentElement.clientWidth||!dialogEl.parentElement.clientHeight)continue
      if(canSnap(dialogEl,zone))applyZone(dialogEl, zone)
      else if(dialogEl.offsetWidth)unsnap(dialogEl)
    } catch {}
  }
}

export function unsnap(dialogEl, pointerX) {
  if (!dialogEl.hasAttribute("snapped")) return
  const saved = restoreGeometry.get(dialogEl)
  dialogEl.removeAttribute("snapped")
  if (!saved) return
  if (saved.maxWidth) dialogEl.style.maxWidth = saved.maxWidth
  else dialogEl.style.removeProperty("max-width")
  if (saved.maxHeight) dialogEl.style.maxHeight = saved.maxHeight
  else dialogEl.style.removeProperty("max-height")
  const oldWidth = dialogEl.offsetWidth
  if (saved.width) dialogEl.style.width = saved.width
  else dialogEl.style.removeProperty("width")
  if (saved.height) dialogEl.style.height = saved.height
  else dialogEl.style.removeProperty("height")
  restoreGeometry.delete(dialogEl)

  // keep the title bar under the cursor, at the same relative spot
  const dragger = dialogEl.movable?.dragger
  if (dragger && pointerX !== undefined) {
    const ratio = Math.min(1, Math.max(0, dragger.offsetX / (oldWidth || 1)))
    dragger.offsetX = Math.round(dialogEl.offsetWidth * ratio)
  } else {
    dialogEl.x = saved.x
    dialogEl.y = saved.y
  }
}

// MARK: shake

function minimizeOthers(dialogEl) {
  const others = [...document.querySelectorAll("ui-dialog")].filter(
    (el) =>
      el !== dialogEl &&
      el.parentElement === dialogEl.parentElement &&
      // only this virtual desktop: the others' windows are hidden, not idle
      (el.minimized || el.offsetParent !== null) &&
      el.minimizable &&
      typeof el.minimize === "function",
  )
  const visible = others.filter((el) => !el.minimized)
  if (visible.length > 0) {
    dialogEl.shakenAway = visible
    for (const el of visible) el.minimize()
  } else if (dialogEl.shakenAway) {
    // shake again: everything comes back
    for (const el of dialogEl.shakenAway) {
      if (el.isConnected && el.minimized) el.unminimize?.()
    }
    dialogEl.shakenAway = undefined
  }
}

function trackShake(state, x, now) {
  const { shake } = state
  const dx = x - shake.lastX
  if (Math.abs(dx) < 2) return
  const dir = Math.sign(dx)
  if (dir !== shake.dir) {
    if (Math.abs(x - shake.turnX) > 24) {
      shake.turns.push(now)
      shake.turnX = x
    }
    shake.dir = dir
  }
  shake.lastX = x
  shake.turns = shake.turns.filter((t) => now - t < 700)
  if (shake.turns.length >= 5 && now - shake.fired > 1000) {
    shake.fired = now
    shake.turns.length = 0
    minimizeOthers(state.dialogEl)
  }
}

// MARK: events

function pointerOf(dialogEl, x, y) {
  const d = dialogEl.movable?.dragger
  const area = dialogEl.parentElement.getBoundingClientRect()
  return {
    px: x + (d?.offsetX ?? 0) + area.left,
    py: y + (d?.offsetY ?? 0) + area.top,
  }
}

let enabled = true
export const snapSettings = {
  get enabled() {
    return enabled
  },
  set enabled(value) {
    enabled = Boolean(value)
  },
}

export function initSnap() {
  document.addEventListener("ui:dialog.drag-start", (e) => {
    const dialogEl = e.target
    const { px } = pointerOf(dialogEl, e.detail.x, e.detail.y)
    unsnap(dialogEl, px)
    current = {
      dialogEl,
      zone: undefined,
      shake: { lastX: px, turnX: px, dir: 0, turns: [], fired: 0 },
    }
  })

  document.addEventListener("ui:dialog.dragging", (e) => {
    if (!current || current.dialogEl !== e.target) return
    const { dialogEl } = current
    const { px, py } = pointerOf(dialogEl, e.detail.x, e.detail.y)
    trackShake(current, px, performance.now())
    if (!enabled) return
    let zone = zoneAt(px, py, getArea(dialogEl))
    if (!canSnap(dialogEl, zone)) zone = undefined
    if (zone !== current.zone) {
      current.zone = zone
      showPreview(dialogEl, zone)
    }
  })

  document.addEventListener("ui:dialog.drag-stop", (e) => {
    if (!current || current.dialogEl !== e.target) return
    const { dialogEl, zone } = current
    current = undefined
    showPreview(dialogEl, undefined)
    if (!enabled || !zone) return
    e.preventDefault() // don't save the snapped geometry as the window's own
    snap(dialogEl, zone)
  })

  // A snapped window stays "snapped" while it is maximized: maximizing only
  // toggles an attribute, so restoring brings it back to its half, and
  // dragging it away still gives it the size it had before the snap.
  // (Dropping the attribute here used to lose that size for good.)

  let refitId
  const queueRefit = () => {
    cancelAnimationFrame(refitId)
    refitId = requestAnimationFrame(refitSnapped)
  }
  window.addEventListener("resize", queueRefit)
  window.addEventListener("ui:taskbar.preferences", queueRefit)
  window.addEventListener("ui:desktop.switch", queueRefit)
  document.addEventListener("ui:dialog.unminimize", queueRefit)
  document.addEventListener("ui:dialog.restore", queueRefit)
  const workspace = document.querySelector("ui-workspace[active]")
  if (workspace && typeof ResizeObserver !== "undefined") new ResizeObserver(queueRefit).observe(workspace)

  // keyboard: Win+Arrow (when the browser lets it through) or Ctrl+Alt+Arrow
  document.addEventListener("keydown", (e) => {
    if (!enabled || !e.key.startsWith("Arrow")) return
    if (!(e.metaKey || (e.ctrlKey && e.altKey)) || e.shiftKey) return
    // AltGr reports itself as Ctrl+Alt: that's typing, not the shortcut
    if (e.getModifierState?.("AltGraph")) return
    const dialogEl = document.querySelector("ui-dialog[active]") ??
      [...document.querySelectorAll("ui-dialog")].find((el) => el.active)
    if (!dialogEl) return
    e.preventDefault()
    const snapped = dialogEl.getAttribute("snapped")
    if (e.key === "ArrowUp") {
      if (dialogEl.maximized || dialogEl.shaded) return
      if (snapped) unsnap(dialogEl)
      snap(dialogEl, "top")
    } else if (e.key === "ArrowDown") {
      if (dialogEl.maximized) dialogEl.restore()
      else if (snapped) unsnap(dialogEl)
      else dialogEl.minimize?.()
    } else {
      const side = e.key === "ArrowLeft" ? "left" : "right"
      if (dialogEl.maximized) snap(dialogEl, side)
      else if (snapped && snapped !== side && !snapped.includes(side)) unsnap(dialogEl)
      else snap(dialogEl, side)
    }
  })
}
