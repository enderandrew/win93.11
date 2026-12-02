// Quick Launch: the little toolbar next to the Start button.
//
// - its first button is Show Desktop (also Win+D or Ctrl+Alt+D): every
//   window minimizes, again and they come back
// - the rest are the shortcuts found in ~/quicklaunch/. Drop a shortcut in
//   that folder (right-click the toolbar to open it) and it shows up here.
//   The folder is created with four shortcuts the first time.

import { wireDesktopPeek } from "./windowTools.js"
import { getOs } from "./settings.js"
import { shortcutTests } from "./frameKeys.js"
import { quickLaunchDir, initializeQuickLaunch, registeredCommand, pinMenuItem } from "./taskbarPins.js"
import { getShellSettings } from "./settings.js"
import {cleanPins, moveBefore, taskbarPrefs, startPinItems} from "./taskbarPreferences.js"
import {jumpListItems} from "./jumpLists.js"
import {activatePin} from "./taskbarView.js"
import {togglePin} from "./taskbarPins.js"
import { menu } from "../../layout/menu.js"

const DEFAULT_SHORTCUTS = {
  "catexplorer.desktop": `[Desktop Entry]\nName="Cat Explorer"\nExec="catexplorer"\n`,
  "outlook.desktop": `[Desktop Entry]\nName="Outlook Excess"\nExec="outlook"\n`,
  "wordpad.desktop": `[Desktop Entry]\nName="WordPad 93"\nExec="wordpad"\n`,
  "powerpointless.desktop": `[Desktop Entry]\nName="PowerPointless 93"\nExec="powerpointless"\n`,
}

