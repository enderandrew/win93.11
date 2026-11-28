// The shell's keyboard shortcuts are listened for on the desktop document,
// so they did nothing while the focus was inside an app (an iframe). This
// passes them on: a copy of the key event is dispatched on the desktop, and
// if a shell handler takes it, the app never sees the original.

import { watchFrameDocuments } from "./frames.js"
import { isAltTabOpen } from "./altTab.js"

const SWITCHER_KEYS = new Set(["Escape", "ArrowLeft", "ArrowRight", "Enter"])

/**
 * Other shell modules add their own shortcuts here: a function that gets the
 * key event and says if it is theirs.
 * @type {((e: KeyboardEvent) => boolean)[]}
 */
export const shortcutTests = []

function isShellShortcut(e) {
  const key = e.key ?? ""
  for (const test of shortcutTests) {
    try {
      if (test(e)) return true
    } catch {}
  }
  if (e.type === "keyup") return key === "Alt" || isAltTabOpen()

  // window switcher: Alt+` / Alt+Tab, then its own keys while it's open
  if (e.altKey && (e.code === "Backquote" || key === "Tab")) return true
  if (isAltTabOpen() && SWITCHER_KEYS.has(key)) return true

  // AltGr reports itself as Ctrl+Alt: that's typing, not a shortcut
  if (e.getModifierState?.("AltGraph")) return false

  const winKey = e.metaKey && !e.ctrlKey && !e.altKey
  const ctrlAlt = e.ctrlKey && e.altKey && !e.metaKey

  // Run: Win+R / Ctrl+Alt+R
  if (key.toLowerCase() === "r" && (winKey || ctrlAlt)) return true

  // snap: Win+Arrow / Ctrl+Alt+Arrow
  if (key.startsWith("Arrow") && !e.shiftKey) {
    return e.metaKey || (e.ctrlKey && e.altKey)
  }

  return false
}

function forward(e) {
  if (document.querySelector(".ui-screensaver") || !e.isTrusted || !isShellShortcut(e)) return

  const copy = new KeyboardEvent(e.type, {
    key: e.key,
    code: e.code,
    location: e.location,
    repeat: e.repeat,
    altKey: e.altKey,
    ctrlKey: e.ctrlKey,
    shiftKey: e.shiftKey,
    metaKey: e.metaKey,
    modifierAltGraph: e.getModifierState?.("AltGraph") ?? false,
    bubbles: true,
    cancelable: true,
  })
  document.dispatchEvent(copy)

  if (copy.defaultPrevented) {
    e.preventDefault()
    e.stopImmediatePropagation()
  }
}

export function initFrameKeys() {
  // on the window, capture phase: ahead of anything the app listens with
  watchFrameDocuments((win) => {
    win.addEventListener("keydown", forward, true)
    win.addEventListener("keyup", forward, true)
  })
}
