// Core window-management surfaces. Window contents are never detached or cloned
// into live DOM. Task View is a native modal with bounded static previews.
import { desktops } from './desktops.js'
import { snapshot } from './snapshot.js'
import { snapMenuItems, snapSettings } from './snap.js'
import { shortcutTests } from './frameKeys.js'
import { getOs } from './settings.js'
import { clampWindow, visibleWindowList } from './windowPolicy.js'

const safeMode = () => globalThis.sys42?.safeMode === true
const allWindows = () => visibleWindowList(document.querySelectorAll('ui-dialog'))
const blocked = () => document.hidden || document.body.inert || Boolean(document.querySelector('.ui-screensaver, .ui-fullscreen'))
const event = (name, detail) => window.dispatchEvent(new CustomEvent(name, {detail}))
const recent = []
const MAX_RECENT = 16, MAX_PREVIEWS = 8, MAX_BYTES = 6*1024*1024
let view, opener, refreshId, captures, previewBytes, previewCount
let dragWindow
let hoverPanel, hoverTimer, leaveTimer, hoverTarget
let peekOwner, peekTimer

function element(parent, tag, text, className) {
  const el = document.createElement(tag)
  if (text !== undefined) el.textContent = text
  if (className) el.className = className
  parent?.append(el)
  return el
}
function button(parent, label, action, className) {
  const el = element(parent, 'button', label, className)
  el.type = 'button'
  el.addEventListener('click', action)
  return el
}
function desktopNumber(d) {return Number(d.dataset.vdesk) || 1}
function focusWindow(d) {
  if (!d.isConnected || d.closed || d.dataset.willDisconnect) return
  desktops.switchTo(desktopNumber(d), {activate:false})
  if (d.minimized) d.unminimize?.()
  else if(d.active)d.setFocusInside?.()
  else d.activate?.()
}
function previewFor(d) {
  if (captures.has(d)) return captures.get(d)
  let src
  if (!safeMode() && previewCount < MAX_PREVIEWS && previewBytes < MAX_BYTES && desktopNumber(d)===desktops.current) {
    try { src = snapshot(d, typeof d.picto === 'string' ? d.picto : undefined) } catch {}
    if (typeof src !== 'string' || !src.startsWith('data:image/') || previewBytes + src.length*2 > MAX_BYTES) src=undefined
  }
  if(src){previewCount++;previewBytes+=src.length*2}
  captures.set(d,src)
  return src
}
function moveWindow(d, n) {
  if (!d?.isConnected || d.closed || !Number.isInteger(n) || n<1 || n>desktops.count || desktopNumber(d)===n) return false
  desktops.moveDialog(d,n)
  event('ui:window-tools.action',{kind:'move',desktop:n})
  return true
}
function renderTaskView() {
  if (!view) return
  const grid=view.querySelector('.w93-taskview-grid')
  const windows=allWindows()
  const focusKey=document.activeElement?.dataset?.windowKey
  for(const d of captures.keys())if(!windows.includes(d))captures.delete(d)
  grid.replaceChildren()
  for(let n=1;n<=desktops.count;n++) {
    const section=element(grid,'section',undefined,'w93-taskview-desktop')
    section.dataset.desktop=String(n)
    section.classList.toggle('w93-taskview-current',n===desktops.current)
    const heading=element(section,'div',undefined,'w93-taskview-heading')
    const label=`${desktops.name(n)}${n===desktops.current?' (current)':''}`
    button(heading,label,()=>{closeTaskView(false);desktops.switchTo(n)})
    const list=windows.filter(d=>desktopNumber(d)===n)
    element(heading,'span',`${list.length} window${list.length===1?'':'s'}`)
    const cards=element(section,'div',undefined,'w93-taskview-cards')
    section.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('application/x-w93-window')){e.preventDefault();e.dataTransfer.dropEffect='move'}})
    section.addEventListener('drop',e=>{
      if(!e.dataTransfer?.types.includes('application/x-w93-window'))return
      e.preventDefault()
      if(e.dataTransfer.getData('application/x-w93-window')!=='taskview'||!dragWindow)return
      const d=dragWindow;dragWindow=undefined
      if(moveWindow(d,n))queueRefresh()
    })
    if(!list.length)element(cards,'p','Nothing to see here. (For once.)','w93-taskview-empty')
    for(const d of list){
      const title=String(d.title||d.app?.name||'Untitled window')
      const card=element(cards,'article',undefined,'w93-taskview-card')
      const index=windows.indexOf(d)
      card.draggable=true
      card.addEventListener('dragstart',e=>{dragWindow=d;e.dataTransfer.setData('application/x-w93-window','taskview');e.dataTransfer.effectAllowed='move'})
      card.addEventListener('dragend',()=>{dragWindow=undefined;queueRefresh()})
      const open=button(card,undefined,()=>{closeTaskView(false);focusWindow(d)},'w93-taskview-open')
      open.dataset.windowKey=String(d.id||index);open.title=title
      const src=previewFor(d)
      if(src){const img=element(open,'img');img.src=src;img.alt='';img.draggable=false}
      else element(open,'span',d.minimized?'Minimized':desktopNumber(d)!==desktops.current?'Other desktop':'Window preview unavailable','w93-taskview-fallback')
      element(open,'span',title,'w93-taskview-title')
      const labels=[d.minimized?'Minimized':'',d.alwaysOnTop?'On top':'',d.shaded?'Rolled up':''].filter(Boolean).join(' · ')
      if(labels)element(card,'small',labels)
      const row=element(card,'label',undefined,'w93-taskview-move')
      element(row,'span','Move to')
      const select=element(row,'select');select.ariaLabel=`Move ${title} to desktop`
      for(let k=1;k<=desktops.count;k++){const opt=element(select,'option',`Desktop ${k}`);opt.value=String(k)}
      select.value=String(n)
      select.addEventListener('change',()=>{if(moveWindow(d,Number(select.value)))queueRefresh()})
    }
  }
  if(focusKey) [...grid.querySelectorAll('[data-window-key]')].find(e=>e.dataset.windowKey===focusKey)?.focus()
}
function queueRefresh(){
  if(!view||dragWindow||refreshId!==undefined)return
  refreshId=requestAnimationFrame(()=>{refreshId=undefined;if(view&&!dragWindow)renderTaskView()})
}
export function closeTaskView(restoreFocus=true){
  if(!view)return
  const old=view;view=undefined
  if(refreshId!==undefined)cancelAnimationFrame(refreshId)
  refreshId=undefined;captures?.clear();captures=undefined;dragWindow=undefined
  old.close();old.remove()
  const previous=opener;opener=undefined
  if(restoreFocus&&previous?.isConnected)previous.focus?.()
}
export function showTaskView(){
  if(view){closeTaskView();return false}
  if(blocked() || document.querySelector('dialog[open], ui-dialog[aria-modal="true"]'))return false
  closeHover();endPeek()
  opener=document.activeElement
  const panel=element(document.body,'dialog',undefined,'w93-taskview panel outset')
  if(typeof panel.showModal!=='function'){panel.remove();opener=undefined;return false}
  panel.ariaLabel='Task View — virtual desktops'
  view=panel;captures=new Map();previewBytes=0;previewCount=0
  const bar=element(panel,'header',undefined,'w93-taskview-bar')
  element(bar,'strong','Task View — a window into your windows')
  button(bar,'Close',()=>closeTaskView())
  element(panel,'p','Select a window to switch to it. Drag it to another desktop, or use Move to. No applications are closed.')
  element(panel,'div',undefined,'w93-taskview-grid')
  panel.addEventListener('cancel',e=>{e.preventDefault();closeTaskView()})
  panel.addEventListener('close',()=>{if(view===panel)closeTaskView()})
  try{renderTaskView();panel.showModal()}catch(err){closeTaskView();console.warn('Task View unavailable:',err);return false}
  event('ui:window-tools.action',{kind:'taskview'})
  return true
}

