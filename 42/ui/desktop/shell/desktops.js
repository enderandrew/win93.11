// Virtual desktops: four of them, picked from the pager in the taskbar or
// with Ctrl+Alt+1…4. Each window lives on the desktop it was opened on (the
// wallpaper and the icons are the same everywhere). "Move to" in a window's
// menu sends it to another one.
//
// It is all done with one attribute: windows and taskbar buttons carry the
// number of their desktop, the body carries the current one, and CSS hides
// what doesn't match. Nothing is closed or paused when you switch.

import { shortcutTests } from "./frameKeys.js"

export const DESKTOP_COUNT = 4

const NAMES = [
  "Desktop 1: Work",
  "Desktop 2: Also work",
  "Desktop 3: Pretending to work",
  "Desktop 4: Where windows go to hide",
]

let current = 1
let pagerEl

const numberOf = (dialogEl) => Number(dialogEl.dataset.vdesk) || undefined

function tagButtons() {
  for (const buttonEl of document.querySelectorAll(".ui-dock__button")) {
    const n = buttonEl.dialogEl && numberOf(buttonEl.dialogEl)
    if (n) buttonEl.dataset.vdesk = String(n)
    else delete buttonEl.dataset.vdesk
  }
}

function updatePager() {
  if (!pagerEl) return
  const used = new Set()
  for (const el of document.querySelectorAll("ui-dialog[data-vdesk]")) {
    used.add(numberOf(el))
  }
  for (const button of pagerEl.children) {
    const n = Number(button.dataset.desktop)
    button.ariaPressed = String(n === current)
    button.classList.toggle("ui-pager__button--used", used.has(n))
  }
}

function topDialog(n) {
  let top
  for (const el of document.querySelectorAll(`ui-dialog[data-vdesk="${n}"]`)) {
    if (el.minimized) continue
    if (!top || (Number(el.stackZ ?? el.z) || 0) > (Number(top.stackZ ?? top.z) || 0)) top = el
  }
  return top
}

export function switchTo(n, { activate = true } = {}) {
  n = Math.min(DESKTOP_COUNT, Math.max(1, Math.round(n)))
  if (n === current) return
  current = n
  document.body.dataset.vdesk = String(n)
  tagButtons()
  updatePager()
  // give the keyboard to the front window of the desktop we land on
  if (activate) {
    const top = topDialog(n)
    if (top) top.activate?.()
    // nothing here: don't leave the keyboard in a window that just vanished
    else document.activeElement?.blur?.()
  }
  window.dispatchEvent(new CustomEvent("ui:desktop.switch", { detail: { desktop: n } }))
}

export function moveDialog(dialogEl, n) {
  n = Math.min(DESKTOP_COUNT, Math.max(1, Math.round(n)))
  dialogEl.dataset.vdesk = String(n)
  tagButtons()
  updatePager()
  window.dispatchEvent(new Event("ui:desktop.move"))
}

export const desktops = {
  get current() {
    return current
  },
  count: DESKTOP_COUNT,
  name(n) { return NAMES[n-1] ?? `Desktop ${n}` },
  setNames(names) { for(let i=0;i<DESKTOP_COUNT;i++) NAMES[i]=names[i]; for(const b of pagerEl?.children ?? []) b.title=`${NAMES[Number(b.dataset.desktop)-1]} (Ctrl+Alt+${b.dataset.desktop})` },
  switchTo,
  moveDialog,
  /** "Move to" entries for a window's menu. */
  menuItems(dialogEl) {
    const here = numberOf(dialogEl) ?? current
    return NAMES.map((label, i) => ({
      label,
      disabled: i + 1 === here,
      action: () => moveDialog(dialogEl, i + 1),
    }))
  },
}

export function initDesktops() {
  document.body.dataset.vdesk = String(current)

  // the pager sits right after Quick Launch
  pagerEl = document.createElement("div")
  pagerEl.className = "ui-pager"
  pagerEl.role = "group"
  pagerEl.ariaLabel = "Virtual desktops"
  for (let n = 1; n <= DESKTOP_COUNT; n++) {
    const button = document.createElement("button")
    button.type = "button"
    button.className = "ui-pager__button"
    button.dataset.desktop = String(n)
    button.textContent = String(n)
    button.title = `${NAMES[n - 1]} (Ctrl+Alt+${n})`
    button.addEventListener("click", () => switchTo(n))
    button.addEventListener('contextmenu',async e=>{e.preventDefault();e.stopPropagation();const {getOs}=await import('./settings.js');const os=await getOs();const {settingsItem}=await import('./featureLinks.js');const {menu}=await import('../../layout/menu.js');menu([settingsItem(os,'desktops'),settingsItem(os,'wallpaper')],{of:e,opener:button})})
    pagerEl.append(button)
  }
  const quickLaunchEl = document.querySelector("#quickLaunch")
  if (quickLaunchEl) quickLaunchEl.after(pagerEl)
  else document.querySelector("#taskbar")?.prepend(pagerEl)

  // windows already open belong to the first desktop
  for (const el of document.querySelectorAll("ui-dialog")) {
    el.dataset.vdesk ??= String(current)
  }

  document.addEventListener("ui:dialog.open", (e) => {
    const dialogEl = e.target
    if (dialogEl?.localName !== "ui-dialog") return
    dialogEl.dataset.vdesk ??= String(current)
    // its taskbar button is made by the dock on this same event
    setTimeout(() => {
      tagButtons()
      updatePager()
    }, 0)
  })

  // a window activated from elsewhere (Alt+`, a taskbar thumbnail, an app
  // asking for attention): go to the desktop it is on
  document.addEventListener("ui:dialog.activate", (e) => {
    const n = e.target?.localName === "ui-dialog" && numberOf(e.target)
    if (n && n !== current) switchTo(n, { activate: false })
  })

  for (const type of ["ui:dialog.close", "ui:dialog.destroy"]) {
    document.addEventListener(type, () => setTimeout(updatePager, 0))
  }

  const desktopOf = (e) => {
    if (e.type !== "keydown" || !e.ctrlKey || !e.altKey || e.metaKey || e.shiftKey) return
    if (e.getModifierState?.("AltGraph")) return // AltGr+digit types a character
    const n = /^Digit([1-9])$/.exec(e.code ?? "")?.[1]
    return n && Number(n) <= DESKTOP_COUNT ? Number(n) : undefined
  }
  shortcutTests.push((e) => Boolean(desktopOf(e)))
  document.addEventListener("keydown", (e) => {
    const n = desktopOf(e)
    if (!n) return
    e.preventDefault()
    switchTo(n)
  })

  updatePager()
}
