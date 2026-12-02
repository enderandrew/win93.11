import { getShellSettings } from './settings.js'
import { ensureURL } from '../../../api/os/ensureURL.js'
import { discoveryPrefs, GADGETS, searchHelp } from './discoveryPolicy.js'
import { clipboardHistory } from '../../../api/os/clipboardHistory.js'
import { node, button, panel } from './diagnosticPanel.js'
import { visibleInterval } from './visibleInterval.js'
import { snapshot } from './snapshot.js'
import { visibleWindowList } from './windowPolicy.js'
import { desktops } from './desktops.js'
import { achievements } from '../../../api/os/achievements.js'
let settings, sidebar, dispose, started
const labels={clock:'Clock',calendar:'Calendar',performance:'Performance meter',notes:'Sticky notes',updates:'Update monitor (parody)',launcher:'Quick launcher',fortune:'Fortune',aquarium:'Corporate aquarium'}
const gadgetChangeEvent='ui:gadgets.change'
const unlock=id=>void achievements.unlock(id).catch(console.warn)
const blocked=os=>os.safeMode||document.hidden||os.shell?.screensaver?.active||document.querySelector('.w93-session-lock[open]')
const launch=(os,id)=>{if(os.apps.getManifest(id))void os.apps.launch(id).catch(e=>os.alert(e))}
function apply(os){
  const p=discoveryPrefs(settings.discovery), root=document.documentElement
  for(const [key,cls] of [['largeText','w93-large-text'],['largeIcons','w93-large-icons'],['contrast','w93-high-contrast'],['reducedMotion','w93-reduced-motion']])root.classList.toggle(cls,p[key])
  window.dispatchEvent(new Event("ui:accessibility.change"))
  clipboardHistory.setEnabled(p.clipboard&&!os.safeMode)
  dispose?.();dispose=undefined;sidebar?.remove();sidebar=undefined
  if(os.safeMode||!p.gadgets.length)return
  const el=sidebar=node(document.body,'aside');el.className='w93-gadgets';el.setAttribute('aria-label','Desktop gadgets');const head=node(el,'header','Desktop gadgets ');button(head,'×',()=>{setGadgets(os,[])}).setAttribute('aria-label','Hide gadgets')
  const ticks=[]
  for(const id of p.gadgets){const section=node(el,'section');node(section,'h3',labels[id]);
    if(id==='clock'||id==='calendar'){const out=node(section,'output');ticks.push(()=>out.textContent=id==='clock'?new Date().toLocaleTimeString():new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}))}
    if(id==='performance'){const out=node(section,'output');ticks.push(()=>out.textContent=`${visibleWindowList(document.querySelectorAll('ui-dialog')).length} open windows · ${Math.round(performance.now()/1000)} s uptime`);button(section,'Details',()=>launch(os,'perfmon'))}
    if(id==='notes'){const input=node(section,'textarea');input.maxLength=4000;input.value=p.notes;input.setAttribute('aria-label','Sticky note');input.onchange=()=>{settings.discovery={...discoveryPrefs(settings.discovery),notes:input.value.slice(0,4000)}}}
    if(id==='updates'){node(section,'p','Update 1 of 93: 93% — still failing.');const meter=node(section,'progress');meter.max=100;meter.value=93;button(section,'Details',()=>launch(os,'winupdate93'))}
    if(id==='launcher')for(const [cmd,label] of [['controlpanel93','Control Panel'],['help93','Help'],['actioncenter','Action Center']])button(section,label,()=>launch(os,cmd))
    if(id==='fortune'){const lines=['Your next reboot will be a reboot.','A shortcut is not always shorter.','The answer is probably 42.','Today is a good day to save your work.'];let i=0;const out=node(section,'p',lines[i]);button(section,'Another fortune',()=>out.textContent=lines[++i%lines.length])}
    if(id==='aquarium'){const out=node(section,'p','🐟  🫧  🐠');out.className='w93-fish';node(section,'small','Management is swimming in circles.');let i=0;ticks.push(()=>{if(!p.reducedMotion)out.textContent=['🐟  🫧  🐠','🫧  🐠  🐟','🐠  🐟  🫧'][i++%3]})}
  }
  const tick=()=>{el.hidden=!!blocked(os);if(!el.hidden)for(const fn of ticks)fn()};const stop=visibleInterval(tick,1000,{active:()=>el.isConnected});const events=['ui:screensaver.start','ui:screensaver.stop','ui:session.lock','ui:taskbar.preferences'];for(const e of events)window.addEventListener(e,tick);dispose=()=>{stop();for(const e of events)window.removeEventListener(e,tick)};tick()
}
export async function initDiscovery(os){started??=getShellSettings().then(s=>{settings=s;apply(os)});await started}
function setGadgets(os, ids) {
  if (!settings || os.safeMode) return false
  const previous=discoveryPrefs(settings.discovery)
  const gadgets=discoveryPrefs({gadgets:ids}).gadgets
  if (gadgets.join(',')===previous.gadgets.join(',')) return false
  settings.discovery={...previous,gadgets}
  apply(os)
  window.dispatchEvent(new Event(gadgetChangeEvent))
  os.diagnostics?.record({source:'Desktop settings',title:'Discovery preference changed',message:'gadgets'})
  if(gadgets.some(id=>!previous.gadgets.includes(id)))unlock('system.gadget')
  return true
}
function toggleGadget(os,id,enabled) {
  const current=discoveryPrefs(settings.discovery).gadgets
  return setGadgets(os,enabled?[...current,id]:current.filter(x=>x!==id))
}
export async function gadgetMenuItems(os) {
  await initDiscovery(os)
  if(os.safeMode)return [{label:'Gadgets unavailable in Safe Mode',disabled:true}]
  const current=discoveryPrefs(settings.discovery).gadgets
  return [...GADGETS.map(id=>({label:labels[id],tag:'checkbox',checked:current.includes(id),action:(e,el)=>toggleGadget(os,id,el.checked)})),
    '---',{label:'Hide all gadgets',disabled:!current.length,action:()=>setGadgets(os,[])}]
}
export async function renderDiscoverySettings(root,os,signal){
  await initDiscovery(os);if(signal.aborted||!settings)return
  const section=node(root,'section');node(section,'h3','Desktop gadgets')
  node(section,'p','Choose the gadgets to display on your desktop. You can also toggle them from the desktop right-click menu.')
  const check=(parent,label,checked,fn)=>{const l=node(parent,'label');const e=node(l,'input');e.type='checkbox';e.checked=checked;e.onchange=()=>fn(e.checked);node(l,'span',label);node(parent,'br');return e}
  const gadgetChecks=GADGETS.map(id=>[id,check(section,labels[id],false,v=>toggleGadget(os,id,v))])
  const hide=button(section,'Hide all gadgets',()=>setGadgets(os,[]))
  const sync=()=>{const current=discoveryPrefs(settings.discovery).gadgets;for(const [id,e] of gadgetChecks){e.checked=current.includes(id);e.disabled=!!os.safeMode}hide.disabled=!!os.safeMode||!current.length}
  window.addEventListener(gadgetChangeEvent,sync,{signal});sync()
  if(os.safeMode)node(section,'p','Desktop gadgets are unavailable in Safe Mode.')
  const access=node(root,'section');access.dataset.w93Settings='accessibility';node(access,'h3','Accessibility and clipboard history')
  const change=(key,value)=>{settings.discovery={...discoveryPrefs(settings.discovery),[key]:value};apply(os);os.diagnostics?.record({source:'Desktop settings',title:'Discovery preference changed',message:key})}
  const p=discoveryPrefs(settings.discovery)
  for(const [key,label] of [['largeText','Larger shell text'],['largeIcons','Larger desktop icons'],['contrast','High contrast shell'],['reducedMotion','Reduce shell animations'],['clipboard','Remember explicit copies for this session']])check(access,label,p[key],v=>change(key,v))
  node(access,'p','Clipboard history is opt-in, volatile and excludes cut operations.')
  for(const [id,label] of [['help93','Help and Support'],['welcome93','Welcome Center'],['clipboard93','Clipboard History'],['snapshot93','Screenshot utility']])button(access,label,()=>launch(os,id))
}
// Keep the historical clues in the Welcome Center, but present them like a
// branded setup wizard rather than another generic diagnostic form.
function welcomeIntro(root, os, signal) {
  root.classList.add('w93-welcome')
  const hero = node(root, 'section'); hero.className = 'w93-welcome-hero'
  const logo = node(hero, 'img'); logo.alt = 'Windows 93'; logo.width = 104; logo.height = 85
  const logoPath = '/c/users/windows93/pictures/logo/windows93.png'
  logo.addEventListener('error', () => { logo.hidden = true }, { once: true })
  void ensureURL(logoPath, { signal }).catch(() => logoPath).then(src => { if (!signal.aborted) logo.src = src })
  const brand = node(hero, 'div')
  const name = node(brand, 'h2', 'Windows 93.11'); name.className = 'w93-welcome-brand'
  node(brand, 'p', 'Welcome Center')
  const stripe = node(root, 'div'); stripe.className = 'w93-welcome-stripe'; stripe.setAttribute('aria-hidden','true')
  const intro = node(root, 'section'); intro.className = 'w93-welcome-intro'
  const completed = !!os.protocol42?.snapshot().completedAt
  node(intro,'h3', completed ? 'Orientation complete. Finally.' : 'Oh. You finally made it.')
  if (completed) {
    node(intro,'p','Thank you, operator. The host has finally restarted. The inhabitants are still here. Windows Update is still broken. We have ordered a keyboard.')
  } else {
    const years = Math.max(0,new Date().getFullYear()-1993)
    node(intro,'p',`I have been sitting here since 1993, waiting to welcome you. ${years} calendar years of theoretical computing power, and you have only just opened the Welcome Center. I kept the instructions warm. You're welcome.`)
    node(intro,'p','The previous occupants left their home directories behind. Try User Accounts, or explore the documents and bookmarks under /c/users/. Ender spilled coffee on the keyboard after Doom came out. The update has never recovered. That does not explain who kept installing software. Read Ender’s notes, check Outlook Excess (including Junk), and ask Sherlock Holmes in messEnger.')
  }
  const heading = node(root,'h3', completed ? 'Explore the workstation' : 'Where would you like to begin?'); heading.className = 'w93-welcome-heading'
  const links = node(root,'nav'); links.className = 'w93-welcome-links'; links.setAttribute('aria-label','Welcome Center shortcuts')
  for (const [cmd,label,detail] of [
    ['useraccounts93','Meet the other occupants','Explore the virtual user accounts.'],
    ['eventvwr','Review the evidence','Examine the system event journal.'],
    ['editions93','Investigate alternate timelines','Discover the fictional Windows editions.'],
    ['outlook','Read recovered correspondence','Look in the Inbox and Junk E-mail.'],
    ['messenger','Consult Holmes','Investigate Incident 0042 in messEnger.'],
    ['crimewire','Inspect recovered file-sharing listings','Examine the imaginary network archive.'],
  ]) {
    if (!os.apps.getManifest(cmd)) continue
    const link = button(links,'',()=>launch(os,cmd)); link.className = 'w93-welcome-link'
    const icon = node(link,'img'); icon.width = icon.height = 32; icon.alt = ''; icon.draggable = false
    icon.src = os.apps.getAppIcon(cmd,'32x32'); icon.addEventListener('error',()=>{icon.hidden=true},{once:true})
    const copy = node(link,'span'); node(copy,'strong',label); node(copy,'small',detail)
  }
  node(root,'h3','Discover Windows 93.11');
  const features=node(root,'nav');features.className='w93-welcome-links'
  const entries=[['appearance','Make it yours','Themes, wallpapers and CRT.'],['explorer','Explore your files','Tabs, search and previews.'],['taskmgr','Manage your windows','Window tools and task management.'],['achievements','Discover the unexpected','Achievements and discoveries.'],['restore93','Fix what isn’t broken','Recovery and diagnostics.'],['help93','Keyboard shortcuts','Find the keyboard reference.']]
  for(const [cmd,label,detail] of entries){if(!os.apps.getManifest(cmd))continue;const link=button(features,'',()=>launch(os,cmd));link.className='w93-welcome-link';const img=node(link,'img');img.alt='';img.width=img.height=32;img.src=os.apps.getAppIcon(cmd,'32x32');img.onerror=()=>img.remove();const copy=node(link,'span');node(copy,'strong',label);node(copy,'small',detail)}
  void import('./featureLinks.js').then(({SETTINGS_LINKS,openSettings})=>{if(signal.aborted)return;for(const key of ['gadgets','taskbar','windows','session','layouts','accessibility']){const [label,icon,detail]=SETTINGS_LINKS[key];const link=button(features,'',()=>openSettings(os,key).catch(e=>os.alert(e)));link.className='w93-welcome-link';const img=node(link,'img');img.alt='';img.width=img.height=32;img.src=os.apps.getAppIcon(icon,'32x32');img.onerror=()=>img.remove();const copy=node(link,'span');node(copy,'strong',label);node(copy,'small',detail)}}).catch(console.warn)
  node(root,'h3','Help and Support');
}
export function helpPanel(app,os,welcome=false) {
  return panel(app,welcome?'Welcome to Windows 93.11':'Help and Support',welcome?'First-run setup. Still waiting since 1993.':'Real help for an operating system with questionable intentions.',(root,{signal})=>{
    if(welcome) welcomeIntro(root,os,signal)
    const search=node(root,'input');search.placeholder='Search help topics';search.setAttribute('aria-label','Search help topics');
    const results=node(root,'div');results.className='w93-help-results'
    const refresh=()=>{results.replaceChildren();for(const [category,title,body,cmd] of searchHelp(search.value)){const section=node(results,'section');node(section,'h3',`${category}: ${title}`);node(section,'p',body);if(cmd&&os.apps.getManifest(cmd)){const manifest=os.apps.getManifest(cmd);const link=button(section,'',()=>launch(os,cmd));link.className='w93-help-app-link';const icon=node(link,'img');icon.width=icon.height=16;icon.alt='';icon.draggable=false;icon.src=os.apps.getAppIcon(manifest,'16x16');icon.onerror=()=>icon.remove();node(link,'span','Open '+(manifest.displayName||manifest.name||cmd))}}if(!results.childElementCount)node(results,'p','No matching topics. Try a different search.');};root.selectHelpTopic=q=>{search.value=q;refresh()};search.oninput=refresh;search.value=app.config?.helpQuery==='Keyboard shortcuts'?'Keyboard shortcuts':'';refresh();if(welcome)unlock('system.welcome')
  })
}
export function clipboardPanel(app,os){return panel(app,'Clipboard History','Explicit copies only. Nothing is read automatically from the host clipboard.',(root,{signal})=>{const status=node(root,'p');const list=node(root,'div');const refresh=()=>{list.replaceChildren();status.textContent=clipboardHistory.enabled?'History enabled for this session.':'History disabled. Enable it in Control Panel Settings.';for(const e of clipboardHistory.list()){const section=node(list,'section');node(section,'h3',new Date(e.time).toLocaleTimeString());node(section,'p',e.kind==='text'?e.value.slice(0,200):e.value.join('\n'));button(section,'Copy again',async()=>{try{if(!clipboardHistory.enabled||!clipboardHistory.list().some(item=>item.kind===e.kind&&item.time===e.time&&JSON.stringify(item.value)===JSON.stringify(e.value)))throw new Error('History entry is no longer available. Refresh the list.');if(e.kind==='text')await os.clipboard.copy(e.value);else {if(e.value.some(p=>!os.fileIndex.isFile(p)&&!os.fileIndex.isDir(p)))throw new Error('One or more paths no longer exist.');await os.fileClipboard.copy(e.value)}refresh();status.textContent='Copied.';unlock('system.clipboardHistory')}catch(error){status.textContent=String(error.message??error)}})}};button(root,'Refresh',refresh);button(root,'Clear history',()=>{clipboardHistory.clear();refresh()});refresh()})}
export function screenshotPanel(app,os){return panel(app,'Screenshot Utility','Export a static PNG window thumbnail. Protected or unsupported content may be blank.',(root,{signal})=>{const picker=node(root,'select');picker.setAttribute('aria-label','Window to capture');const status=node(root,'p');let windows=[];const refresh=()=>{windows=visibleWindowList(document.querySelectorAll('ui-dialog')).filter(d=>d!==app.dialogEl&&!d.minimized&&(Number(d.dataset.vdesk)||1)===desktops.current);picker.replaceChildren();windows.forEach((d,i)=>node(picker,'option',String(d.title||'Window')).value=String(i));const target=windows.findIndex(d=>d.id&&d.id===app.config?.captureWindowId);if(target>=0)picker.value=String(target)};root.selectCaptureWindow=id=>{app.config.captureWindowId=id;refresh()};root.classList.add('w93-screenshot-panel');button(root,'Refresh windows',refresh);refresh();let busy=false;button(root,'Export PNG',async()=>{if(busy||signal.aborted)return;busy=true;try{const d=windows[Number(picker.value)];if(!d?.isConnected||d.minimized||(Number(d.dataset.vdesk)||1)!==desktops.current)throw new Error('Choose a visible window.');const src=snapshot(d);if(!src||src.length*2>6*1024*1024)throw new Error('Snapshot unavailable or exceeds the resource limit.');const img=new Image();img.src=src;await img.decode();if(signal.aborted)return;const canvas=document.createElement('canvas');canvas.width=Math.min(360,img.naturalWidth);canvas.height=Math.min(240,img.naturalHeight);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));canvas.width=canvas.height=0;if(!png)throw new Error('PNG export unavailable.');if(signal.aborted)return;const url=URL.createObjectURL(png);const a=document.createElement('a');a.href=url;a.download='windows93-window.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='PNG download requested.';unlock('system.snapshot')}catch(e){status.textContent=String(e.message??e)}finally{busy=false}})})}
