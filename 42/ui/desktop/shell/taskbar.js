// Taskbar extras: right-click the empty part of the taskbar for Task Manager
// and friends. (Ctrl+Shift+Esc lives in taskManager.js, Show Desktop in
// quickLaunch.js, the virtual desktops in desktops.js.)

import { menu } from "../../layout/menu.js"
import { showTaskManager } from "./taskManager.js"
import { showTaskView, recentWindowItems } from "./windowTools.js"
import { showDesktop } from "./quickLaunch.js"
import {taskbarPrefs, updateTaskbar, startPinItems} from './taskbarPreferences.js'
import {getShellSettings} from './settings.js'
import {initTaskbarView} from './taskbarView.js'
import {transferable} from "../../../api/gui/trait/transferable.js"
import {togglePin} from './taskbarPins.js'
import { pinMenuItem, registeredCommand } from './taskbarPins.js'

async function pinPicker(os) {
  await os.apps.ready
  const groups = new Map()
  for (const manifest of Object.values(os.apps.value)) {
    if (manifest.catalogable === false || !registeredCommand(os, manifest.command)) continue
    const group = manifest.categories?.[0] || 'Other'
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(manifest)
  }
  return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([label, apps])=>({label, content:apps.sort((a,b)=>a.name.localeCompare(b.name)).map(app=>({label:app.displayName||app.name,picto:os.apps.getAppIcon(app,'16x16'),content:async()=>[await pinMenuItem(app.command,os),...await startPinItems(os,app.command)].filter(Boolean)}))}))
}

let os
const getOs = async () => (os ??= (await import("../../../api/os.js")).os)

/** Kept for older callers (os.shell.openTaskManager): same as showTaskManager. */
export const openTaskManager = showTaskManager

// windows on the virtual desktop on screen (the others are hidden by CSS)
function dialogsHere() {
  return [...document.querySelectorAll("ui-dialog")].filter(
    (d) => d.isConnected && (d.dataset.vdesk || "1") === (document.body.dataset.vdesk || "1") && (d.minimized || d.offsetParent !== null),
  )
}

export async function taskbarMenu() {
  const os = await getOs()
  const prefs=taskbarPrefs(await getShellSettings())
  const here = dialogsHere()
  const anyShown = here.some((d) => !d.minimized)
  return [
    {label: "Pin or unpin an application", content: () => pinPicker(os)},
    {
      label: "Toolbars",
      content: [
        { label: "Address", disabled: true },
        { label: "Links", disabled: true },
        { label: "Desktop", disabled: true },
        {
          label: "Quick Launch",
          tag: "checkbox",
          checked: prefs.quickLaunch,
          action: (e, el) => {
            updateTaskbar({quickLaunch:el.checked})
          },
        },
        "---",
        { label: "New Toolbar… (no)", disabled: true },
      ],
    },
    "---",
    { label: "Session Restoration…", action:()=>import("./featureLinks.js").then(m=>m.openSettings(os,"session")) },
    { label: "Lock Workstation", disabled:!!os.safeMode, action:()=>import("./sessionTools.js").then(m=>m.lockWorkstation(os)).catch(console.warn) },
    { label: "Task View…", shortcut: "Ctrl+Alt+T", action: showTaskView },
    { label: "Reopen recently closed application", content: async () => { const items=await recentWindowItems(); return items.length?items:[{label:"No recent applications",disabled:true}] } },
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
    {label:'Lock the Taskbar',tag:'checkbox',checked:prefs.locked,action:(e,el)=>updateTaskbar({locked:el.checked})},
    {label:'Properties',content:[
      {label:'Taskbar style',content:[['auto','Follow Appearance theme'],['classic','Classic Quick Launch'],['unified','Unified pins and running apps']].map(([mode,label])=>({label:`${prefs.mode===mode?'✓ ':''}${label}`,action:()=>updateTaskbar({mode})}))},
      {label:'Combine window buttons',content:[['never','Never'],['full','When full'],['always','Always']].map(([grouping,label])=>({label:`${prefs.grouping===grouping?'✓ ':''}${label}`,action:()=>updateTaskbar({grouping})}))},
      {label:'Large pinned icons',tag:'checkbox',checked:prefs.large,action:(e,el)=>updateTaskbar({large:el.checked})},
      {label:'Collapse notification icons',tag:'checkbox',checked:prefs.overflow,action:(e,el)=>updateTaskbar({overflow:el.checked})},
      {label:'Taskbar position',content:['top','bottom','left','right'].map(edge=>({label:`${prefs.edge===edge?'✓ ':''}${edge[0].toUpperCase()+edge.slice(1)}`,disabled:prefs.locked&&prefs.edge!==edge,action:()=>updateTaskbar({edge})}))},
      {label:'Auto-hide taskbar',tag:'checkbox',checked:prefs.autoHide,action:(e,el)=>updateTaskbar({autoHide:el.checked})},
      {label:'Appearance…',action:()=>os.exec('appearance')},
    ]},
  ]
}

function cascade() {
  let i = 0
  for (const d of dialogsHere()) {
    if (d.minimized || d.maximized || d.hasAttribute("snapped")) continue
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
  initTaskbarView().catch(err=>console.warn('Taskbar presentation unavailable:',err))
  const bar=document.querySelector('#taskbar')
  if(bar) transferable(bar,{items:false,hoverScroll:false,dropzone:{type:'invisible',accept:{kind:['42_TR_ICON'],element:({target})=>typeof target?.value==='string'&&/\.desktop$/i.test(target.value)},effects:['copy'],async import({items}){
    const os=await getOs();
    for(const {target} of items){try{const path=target.value;if(!os.fileIndex.isFile(path)||os.fileIndex.isLink(path))continue;const info=await os.icons.getIconFromPath(path,'16x16');if(!info?.link&&!info?.url&&registeredCommand(os,info?.command)){await togglePin(os,info.command,true);await updateTaskbar({quickLaunch:true})}}catch(err){os.alert?.(String(err),{label:'Taskbar'})}}
    return 'revert' // never move or duplicate the original shortcut
  }}})
  bar?.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/x-w93-app')){e.preventDefault();e.dataTransfer.dropEffect='copy'}})
  bar?.addEventListener('drop',async e=>{if(!e.dataTransfer.types.includes('application/x-w93-app'))return;e.preventDefault();const command=e.dataTransfer.getData('application/x-w93-app');try{await togglePin(await getOs(),command,true);await updateTaskbar({quickLaunch:true})}catch(err){(await getOs()).alert?.(String(err),{label:'Taskbar'})}})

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
