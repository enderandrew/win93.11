// All preferences are stored in the existing per-profile shell settings.
import { getShellSettings } from './settings.js'
export const DEFAULT_START_PINS = ['explorer','terminal','catexplorer','jspaint','minesweeper','solitude','appearance','taskmgr']
export const validCommand = c => typeof c === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(c)
export function cleanPins(value, fallback = []) {
  return [...new Set((Array.isArray(value) ? value : fallback).filter(validCommand))].slice(0,64)
}
export function moveBefore(list, command, before) {
  if (command === before || !list.includes(command)) return [...list]
  const next = list.filter(c=>c!==command)
  const index = next.indexOf(before)
  next.splice(index < 0 ? next.length : index,0,command)
  return next
}
export function taskbarPrefs(state) {
  const p = state?.taskbar ?? {}
  return {mode:['auto','classic','unified'].includes(p.mode)?p.mode:'auto', grouping:['never','full','always'].includes(p.grouping)?p.grouping:'full', locked:p.locked!==false, large:p.large===true, overflow:p.overflow===true, edge:['top','bottom','left','right'].includes(p.edge)?p.edge:'bottom', quickLaunch:p.quickLaunch!==false, autoHide:p.autoHide===true}
}
export async function updateTaskbar(patch) {
  const state=await getShellSettings()
  state.taskbar=taskbarPrefs({...state,taskbar:{...taskbarPrefs(state),...patch}})
  window.dispatchEvent(new Event('ui:taskbar.preferences'))
}
export async function startPinItems(os, command) {
  if (!validCommand(command) || os.apps.getManifest(command)?.command!==command) return []
  const state=await getShellSettings()
  const pins=cleanPins(state.startPins,DEFAULT_START_PINS)
  const pinned=pins.includes(command)
  return [{label:pinned?'Unpin from Start menu':'Pin to Start menu',disabled:!pinned&&pins.length>=64,action:()=>{
    const current=cleanPins(state.startPins,DEFAULT_START_PINS)
    if(!pinned&&current.length>=64&&!current.includes(command))return
    state.startPins=pinned?current.filter(c=>c!==command):cleanPins([command,...current])
    window.dispatchEvent(new Event('ui:start.pins'))
    try { os.diagnostics?.record({source:'Start menu',title:pinned?'Application unpinned':'Application pinned',message:command}) } catch {}
    if(!pinned) try { Promise.resolve(os.achievements?.unlock('system.startPin')).catch(()=>{}) } catch {}
  }}, ...(pinned?[{label:'Move Start pin to top',disabled:pins[0]===command,action:()=>{state.startPins=moveBefore(cleanPins(state.startPins,DEFAULT_START_PINS),command,cleanPins(state.startPins,DEFAULT_START_PINS)[0]);window.dispatchEvent(new Event('ui:start.pins'))}}]:[])]
}
export async function startPinnedMenu(os) {
  const state=await getShellSettings()
  const pins=cleanPins(state.startPins,DEFAULT_START_PINS)
  return pins.flatMap(command=>{const m=os.apps.getManifest(command);return m?.command===command?[{label:m.displayName||m.name||command,picto:os.apps.getAppIcon(m,'16x16'),action:()=>os.apps.launch(command)}]:[]})
}
