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
  if (tipEl) {
    tipEl.classList.remove("ui-thumbnail--visible")
    tipEl.buttonEl = undefined
    tipEl.replaceChildren()
  }
}

function show(buttonEl) {
  const { dialogEl } = buttonEl
  if (currentButton !== buttonEl || !buttonEl.isConnected || !dialogEl?.isConnected || document.hidden) return hide()

  const appIcon = buttonEl.querySelector("img")?.src
  let src
  try { src = snapshot(dialogEl, appIcon) } catch {}

  if (!tipEl) {
    tipEl = document.createElement("div")
    tipEl.className = "ui-thumbnail panel outset"
    tipEl.role = "tooltip"
    tipEl.addEventListener("pointerleave", () => {
      hideTimer = setTimeout(hide, 150)
    })
    tipEl.addEventListener("pointerenter", () => clearTimeout(hideTimer))
    tipEl.addEventListener("click", () => {
      const btn = tipEl.buttonEl
      hide()
      if (!btn?.dialogEl) return
      if (btn.dialogEl.minimized) btn.dialogEl.unminimize?.()
      else btn.dialogEl.activate?.()
    })
    document.body.append(tipEl)
  }

  tipEl.buttonEl = buttonEl
  const ratio = Math.min(MAX_W / (dialogEl.offsetWidth || MAX_W), MAX_H / (dialogEl.offsetHeight || MAX_H), 1)
  const title = dialogEl.title || buttonEl.textContent.trim()
  tipEl.replaceChildren()

  const titleEl = document.createElement("div")
  titleEl.className = "ui-thumbnail__title truncate"
  titleEl.textContent = title
  tipEl.append(titleEl)

  if (src) {
    const img = new Image()
    img.className = "ui-thumbnail__image"
    img.src = src
    img.alt = ""
    img.draggable = false
    if (dialogEl.offsetWidth) {
      img.width = Math.round(dialogEl.offsetWidth * ratio)
      img.height = Math.round(dialogEl.offsetHeight * ratio)
    }
    tipEl.append(img)
  } else {
    const empty = document.createElement("div")
    empty.className = "ui-thumbnail__empty"
    empty.textContent = dialogEl.minimized ? "Minimized. Resting its eyes." : "Nothing to see here."
    tipEl.append(empty)
  }

  tipEl.style.visibility = "hidden"
  tipEl.classList.add("ui-thumbnail--visible")
  const b = buttonEl.getBoundingClientRect()
  const t = tipEl.getBoundingClientRect()
  const x = Math.max(4, Math.min(innerWidth - t.width - 4, b.left + b.width / 2 - t.width / 2))
  const y = b.top - t.height - 6 >= 0 ? b.top - t.height - 6 : b.bottom + 6
  tipEl.style.translate = `${Math.round(x)}px ${Math.round(y)}px`
  tipEl.style.visibility = ""
}

export function initThumbnails() {
  document.addEventListener(
    "pointerover",
    (e) => {
      if (e.pointerType === "touch") return
      const buttonEl = e.target.closest?.(".ui-dock__button")
      if (!buttonEl) return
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
      const from = e.target.closest?.(".ui-dock__button")
      if (!from) return
      const to = e.relatedTarget
      if (to?.closest?.(".ui-dock__button") || to?.closest?.(".ui-thumbnail")) return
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
}
