import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import vm from 'node:vm'
const source = await readFile(new URL('../42/ui/desktop/shell/taskbarPins.js',import.meta.url),'utf8')
async function fixture() {
  const files = new Map(), dirs = new Set(), links = new Set(), unlocks = [], events = [], manifests = {alpha:{command:'alpha',name:'Alpha'},beta:{command:'beta',name:'Beta'},explorer:{command:'explorer',name:'Explorer'}}
  let failWrite = false
  const os = {env:{HOME:'/c/users/windows93'},apps:{getManifest:c=>manifests[c]},fileIndex:{isDir:p=>dirs.has(p),has:p=>dirs.has(p)||files.has(p)||links.has(p),isFile:p=>files.has(p)||links.has(p),isLink:p=>links.has(p),readDir:p=>[...files.keys(),...links].filter(x=>x.startsWith(p)&&!x.slice(p.length).includes('/'))},fs:{writeDir:async p=>dirs.add(p),writeText:async(p,t)=>{if(failWrite)throw Error('quota'); files.set(p,t)},delete:async p=>files.delete(p)},icons:{getIconFromPath:async p=>{const t=files.get(p); if(!t)return; return {command:/^Exec="?(.*?)"?$/m.exec(t)?.[1],link:/^Type=Link$/m.test(t),url:/^URL=(.*)$/m.exec(t)?.[1]}}},achievements:{unlock:id=>unlocks.push(id)},diagnostics:{record:e=>events.push(e)},alert:()=>{}}
  const realm = {os,document:{querySelector:()=>null}}
  const state = { taskbarOrder: ['alpha'], taskbar: { quickLaunch: false } }, refreshes = []
  realm.Event=Event; realm.dispatchEvent=e=>refreshes.push(e.type)
  const context=vm.createContext({console})
  const mod=new vm.SourceTextModule(source,{context,importModuleDynamically:async spec=>{
    const exports = spec.endsWith('taskbarPreferences.js') ? {updateTaskbar:async patch=>Object.assign(state.taskbar,patch),cleanPins:v=>[...new Set(v??[])]} : {getShellSettings:async()=>state}
    const m=new vm.SyntheticModule(Object.keys(exports),function(){for(const [k,v] of Object.entries(exports))this.setExport(k,v)},{context});await m.link(()=>{});await m.evaluate();return m
  }})
  await mod.link(spec=>new vm.SyntheticModule(spec.includes('getDesktopRealm')?['getDesktopRealm']:['getOs'],function(){if(spec.includes('getDesktopRealm'))this.setExport('getDesktopRealm',()=>realm);else this.setExport('getOs',async()=>os)},{context}))
  await mod.evaluate()
  return {os,files,dirs,links,unlocks,events,state,refreshes,api:mod.namespace,setFail:v=>failWrite=v}
}
test('pins persist in the current home and existing shortcuts are not duplicated',async()=>{
  const {os,api,files,unlocks,events}=await fixture(), dir=api.quickLaunchDir(os)
  await api.initializeQuickLaunch(os,{'alpha.desktop':'[Desktop Entry]\nExec="alpha"\n'})
  assert.equal((await api.pinMenuItem('alpha',os)).label,'Unpin from taskbar')
  await api.togglePin(os,'alpha',true); assert.equal(files.size,1); assert.equal(unlocks.length,0)
  await Promise.all([api.togglePin(os,'beta',true),api.togglePin(os,'beta',true)])
  assert.equal(files.size,2); assert.equal(unlocks.length,1); assert.equal(events.length,1)
  assert.equal((await api.matchingShortcuts(os,'beta')).length,1)
  os.env.HOME='/c/users/hal9000'; assert.equal((await api.matchingShortcuts(os,'beta')).length,0)
  await api.togglePin(os,'beta',true); assert.ok(files.has('/c/users/hal9000/quicklaunch/beta.desktop')); assert.ok(files.has(dir+'beta.desktop'))
})
test('pin/unpin preserves argument-bearing, web, symlink and unrelated shortcuts and collisions',async()=>{
  const {os,api,files,dirs,links}=await fixture(), dir=api.quickLaunchDir(os); dirs.add(dir)
  files.set(dir+'alpha.desktop','Exec="beta"'); files.set(dir+'custom.desktop','Exec="alpha --test"'); files.set(dir+'web.desktop','Type=Link\nExec="alpha"\nURL=https://example.org'); links.add(dir+'linked.desktop')
  await api.togglePin(os,'alpha',true); assert.ok(files.has(dir+'alpha (2).desktop')); assert.equal(files.get(dir+'alpha.desktop'),'Exec="beta"')
  await api.togglePin(os,'alpha',false); assert.equal(files.size,3); assert.ok(links.has(dir+'linked.desktop')); assert.ok(files.has(dir+'custom.desktop')); assert.ok(files.has(dir+'web.desktop'))
  await assert.rejects(api.togglePin(os,'../alpha',true),/not registered/); await assert.rejects(api.togglePin(os,'missing',true),/not registered/)
})
test('failed write is reported and does not award achievement or poison the queue',async()=>{
  const {os,api,files,unlocks,setFail}=await fixture()
  setFail(true); await assert.rejects(api.togglePin(os,'alpha',true),/quota/); assert.equal(files.size,0); assert.equal(unlocks.length,0)
  setFail(false); await api.togglePin(os,'alpha',true); assert.equal(unlocks.length,1)
  await api.togglePin(os,'alpha',false); await api.initializeQuickLaunch(os,{'alpha.desktop':'Exec="alpha"'}); assert.equal(files.size,0)
})

test('window pin resolver supports app windows and standalone Explorer, not file pickers or arbitrary titles',async()=>{
  const {os,api}=await fixture();assert.equal(api.windowPinCommand(os,{app:{manifest:{command:'beta'}}}),'beta')
  const dialog={classList:{contains:c=>c==='app__explorer'},querySelector:()=>({isPicker:false})};assert.equal(api.windowPinCommand(os,dialog),'explorer')
  dialog.querySelector=()=>({isPicker:true});assert.equal(api.windowPinCommand(os,dialog),undefined)
  assert.equal(api.windowPinCommand(os,{title:'alpha'}),undefined)
  const detached={};os.apps.launched=new Map([['a',{command:'alpha',dialogEl:detached}]]);assert.equal(api.windowPinCommand(os,detached),'alpha')
})
test('pin menu action makes newly pinned application first and refreshes on unpin',async()=>{
  const {os,api,state,refreshes}=await fixture();await (await api.pinMenuItem('beta',os)).action();assert.equal(state.taskbar.quickLaunch,true);assert.deepEqual(Array.from(state.taskbarOrder),['beta','alpha']);assert.equal((await api.pinMenuItem('beta',os)).label,'Unpin from taskbar');await (await api.pinMenuItem('beta',os)).action();assert.equal((await api.matchingShortcuts(os,'beta')).length,0);assert.equal(refreshes.length,2)
})
