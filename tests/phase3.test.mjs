// node --experimental-vm-modules --test tests/phase3.test.mjs
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const delay = ms => new Promise(r => setTimeout(r, ms))
function deferred() { let resolve; const promise = new Promise(r => resolve = r); return { promise, resolve } }
function harness(mocks = {}, globals = {}) {
  const context = vm.createContext({ console, URL, URLSearchParams, Blob, File, ReadableStream, WritableStream,
    TextEncoder, TextDecoder, Event, EventTarget, setTimeout, clearTimeout, queueMicrotask, ...globals })
  const modules = new Map()
  async function load(key) {
    if (modules.has(key)) return modules.get(key)
    const pending = (async () => {
      if (Object.hasOwn(mocks, key)) {
        const exports = mocks[key]
        return new vm.SyntheticModule(Object.keys(exports), function () {
          for (const [name, value] of Object.entries(exports)) this.setExport(name, value)
        }, { context, identifier: key })
      }
      return new vm.SourceTextModule(await readFile(path.join(root, key), 'utf8'), {
        context, identifier: key,
        importModuleDynamically: async (specifier, ref) => {
          const module = await load(path.posix.normalize(path.posix.join(path.posix.dirname(ref.identifier), specifier)))
          await evaluate(module); return module
        },
      })
    })()
    modules.set(key, pending)
    return pending
  }
  const evaluate = async mod => {
    if (mod.status === 'unlinked') await mod.link((specifier, ref) => load(path.posix.normalize(path.posix.join(path.posix.dirname(ref.identifier), specifier))))
    if (mod.status === 'linked') await mod.evaluate()
  }
  return { context, async get(key) { const mod = await load(key); await evaluate(mod); return mod.namespace } }
}
const plain = x => JSON.parse(JSON.stringify(x))