// Recently closed applications are argument-free relaunches, not document or
// session restoration. Never replay command lines or retain window references.
export function rememberClosed(history,command){
  if(typeof command!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(command))return false
  const i=history.indexOf(command);if(i>=0)history.splice(i,1)
  history.unshift(command);history.length=Math.min(history.length,MAX_RECENT);return true
}
export async function recentWindowItems(){
  const os=await getOs();await os.apps.ready
  return recent.flatMap(command=>{
    const app=os.apps.getManifest(command)
    if(app?.command!==command)return []
    return [{label:app.displayName||app.name||command,picto:os.apps.getAppIcon(app,'16x16'),action:async()=>{
      if(os.apps.getManifest(command)?.command!==command)return
      try{await os.apps.launch(command);event('ui:window-tools.action',{kind:'reopen',command})}catch(err){os.alert?.(String(err),{label:'Reopen application'})}
    }}]
  })
}

// Aero Peek: opacity only. No minimize/unminimize, no snapshots, no focus or
// geometry mutation. A detached/re-rendered Quick Launch button cannot stick it.
function endPeek(){
  clearTimeout(peekTimer);peekTimer=undefined;peekOwner=undefined
  for(const w of document.querySelectorAll('ui-workspace[data-w93-peek]'))w.removeAttribute('data-w93-peek')
}
export function wireDesktopPeek(button){
  const start=()=>{
    endPeek()
    if(safeMode()||blocked()||view)return
    peekOwner=button
    peekTimer=setTimeout(()=>{
      if(peekOwner!==button||!button.isConnected||blocked())return endPeek()
      const workspace=document.querySelector('ui-workspace[active]')
      if(workspace){workspace.setAttribute('data-w93-peek','');event('ui:window-tools.action',{kind:'peek'})}
    },450)
  }
  button.addEventListener('pointerenter',start)
  for(const name of ['pointerleave','pointerdown','blur'])button.addEventListener(name,endPeek)
  button.title='Show Desktop (hover to peek)';button.ariaLabel='Show Desktop'
}

