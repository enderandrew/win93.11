// Quick Launch: the little toolbar next to the Start button.
//
// - its first button is Show Desktop (also Win+D or Ctrl+Alt+D): every
//   window minimizes, again and they come back
// - the rest are the shortcuts found in ~/quicklaunch/. Drop a shortcut in
//   that folder (right-click the toolbar to open it) and it shows up here.
//   The folder is created with four shortcuts the first time.

import { getOs } from "./settings.js"
import { shortcutTests } from "./frameKeys.js"

const DEFAULT_SHORTCUTS = {
  "catexplorer.desktop": `[Desktop Entry]\nName="Cat Explorer"\nExec="catexplorer"\n`,
  "outlook.desktop": `[Desktop Entry]\nName="Outlook Excess"\nExec="outlook"\n`,
  "wordpad.desktop": `[Desktop Entry]\nName="WordPad 93"\nExec="wordpad"\n`,
  "powerpointless.desktop": `[Desktop Entry]\nName="PowerPointless 93"\nExec="powerpointless"\n`,
}

const SHOW_DESKTOP_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="9" fill="#008080" stroke="#000"/><rect x="5" y="12" width="6" height="1" fill="#000"/><rect x="3" y="13" width="10" height="1" fill="#000"/><path d="M4 9l3-4 2 2 1-1 2 3z" fill="#fff"/></svg>`

let hiddenByShowDesktop

function visibleDialogs() {
  return [...document.querySelectorAll("ui-dialog")].filter(
    (el) =>
      !el.minimized &&
      el.minimizable !== false &&
      typeof el.minimize === "function" &&
      el.offsetParent !== null, // not on another virtual desktop
  )
}

export function showDesktop() {
  const visible = visibleDialogs()
  if (visible.length > 0) {
    hiddenByShowDesktop = visible
    for (const el of visible) el.minimize()
  } else if (hiddenByShowDesktop) {
    for (const el of hiddenByShowDesktop) {
      if (el.isConnected && el.minimized) el.unminimize?.()
    }
    hiddenByShowDesktop = undefined
  }
}

function makeButton(title) {
  const button = document.createElement("button")
  button.type = "button"
  button.className = "ui-quicklaunch__button clear"
  button.title = title
  button.ariaLabel = title
  return button
}

async function render(el, os, dir) {
  const buttons = []

  const desktopButton = makeButton("Show Desktop")
  desktopButton.innerHTML = SHOW_DESKTOP_ICON
  desktopButton.addEventListener("click", showDesktop)
  buttons.push(desktopButton)

  let paths = []
  try {
    paths = os.fileIndex
      .readDir(dir, { absolute: true })
      .filter((path) => !path.endsWith("/") && !/\/\.[^/]*$/.test(path))
  } catch {}

  for (const path of paths) {
    let infos
    try {
      infos = await os.icons.getIconFromPath(path, "16x16")
    } catch {}
    const name = infos?.name || path.slice(path.lastIndexOf("/") + 1)
    const button = makeButton(name)
    if (infos?.image) {
      const img = document.createElement("img")
      img.src = infos.image
      img.width = 16
      img.height = 16
      img.alt = ""
      img.draggable = false
      // an icon that doesn't load leaves the first letter instead of a hole
      img.addEventListener("error", () => {
        button.textContent = name.slice(0, 1).toUpperCase()
      })
      button.append(img)
    } else {
      button.textContent = name.slice(0, 1).toUpperCase()
    }
    button.addEventListener("click", () => {
      const run = infos?.command ? os.exec(infos.command) : os.apps.open(path)
      Promise.resolve(run).catch((err) => {
        os.alert?.(String(err?.message ?? err), { label: name, icon: "error" })
      })
    })
    buttons.push(button)
  }

  el.replaceChildren(...buttons)
}

export async function initQuickLaunch() {
  const el = document.querySelector("#quickLaunch")
  if (!el) return
  el.classList.add("ui-quicklaunch")

  const os = await getOs()
  const dir = `${os.env.HOME}/quicklaunch/`

  // first time: make the folder and put the default shortcuts in it.
  // (Only when the folder is missing, so a deleted shortcut stays deleted.)
  if (!os.fileIndex.isDir(dir)) {
    try {
      await os.fs.writeDir(dir)
      for (const [name, text] of Object.entries(DEFAULT_SHORTCUTS)) {
        await os.fs.writeText(dir + name, text)
      }
    } catch (err) {
      console.warn("Quick Launch folder not created:", err)
    }
  }

  let renderId
  const rerender = () => {
    clearTimeout(renderId)
    renderId = setTimeout(() => render(el, os, dir).catch(() => {}), 150)
  }

  await render(el, os, dir).catch(() => {})
  try {
    os.fileIndex.watch(`${dir}*`, {}, rerender)
  } catch {}

  el.addEventListener("contextmenu", (e) => {
    e.preventDefault()
    e.stopPropagation()
    os.explorer(dir)
  })

  const isShowDesktop = (e) =>
    e.type === "keydown" &&
    e.key?.toLowerCase() === "d" &&
    !e.shiftKey &&
    !e.getModifierState?.("AltGraph") &&
    ((e.metaKey && !e.ctrlKey && !e.altKey) ||
      (e.ctrlKey && e.altKey && !e.metaKey))
  shortcutTests.push(isShowDesktop)
  document.addEventListener("keydown", (e) => {
    if (!isShowDesktop(e)) return
    e.preventDefault()
    showDesktop()
  })
}
