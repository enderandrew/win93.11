// Run with Node 22: node --experimental-vm-modules --test tests/features-phase3.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { JSON5 } from '../42/formats/data/JSON5.js'
import { validHome, validRelative, stateKey, listPoints, savePoint, capturePoint, previewPoint, queueRestore, cancelQueuedRestore, applyPendingRestore, readState, writeState, validateEntries, editShellConfig, readApprovedFile } from '../42/api/os/adminState.js'
import { loadTasks, saveTasks, tickTasks, advanceTasks, schedulable } from '../42/api/os/adminTasks.js'
const home = '/c/users/windows93'
const parse = JSON5.parse
const clone = x => JSON.parse(JSON.stringify(x))
const storageFixture = () => {
  const map = new Map()
  return { map, getItem: k => map.get(k) ?? null, setItem(k,v) { if (this.fail?.(k,v)) throw Error('Quota failure'); map.set(k,v) }, removeItem: k => map.delete(k) }
}
function fsFixture() {
  const paths = new Map([[`${home}/config/desktop.json5`,'{icons:{}}'],[`${home}/config/shell.json5`,'{nags:true,trails:false,recent:[]}'],[`${home}/config/themes.json5`,'{current:"/42/themes/windows9x.theme.css"}'],[`${home}/config/style.css`,'body{color:black}'],[`${home}/desktop/Home.desktop`,'[Desktop Entry]\nExec="$HOME/"'],[`${home}/documents/private.txt`,'Do not touch'],['/42/themes/windows9x.theme.css',''],['/c/users/HAL 9000/config/shell.json5','{nags:false}']])
  const dirs = new Set(['/c','/c/users',home,`${home}/config`,`${home}/desktop`,`${home}/documents`,'/c/users/HAL 9000','/c/users/HAL 9000/config','/42','/42/themes'])
  const links = new Set(), writes = []
  const index = { isDir:p=>dirs.has(p), isFile:p=>paths.has(p)||links.has(p), isLink:p=>links.has(p), has:p=>dirs.has(p)||paths.has(p)||links.has(p), readDir:p=>[...paths.keys(),...links].filter(k=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).map(k=>k.slice(p.length+1)), async flush(){} }
  const fs = { source(p) { if (!paths.has(p)) throw Error('Missing'); const bytes=new TextEncoder().encode(paths.get(p)); return new ReadableStream({ start(c){c.enqueue(bytes);c.close()} }) }, async writeText(p,v) { if (this.fail?.(p,v)) throw Error('Write failed'); paths.set(p,v); writes.push(p) }, async delete(p){paths.delete(p);writes.push(p)} }
  return { fs,index,paths,dirs,links,writes,home,parse,storage:storageFixture() }
}
const point = (entries, id='point-a') => ({version:1,home,id,name:'Before the incident',time:42,entries})
const shellPath='config/shell.json5', shortcut='desktop/Home.desktop'
async function queue(f,p) { const changes=await previewPoint({...f,point:p}); queueRestore(f.storage,home,p,changes); return changes }

