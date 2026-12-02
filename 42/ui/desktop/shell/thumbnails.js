// Taskbar thumbnails: hover a taskbar button to see its window.

import { snapshot } from "./snapshot.js"

const DELAY = 450
const MAX_W = 200
const MAX_H = 150

let tipEl
let timer
let currentButton
let hideTimer

function hide() {
  clearTimeout(timer)
  clearTimeout(hideTimer)
  currentButton = undefined
  document.querySelector('#taskbar')?.classList.remove('w93-thumbnail-open')
  if (tipEl) {
    tipEl.classList.remove("ui-thumbnail--visible")
    tipEl.buttonEl = undefined
    tipEl.replaceChildren()
  }
}

const BUTTON_SELECTOR = '.ui-dock__button, [data-w93-command]'

export function previewWindows(button) {
  return (button.w93Windows ?? [button]).filter(b => b.dialogEl?.isConnected && !b.dialogEl.closed)
}

function show(buttonEl) {
  const windows = previewWindows(buttonEl)
  if (currentButton !== buttonEl || !buttonEl.isConnected || !windows.length || document.hidden) return hide()
  if (!tipEl) {
    tipEl = document.createElement('div')
    tipEl.className = 'ui-thumbnail panel outset'
    tipEl.role = 'group'
    tipEl.ariaLabel = 'Open windows'
    tipEl.addEventListener('pointerleave', () => { hideTimer = setTimeout(hide, 150) })
    tipEl.addEventListener('pointerenter', () => clearTimeout(hideTimer))
    document.body.append(tipEl)
  }
  tipEl.buttonEl = buttonEl
  tipEl.replaceChildren()
  tipEl.classList.add('w93-gallery')
  // Keep image allocations bounded even for many open windows. Every window
  // remains selectable; entries outside the budget use text only.
  let budget = 6 * 1024 * 1024
  windows.forEach((btn, index) => {
    const d = btn.dialogEl
    const item = document.createElement('button')
    item.type = 'button'
    const title = document.createElement('div')
    title.className = 'ui-thumbnail__title truncate'
    title.textContent = d.title || btn.textContent.trim() || 'Window'
    item.title = title.textContent
    item.append(title)
    let src
    if (index < 6 && budget > 0) {
      try { src = snapshot(d, btn.querySelector('img')?.src || buttonEl.querySelector('img')?.src) } catch {}
      if (src && src.length * 2 > budget) src = undefined
      if (src) budget -= src.length * 2
    }
    if (src) {
      const img = new Image()
      img.className = 'ui-thumbnail__image'; img.src = src; img.alt = ''; img.draggable = false
      const ratio = Math.min(MAX_W / (d.offsetWidth || MAX_W), MAX_H / (d.offsetHeight || MAX_H), 1)
      if (d.offsetWidth) { img.width = Math.round(d.offsetWidth * ratio); img.height = Math.round(d.offsetHeight * ratio) }
      item.append(img)
    } else {
      const empty = document.createElement('div')
      empty.className = 'ui-thumbnail__empty'
      empty.textContent = d.minimized ? 'Minimized' : 'Select to open'
      item.append(empty)
    }
    item.addEventListener('click', () => { hide(); if (!d.isConnected || d.closed) return; if (d.minimized) d.unminimize?.(); else d.activate?.() })
    tipEl.append(item)
  })
  tipEl.style.visibility = 'hidden'
  tipEl.classList.add('ui-thumbnail--visible')
  document.querySelector('#taskbar')?.classList.add('w93-thumbnail-open')
  const b = buttonEl.getBoundingClientRect(), t = tipEl.getBoundingClientRect()
  const edge = buttonEl.closest('#taskbar')?.dataset.w93Edge
  let x = b.left + b.width / 2 - t.width / 2, y = b.top - t.height - 6 >= 0 ? b.top - t.height - 6 : b.bottom + 6
  if (edge === 'left' || edge === 'right') { x = edge === 'left' ? b.right + 6 : b.left - t.width - 6; y = b.top }
  x = Math.max(4, Math.min(innerWidth - t.width - 4, x)); y = Math.max(4, Math.min(innerHeight - t.height - 4, y))
  tipEl.style.translate = `${Math.round(x)}px ${Math.round(y)}px`
  tipEl.style.visibility = ''
}

export function initThumbnails() {
  document.addEventListener(
    "pointerover",
    (e) => {
      if (e.pointerType === "touch") return
      const buttonEl = e.target.closest?.(BUTTON_SELECTOR)
      if (!buttonEl || !previewWindows(buttonEl).length) return
      clearTimeout(hideTimer)
      if (buttonEl === currentButton) return
      currentButton = buttonEl
      clearTimeout(timer)
      // already showing one: switch right away, like Windows
      const wait = tipEl?.classList.contains("ui-thumbnail--visible") ? 60 : DELAY
      timer = setTimeout(() => show(buttonEl), wait)
    },
    true,
  )

  document.addEventListener(
    "pointerout",
    (e) => {
      const from = e.target.closest?.(BUTTON_SELECTOR)
      if (!from) return
      const to = e.relatedTarget
      if (to?.closest?.(BUTTON_SELECTOR) || to?.closest?.(".ui-thumbnail")) return
      // leave time to reach the thumbnail across the gap
      clearTimeout(hideTimer)
      hideTimer = setTimeout(hide, 200)
    },
    true,
  )

  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest?.(".ui-thumbnail")) hide()
  }, true)
  addEventListener("blur", hide)
  window.addEventListener("ui:screensaver.start", hide)
  document.addEventListener("visibilitychange", () => { if (document.hidden) hide() })
  document.addEventListener("ui:dialog.close", hide)
  document.addEventListener("ui:dialog.destroy", hide)
  for (const type of ["ui:desktop.switch", "ui:desktop.move", "ui:taskbar.preferences", "ui:quicklaunch.render", "resize"]) window.addEventListener(type, hide)
}
