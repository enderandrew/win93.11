// The yellow notification balloon that points at the tray. One at a time:
// a new one replaces the one on screen.
//
//   trayBalloon({ title, text, buttons: [{ label, action, dodge }], timeout })
//
// `dodge: true` makes a button slide away from the mouse a few times before
// it lets itself be clicked (touch and keyboard users get it right away).

import { notifications } from "../../../api/os/notifications.js"
import { recordNotification } from "../../../api/os/diagnostics.js"

let current

const DODGE_LABELS = ["Not now", "Too slow", "Almost", "So close", "Fine. Click me."]

function makeDodgy(button) {
  let dodges = 0
  button.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse" || dodges >= DODGE_LABELS.length - 1) return
    dodges++
    // up and to the left: the balloon sits in the bottom right corner, so
    // that is where there is room (and it must stay reachable)
    const dx = -(30 + Math.random() * 90)
    const dy = -(24 + Math.random() * 50)
    button.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`
    button.textContent = DODGE_LABELS[dodges]
    if (dodges >= DODGE_LABELS.length - 1) {
      // it gave up: come back where it belongs
      setTimeout(() => (button.style.translate = ""), 400)
    }
  })
}

/**
 * @param {object} options
 * @param {string} options.title
 * @param {string} [options.text]
 * @param {string} [options.glyph] one character shown before the title
 * @param {{label: string, action?: Function, dodge?: boolean}[]} [options.buttons]
 * @param {number} [options.timeout] ms before it closes itself (0: never)
 * @param {Function} [options.onClick] clicking the text
 * @param {string} [options.anchor] selector of what it points at
 */
export function trayBalloon(options) {
  const source = options.source ?? "Tray"
  recordNotification(source, options.title, options.text, { level: options.level, simulated: options.simulated, action: options.actionCommand })
  if (!options.force && !notifications.shouldPresent(source, options.level)) return { el: null, close() {} }
  current?.close()

  const el = document.createElement("div")
  el.className = "ui-balloon"
  el.role = "status"

  const header = document.createElement("div")
  header.className = "ui-balloon__header"
  const glyph = document.createElement("span")
  glyph.className = "ui-balloon__glyph"
  glyph.textContent = options.glyph ?? "i"
  glyph.ariaHidden = "true"
  const title = document.createElement("strong")
  title.textContent = options.title
  const closeEl = document.createElement("button")
  closeEl.type = "button"
  closeEl.className = "ui-balloon__close clear"
  closeEl.ariaLabel = "Close"
  closeEl.textContent = "×"
  header.append(glyph, title, closeEl)
  el.append(header)

  if (options.text) {
    const text = document.createElement("p")
    text.className = "ui-balloon__text"
    text.textContent = options.text
    if (options.onClick) {
      text.classList.add("ui-balloon__text--link")
      text.addEventListener("click", () => {
        close()
        options.onClick()
      })
    }
    el.append(text)
  }

  if (options.buttons?.length) {
    const row = document.createElement("div")
    row.className = "ui-balloon__buttons"
    for (const item of options.buttons) {
      const button = document.createElement("button")
      button.type = "button"
      button.textContent = item.label
      if (item.dodge) makeDodgy(button)
      button.addEventListener("click", () => {
        close()
        item.action?.()
      })
      row.append(button)
    }
    el.append(row)
  }

  // above the taskbar, its tail over the tray
  const anchor = document.querySelector(options.anchor ?? "#notificationArea")
  const rect = anchor?.getBoundingClientRect()
  if (rect && rect.width > 0) {
    el.style.bottom = `${Math.max(8, window.innerHeight - rect.top + 10)}px`
    el.style.right = `${Math.max(4, window.innerWidth - rect.right)}px`
  }

  let timer
  let closed = false
  function close() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    el.remove()
    if (current === handle) current = undefined
    options.onClose?.()
  }

  closeEl.addEventListener("click", close)
  if (options.timeout) timer = setTimeout(close, options.timeout)

  const handle = { el, close }
  current = handle
  document.body.append(el)
  return handle
}