// Exercise the public FileSystem API rather than just testing the worker pool.
function filesystemFixture() {
  const files = new Map([['/c/src', {}], ...Array.from({length: 12}, (_,i) => [`/c/src/f${i}`, ['inode']]), ['/c/src/empty', {}]])
  let active = 0, peak = 0, started = 0, fail = false, batch = 0
  const index = { get: p => files.get(p), async withWriteBatch(fn) { batch++; return fn() } }
  const driver = {
    async isDir(p) { const x = files.get(p); return x && !Array.isArray(x) },
    async readDir(p) { return [...files.keys()].filter(x => x.startsWith(p+'/')).map(x => x.slice(p.length+1)+(Array.isArray(files.get(x))?'':'/')) },
    async writeDir(p) { files.set(p,{}) },
    async deleteDir(p) { for (const x of files.keys()) if (x === p || x.startsWith(p+'/')) files.delete(x) },
    async delete(p) { files.delete(p) },
    async source(p) { return new Blob([p]).stream() },
    async sink(p) {
      active++; started++; peak = Math.max(peak, active)
      return new WritableStream({
        async write() { await delay(5); if (fail && p.endsWith('/f0')) { active--; throw Error('simulated copy error') } },
        async close() { files.set(p,['new']); active-- }, abort() { active-- },
      })
    },
  }
  const h = harness({
    '42/api/fs/getDriverLazy.js': { getDriverLazy: async () => driver },
    '42/api/fs/normalizeFilename.js': { normalizeFilename: p => p.replace(/\/$/,'') || '/' },
    '42/formats/data/CBOR.js': { CBOR: {} }, '42/formats/data/JSON5.js': { JSON5: {} },
  })
  return { files, index, driver, get stats() { return { active, peak, started, batch } }, set fail(v) { fail=v },
    async fs() { const { FileSystem } = await h.get('42/api/fs.js'); const fs = new FileSystem(); fs.fileIndex=index; return fs } }
}
test('directory copy limits transfers to four, batches metadata and preserves empty directories', async () => {
  const f=filesystemFixture(), fs=await f.fs()
  await fs.copy('/c/src','/c/dst')
  assert.equal(f.stats.peak,4); assert.equal(f.stats.started,12); assert.equal(f.stats.batch,1)
  assert.equal(f.stats.active,0); assert.ok(f.files.has('/c/dst/empty')); assert.ok(f.files.has('/c/src/f0'))
  assert.equal([...f.files.keys()].filter(x=>x.startsWith('/c/dst/f')).length,12)
  await assert.rejects(fs.copy('/c/src','/c/src/nested'), /overlapping/)
  await fs.copy('/c/src','/c/src'); assert.equal(f.stats.started,12)
})
test('failed bulk copy stops scheduling and waits for active transfers', async () => {
  const f=filesystemFixture(), fs=await f.fs(); f.fail=true
  await assert.rejects(fs.copy('/c/src','/c/dst'), /simulated copy error/)
  assert.ok(f.stats.started<12); assert.equal(f.stats.active,0)
  assert.equal([...f.files.keys()].filter(x=>x.startsWith('/c/src/f')).length,12)
})
test('move preserves empty directories and deletes source only after successful transfers', async () => {
  const f=filesystemFixture(), fs=await f.fs()
  await fs.move('/c/src','/c/dst')
  assert.equal(f.stats.active,0); assert.ok(f.files.has('/c/dst/empty')); assert.ok(!f.files.has('/c/src'))
})
test('source cancellation forwards to an in-flight readable and releases its lock', async () => {
  const f=filesystemFixture(), fs=await f.fs(); const pulling=deferred(); let reason
  const stream=new ReadableStream({ pull(){ pulling.resolve(); return new Promise(()=>{}) }, cancel(r){reason=r} }, { highWaterMark: 0 })
  f.driver.source=async()=>stream
  const reader=fs.source('/c/src/f0').getReader(); const read=reader.read(); await pulling.promise
  await reader.cancel('stop'); assert.equal(reason,'stop'); assert.equal(stream.locked,false); assert.equal((await read).done,true)
})
test('source cancellation during driver opening still closes the resulting stream', async () => {
  const f=filesystemFixture(), fs=await f.fs(); const opened=deferred(), release=deferred(); let cancelled=false
  const stream=new ReadableStream({cancel(){cancelled=true}})
  f.driver.source=async()=>{opened.resolve(); await release.promise; return stream}
  const reader=fs.source('/c/src/f0').getReader(); const read=reader.read(); await opened.promise
  const cancel=reader.cancel(); release.resolve(); await cancel; await read
  assert.equal(cancelled,true); assert.equal(stream.locked,false)
})
test('lazy driver initialization is shared across callers and retried after failure', async () => {
  let calls=0, fail=true
  const { getDriverLazy }=await harness({
    '42/api/fs/FileIndex.js':{FS_DRIVER_MASKS:{19:'indexeddb'}},
    '42/api/fs/driver/indexeddbDriver.js':{driver:async()=>{calls++; await delay(1); if(fail)throw Error('init'); return {id:calls}}},
  }).get('42/api/fs/getDriverLazy.js')
  const results=await Promise.allSettled([getDriverLazy('indexeddb'),getDriverLazy(19),getDriverLazy('INDEXEDDB')]);
  assert.deepEqual(results.map(x=>x.status),['rejected','rejected','rejected']); assert.equal(calls,1)
  fail=false; const [a,b]=await Promise.all([getDriverLazy(19),getDriverLazy('indexeddb')]); assert.equal(a,b); assert.equal(calls,2)
})

