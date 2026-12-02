import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile,access} from 'node:fs/promises'
import vm from 'node:vm'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const repo=fileURLToPath(new URL('../',import.meta.url)), folder='c/programs/network/CrimeWire/'
const source=p=>readFile(path.join(repo,p),'utf8')
const load=async p=>import('data:text/javascript;base64,'+Buffer.from(await source(p)).toString('base64'))
const {FILES,CATEGORIES,EVIDENCE,MESSAGES,searchFiles}=await load(folder+'catalog.js')
const {createSession}=await load(folder+'session.js')
test('CrimeWire catalog is large, unique, local data only, and searchable by category and terms',()=>{
  assert.ok(FILES.length>=250);assert.equal(new Set(FILES.map(f=>f.name)).size,FILES.length)
  assert.equal(EVIDENCE.length,8);assert.ok(EVIDENCE.every(f=>f.clue&&f.category==='Recovered evidence'))
  assert.ok(FILES.every(f=>!f.url&&f.size>0&&CATEGORIES.includes(f.category)))
  assert.ok(searchFiles('jurassic','Trailers').every(f=>f.name.toLowerCase().includes('jurassic')))
  assert.ok(searchFiles('Doom','Games').length>=3);assert.ok(searchFiles('Gibson access','Recovered evidence').length===1)
  assert.equal(searchFiles('this cannot exist').length,0);assert.equal(searchFiles('', 'All files',1000).length,100)
  assert.ok(MESSAGES.some(x=>x.includes('Gibson')))
})
function fakeClock(){let next=0;const tasks=new Map();return {tasks,schedule:(fn,ms)=>{tasks.set(++next,{fn,ms});return next},cancel:id=>tasks.delete(id),async run(){const item=[...tasks].find(([,v])=>v.ms>=50000);assert.ok(item);const [id,{fn}]=item;tasks.delete(id);await fn()}}}
test('infection scheduler is singleton, minute-scale, suspendable, and never catches up after pause',async()=>{
  const c=fakeClock();let blocked=false,clears=0,events=[];const s=createSession({...c,random:()=>.5,blocked:()=>blocked,clearVisuals:()=>clears++,tick:arg=>events.push(arg.count)})
  assert.equal(s.start(),true);assert.equal(s.start(),false);assert.equal(c.tasks.size,1);assert.equal([...c.tasks.values()][0].ms,60000)
  await c.run();assert.deepEqual(events,[1]);assert.equal(c.tasks.size,1)
  blocked=true;s.sync();assert.equal(c.tasks.size,0);assert.equal(s.active,true)
  blocked=false;s.sync();assert.equal(c.tasks.size,1);await c.run();assert.deepEqual(events,[1,2])
  s.stop();assert.equal(c.tasks.size,0);assert.equal(s.active,false);assert.ok(clears>=3);s.start();assert.equal(s.count,0);s.stop()
})
test('late async pulse invalidated on disinfection, speech option passed to pulse',async()=>{
  const c=fakeClock();let resolve,check,received;const s=createSession({...c,tick:async arg=>{check=arg.valid;received=arg.speech;await new Promise(r=>resolve=r)}})
  s.setSpeech(false);s.start();const work=c.run();assert.equal(received,false);assert.equal(check(),true);s.stop();assert.equal(check(),false);resolve();await work;assert.equal(c.tasks.size,0)
})
function classes(initial=[]){const set=new Set(initial);return {add:(...a)=>a.forEach(v=>set.add(v)),remove:(...a)=>a.forEach(v=>set.delete(v)),contains:v=>set.has(v),toggle:(v,on)=>{if(on??!set.has(v)){set.add(v);return true}set.delete(v);return false},[Symbol.iterator]:()=>set.values()}}
async function runtime({safeMode=false,contrast=false,localVoice=true,appearance=false}={}){
  const clock=fakeClock(),doc=new EventTarget(),win=new EventTarget(),motion=new EventTarget(),links=[],records=[],speech=[],unlocks=[],notices=[]
  const root={classList:classes(['themed','theme--windows9x',...(contrast?['w93-high-contrast']:[])])}
  const dialog={classList:classes(),dataset:{vdesk:'1'},app:{command:'breakout'},title:'Breakout',getClientRects:()=>[{}],isConnected:true,dockable:true}
  const already={...dialog,classList:classes(['fx-sepia']),app:{command:'terminal'}}
  doc.documentElement=root;doc.hidden=false;doc.querySelector=()=>null;doc.querySelectorAll=()=>[dialog,already]
  doc.createElement=()=>({dataset:{},remove(){const i=links.indexOf(this);if(i>=0)links.splice(i,1)}})
  doc.head={append(el){links.push(el);queueMicrotask(()=>el.onload?.())}}
  class Utterance{constructor(text){this.text=text}}
  win.SpeechSynthesisUtterance=Utterance;win.speechSynthesis={speaking:false,pending:false,paused:false,getVoices:()=>[{localService:localVoice,lang:'en-US'}],speak:u=>speech.push(u)}
  const os={safeMode,apps:{launched:new Map(appearance?[['1',{command:'appearance'}]]:[])},fileIndex:{has:()=>true},diagnostics:{record:e=>records.push(e)},notify:e=>notices.push(e),achievements:{unlock:id=>unlocks.push(id)}}
  const mocks={'42/api/os.js':{os},'42/api/os/notifications.js':{notifications:{shouldPresent:()=>true}},'42/ui/desktop/shell/juice.js':{effectsQuality:()=>contrast?'off':'medium'},'42/ui/desktop/shell/displayEffects.js':{displayAllowed:()=>true},'42/ui/desktop/shell/desktops.js':{desktops:{current:1}},'42/ui/desktop/shell/windowPolicy.js':{visibleWindowList:a=>a},'42/lib/audio/mixer.js':{mixer:{mainTrack:{muted:false}}}}
  const context=vm.createContext({document:doc,window:win,SpeechSynthesisUtterance:Utterance,Event,AbortController,console,matchMedia:()=>motion,setTimeout:clock.schedule,clearTimeout:clock.cancel,queueMicrotask})
  const modules=new Map();async function module(key){if(!modules.has(key))modules.set(key,(async()=>{if(mocks[key]){const ex=mocks[key];return new vm.SyntheticModule(Object.keys(ex),function(){for(const [k,v] of Object.entries(ex))this.setExport(k,v)},{context,identifier:key})}return new vm.SourceTextModule(await source(key),{context,identifier:key})})());return modules.get(key)}
  const mod=await module(folder+'infection.js');await mod.link((spec,ref)=>module(spec.startsWith('/')?spec.slice(1):path.posix.normalize(path.posix.join(path.posix.dirname(ref.identifier),spec))));await mod.evaluate()
  return {api:mod.namespace.infection,clock,root,dialog,already,links,records,speech,unlocks,notices,doc,win,os}
}
test('actual infection module applies only owned theme and FX, preserves existing filters, and restores on reboot',async()=>{
  const f=await runtime();assert.equal(f.api.start(),true);assert.equal(f.api.start(),false);assert.equal(f.root.classList.contains('w93-crimewire-infected'),true)
  await f.clock.run();assert.ok(f.api.lastTheme);assert.ok(f.api.lastFX);assert.equal(f.root.classList.contains('theme--windows9x'),false);assert.equal(f.root.classList.contains('w93-crimewire-theme'),true)
  assert.ok([...f.dialog.classList].some(x=>x.startsWith('fx-')));assert.equal(f.already.classList.contains('fx-sepia'),true);assert.equal(f.links.length,2);assert.equal(f.speech.length,1);assert.equal(f.notices[0].simulated,true)
  f.win.dispatchEvent(new Event('ui:theme.will-change'));assert.equal(f.root.classList.contains('theme--windows9x'),true);assert.equal(f.root.classList.contains('w93-crimewire-theme'),false)
  f.win.dispatchEvent(new Event('ui:fx.will-change'));assert.equal([...f.dialog.classList].length,0);assert.equal(f.already.classList.contains('fx-sepia'),true)
  await f.clock.run();f.win.dispatchEvent(new Event('ui:desktop.reboot'));assert.equal(f.api.active,false);assert.equal(f.links.length,0);assert.equal(f.clock.tasks.size,0);assert.deepEqual([...f.root.classList].sort(),['theme--windows9x','themed']);assert.deepEqual([...f.already.classList],['fx-sepia'])
})
test('actual infection suspends when hidden or locked, suppresses visual effects in high contrast, and never uses remote voices',async()=>{
  const f=await runtime({contrast:true,localVoice:false});f.api.start();await f.clock.run();assert.equal(f.links.length,0);assert.equal(f.speech.length,0);assert.equal(f.notices.length,1)
  f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(f.clock.tasks.size,0);assert.equal(f.api.paused,true)
  f.doc.hidden=false;f.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(f.clock.tasks.size,1);f.win.dispatchEvent(new Event('ui:screensaver.start'));assert.equal(f.clock.tasks.size,0);f.win.dispatchEvent(new Event('ui:screensaver.stop'));assert.equal(f.clock.tasks.size,1);f.api.stop()
  const safe=await runtime({safeMode:true});assert.equal(safe.api.start(),false);assert.equal(safe.clock.tasks.size,0)
  const a=await runtime({appearance:true});a.api.start();await a.clock.run();assert.equal(a.api.lastTheme,'');assert.ok(a.api.lastFX);a.api.stop()
})
test('CrimeWire cannot be restored or scheduled automatically, and Doctor Marburg has a separate verdict',async()=>{
  const p=await load('42/ui/desktop/shell/sessionPolicy.js');assert.equal(p.eligibleApp({command:'crimewire',module:'CrimeWire.js'}),false)
  const taskSource=await source('42/api/os/adminTasks.js');assert.match(taskSource,/BLOCKED = new Set\(\[[^\]]*"crimewire"/)
  const d=await load('c/programs/system/DoctorMarburgAntivirus/lib/data.js');const cert=d.KNOWN_VIRUSES.find(v=>v.id==='crimewire');assert.ok(cert.match.test('CrimeWire'));assert.match(cert.reason,/Probably safe, who knows\?/);assert.equal(d.KNOWN_VIRUSES.filter(v=>v.id!=='crimewire').length,6)
  assert.match(await source('c/programs/system/DoctorMarburgAntivirus/Doctor.js'),/w93-crimewire-infected/)
})
test('native app assets and integration commands exist',async()=>{
  const manifest=await source(folder+'app.manifest.json5');assert.match(manifest,/command: "crimewire"/);assert.match(manifest,/"Malware"/);assert.match(await source(folder+'CrimeWire.js'),/export function renderApp/)
  for(const s of [16,32,64]){const b=await readFile(path.join(repo,folder+`icon-${s}.png`));assert.equal(b.readUInt32BE(16),s);assert.equal(b.readUInt32BE(20),s)}
  for(const p of ['42/themes/bob.theme.css','42/themes/neumorphism.theme.css','42/themes/routine.theme.css','42/themes/tribute/amiga.theme.css','42/themes/tribute/gnome2.theme.css','42/themes/tribute/kde3.theme.css','42/themes/tribute/windowsXP.theme.css','c/programs/misc/FX/fx.css'])await access(path.join(repo,p))
  assert.match(await source('42/ui/desktop/shell/assistantLines.js'),/crimewire:/);assert.match(await source('42/api/os/notifications.js'),/"crimewire"/)
})