test('restore path and home allowlist rejects traversal, encoded names and protected files',()=>{
  for (const p of ['../config/apps.json5','config/apps.json5','config/achievements.json5','desktop/../documents/private.desktop','desktop/a%2fb.desktop','desktop/$HOME.desktop','desktop/a.desktop/','desktop/a.url']) assert.equal(validRelative(p),false,p)
  assert.equal(validRelative('desktop/Hello World.desktop'),true); assert.equal(validHome('/c/users/HAL 9000'),true)
  for(const h of ['/c/users/..','/c/users/../guest','/c/users/a%2fb','/c/users/a/b','/c/users/'])assert.equal(validHome(h),false,h)
  assert.throws(()=>validateEntries([{path:'config/themes.json5',text:'{}'}]),/together/)
  assert.throws(()=>validateEntries([{path:shellPath,text:'é'.repeat(150000)}]),/byte limit/)
})
test('captures approved actual text, excludes documents and links, stores profile-scoped snapshots',async()=>{
  const f=fsFixture();f.links.add(`${home}/desktop/Linked.desktop`)
  const p=await capturePoint({...f,name:'Before',id:()=> 'test-id',now:()=>123});assert.equal(p.entries.length,5)
  assert.ok(!p.entries.some(e=>e.path.includes('private')||e.path.includes('Linked')))
  savePoint(f.storage,home,p);assert.equal(listPoints(f.storage,home)[0].name,'Before');assert.equal(listPoints(f.storage,'/c/users/HAL 9000').length,0)
  assert.throws(()=>savePoint(f.storage,'/c/users/HAL 9000',p),/foreign/)
  assert.throws(()=>savePoint(f.storage,home,p),/Duplicate/)
  for(let i=0;i<5;i++)savePoint(f.storage,home,{...p,id:'point-'+i})
  assert.throws(()=>savePoint(f.storage,home,{...p,id:'overflow'}),/Six/)
})
test('queued restore commits approved files, keeps unrelated and extra files; clears pending',async()=>{
  const f=fsFixture();const old=await capturePoint({...f,id:()=> 'old'});f.paths.set(`${home}/${shellPath}`,'{nags:false,trails:true}');f.paths.set(`${home}/desktop/Extra.desktop`,'[Desktop Entry]\nName=New')
  const changes=await queue(f,old);assert.equal(changes.length,1);const result=await applyPendingRestore(f)
  assert.equal(result.ok,true);assert.equal(f.paths.get(`${home}/${shellPath}`),'{nags:true,trails:false,recent:[]}');assert.equal(f.paths.get(`${home}/documents/private.txt`),'Do not touch');assert.ok(f.paths.has(`${home}/desktop/Extra.desktop`));assert.equal(readState(f.storage,home,'pending',null),null)
})
test('preview-to-boot stale change is not overwritten; queued restore can be cancelled',async()=>{
  const f=fsFixture();await queue(f,point([{path:shellPath,text:'{nags:false}'}]));f.paths.set(`${home}/${shellPath}`,'{nags:true,trails:true}')
  await assert.rejects(applyPendingRestore(f),/changed after preview/);assert.equal(f.writes.length,0);assert.equal(cancelQueuedRestore(f.storage,home),true)
})
test('mid-restore write failure rolls back changed files and removes only newly-created files',async()=>{
  const f=fsFixture(), created='desktop/New.desktop';const original=f.paths.get(`${home}/${shellPath}`)
  await queue(f,point([{path:shellPath,text:'{nags:false}'},{path:created,text:'[Desktop Entry]\nName=New'},{path:shortcut,text:'[Desktop Entry]\nName=Other'}]))
  f.fs.fail=(p,v)=>p.endsWith('Home.desktop')&&v.includes('Other')
  const result=await applyPendingRestore(f);assert.equal(result.ok,false);assert.equal(f.paths.get(`${home}/${shellPath}`),original);assert.ok(!f.paths.has(`${home}/${created}`));assert.equal(readState(f.storage,home,'pending',null),null)
})
test('failed rollback keeps journal; interrupted applying journal is rolled back on next boot',async()=>{
  const f=fsFixture(), original=f.paths.get(`${home}/${shellPath}`);const p=point([{path:shellPath,text:'{nags:false}'},{path:shortcut,text:'[Desktop Entry]\nName=Other'}]);await queue(f,p)
  f.fs.fail=(path,v)=>path.endsWith('Home.desktop')||v===original
  await assert.rejects(applyPendingRestore(f),/recovery journal retained/)
  assert.equal(readState(f.storage,home,'pending',null).status,'applying');assert.equal(f.paths.get(`${home}/${shellPath}`),'{nags:false}');assert.equal(cancelQueuedRestore(f.storage,home),false)
  f.fs.fail=null;const r=await applyPendingRestore(f);assert.equal(r.recovered,true);assert.equal(r.ok,false);assert.equal(f.paths.get(`${home}/${shellPath}`),original)
})
test('refuses symlinked parent/target, invalid layouts, and missing saved theme',async()=>{
  const f=fsFixture();f.links.add(`${home}/config`);await assert.rejects(readApprovedFile(f.fs,f.index,home,shellPath),/real directory/);f.links.clear();f.links.add(`${home}/${shellPath}`);await assert.rejects(previewPoint({...f,point:point([{path:shellPath,text:'{nags:false}'}])}),/regular file/);f.links.clear()
  await assert.rejects(previewPoint({...f,point:point([{path:'config/desktop.json5',text:'{icons:null}'}])}),/icon layout/)
  await assert.rejects(previewPoint({...f,point:point([{path:'config/themes.json5',text:'{current:"/42/themes/missing.theme.css"}'},{path:'config/style.css',text:'body{}'}])}),/no longer installed/)
})
test('quota failure before journal commit does not modify filesystem; committed journal retries post-commit sync',async()=>{
  const f=fsFixture();const p=point([{path:shellPath,text:'{nags:false}'}]);await queue(f,p);f.storage.fail=(_,v)=>v.includes('"status":"applying"');await assert.rejects(applyPendingRestore(f),/Quota/);assert.equal(f.writes.length,0)
  f.storage.fail=null;await assert.rejects(applyPendingRestore({...f,onCommit:async()=>{throw Error('style sync failed')}}),/style sync failed/);assert.equal(readState(f.storage,home,'pending',null).status,'committed');const count=f.writes.length;const r=await applyPendingRestore({...f,onCommit:async()=>{}});assert.equal(r.ok,true);assert.equal(f.writes.length,count)
})
test('RegretEdit validates booleans, keeps other values and comments using actual JSON5 patch',()=>{
  const source='{\n  // keep this comment\n  nags: true,\n  trails: false,\n  activated: false,\n  recent: ["a"],\n  other: 93,\n}'
  const value=editShellConfig(source,{nags:false,trails:true,activated:false,other:0},JSON5);assert.match(value,/keep this comment/);assert.deepEqual(clone(parse(value)),{nags:false,trails:true,activated:false,recent:['a'],other:93})
  assert.equal(editShellConfig(source,{nags:true,trails:false,activated:false},JSON5),source)
  assert.throws(()=>editShellConfig(source,{nags:'false',trails:true,activated:false},JSON5),/Expected boolean/)
  assert.throws(()=>editShellConfig('[]',{nags:false,trails:true,activated:false},JSON5),/Invalid shell/)
  const created=editShellConfig(null,{nags:false,trails:true,activated:false},JSON5);assert.equal(parse(created).trails,true)
})
const task=(id,command='eventvwr',interval=0,next=100000)=>({id,command,interval,next,enabled:true,status:'Waiting'})
const manifest=command=>({command,module:'./app.js'})
test('scheduler only accepts registered app identifiers; missed occurrences are never replayed',()=>{
  assert.equal(schedulable(manifest('eventvwr')),true);for(const id of ['js','format c:','hydra','a;reboot','taskschd93'])assert.equal(schedulable(manifest(id)),false,id)
  assert.equal(schedulable({...manifest('audio'),hasAudioInput:true}),false)
  const tasks=[task('once'),task('repeat','eventvwr',60000)]
  const missed=advanceTasks(tasks,280000,{skip:true});assert.equal(missed.due.length,0);assert.equal(missed.tasks[0].enabled,false);assert.equal(missed.tasks[1].next,340000)
  assert.equal(advanceTasks(tasks,101000).due.length,2);assert.equal(advanceTasks(tasks,200000).due.length,0)
})
test('scheduler persists claims before launch, avoids duplicate execution, reports launch failure',async()=>{
  const storage=storageFixture(),now=101000;saveTasks(storage,home,[task('a'),task('b','devmangler')]);const launched=[],reports=[]
  const args={storage,home,now,getManifest:manifest,launch:async id=>{assert.equal(loadTasks(storage,home).every(t=>!t.enabled),true);launched.push(id);if(id==='devmangler')throw Error('driver unavailable')},report:(t,ok,status)=>reports.push([t.id,ok,status])}
  assert.equal(await tickTasks(args),2);assert.equal(await tickTasks(args),0);assert.deepEqual(launched,['eventvwr','devmangler']);assert.equal(reports[1][1],false);assert.match(loadTasks(storage,home)[1].status,/driver unavailable/)
  assert.equal(loadTasks(storage,'/c/users/HAL 9000').length,0)
})
test('scheduler quota error does not launch, missing manifest and hidden state do not run tasks',async()=>{
  const storage=storageFixture();saveTasks(storage,home,[task('a')]);let launches=0
  const args={storage,home,now:100001,getManifest:manifest,launch:async()=>{launches++}}
  storage.fail=()=>true;await assert.rejects(tickTasks(args),/Quota/);assert.equal(launches,0);storage.fail=null
  await tickTasks({...args,canLaunch:()=>false});assert.equal(launches,0);assert.match(loadTasks(storage,home)[0].status,/skipped/)
  saveTasks(storage,home,[task('b')]);await tickTasks({...args,getManifest:()=>undefined});assert.equal(launches,0);assert.match(loadTasks(storage,home)[0].status,/unavailable/)
})
test('removed task is not resurrected after asynchronous app launch',async()=>{
  const storage=storageFixture();saveTasks(storage,home,[task('a')]);await tickTasks({storage,home,now:100001,getManifest:manifest,launch:async()=>saveTasks(storage,home,[])});assert.equal(loadTasks(storage,home).length,0)
})
test('all native app manifests, assistant links, notification actions and achievements are wired',async()=>{
  const commands={ControlPanel93:'controlpanel93',SystemRestore93:'restore93',RegistryEditor93:'regedit93',ScheduledTasks93:'taskschd93',UserAccounts93:'useraccounts93',CrashReporting93:'crashreport93',ProblemSteps93:'psr93'}
  const [tips,assistant,notifications,catalog,bios,biosOriginal,desktop,os]=await Promise.all(['42/ui/desktop/shell/assistantLines.js','42/ui/desktop/shell/assistant.js','42/api/os/notifications.js','42/api/os/achievements/catalog.js','bios/bios.js','bios/bios__original.js','desktop.js','42/api/os.js'].map(p=>readFile(new URL('../'+p,import.meta.url),'utf8')))
  for(const [folder,command] of Object.entries(commands)){
    const base=new URL(`../c/programs/system/${folder}/`,import.meta.url), m=parse(await readFile(new URL('app.manifest.json5',base),'utf8'));assert.equal(m.command,command);assert.match(await readFile(new URL(m.module,base),'utf8'),/renderApp/);for(const size of [16,32]){const png=await readFile(new URL(`icon-${size}.png`,base));assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size)}
    for(const source of [tips,assistant,notifications])assert.ok(source.includes(`"${command}"`),command)
  }
  for(const id of ['restorepoint','restored','registryedit','taskschedule','taskrun','profilecreated','hal','safemode','crashrecovered','stepsrecorded'])assert.ok(catalog.includes(`system.${id}`),id)
  assert.equal(bios,biosOriginal);assert.ok(bios.indexOf('restoreAtBoot({')<bios.indexOf('await import("../desktop.js")'));assert.match(bios,/PRESS S FOR SAFE MODE/);assert.match(desktop,/if \(!safeMode\) os.apps.initTrays\(\)/);assert.match(desktop,/if \(exec && !safeMode\)/);assert.match(os,/restoreResult: os.bios\?\.restoreResult/)
})