// The maximize hover picker is non-modal and never steals keyboard focus.
// All choices are also exposed in the window's existing native context menu.
function closeHover(){clearTimeout(hoverTimer);clearTimeout(leaveTimer);hoverTimer=leaveTimer=undefined;hoverTarget=undefined;hoverPanel?.remove();hoverPanel=undefined}
function deferCloseHover(){clearTimeout(leaveTimer);leaveTimer=setTimeout(closeHover,240)}
function showHover(target){
  const d=target.closest('ui-dialog')
  if(!target.isConnected||!d?.dockable||d.shaded||d.plan?.resizable===false||!d.resizable||!snapSettings.enabled||blocked()||view)return closeHover()
  const panel=element(document.body,'div',undefined,'w93-snap-picker panel outset');hoverPanel=panel
  panel.ariaLabel='Snap layouts'
  element(panel,'strong','Snap layouts')
  const row=element(panel,'div',undefined,'w93-snap-picker-grid')
  for(const item of snapMenuItems(d)){
    if(typeof item==='string')continue
    const b=button(row,item.label,()=>{closeHover();if(d.isConnected&&!d.closed)Promise.resolve(item.action()).catch(err=>console.warn('Snap layout failed:',err))})
    b.disabled=Boolean(item.disabled)
  }
  panel.addEventListener('pointerenter',()=>clearTimeout(leaveTimer))
  panel.addEventListener('pointerleave',deferCloseHover)
  const r=target.getBoundingClientRect(),p=panel.getBoundingClientRect()
  panel.style.left=`${Math.max(4,Math.min(r.right-p.width,innerWidth-p.width-4))}px`
  panel.style.top=`${Math.max(4,r.bottom+p.height+4<=innerHeight?r.bottom:Math.min(innerHeight-p.height-4,r.top-p.height))}px`
}