test('scoped icon discovery matches legacy glob order and shares a directory scan', async () => {
  const tree={c:{programs:{app:{'icon.png':0,'icon-32.png':0,'icon-16.svg':0,icons:{'32x32':{'icon.png':0},'160x160':{'icon.png':0},'other.jpg':0},assets:{deep:{'icon-16.svg':0}}}}},trash:{'old.png':0}}
  const dir='/c/programs/app/'; let calls=0
  function get(p){return p.split('/').filter(Boolean).reduce((o,k)=>o?.[k],tree)}
  const index={isDir:p=>get(p)!==undefined && get(p)!==0, readDir(p,opt){calls++;const out=[]; const walk=(v,base)=>{for(const [k,x] of Object.entries(v)){const full=base+k;if(x===0)out.push(full);else{out.push(full+'/');if(opt.recursive)walk(x,full+'/')}}};walk(get(p),p.replace(/\/$/,'')+'/');return out}}
  const h=harness({'42/api/fileIndex.js':{fileIndex:index},'42/api/os/managers/mimetypesManager.js':{mimetypesManager:{}},'42/ui/layout/dialog.js':{extractDialogOptions:()=>({})}})
  const {getIcons}=await h.get('42/api/os/managers/appsManager/normalizeManifest.js'); const {glob}=await h.get('42/lib/syntax/glob.js');const {sortPath}=await h.get('42/lib/syntax/path/sortPath.js')
  const legacy=sortPath(glob.locate(tree,[`${dir}icons/**/*.{jpg,gif,svg,png}`,`${dir}icons/*.{jpg,gif,svg,png}`,`${dir}icon*.{jpg,gif,svg,png}`,'!/trash/**']))
  const cache=new Map(); const manifest={dirPath:dir,dirURL:'https://test.invalid'+dir,icon:'custom.svg'}
  const icons=getIcons(manifest,cache)
  assert.deepEqual(plain(cache.get(dir)),plain(legacy)); assert.equal(calls,2)
  assert.equal(icons.at(-1).src,dir+'custom.svg'); assert.ok(icons.some(i=>i.sizes==='160x160'))
  getIcons({...manifest,icon:'other.svg'},cache); assert.equal(calls,2)
})
test('bulk registration index returns only matching aliases and handles renamed commands',async()=>{
  const {registrationIndex,sameRegistration}=await harness().get('42/api/os/managers/appsManager/registrationIndex.js')
  const current={old:{command:'old',name:'Game',manifestPath:'/game'},alias:{command:'new',name:'Other',manifestPath:'/other'},third:{command:'third',name:'Not game',manifestPath:'/game'}}
  const index=registrationIndex(current), incoming={command:'new',name:'GAME',manifestPath:'/game'}
  assert.deepEqual([...index.candidates(incoming)].sort(),['alias','old'])
  assert.equal(sameRegistration(current.old,incoming),true);assert.equal(sameRegistration(current.third,incoming),false)
  index.add('new',incoming); assert.ok(index.candidates(incoming).has('new'))
})

// DOM observers and frame loads are simulated with event targets; the real
// implementation drives the discovery logic, including nested navigation.
class Doc extends EventTarget { constructor(){super();this.defaultView=new EventTarget();this.frames=[];this.hidden=false} querySelectorAll(){return this.frames} }
const frame=doc=>({localName:'iframe',nodeType:1,isConnected:true,contentDocument:doc})
function event(type,target,props={}){const e=new Event(type); if(target)Object.defineProperty(e,'target',{value:target}); Object.assign(e,props);return e}
test('iframe watcher discovers inserted and nested frames, handles navigation and avoids hidden polling',async()=>{
  const rootDoc=new Doc(), observers=new Map(), intervals=[]
  class Observer{constructor(fn){this.fn=fn}observe(doc){observers.set(doc,this)}disconnect(){this.disconnected=true}}
  const {watchFrameDocuments}=await harness({}, {document:rootDoc,MutationObserver:Observer,setInterval:(fn,ms)=>intervals.push({fn,ms})}).get('42/ui/desktop/shell/frames.js')
  const seen=[]; watchFrameDocuments((w,d)=>seen.push(d)); assert.equal(intervals[0].ms,30000)
  const outer=new Doc(),inner=new Doc(),f=frame(outer); outer.frames.push(frame(inner));rootDoc.frames.push(f)
  observers.get(rootDoc).fn([{addedNodes:[f]}]);assert.deepEqual(seen,[outer,inner])
  observers.get(rootDoc).fn([{addedNodes:[f]}]);assert.equal(seen.length,2)
  const navigated=new Doc();outer.defaultView.dispatchEvent(event('pagehide',null,{persisted:false}));assert.equal(observers.get(outer).disconnected,true)
  f.contentDocument=navigated;rootDoc.dispatchEvent(event('load',f));assert.equal(seen.at(-1),navigated)
  const second=[];watchFrameDocuments((w,d)=>second.push(d));assert.deepEqual(second,[navigated]);assert.equal(intervals.length,1)
  const missed=new Doc();rootDoc.frames.push(frame(missed));rootDoc.hidden=true;intervals[0].fn();assert.ok(!seen.includes(missed))
  rootDoc.hidden=false;rootDoc.dispatchEvent(new Event('visibilitychange'));assert.ok(seen.includes(missed))
})

