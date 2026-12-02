// Keep the real dock buttons and window lifecycle intact. A presentation-only
// representative can hide them, while minimize/restore uses its rectangle.
import {getShellSettings, getOs} from './settings.js'
import {taskbarPrefs, validCommand} from './taskbarPreferences.js'
import {menu} from '../../layout/menu.js'
import {jumpListItems} from './jumpLists.js'
import {pinMenuItem} from './taskbarPins.js'
export function groupWindows(buttons, desktop) {
  const groups=new Map()
  for(const button of buttons) {
    const d=button.dialogEl, command=d?.app?.manifest?.command
    if(!d?.isConnected||d.closed||!validCommand(command)||String(d.dataset?.vdesk??desktop)!==String(desktop))continue
    if(!groups.has(command))groups.set(command,[])
    groups.get(command).push(button)
  }
  return groups
}
export function shouldCombine(mode,count,available) {
  return mode==='always'||(mode==='full'&&count*100>available)
}
export function focusWindow(button) {
  const d=button?.dialogEl
  if(!d?.isConnected||d.closed)return
  if(d.minimized)d.unminimize?.()
  else d.activate?.()
}
export function windowItems(buttons) {
  return buttons.filter(b=>b.dialogEl?.isConnected&&!b.dialogEl.closed).map(b=>({label:b.dialogEl.title||b.textContent||'Window',action:()=>focusWindow(b)}))
}
export function activatePin(button, launch) {
  const windows=button.w93Windows??[]
  if(windows.length===1){const b=windows[0];if(b.dialogEl.active&&!b.dialogEl.minimized)b.dialogEl.minimize?.();else focusWindow(b);return}
  if(windows.length>1)return menu(windowItems(windows),{opener:button})
  return launch()
}
export function taskbarButtonRect(button) {
  const rep=button.w93Representative
  return (rep?.isConnected?rep:button).getBoundingClientRect()
}
let initialized=false
export async function initTaskbarView() {
  if(initialized)return
  const bar=document.querySelector('#taskbar'),dock=bar?.querySelector('ui-dock'),ql=bar?.querySelector('#quickLaunch'),tray=bar?.querySelector('#tray')
  if(!bar||!dock||!ql)return
  initialized=true
  const [os,state]=await Promise.all([getOs(),getShellSettings()])
  const reps=new Map()
  const root=bar.parentElement
  const style=document.createElement('style')
  style.textContent=`
.w93-dock-hidden {display:none!important}
#taskbar .w93-group {flex:0 1 100px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#taskbar .w93-running {box-shadow:inset 0 -3px currentColor}
#taskbar .w93-running[aria-pressed=true] {outline:1px solid currentColor;outline-offset:-2px}
#taskbar[data-w93-large=true] .ui-quicklaunch__button {width:34px;height:34px;max-block-size:none}
#taskbar[data-w93-large=true] .ui-quicklaunch__button img {width:24px!important;height:24px!important}
#taskbar[data-w93-large=true] {min-height:38px;max-height:none}
#os[data-w93-layout] {display:grid!important;min-width:0;min-height:0;gap:0}
#os[data-w93-layout] > #desktop {position:relative;min-width:0;min-height:0;width:100%;height:100%;max-width:none;max-height:none;flex:none!important;grid-area:desktop}
#os[data-w93-layout] > #taskbar {grid-area:taskbar;position:relative!important;inset:auto!important;max-width:none;align-self:stretch}
#os[data-w93-layout=bottom] {grid-template:'desktop' minmax(0,1fr) 'taskbar' auto / minmax(0,1fr)}
#os[data-w93-layout=top] {grid-template:'taskbar' auto 'desktop' minmax(0,1fr) / minmax(0,1fr)}
#os[data-w93-layout=left] {grid-template:'taskbar desktop' minmax(0,1fr) / min(116px,24vw) minmax(0,1fr)}
#os[data-w93-layout=right] {grid-template:'desktop taskbar' minmax(0,1fr) / minmax(0,1fr) min(116px,24vw)}
#taskbar:is([data-w93-edge=left],[data-w93-edge=right]) {display:flex;flex-direction:column;align-items:stretch;height:100%!important;width:100%!important;min-width:0;overflow:auto}
#taskbar:is([data-w93-edge=left],[data-w93-edge=right]) :is(#quickLaunch,.ui-pager,#notificationArea) {flex-wrap:wrap;justify-content:center;height:auto;max-height:none;margin:0;padding:3px;flex:none}
#taskbar:is([data-w93-edge=left],[data-w93-edge=right]) ui-dock {display:flex;flex-direction:column;min-height:0;width:100%;overflow:auto}
#taskbar:is([data-w93-edge=left],[data-w93-edge=right]) ui-dock > button {flex:0 0 auto;max-width:100%;min-width:0;overflow:hidden}
#taskbar:is([data-w93-edge=left],[data-w93-edge=right]) #start {align-self:center}
#taskbar[data-w93-autohide=true] {z-index:10002}
#taskbar[data-w93-autohide=true]:not(:hover):not(:focus-within):not(.w93-menu-open):not(.w93-thumbnail-open) {translate:0 calc(100% - 4px)}
#taskbar[data-w93-autohide=true][data-w93-edge=top]:not(:hover):not(:focus-within):not(.w93-menu-open):not(.w93-thumbnail-open) {translate:0 calc(-100% + 4px)}
#taskbar[data-w93-autohide=true][data-w93-edge=left]:not(:hover):not(:focus-within):not(.w93-menu-open):not(.w93-thumbnail-open) {translate:calc(-100% + 4px) 0}
#taskbar[data-w93-autohide=true][data-w93-edge=right]:not(:hover):not(:focus-within):not(.w93-menu-open):not(.w93-thumbnail-open) {translate:calc(100% - 4px) 0}
#tray>.w93-tray-hidden {display:none!important}
.ui-thumbnail.w93-gallery {max-width:min(90vw,660px);max-height:75vh;overflow:auto;flex-flow:row wrap}
.ui-thumbnail.w93-gallery > button {display:flex;flex-direction:column;align-items:center;justify-content:flex-start;max-width:min(206px,80vw);height:auto;max-height:none;white-space:normal;overflow:hidden;padding:4px}
.ui-thumbnail.w93-gallery .ui-thumbnail__title {max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`
  document.head.append(style)
  const more=document.createElement('button');more.type='button';more.hidden=true;more.style.display='none';more.textContent='»';more.title='Show hidden notification icons';more.ariaLabel=more.title
  let expanded=false
  more.onclick=()=>{expanded=!expanded;schedule()}
  if(tray)tray.before(more)
  let pending=false
  const schedule=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;refresh()})}
  function refresh(){
    if(!bar.isConnected)return
    const p=taskbarPrefs(state), safe=os.safeMode===true
    const unified=!safe&&(p.mode==='unified'||(p.mode==='auto'&&[...document.documentElement.classList].some(c=>c==='theme--windows12'||/^theme--.*(vista|seven|7|aero)/i.test(c))))
    bar.dataset.w93Large=String(!safe&&p.large);bar.dataset.w93Edge=safe?'bottom':p.edge;bar.dataset.w93Autohide=String(!safe&&p.autoHide)
    if(!safe&&(p.edge!=='bottom'||p.large||p.autoHide))root.dataset.w93Layout=p.edge;else delete root.dataset.w93Layout
    ql.style.display=p.quickLaunch?'':'none'
    const originals=[...dock.querySelectorAll('.ui-dock__button')].filter(b=>b.dialogEl)
    const desktop=document.body.dataset.vdesk??'1',groups=groupWindows(originals,desktop)
    const active=originals.find(b=>b.dialogEl.active&&!b.dialogEl.minimized&&String(b.dialogEl.dataset.vdesk??desktop)===String(desktop))?.dialogEl
    const count=originals.filter(b=>!b.dialogEl.closed&&String(b.dialogEl.dataset.vdesk??desktop)===String(desktop)).length
    const vertical=!safe&&['left','right'].includes(p.edge), axis=vertical?'height':'width'
    const available=Math.max(0,bar.getBoundingClientRect()[axis]-[...bar.children].filter(x=>x!==dock).reduce((n,x)=>n+x.getBoundingClientRect()[axis],0)-12)
    const combine=!safe&&shouldCombine(p.grouping,count,vertical?available*100/30:available)
    for(const b of originals){b.classList.remove('w93-dock-hidden');delete b.w93Representative}
    const represented=new Set()
    for(const b of ql.querySelectorAll('[data-w93-command]')){
      const g=unified&&ql.getClientRects().length?groups.get(b.dataset.w93Command)??[]:[]
      b.w93Windows=g;b.draggable=!p.locked;b.classList.toggle('w93-running',g.length>0);b.ariaPressed=String(g.some(x=>x.dialogEl===active));b.title=`${b.dataset.w93Name}${g.length?` (${g.length} open)`:''}`
      if(g.length&&(g.length===1||combine)){represented.add(b.dataset.w93Command);for(const x of g){x.classList.add('w93-dock-hidden');x.w93Representative=b}}
    }
    const desired=new Set()
    if(combine)for(const [command,g] of groups){
      if(g.length<2||represented.has(command))continue
      desired.add(command)
      let b=reps.get(command)
      if(!b){
        b=document.createElement('button');b.type='button';b.className='w93-group ui-dock__button';reps.set(command,b);dock.append(b)
        b.onclick=()=>menu(windowItems(b.w93Windows),{opener:b})
        b.oncontextmenu=async e=>{e.preventDefault();e.stopPropagation();const items=[...windowItems(b.w93Windows),'---',...await jumpListItems(os,command),await pinMenuItem(command,os)].filter(Boolean);if(b.isConnected)menu(items,{of:e,opener:b})}
      }
      b.w93Windows=g
      const m=os.apps.getManifest(command),label=m?.displayName||m?.name||command
      const text=`${g.length} × ${label}`;if(b.title!==text){b.replaceChildren();const src=m&&os.apps.getAppIcon(m,'16x16');if(src){const img=document.createElement('img');img.src=src;img.width=16;img.height=16;img.alt='';b.append(img)}const span=document.createElement('span');span.textContent=text;b.append(span);b.title=text;}b.ariaPressed=String(g.some(x=>x.dialogEl===active))
      for(const x of g){x.classList.add('w93-dock-hidden');x.w93Representative=b}
    }
    for(const [c,b] of reps)if(!desired.has(c)){b.remove();reps.delete(c)}
    if(tray){const children=[...tray.children].filter(b=>!b.hidden);more.hidden=safe||!p.overflow||children.length<=3;more.style.display=more.hidden?'none':'';more.ariaExpanded=String(expanded);more.textContent=expanded?'«':'»';[...tray.children].forEach(b=>b.classList.toggle('w93-tray-hidden',!safe&&p.overflow&&!expanded&&children.indexOf(b)>=3))}
  }
  for(const type of ['ui:dialog.open','ui:dialog.close','ui:dialog.destroy','ui:dialog.activate','ui:dialog.minimize','ui:dialog.unminimize','ui:dialog.title-change'])document.addEventListener(type,schedule)
  for(const type of ['ui:desktop.switch','ui:desktop.move','ui:taskbar.preferences','ui:quicklaunch.render','resize'])window.addEventListener(type,schedule)
  const observer=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'||r.target===tray||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&n.dialogEl)))schedule()})
  observer.observe(dock,{childList:true});observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});observer.observe(document.body,{attributes:true,attributeFilter:['data-vdesk']});if(tray)observer.observe(tray,{childList:true})
  const desktops=document.querySelector('ui-workspaces');if(desktops)observer.observe(desktops,{subtree:true,attributes:true,attributeFilter:['data-vdesk']})
  // Native menu can be outside the taskbar; do not slide it out while open.
  const menus=new MutationObserver(()=>bar.classList.toggle('w93-menu-open',!!document.querySelector('ui-menu,.ui-start7')))
  menus.observe(document.body,{childList:true,subtree:false})
  bar.addEventListener('pointerenter',schedule)
  refresh()
}