export function clampOpenWindows(){
  for(const d of allWindows()){
    if(d.minimized||d.maximized||d.hasAttribute('snapped')||desktopNumber(d)!==desktops.current||!d.offsetWidth||!d.offsetHeight)continue
    const area=d.parentElement
    if(!area)continue
    const next=clampWindow(d.x,d.y,d.offsetWidth,d.offsetHeight,area.clientWidth,area.clientHeight)
    if(next){if(d.x!==next.x)d.x=next.x;if(d.y!==next.y)d.y=next.y}
  }
}
let initialized=false
export function initWindowTools(){
  if(initialized)return
  initialized=true
  const pager=document.querySelector('.ui-pager'),bar=document.querySelector('#taskbar')
  if(bar){const b=button(undefined,'Task View',showTaskView,'w93-taskview-button');b.title='Task View (Ctrl+Alt+T)';(pager??bar.querySelector('#quickLaunch'))?.after(b);if(!b.isConnected)bar.append(b)}
  const shortcut=e=>e.type==='keydown'&&e.ctrlKey&&e.altKey&&!e.metaKey&&!e.shiftKey&&!e.getModifierState?.('AltGraph')&&e.key?.toLowerCase()==='t'
  shortcutTests.push(shortcut)
  document.addEventListener('keydown',e=>{if(shortcut(e)&&!blocked()){e.preventDefault();if(!e.repeat)showTaskView()}else if(e.key==='Escape'){closeHover();endPeek()}})
  document.addEventListener('pointerover',e=>{
    const target=e.target.closest?.('.ui-dialog__button--maximize')
    if(!target||target===hoverTarget||safeMode())return
    closeHover();hoverTarget=target;hoverTimer=setTimeout(()=>showHover(target),600)
  })
  document.addEventListener('pointerout',e=>{if(hoverTarget&&hoverTarget.contains(e.target)&&!hoverTarget.contains(e.relatedTarget)){clearTimeout(hoverTimer);deferCloseHover()}})
  document.addEventListener('pointerdown',e=>{if(!hoverPanel?.contains(e.target))closeHover();endPeek()},{capture:true})
  for(const type of ['ui:dialog.open','ui:dialog.minimize','ui:dialog.unminimize','ui:dialog.title-change','ui:dialog.shade-change','ui:dialog.pin-change'])document.addEventListener(type,queueRefresh)
  document.addEventListener('ui:dialog.close',e=>{
    const d=e.target,command=d.app?.manifest?.command
    queueMicrotask(()=>{if((!d.isConnected||d.dataset?.willDisconnect)&&d.dockable&&command)rememberClosed(recent,command);queueRefresh();if(hoverTarget?.closest('ui-dialog')===d)closeHover()})
  })
  for(const type of ['ui:desktop.move','ui:desktop.switch'])window.addEventListener(type,()=>{endPeek();closeHover();queueRefresh()})
  for(const type of ['blur','ui:screensaver.start','ui:desktop.reboot'])window.addEventListener(type,()=>{endPeek();closeHover();if(type!=='blur')closeTaskView(false)})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){endPeek();closeHover();closeTaskView(false)}})
  // Quick Launch is rebuilt on filesystem changes. Observe only its direct
  // children, not the whole desktop, and remove peek if its owner disappears.
  const quick=document.querySelector('#quickLaunch')
  if(quick&&typeof MutationObserver!=='undefined')new MutationObserver(()=>{if(peekOwner&&!peekOwner.isConnected)endPeek()}).observe(quick,{childList:true})
  let clampId
  const queueClamp=()=>{cancelAnimationFrame(clampId);clampId=requestAnimationFrame(clampOpenWindows)}
  window.addEventListener('resize',queueClamp);window.addEventListener('ui:taskbar.preferences',queueClamp);window.addEventListener('ui:desktop.switch',queueClamp)
  document.addEventListener('ui:dialog.unminimize',queueClamp)
  document.addEventListener('ui:dialog.restore',queueClamp)
  document.addEventListener('ui:dialog.shade-change',queueClamp)
  const workspace=document.querySelector('ui-workspace[active]')
  if(workspace&&typeof ResizeObserver!=='undefined')new ResizeObserver(queueClamp).observe(workspace)
}