function snapshotFixture(){
  let now=0, captures=0;const sizes=[]
  const document=new EventTarget();document.documentElement={className:'theme',getAttribute:()=>''};document.body={className:''};document.styleSheets=[]
  document.createElement=()=>({localName:'canvas',width:0,height:0,getContext(){return{drawImage:(src,x,y,w,h)=>sizes.push([w,h])}},toDataURL(){captures++;return 'data:image/png;base64,abc'}})
  class Serializer{serializeToString(n){return n.html}}
  const h=harness({}, {document,XMLSerializer:Serializer,performance:{now:()=>now}})
  function dialog(imgs=[],canvases=[],iframes=[]){const d=new EventTarget();Object.assign(d,{isConnected:true,offsetWidth:1920,offsetHeight:1080,localName:'ui-dialog',classList:{contains:()=>false},attributes:[],getAttribute:()=>'',querySelectorAll:s=>({img:imgs,canvas:canvases,iframe:iframes})[s],childNodes:[...imgs.map(()=>({html:'<img/>'})),...canvases.map(()=>({html:'<canvas/>'})),...iframes.map(()=>({html:'<iframe/>'}))]});return d}
  return {h,dialog,sizes,get captures(){return captures},advance:ms=>now+=ms}
}
test('shared thumbnails scale game canvases and reuse short-lived captures including minimized windows',async()=>{
  const f=snapshotFixture(),{snapshot}=await f.h.get('42/ui/desktop/shell/snapshot.js')
  const canvas={localName:'canvas',width:3840,height:2160,getBoundingClientRect:()=>({width:1920,height:1080}),toDataURL(){throw Error('full-size encode')}}
  const d=f.dialog([], [canvas]);const first=snapshot(d,'icon');assert.deepEqual(f.sizes,[[360,203]]);assert.match(decodeURIComponent(first),/width="360" height="203" viewBox="0 0 1920 1080"/)
  assert.equal(snapshot(d,'icon'),first);assert.equal(f.captures,1)
  f.advance(800);snapshot(d,'icon');assert.equal(f.captures,2)
  d.minimized=true;f.advance(1000);assert.ok(snapshot(d,'icon'));assert.equal(f.captures,2)
  d.dispatchEvent(new Event('ui:dialog.destroy'));assert.equal(snapshot(d,'icon'),undefined)
})
test('thumbnail retries an image that was not loaded and bounds cached window entries',async()=>{
  const f=snapshotFixture(),{snapshot}=await f.h.get('42/ui/desktop/shell/snapshot.js');const img={src:'https://test.invalid/a.png',complete:false,naturalWidth:2000,naturalHeight:1000,className:'',getAttribute:()=>'',width:100,height:50}
  const first=f.dialog([img]);snapshot(first,'icon');assert.equal(f.captures,0)
  img.complete=true;f.advance(800);snapshot(first,'icon');assert.equal(f.captures,1);assert.deepEqual(f.sizes,[[360,180]])
  for(let i=0;i<24;i++)snapshot(f.dialog(),'icon')
  first.minimized=true;assert.equal(snapshot(first,'icon'),undefined)
})

