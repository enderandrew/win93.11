import { getShellSettings } from './settings.js'
import { cleanSession, startupList, eligibleApp, desktopNames, AVATARS } from './sessionPolicy.js'
import { desktops } from './desktops.js'
import { visibleWindowList, clampWindow } from './windowPolicy.js'
import { initWallpapers, renderPersonalization } from './sessionPersonalization.js'
import { shortcutTests } from './frameKeys.js'
import { askConfirm } from './askConfirm.js'
let started=false, lockEl, busy=false
const manifests=os=>id=>os.apps.getManifest(id)
const record=(os,title,message='')=>os.diagnostics?.record({source:'Desktop session',title,message})
function element(parent,tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;parent.append(e);return e}
function button(parent,text,fn){const e=element(parent,'button',text);e.type='button';e.onclick=fn;return e}
export function captureSession(os){return cleanSession(visibleWindowList(document.querySelectorAll('ui-dialog')).filter(d=>!d.maximized&&!d.shaded&&!d.hasAttribute('snapped')).map(d=>({command:d.app?.manifest?.command,desktop:Number(d.dataset.vdesk)||1,x:d.x,y:d.y,width:d.width,height:d.height})),manifests(os))}
export async function saveCurrentSession(os){
  const s=await getShellSettings();s.savedSession=captureSession(os);const {persist}=await import('../../../api/persist.js');await persist.set('~/config/shell.json5',s,{immediate:true});record(os,'Session saved',String(s.savedSession.length));void os.achievements?.unlock('system.sessionSaved').catch(console.warn);return s.savedSession.length
}
export async function restoreSession(os, records){
  if(busy||os.safeMode||document.hidden||lockEl||os.shell?.screensaver?.active)return
  busy=true
  const original=desktops.current
  try{for(const r of cleanSession(records,manifests(os))){
    if(os.safeMode||document.hidden||lockEl||os.shell?.screensaver?.active)break
    try{const m=os.apps.getManifest(r.command);if(m.solo&&[...os.apps.launched.values()].some(a=>a.command===r.command))continue
      const a=await os.apps.launch(r.command);const d=a?.dialogEl;if(!d?.isConnected||!d.dockable)continue
      if(r.width&&d.resizable!==false&&d.plan?.resizable!==false&&!d.maximized){d.width=r.width;d.height=r.height;const p=clampWindow(r.x,r.y,d.outerWidth??d.width,d.outerHeight??d.height,d.parentElement.clientWidth,d.parentElement.clientHeight);if(p){d.x=p.x;d.y=p.y}}
      desktops.moveDialog(d,r.desktop);record(os,'Application restored',r.command)
    }catch(e){record(os,'Application restore failed',`${r.command}: ${e.message}`)}
  }}finally{desktops.switchTo(original);busy=false}
}
export async function lockWorkstation(os){
  if(lockEl||os.safeMode||!os.users.value.activeUser)return
  const settings=await getShellSettings();if(lockEl)return
  const previous=document.activeElement
  const d=document.createElement('dialog');d.className='w93-session-lock panel';d.style.cssText='min-width:min(320px,90vw);max-width:90vw;padding:24px;border:1px solid currentColor;text-align:center';d.setAttribute('aria-label','Virtual workstation lock');document.body.append(d);lockEl=d
  const user=os.users.value.activeUser; element(d,'h2',`${AVATARS.includes(settings.accountAvatar)?settings.accountAvatar:'👤'} ${user}`);element(d,'p','Workstation locked — virtual desktop only. No password or security boundary.')
  const unlock=()=>{d.close();d.remove();lockEl=undefined;previous?.focus?.();window.dispatchEvent(new Event('ui:session.lock'));record(os,'Workstation unlocked')}
  button(d,'Unlock',unlock);const select=element(d,'select');for(const name of os.users.value.users){if(name===user||!os.users.hasHome(name))continue;const o=element(select,'option',name);o.value=name}
  const change=button(d,'Switch user',async()=>{if(!select.value||!await askConfirm('Switch user? Save open work first.'))return;change.disabled=true;try{await os.users.login(select.value)}catch(e){element(d,'p',e.message);change.disabled=false}});change.disabled=!select.options.length
  d.addEventListener('cancel',e=>e.preventDefault());try{d.showModal()}catch(e){d.remove();lockEl=undefined;throw e}window.dispatchEvent(new Event('ui:session.lock'));record(os,'Workstation locked')
}
export async function initSessionTools(os){
  if(started)return;started=true
  const s=await getShellSettings();if(Array.isArray(s.desktopNames))desktops.setNames(desktopNames(s.desktopNames));if(os.safeMode||!os.users.value.activeUser)return
  await initWallpapers(os)
  const matches=e=>e.type==='keydown'&&e.ctrlKey&&e.altKey&&!e.shiftKey&&!e.metaKey&&e.code==='KeyL'&&!e.getModifierState?.('AltGraph')
  shortcutTests.push(matches);document.addEventListener('keydown',e=>{if(matches(e)){e.preventDefault();void lockWorkstation(os).catch(console.warn)}})
  // Launch once, only after the desktop is visible. No replay on bfcache return.
  const launch=async()=>{if(document.hidden)return;document.removeEventListener('visibilitychange',launch);if(os.safeMode)return;const startup=startupList(s.startupApps,manifests(os));const saved=s.restoreSession===true?cleanSession(s.savedSession,manifests(os)):[];await restoreSession(os,[...saved,...startup.filter(command=>!saved.some(r=>r.command===command)).map(command=>({command,desktop:1}))])}
  if(document.hidden)document.addEventListener('visibilitychange',launch);else await launch()
}
export async function renderSessionSettings(root,os,signal){
  const s=await getShellSettings();if(signal.aborted)return
  let section=element(root,'section');section.dataset.w93Settings='session';element(section,'h3','Sessions and Questionable Personalization');const status=element(section,'p','Session snapshots contain application IDs and ordinary window geometry only. Save documents separately.');status.setAttribute('aria-live','polite')
  const check=element(element(section,'label',' Restore saved session at startup '),'input');check.type='checkbox';check.checked=s.restoreSession===true;check.onchange=()=>{s.restoreSession=check.checked}
  button(section,'Save current session',async()=>{try{const count=await saveCurrentSession(os);status.textContent=`Saved ${count} windows. This snapshot is reused until replaced.`}catch(e){status.textContent=e.message}})
  button(section,'Restore saved session now',async()=>{if(await askConfirm('Open saved applications again? Existing windows stay open.'))void restoreSession(os,s.savedSession).catch(e=>status.textContent=e.message)}).disabled=!!os.safeMode
  button(section,'Clear saved session',()=>{s.savedSession=[];status.textContent='Saved session cleared.'})
  section=element(root,'section');section.dataset.w93Settings='startup';element(section,'h4','Startup applications');const picker=element(section,'select');for(const m of Object.values(os.apps.value).filter(eligibleApp).sort((a,b)=>String(a.name).localeCompare(String(b.name)))){const o=element(picker,'option',m.displayName||m.name||m.command);o.value=m.command}
  const list=element(section,'div');const refresh=()=>{list.replaceChildren();for(const id of startupList(s.startupApps,manifests(os))){const line=element(list,'div',id+' ');button(line,'Remove',()=>{s.startupApps=startupList(s.startupApps,manifests(os)).filter(c=>c!==id);refresh()})}};refresh();button(section,'Add startup application',()=>{s.startupApps=startupList([...startupList(s.startupApps,manifests(os)),picker.value],manifests(os));refresh()})
  section=element(root,'section');section.dataset.w93Settings='desktops';element(section,'h4','Virtual desktop names');const names=desktopNames(s.desktopNames);names.forEach((name,i)=>{const input=element(element(section,'label',`${i+1}: `),'input');input.value=name;input.maxLength=60;input.onchange=()=>{names[i]=input.value;s.desktopNames=desktopNames(names);desktops.setNames(s.desktopNames)}})
  element(section,'h4','Account picture');const avatar=element(section,'select');for(const v of AVATARS){const o=element(avatar,'option',v);o.value=v}avatar.value=AVATARS.includes(s.accountAvatar)?s.accountAvatar:'👤';avatar.onchange=()=>{s.accountAvatar=avatar.value};button(section,'Lock Workstation',()=>void lockWorkstation(os).catch(e=>status.textContent=e.message)).disabled=!!os.safeMode
  await renderPersonalization(root,os,signal,status)
}
