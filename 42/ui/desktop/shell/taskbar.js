// Taskbar extras: right-click the empty part of the taskbar for Task Manager
// and friends. (Ctrl+Shift+Esc lives in taskManager.js, Show Desktop in
// quickLaunch.js, the virtual desktops in desktops.js.)

import { menu } from "../../layout/menu.js"
import { showTaskManager } from "./taskManager.js"
import { showDesktop } from "./quickLaunch.js"

let os
const getOs = async () => (os ??= (await import("../../../api/os.js")).os)

/** Kept for older callers (os.shell.openTaskManager): same as showTaskManager. */
export const openTaskManager = showTaskManager

// windows on the virtual desktop on screen (the others are hidden by CSS)
function dialogsHere() {
  return [...document.querySelectorAll("ui-dialog")].filter(
    (d) => d.isConnected && (d.minimized || d.offsetParent !== null),
  )
}

export async function taskbarMenu() {
  const os = await getOs()
  const here = dialogsHere()
  const anyShown = here.some((d) => !d.minimized)
  return [
    {
      label: "Toolbars",
      content: [
        { label: "Address", disabled: true },
        { label: "Links", disabled: true },
        { label: "Desktop", disabled: true },
        {
          label: "Quick Launch",
          tag: "checkbox",
          checked: document.querySelector("#quickLaunch")?.style.display !== "none",
          action: (e, el) => {
            const ql = document.querySelector("#quickLaunch")
            if (ql) ql.style.display = el.checked ? "" : "none"
          },
        },
        "---",
        { label: "New Toolbar… (no)", disabled: true },
      ],
    },
    "---",
    { label: "Cascade Windows", action: () => cascade() },
    { label: "Organize Windows", action: () => os.workspaces?.current?.autoOrganize?.() },
    { label: anyShown ? "Show the Desktop" : "Show Open Windows", action: () => showDesktop() },
    "---",
    {
      label: "Task Manager…",
      picto: "/c/programs/system/TaskManager/icon-16.png",
      shortcut: "Ctrl+Shift+Esc",
      action: () => showTaskManager(),
    },
    "---",
    { label: "Lock the Taskbar", tag: "checkbox", checked: true, action: () => {} },
    { label: "Properties", action: () => os.exec("appearance") },
  ]
}

function cascade() {
  let i = 0
  for (const d of dialogsHere()) {
    if (d.minimized || d.maximized) continue
    d.x = 24 + i * 26
    d.y = 24 + i * 26
    d.savePosition?.()
    d.activate?.()
    i = (i + 1) % 12
  }
}

let started = false
export function initTaskbarExtras() {
  if (started) return
  started = true

  document.addEventListener("contextmenu", async (e) => {
    const bar = e.target.closest?.("#taskbar")
    if (!bar) return
    // the Start button, dock buttons, Quick Launch (opens its folder), the
    // pager and the tray have menus or right-clicks of their own
    if (e.target.closest("button, a, ui-icon, input, #tray, #quickLaunch, .ui-pager")) return
    e.preventDefault()
    menu(await taskbarMenu(), { of: e, opener: bar })
  })
}