// Execute the classic core script in several mock Window realms.
const coreCode=await readFile(path.join(root,'42/core.js'),'utf8')
class MockContext extends EventTarget {
  static nextState='suspended'
  constructor(){super();this.state=MockContext.nextState;this.destination={};this.calls=0;this.closes=0;this.audioWorklet={addModule:(...args)=>{this.moduleArgs=args;return Promise.resolve()}}}
  async resume(){this.calls++;if(this.fail){this.fail=false;throw Error('blocked')}this.state='running';this.dispatchEvent(new Event('statechange'))}
  async close(){this.closes++;this.state='closed';this.dispatchEvent(new Event('statechange'))}
}
function audioRealm(parent){
  const win=new EventTarget();const counts=new Map();const add=win.addEventListener.bind(win),remove=win.removeEventListener.bind(win)
  win.addEventListener=(type,fn,opt)=>{if(!counts.has(type))counts.set(type,new Set());counts.get(type).add(fn);add(type,fn,opt)}
  win.removeEventListener=(type,fn,opt)=>{counts.get(type)?.delete(fn);remove(type,fn,opt)}
  Object.assign(win,{name:'',top:parent??win,parent:parent??win,frameElement:parent?{closest:()=>({app:{id:'test'}})}:null,AudioContext:MockContext,AudioParam:class{},AudioNode:class{},AudioBuffer:class{},GainNode:class{constructor(context){this.context=context}connect(){}},MediaElementAudioSourceNode:class{}})
  const doc={currentScript:{dataset:{options:JSON.stringify({skipCommon:true,autoResume:false,mediaElementInMixer:false,midiLearn:false,recordable:false,audioModulationTargets:false})}},documentElement:{classList:{add(){},toggle(){}}},body:{},querySelectorAll:()=>[]}
  win.document=doc
  const context=vm.createContext({window:win,top:win.top,document:doc,origin:'https://test.invalid',location:{href:'https://test.invalid/c/app/index.html'},URL,console,Event,EventTarget})
  vm.runInContext(coreCode,context)
  return {win,counts}
}
test('audio unlock uses one desktop handler, prunes running/closed contexts and releases child frame listeners',async()=>{
  MockContext.nextState='suspended';const desktop=audioRealm(), child=audioRealm(desktop.win), other=audioRealm(desktop.win)
  const mixer=desktop.win.sys42.mixer;assert.equal(desktop.counts.get('click').size,1)
  const a=new child.win.AudioContext(),b=new other.win.AudioContext();assert.equal(mixer.contexts.length,2)
  child.win.dispatchEvent(new Event('click'));await delay(0);assert.equal(a.state,'running');assert.equal(b.state,'running');assert.equal(mixer.contexts.length,0)
  const c=new child.win.AudioContext();assert.equal(mixer.contexts.length,1)
  child.win.dispatchEvent(event('pagehide',null,{persisted:false}));await delay(0)
  assert.equal(child.counts.get('click').size,0);assert.equal(c.state,'closed');assert.equal(a.state,'closed');assert.equal(mixer.contexts.length,0);assert.equal(mixer.outputs.length,1)
  assert.equal(desktop.counts.get('click').size,1)
  MockContext.nextState='running';new other.win.AudioContext();assert.equal(mixer.contexts.length,0)
})
test('audio resume retries rejection, and worklet URL wrapping preserves options',async()=>{
  MockContext.nextState='suspended';const desktop=audioRealm(),child=audioRealm(desktop.win);const a=new child.win.AudioContext();a.fail=true
  const mixer=desktop.win.sys42.mixer;desktop.win.dispatchEvent(new Event('click'));await delay(0);assert.equal(mixer.contexts.length,1)
  desktop.win.dispatchEvent(new Event('click'));await delay(0);assert.equal(a.state,'running');assert.equal(mixer.contexts.length,0)
  await a.audioWorklet.addModule('processor.js',{credentials:'omit'});assert.deepEqual(a.moduleArgs,['https://test.invalid/c/app/processor.js',{credentials:'omit'}])
  await a.close();assert.equal(mixer.outputs.length,0)
})

test('four-transfer limit also applies across simultaneous top-level copies', async () => {
  const f=filesystemFixture(), fs=await f.fs()
  await Promise.all(Array.from({length:12},(_,i)=>fs.copy(`/c/src/f${i}`,`/c/dst/f${i}`)))
  assert.equal(f.stats.peak,4); assert.equal(f.stats.started,12); assert.equal(f.stats.active,0)
})