const SHOW_DESKTOP_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="9" fill="#008080" stroke="#000"/><rect x="5" y="12" width="6" height="1" fill="#000"/><rect x="3" y="13" width="10" height="1" fill="#000"/><path d="M4 9l3-4 2 2 1-1 2 3z" fill="#fff"/></svg>`

const hiddenByShowDesktop = new Map()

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
  const desktop = document.body.dataset.vdesk || "1"
  const visible = visibleDialogs()
  if (visible.length > 0) {
    hiddenByShowDesktop.set(desktop,visible)
    for (const el of visible) el.minimize()
  } else if (hiddenByShowDesktop.has(desktop)) {
    for (const el of hiddenByShowDesktop.get(desktop)) {
      if (el.isConnected && el.minimized && (el.dataset.vdesk || "1")===desktop) el.unminimize?.()
    }
    hiddenByShowDesktop.delete(desktop)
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

let renderGeneration = 0
async function render(el, os, dir) {
  const generation = ++renderGeneration
  const overflow = []
  const seenCommands = new Set()
  const buttons = []

  const desktopButton = makeButton("Show Desktop")
  desktopButton.innerHTML = SHOW_DESKTOP_ICON
  desktopButton.addEventListener("click", showDesktop)
  wireDesktopPeek(desktopButton)
  buttons.push(desktopButton)

  let paths = []
  try {
    paths = os.fileIndex
      .readDir(dir, { absolute: true })
      .filter((path) => !path.endsWith("/") && !/\/\.[^/]*$/.test(path))
  } catch {}

  const state=await getShellSettings()
  const ordered=cleanPins(state.taskbarOrder)
  const entries=await Promise.all(paths.map(async path=>{try{return {path,infos:await os.icons.getIconFromPath(path,'16x16')}}catch{return {path}}}))
  const rank=entry=>{const i=ordered.indexOf(entry.infos?.command);return i<0?Infinity:i}
  entries.sort((a,b)=>rank(a)-rank(b))
  for (const {path,infos} of entries) {
    const manifest = /\.desktop$/i.test(path) && !os.fileIndex.isLink(path) && !infos?.link && !infos?.url && registeredCommand(os, infos?.command)
    if (manifest && seenCommands.has(manifest.command)) continue
    if (manifest) seenCommands.add(manifest.command)
    const name = manifest?.displayName || manifest?.name || infos?.name || path.slice(path.lastIndexOf("/") + 1)
    const button = makeButton(name)
    const image = manifest ? os.apps.getAppIcon(manifest, "16x16") : infos?.image
    if (image) {
      const img = document.createElement("img")
      img.src = image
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
    const launch = async () => {
      try {
        if (manifest) await os.apps.launch(manifest.command)
        else if (infos?.command) await os.exec(infos.command)
        else await os.apps.open(path)
      } catch (err) { os.alert?.(String(err?.message ?? err), {label:name,icon:'error'}) }
    }
    if(manifest){
      button.dataset.w93Command=manifest.command;button.dataset.w93Name=name
      button.draggable=!taskbarPrefs(state).locked
      button.addEventListener('dragstart',e=>{if(taskbarPrefs(state).locked){e.preventDefault();return}e.dataTransfer.setData('application/x-w93-app',manifest.command);e.dataTransfer.effectAllowed='move'})
      button.addEventListener('dragover',e=>{if(!taskbarPrefs(state).locked&&e.dataTransfer.types.includes('application/x-w93-app')){e.preventDefault();e.dataTransfer.dropEffect='move'}})
      button.addEventListener('drop',async e=>{if(taskbarPrefs(state).locked)return;if(!e.dataTransfer.types.includes('application/x-w93-app'))return;e.preventDefault();e.stopPropagation();const command=e.dataTransfer.getData('application/x-w93-app');if(!registeredCommand(os,command))return;try{await togglePin(os,command,true);state.taskbarOrder=moveBefore(cleanPins([...entries.map(entry=>entry.infos?.command),command]),command,manifest.command);window.dispatchEvent(new Event('ui:taskbar.preferences'))}catch(err){os.alert?.(String(err),{label:'Taskbar'})}})
    }
    button.addEventListener("click", () => manifest?activatePin(button,launch):launch())
    if (manifest) button.addEventListener('contextmenu', async e => {
      e.preventDefault(); e.stopPropagation()
      const item = await pinMenuItem(manifest.command, os)
      if (item && button.isConnected) menu([...await jumpListItems(os,manifest.command),...await startPinItems(os,manifest.command),'---',item,{label:'Move pin to front',disabled:taskbarPrefs(state).locked,action:()=>{state.taskbarOrder=cleanPins([manifest.command,...entries.map(entry=>entry.infos?.command)]);window.dispatchEvent(new Event('ui:taskbar.preferences'))}},{label:'Open Quick Launch folder',action:()=>os.explorer(dir)}],{of:e,opener:button})
    })
    if (buttons.length < 7) buttons.push(button)
    else overflow.push({label:name, picto:image, ...(manifest ? {content:async()=>[...await jumpListItems(os,manifest.command),...await startPinItems(os,manifest.command),await pinMenuItem(manifest.command,os)].filter(Boolean)} : {action:launch})})
  }
  if (overflow.length) {
    const more = makeButton('More pinned applications and shortcuts')
    more.textContent = '»'
    more.addEventListener('click', () => menu(overflow, {opener:more}))
    buttons.push(more)
  }
  if (generation !== renderGeneration || !el.isConnected) return

  el.replaceChildren(...buttons)
  window.dispatchEvent(new Event("ui:quicklaunch.render"))
}

export async function initQuickLaunch() {
  const el = document.querySelector("#quickLaunch")
  if (!el) return
  el.classList.add("ui-quicklaunch")
  document.addEventListener("ui:dialog.close", ({target})=>{for(const [n,list] of hiddenByShowDesktop)hiddenByShowDesktop.set(n,list.filter(d=>d!==target))})

  const os = await getOs()
  const dir = quickLaunchDir(os)
  try { await initializeQuickLaunch(os, DEFAULT_SHORTCUTS) }
  catch (err) { console.warn('Quick Launch folder not created:', err) }

  let renderId
  const rerender = () => {
    clearTimeout(renderId)
    renderId = setTimeout(() => render(el, os, dir).catch(() => {}), 150)
  }

  try {
    os.fileIndex.watch(`${dir}*`, {}, rerender)
  } catch {}
  await render(el, os, dir).catch(() => {})
  window.addEventListener("ui:taskbar.preferences",rerender)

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
