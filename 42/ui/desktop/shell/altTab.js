// Window switcher. Browsers keep Alt+Tab for themselves, so it's Alt+`
// (the key above Tab). Hold Alt, tap ` to move, Shift+` to go back, release
// Alt to switch, Esc to cancel. Alt+Tab works too where the browser lets it
// through (some fullscreen and kiosk modes).

import { snapshot } from "./snapshot.js"

let panelEl
let list = []
let index = 0
let open = false

function windows() {
  return [...document.querySelectorAll(".ui-dock__button")]
    .map((buttonEl) => ({
      buttonEl,
      dialogEl: buttonEl.dialogEl,
      title: buttonEl.dialogEl?.title || buttonEl.textContent.trim(),
      icon: buttonEl.querySelector("img")?.src,
    }))
    .filter(({ dialogEl }) => dialogEl?.isConnected)
    .sort((a, b) => {
      // most recently used first: active, then by z-index, minimized last
      if (a.dialogEl.active !== b.dialogEl.active) return a.dialogEl.active ? -1 : 1
      if (Boolean(a.dialogEl.minimized) !== Boolean(b.dialogEl.minimized)) return a.dialogEl.minimized ? 1 : -1
      return (Number(b.dialogEl.z) || 0) - (Number(a.dialogEl.z) || 0)
    })
}

function render() {
  if (!panelEl) {
    panelEl = document.createElement("div")
    panelEl.className = "ui-alttab panel outset"
    panelEl.role = "listbox"
    panelEl.ariaLabel = "Switch windows"
    document.body.append(panelEl)
  }

  const item = list[index]
  const preview = document.createElement("div")
  preview.className = "ui-alttab__preview"
  if (item) {
    let src
    try {
      src = snapshot(item.dialogEl, item.icon)
    } catch {}
    if (src) {
      const img = new Image()
      img.src = src
      img.alt = ""
      preview.append(img)
    }
  }

  const row = document.createElement("div")
  row.className = "ui-alttab__items"
  list.forEach((entry, i) => {
    const el = document.createElement("div")
    el.className = "ui-alttab__item"
    el.role = "option"
    el.ariaSelected = String(i === index)
    if (entry.icon) {
      const img = new Image()
      img.src = entry.icon
      img.width = 32
      img.height = 32
      img.alt = ""
      el.append(img)
    } else {
      el.textContent = entry.title.slice(0, 2)
    }
    el.title = entry.title
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault()
      index = i
      commit()
    })
    row.append(el)
  })

  const title = document.createElement("div")
  title.className = "ui-alttab__title truncate"
  title.textContent = item?.title ?? "No windows. Just you and the wallpaper."

  panelEl.replaceChildren(preview, row, title)
  panelEl.classList.add("ui-alttab--visible")
}

function start(backwards) {
  list = windows()
  open = true
  index = list.length > 1 ? (backwards ? list.length - 1 : 1) : 0
  render()
}

function move(step) {
  if (list.length === 0) return
  index = (index + step + list.length) % list.length
  render()
}

export function isAltTabOpen() {
  return open
}

function close() {
  open = false
  list = []
  panelEl?.classList.remove("ui-alttab--visible")
  panelEl?.replaceChildren()
}

function commit() {
  const item = list[index]
  close()
  if (!item?.dialogEl.isConnected || item.dialogEl.dataset.willDisconnect) return
  if (item.dialogEl.minimized) item.dialogEl.unminimize?.()
  else item.dialogEl.activate?.()
}

export function initAltTab() {
  addEventListener(
    "keydown",
    (e) => {
      if (document.querySelector(".ui-screensaver")) return
      const isSwitch = e.altKey && (e.code === "Backquote" || e.key === "Tab")
      if (isSwitch) {
        e.preventDefault()
        e.stopPropagation()
        if (open) move(e.shiftKey ? -1 : 1)
        else start(e.shiftKey)
        return
      }
      if (!open) return
      if (e.key === "Escape") {
        e.preventDefault()
        close()
      } else if (e.key === "ArrowRight") {
        e.preventDefault()
        move(1)
      } else if (e.key === "ArrowLeft") {
        e.preventDefault()
        move(-1)
      } else if (e.key === "Enter") {
        e.preventDefault()
        commit()
      }
    },
    true,
  )

  addEventListener(
    "keyup",
    (e) => {
      if (open && (e.key === "Alt" || !e.altKey)) commit()
    },
    true,
  )

  addEventListener("blur", close)
  window.addEventListener("ui:screensaver.start", close)
  document.addEventListener("visibilitychange", () => { if (document.hidden) close() })
  document.addEventListener("ui:dialog.close", ({ target }) => {
    if (!open) return
    const selected = list[index]
    list = list.filter(item => item.dialogEl !== target && item.dialogEl.isConnected)
    if (!list.length) return close()
    index = Math.max(0, list.indexOf(selected))
    render()
  })
}