test('application release reconciliation skips identical shortcuts and icon links and saves associations once', async () => {
  const manifest = { name:'Game', command:'game', manifestPath:'/c/game/app.manifest.json5', dirPath:'/c/game/', dirURL:'https://test.invalid/c/game/', decode:{types:[{accept:{'image/png':['.png']},icons:[{sizes:'32x32',src:'icons/32x32/icon.png'}]}]} }
  const shortcut='/c/game/game.desktop', iconDest='/42/assets/icons/32x32/icon.png', iconSrc='/c/game/icons/32x32/icon.png'
  const files=new Map([[shortcut,'[Desktop Entry]\nName="Game"\nExec="game"'],[iconDest,iconSrc]])
  const records=new Map([['release',{ownedFolders:[]}],['apps:config/apps.json5',{paths:['/c/game/app.manifest.json5']}]])
  let writes=0,links=0,typesSaves=0,appsSaves=0,assocCalls=0
  const index={store:records,has:p=>files.has(p),get:p=>files.get(p),isFile:p=>files.has(p),isDir:()=>false,readDir:()=>[]}
  const fs={async readText(p){return files.get(p)},async writeText(p,t){writes++;files.set(p,t)},async link(src,dest){links++;files.set(dest,src)}}
  const mime={ready:Promise.resolve(),value:{image:{png:{apps:['old','game']}}},async add(accept,cmd,opts){assocCalls++;assert.equal(opts.save,false)},async save(){typesSaves++;return true}}
  class ConfigFile{constructor(p){this.path=p;this.value={};this.ready=Promise.resolve()}init(){}async save(){appsSaves++;return true}}
  const h=harness({
    '42/api/env/realm/inDesktopRealm.js':{inDesktopRealm:true},'42/api/os/ConfigFile.js':{ConfigFile},'42/api/fileIndex.js':{fileIndex:index},
    '42/api/os/managers/mimetypesManager.js':{mimetypesManager:mime},'42/api/os/managers/iconsManager.js':{iconsManager:{ready:Promise.resolve(),getDefaultIconsDir:()=>'/42/assets/icons/'}},
    '42/ui/layout/dialog.js':{extractDialogOptions:()=>({})},'42/api/fs.js':{fs},'42/ui/desktop/explorer.js':{explorer(){}},'42/api/os/App.js':{App:{tray(){}}},
    '42/ui/layout/toast.js':{toast(){}},'42/formats/data/CBOR.js':{CBOR:{}},'42/api/os/managers/appsManager/vjSession.js':{getActiveVJController(){}},
  },{document:{baseURI:'https://test.invalid/',addEventListener(){}},sys42:{appsRevision:'new'}})
  const {appsManager}=await h.get('42/api/os/managers/appsManager.js')
  appsManager.value={game:{name:'Game',command:'game',manifestPath:'/c/game/app.manifest.json5'},old:{name:'Old',command:'old',manifestPath:'/c/game/app.manifest.json5'}}
  appsManager.fetchManifests=async()=>[structuredClone(manifest)]
  await appsManager.updateAll()
  assert.equal(writes,0);assert.equal(links,0);assert.equal(assocCalls,1);assert.equal(typesSaves,1);assert.equal(appsSaves,1)
  assert.deepEqual(plain(mime.value.image.png.apps),['game']);assert.equal(records.get('apps:config/apps.json5').revision,'new')
  files.set(shortcut,'stale');files.delete(iconDest);await appsManager.updateAll()
  assert.equal(writes,1);assert.equal(links,1);assert.equal(typesSaves,2)
})

test('game preview chooses a visible nested playfield rather than a hidden scratch canvas', async()=>{
  const f=snapshotFixture(),{frameCanvasPreview,snapshot}=await f.h.get('42/ui/desktop/shell/snapshot.js')
  const canvas=(width,height,w,h)=>({width,height,localName:'canvas',getBoundingClientRect:()=>({width:w,height:h})})
  const scratch=canvas(4096,4096,0,0), hud=canvas(32,16,32,16), game=canvas(1920,1080,960,540)
  const frame=(canvases,frames=[])=>({getBoundingClientRect:()=>({width:960,height:540}),contentDocument:{querySelectorAll:s=>s==='canvas'?canvases:frames,defaultView:{getComputedStyle:()=>({display:'block',visibility:'visible',opacity:'1'})}}})
  const outer=frame([scratch,hud],[frame([game])]);assert.ok(frameCanvasPreview(outer).startsWith('data:image/png'))
  assert.deepEqual(f.sizes,[[360,203]])
  const d=f.dialog([],[],[outer]);const svg=decodeURIComponent(snapshot(d,'icon'));assert.match(svg,/width="960" height="540"/);assert.match(svg,/object-fit:contain/);assert.ok(!svg.includes('Preview unavailable'))
})

test('inaccessible game frame uses a labelled fallback without touching its contents',async()=>{
  const f=snapshotFixture(),{frameCanvasPreview,snapshot}=await f.h.get('42/ui/desktop/shell/snapshot.js');const frame={get contentDocument(){throw Error('cross-origin')},getBoundingClientRect:()=>({width:640,height:480})};assert.equal(frameCanvasPreview(frame),'');assert.match(decodeURIComponent(snapshot(f.dialog([],[],[frame]),'icon')),/Preview unavailable/);assert.equal(f.captures,0)
})
