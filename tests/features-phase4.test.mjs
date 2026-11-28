// node --experimental-vm-modules --test tests/features-phase4.test.mjs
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
        initializeImportMeta(meta) { meta.url = new URL(key, "https://example.invalid/").href },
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

const shell = '42/ui/desktop/shell/'
function fixture() {
  let now = 1000, seq = 0
  const timers = new Map(), frames = new Map(), observers = new Set()
  const doc = new EventTarget(), win = new EventTarget()
  class Node extends EventTarget {
    constructor(tag) {
      super(); this.nodeType=1; this.localName=tag; this.children=[]; this.parentElement=null; this.dataset={}; this.style={removeProperty(k){delete this[k]}}; this.attributes={}; this.value=''; this.textContent=''; this._classes=new Set(); this.classList={add:(...c)=>c.forEach(x=>this._classes.add(x)),remove:(...c)=>c.forEach(x=>this._classes.delete(x)),contains:c=>this._classes.has(c),toggle:(c,value)=>{ const on=value??!this._classes.has(c);if(on)this._classes.add(c);else this._classes.delete(c);return on },[Symbol.iterator]:()=>this._classes.values()}; this.inert=false; this.clientWidth=180; this.clientHeight=130
    }
    set className(value){this._classes=new Set(value.split(/\s+/))} get className(){return [...this._classes].join(' ')}
    get isConnected(){return this===doc.body||this===doc.head||Boolean(this.parentElement?.isConnected)}
    get childElementCount(){return this.children.length}
    append(...nodes){for(const n of nodes){if(typeof n==='string')continue;n.remove();n.parentElement=this;this.children.push(n)}}
    insertBefore(n,ref){n.remove();n.parentElement=this;this.children.splice(this.children.indexOf(ref),0,n)}
    remove(){if(this.parentElement){const a=this.parentElement.children;a.splice(a.indexOf(this),1);this.parentElement=null}}
    replaceChildren(...n){for(const c of [...this.children])c.remove();this.append(...n)}
    contains(n){return n===this||this.children.some(c=>c.contains(n))}
    matches(s){return s.startsWith('.')?this.classList.contains(s.slice(1)):s==='#start'?this.id==='start':s==='[data-app-result]'?!!this.dataset.appResult:s===this.localName}
    querySelectorAll(s){return this.children.flatMap(c=>[...(c.matches(s)?[c]:[]),...c.querySelectorAll(s)])}
    querySelector(s){return this.querySelectorAll(s)[0]??null}
    closest(s){return this.matches(s)?this:this.parentElement?.closest(s)}
    setAttribute(k,v){this.attributes[k]=String(v)}
    getBoundingClientRect(){return {left:0,top:100,right:100,bottom:130,width:100,height:30}}
    focus(){doc.activeElement=this;this.dispatchEvent(new Event('focus'))}
    click(){this.dispatchEvent(new Event('click'))}
    createTHead(){const n=new Node('thead');this.append(n);return n}
    createTBody(){const n=new Node('tbody');this.append(n);return n}
    insertRow(){const n=new Node('tr');this.append(n);return n}
    getContext(){return new Proxy({}, {get:(t,k)=>t[k]??(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}
    set innerHTML(html){this.replaceChildren();if(this.localName==='form'){const i=new Node('input'),h=new Node('p'),c=new Node('button');h.className='hint';c.className='cancel';this.append(i,h,c)}}
  }
  doc.body=new Node('body');doc.head=new Node('head');doc.documentElement=new Node('html');doc.documentElement.classList.add('theme--windows7');doc.hidden=false
  doc.createElement=t=>new Node(t);doc.querySelectorAll=s=>doc.body.querySelectorAll(s);doc.querySelector=s=>doc.body.querySelector(s)
  const start=new Node('button');start.id='start';doc.body.append(start);doc.activeElement=start
  const storage=new Map();const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
  function setTimer(fn,ms,repeat=false){const id=++seq;timers.set(id,{fn,at:now+ms,ms,repeat});return id}
  function advance(ms){const end=now+ms;for(;;){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;const[id,t]=next;now=t.at;if(t.repeat)t.at+=t.ms;else timers.delete(id);t.fn()}now=end}
  function render(ms=17){now+=ms;const current=[...frames];frames.clear();for(const [,f] of current)f(now)}
  class Observer{constructor(fn){this.fn=fn}observe(){observers.add(this)}disconnect(){observers.delete(this)}}
  class CE extends Event{constructor(type,opts={}){super(type,opts);this.detail=opts.detail}}
  class FakeDate extends Date{static now(){return now}}
  const motion=new EventTarget();motion.matches=false
  const globals={document:doc,window:win,top:win,localStorage,sessionStorage:localStorage,Date:FakeDate,CustomEvent:CE,AbortController,MutationObserver:Observer,ResizeObserver:Observer,Image:class extends Node{constructor(){super('img')}},Element:Node,innerWidth:1920,innerHeight:1080,devicePixelRatio:2,navigator:{hardwareConcurrency:8,deviceMemory:8},matchMedia:()=>motion,performance:{now:()=>now},setTimeout:(f,m)=>setTimer(f,m),clearTimeout:id=>timers.delete(id),setInterval:(f,m)=>setTimer(f,m,true),clearInterval:id=>timers.delete(id),requestAnimationFrame:f=>(frames.set(++seq,f),seq),cancelAnimationFrame:id=>frames.delete(id),requestIdleCallback:()=>{},addEventListener:win.addEventListener.bind(win),removeEventListener:win.removeEventListener.bind(win)}
  win.localStorage=localStorage
  function event(target,type,props={}){const e=new Event(type,{cancelable:true});for(const [k,v] of Object.entries(props))Object.defineProperty(e,k,{value:v});target.dispatchEvent(e);return e}
  return {doc,win,globals,Node,motion,timers,frames,observers,advance,render,event,storage,notify(){for(const o of [...observers])o.fn([])},hide(v){doc.hidden=v;event(doc,'visibilitychange')}}
}

const effectsPath = shell + 'displayEffects.js'
const juicePath = shell + 'juice.js'
const juiceMocks = {'42/lib/audio/mixer.js':{mixer:{context:{state:'suspended'}}},'42/lib/cssom/cssVar.js':{cssVar:{get:()=>''}}}
function visualEvents(f) { const ids=[];f.win.addEventListener('ui:visual.effect',e=>ids.push(e.detail.id));return ids }
function windowNode(f) { const n=new f.Node('ui-dialog');f.doc.body.append(n);return n }

test('incineration reports only completed animations and releases timers on cancellation or timeout',async()=>{
  const f=fixture(),m=await harness({},f.globals).get(effectsPath),ids=visualEvents(f),el=windowNode(f)
  let gate=deferred(), cancelled=0, frames
  el.animate=(keyframes,opts)=>{frames=keyframes;assert.equal(opts.duration,650);return {finished:gate.promise,cancel(){cancelled++}}}
  const first=m.incinerate(el);assert.equal(f.timers.size,1);assert.match(frames[2].clipPath,/100%/);gate.resolve();assert.equal(await first,true);assert.deepEqual(ids,['incineration']);assert.equal(cancelled,1);assert.equal(f.timers.size,0)
  gate=deferred();const second=m.incinerate(el);f.hide(true);assert.equal(await second,false);gate.resolve();await Promise.resolve();assert.deepEqual(ids,['incineration']);assert.equal(f.timers.size,0)
  assert.equal(await m.incinerate(el),false);f.hide(false);gate=deferred();const third=m.incinerate(el);f.advance(950);assert.equal(await third,false);assert.equal(f.timers.size,0);assert.equal(cancelled,3)
})

test('Juice registers Incineration in its random pool and exposes a deterministic menu choice',async()=>{
  const f=fixture(),m=await harness(juiceMocks,f.globals).get(juicePath);m.initJuice()
  assert.ok(m.juiceFx.close.some(x=>x.name==='incineration'&&x.particles==='flame'))
  const el=windowNode(f),items=m.juiceMenu(el).find(x=>x.label==='Juice').content
  items.find(x=>x.label==='Close Effect').content.find(x=>x.label==='Incineration').action()
  assert.equal(m.juiceSettings.closeEffect,'incineration');assert.equal(JSON.parse(f.storage.get('w93.juice')).closeEffect,'incineration')
  assert.equal(m.setJuiceSetting('quality','not-a-quality'),false);assert.equal(m.setJuiceSetting('crt','yes'),false)
})

test('CRT persists and suspends while hidden, during screensavers, in Coward Mode and with reduced motion',async()=>{
  const f=fixture(),m=await harness(juiceMocks,f.globals).get(juicePath),ids=visualEvents(f);m.initJuice()
  assert.equal(m.setJuiceSetting('crt',true),true);const first=f.doc.querySelector('.ui-crt-display');assert.ok(first);assert.equal(first.inert,true);assert.equal(first.attributes['aria-hidden'],'true');assert.match(first.style.cssText,/pointer-events:none/);assert.equal(f.doc.documentElement.classList.contains('w93-visuals-enabled'),true)
  assert.equal(JSON.parse(f.storage.get('w93.juice')).crt,true);assert.deepEqual(ids,['crt']);f.hide(true);assert.equal(f.doc.querySelector('.ui-crt-display'),null);f.hide(false);assert.ok(f.doc.querySelector('.ui-crt-display'))
  f.event(f.win,'ui:screensaver.start');assert.equal(f.doc.querySelector('.ui-crt-display'),null);f.event(f.win,'ui:screensaver.stop');assert.ok(f.doc.querySelector('.ui-crt-display'))
  m.setJuiceSetting('quality','off');assert.equal(f.doc.querySelector('.ui-crt-display'),null);assert.equal(m.juiceSettings.crt,true);m.setJuiceSetting('quality','high');assert.ok(f.doc.querySelector('.ui-crt-display'))
  f.motion.matches=true;f.event(f.motion,'change');assert.equal(f.doc.querySelector('.ui-crt-display'),null);f.motion.matches=false;f.event(f.motion,'change');assert.ok(f.doc.querySelector('.ui-crt-display'))
  m.setJuiceSetting('crt',false);assert.equal(f.doc.querySelector('.ui-crt-display'),null);assert.deepEqual(ids,['crt'])
  const safe=fixture();safe.storage.set('w93.juice',JSON.stringify({crt:true}));const safeJuice=await harness(juiceMocks,{...safe.globals,sys42:{safeMode:true}}).get(juicePath);safeJuice.initJuice();assert.equal(safeJuice.effectsQuality(),'off');assert.equal(safe.doc.querySelector('.ui-crt-display'),null)
})

test('GPU Meltdown is a bounded, inert and non-destructive overlay, with deterministic cleanup',async()=>{
  const f=fixture(),m=await harness(juiceMocks,f.globals).get(juicePath),ids=visualEvents(f),a=windowNode(f),b=windowNode(f);m.initJuice()
  const live=new f.Node('iframe');a.append(live);assert.equal(m.previewMeltdown(a),true);const first=f.doc.querySelector('.ui-gpu-meltdown');assert.equal(first.children.length,10);assert.equal(first.inert,true);assert.equal(a.children[0],live)
  assert.equal(m.previewMeltdown(b),true);assert.equal(first.isConnected,false);assert.equal(f.timers.size,1);assert.equal(f.doc.querySelectorAll('.ui-gpu-meltdown').length,1)
  f.event(b,'ui:dialog.destroy');assert.equal(f.timers.size,0);assert.equal(f.doc.querySelector('.ui-gpu-meltdown'),null)
  m.previewMeltdown(a);f.advance(1400);assert.equal(f.doc.querySelector('.ui-gpu-meltdown'),null);assert.equal(f.timers.size,0)
  m.previewMeltdown(a);m.setJuiceSetting('quality','off');assert.equal(f.doc.querySelector('.ui-gpu-meltdown'),null);assert.equal(m.previewMeltdown(a),false);assert.deepEqual(ids,['meltdown','meltdown','meltdown','meltdown']);assert.equal(live.parentElement,a)
})

test('Solitaire shutdown bounds active snapshots, trail nodes and encoded data and revokes object URLs',async()=>{
  const f=fixture(),created=[],revoked=[];class MockURL extends URL {static createObjectURL(){const url=`blob:mock/${created.length}`;created.push(url);return url}static revokeObjectURL(url){revoked.push(url)}}
  const m=await harness({}, {...f.globals,URL:MockURL}).get(effectsPath),ids=visualEvents(f),wins=Array.from({length:12},()=>windowNode(f));wins[0].minimized=true;wins[1].classList.add('ui-dialog-shutdown');wins[2].dataset.willDisconnect='true';let captures=0
  const result=m.solitaireShutdown(wins,()=>{captures++;return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"/>')},{quality:'high'})
  const layer=f.doc.querySelector('.ui-solitaire-shutdown');assert.equal(captures,6);assert.equal(layer.children.length,6);assert.equal(created.length,6);assert.equal(layer.inert,true)
  for(let i=0;i<15;i++){f.render(100);assert.ok(layer.children.length<=30)}
  for(let i=0;i<3;i++)f.render(100);assert.equal(await result,true);assert.equal(f.doc.querySelector('.ui-solitaire-shutdown'),null);assert.equal(f.frames.size,0);assert.equal(f.timers.size,0);assert.deepEqual(revoked,created);assert.deepEqual(ids,['solitaire']);assert.ok(wins.every(w=>w.isConnected))
})

test('shutdown snapshots fall back safely, abort on hiding or stalled frames, and skip Off',async()=>{
  const f=fixture(),m=await harness({},f.globals).get(effectsPath),ids=visualEvents(f),wins=Array.from({length:6},()=>windowNode(f));wins[0].title='<script>not executable</script>'
  assert.equal(await m.solitaireShutdown(wins,()=>{throw Error('must not capture')},{quality:'off'}),false)
  let count=0;const result=m.solitaireShutdown(wins,()=>{count++;return 'data:image/svg+xml,'+'x'.repeat(4*1024*1024)},{quality:'low'});assert.equal(count,2);assert.equal(f.doc.querySelector('.ui-solitaire-shutdown').children.length,2);f.hide(true);assert.equal(await result,false);assert.equal(f.frames.size,0);assert.equal(f.timers.size,0)
  f.hide(false);const stalled=m.solitaireShutdown(wins,()=>undefined,{quality:'low'});f.advance(2000);assert.equal(await stalled,false);assert.equal(f.doc.querySelector('.ui-solitaire-shutdown'),null);assert.equal(f.frames.size,0);assert.deepEqual(ids,[])
  for(let t=0;t<5;t+=.01){const p=m.bouncePosition(t,20,40,-300,800,100,600);assert.ok(p.x>=0&&p.x<=800&&p.y>=0&&p.y<=500)}
  assert.equal(m.bouncePosition(0,20,40,100,800,100,600).y,40)
})

function drawingFixture(f) {
  const text=[], rects=[], canvasContexts=[];const old=f.doc.createElement
  f.doc.createElement=tag=>{const n=old(tag);if(tag==='canvas'){const ctx=n.getContext();ctx.createLinearGradient=()=>({addColorStop(){}});ctx.fillText=(s)=>text.push(s);ctx.fillRect=(...args)=>rects.push(args);n.getContext=()=>ctx;canvasContexts.push(ctx)}return n}
  return {text,rects,canvasContexts}
}

test('new screensavers preserve stable existing IDs, render on canvas and release all resources',async()=>{
  const f=fixture(),draw=drawingFixture(f),h=harness({},f.globals),{SAVERS}=await h.get(shell+'screensavers.js'),el=new f.Node('div');f.doc.body.append(el)
  assert.match(SAVERS.pipes.label,/Internet Tubes/);assert.match(SAVERS.pipes.file,/Pipes\/index.html$/);assert.match(SAVERS.flowerbox.label,/Sacred Geometry/)
  for(const id of ['fishtank','updates93']){const stop=SAVERS[id].start(el,{preview:true});const canvas=el.querySelector('canvas');assert.equal(canvas.width,180);f.render(17);assert.ok(draw.text.length);f.hide(true);assert.equal(f.frames.size,0);f.hide(false);f.render(17);stop();assert.equal(canvas.width,1);assert.equal(f.frames.size,0);assert.equal(f.observers.size,0);assert.equal(el.children.length,0)}
  assert.ok(draw.text.some(s=>s.includes('Corporate Fish Tank')));assert.ok(draw.text.some(s=>s.includes('Simulation')))
})

test('update screensaver loops, stalls, moves backward and fails without calling reboot or network APIs',async()=>{
  const f=fixture(),draw=drawingFixture(f),h=harness({}, {...f.globals,fetch(){throw Error('network call forbidden')}}),{SAVERS,updateSaverState}=await h.get(shell+'screensavers.js'),el=new f.Node('div');f.doc.body.append(el);let reboots=0;f.win.addEventListener('ui:desktop.reboot',()=>reboots++)
  assert.equal(updateSaverState(0).progress,0);assert.equal(updateSaverState(10).progress,93);assert.equal(updateSaverState(12).progress,92);assert.equal(updateSaverState(21).failed,true);assert.equal(updateSaverState(25).progress,0);assert.notEqual(updateSaverState(0).kb,updateSaverState(25).kb)
  const stop=SAVERS.updates93.start(el,{preview:false});for(let i=0;i<272;i++)f.render(100)
  assert.ok(draw.text.some(s=>s.includes('failed successfully')));assert.ok(draw.text.some(s=>s.includes('0x80070093')));assert.equal(reboots,0);stop();assert.equal(f.frames.size,0)
})

test('new screensavers obey quality pixel budgets and render a static frame in reduced-motion or Off mode',async()=>{
  const f=fixture(),draw=drawingFixture(f);f.storage.set('w93.juice',JSON.stringify({quality:'low'}));const {SAVERS}=await harness({},f.globals).get(shell+'screensavers.js');const el=new f.Node('div');el.clientWidth=3840;el.clientHeight=2160;f.doc.body.append(el)
  let stop=SAVERS.fishtank.start(el,{preview:false}),canvas=el.querySelector('canvas');assert.ok(canvas.width*canvas.height<=2073600);f.render(17);f.motion.matches=true;f.event(f.motion,'change');assert.equal(f.frames.size,0);assert.ok(draw.text.length>0);f.motion.matches=false;f.event(f.motion,'change');assert.equal(f.frames.size,1);stop();assert.equal(canvas.width,1)
  f.storage.set('w93.juice',JSON.stringify({quality:'off'}));stop=SAVERS.updates93.start(el,{preview:false});assert.equal(f.frames.size,0);assert.ok(draw.text.some(s=>s.includes('Installing update')));stop();assert.equal(f.observers.size,0)
})

test('existing FX application offers a non-flashing CRT filter and selector application works',async()=>{
  const f=fixture(),ids=visualEvents(f),h=harness({...juiceMocks,'42/api/load/loadCSS.js':{loadCSS:async()=>{}},'42/ui/layout/dialog.js':{form:()=>{}}},f.globals),juice=await h.get(juicePath);juice.initJuice();const fx=await h.get('c/programs/misc/FX/fx.js'),a=windowNode(f)
  assert.ok(fx.effectListSafe.includes('crt'));assert.equal(fx.epileptic.has('crt'),false);fx.fx('crt',a);assert.equal(a.classList.contains('fx-crt'),true);assert.deepEqual(ids,['crt']);fx.fx('none',a);assert.equal(a.classList.contains('fx-crt'),false)
  fx.fx('crt','ui-dialog');assert.equal(a.classList.contains('fx-crt'),true);juice.setJuiceSetting('quality','off');assert.equal(f.doc.documentElement.classList.contains('w93-visuals-enabled'),false);fx.fx('none',a);fx.fx('crt',a);assert.equal(a.classList.contains('fx-crt'),false)
})

test('GPU events feed real diagnostics and notification inbox; other visual and screensaver events reach Event Viewer',async()=>{
  const f=fixture(),h=harness({},f.globals),d=await h.get('42/api/os/diagnostics.js'),n=await h.get('42/api/os/notifications.js'),m=await h.get(effectsPath);d.initDiagnostics({});m.announceEffect('meltdown');m.announceEffect('crt');f.win.dispatchEvent(new f.globals.CustomEvent('ui:screensaver.started',{detail:{id:'updates93'}}));m.announceEffect('constructor')
  const log=d.diagnostics.list();assert.ok(log.some(e=>e.title==='Simulated GPU meltdown'&&e.simulated));assert.ok(log.some(e=>e.title==='CRT display enabled'));assert.ok(log.some(e=>e.source==='Screen Saver'&&e.simulated));assert.equal(n.notifications.list().length,1);assert.equal(n.notifications.list()[0].action,'crashreport93')
})

test('existing assistant, achievements and administrative panels are wired to all new features',async()=>{
  const h=harness(),{TIPS,APP_LINES}=await h.get(shell+'assistantLines.js'),{ACTION_COMMANDS}=await h.get('42/api/os/notifications.js');assert.ok(APP_LINES.fx?.length);assert.ok(ACTION_COMMANDS.includes('fx'))
  for(const phrase of ['Incineration','CRT Display Mode','GPU Meltdown','Solitaire','Corporate Fish Tank','Installing Update 1 of 93','Internet Tubes','Sacred Geometry'])assert.ok(TIPS.some(t=>t[0].includes(phrase)),phrase)
  const [catalog,achievements,admin,shutdown]=await Promise.all(['42/api/os/achievements/catalog.js','42/api/os/achievements.js',shell+'adminPanels.js',shell+'shutdown.js'].map(p=>readFile(path.join(root,p),'utf8')))
  for(const id of ['incineration','crt','gpumeltdown','solitaireShutdown','fishtank','updatesSaver']){assert.ok(catalog.includes(`system.${id}`),id);assert.ok(achievements.includes(`system.${id}`),id)}
  assert.match(admin,/Visual Effects and Questionable Graphics/);assert.match(admin,/Simulate GPU Meltdown/);assert.match(shutdown,/await solitaireShutdown/);assert.match(shutdown,/effectsQuality\(\) !== "off"/)
})

test('shutdown dialog runs optional Solitaire animation before the original safe-to-turn-off screen',async()=>{
  const f=fixture(),wins=[windowNode(f)],calls=[];let plan
  const dialogEl={isConnected:true,close(){this.isConnected=false}}
  const mocks={'42/ui/layout/dialog.js':{dialog:async p=>{plan=p;return dialogEl},alert:async()=>{}},[shell+'settings.js']:{getOs:async()=>({})},[juicePath]:{juiceSettings:{solitaireShutdown:true},effectsQuality:()=> 'high'},[effectsPath]:{displayAllowed:()=>true,solitaireShutdown:async (nodes,capture,opts)=>{assert.equal(nodes[0],wins[0]);assert.equal(opts.quality,'high');assert.equal(capture(nodes[0]),'picture');calls.push('bounce')}},[shell+'snapshot.js']:{snapshot:()=> 'picture'}}
  const h=harness(mocks,{...f.globals,setTimeout:fn=>{queueMicrotask(fn);return 1}}),m=await h.get(shell+'shutdown.js')
  await m.showShutDownDialog();await plan.content.onsubmit({preventDefault(){}})
  assert.deepEqual(calls,['bounce']);assert.ok(f.doc.querySelector('.ui-fullscreen--safe'));assert.ok(wins[0].isConnected)
  await plan.content.onsubmit({preventDefault(){}});assert.equal(calls.length,1);assert.equal(f.doc.querySelectorAll('.ui-fullscreen--safe').length,1)
})

test('full-screen saver emits the success event only after its start function succeeds',async()=>{
  const f=fixture(),ids=[];f.storage.set('w93.screensaver',JSON.stringify({minutes:0,password:false}));f.win.addEventListener('ui:screensaver.started',e=>ids.push(e.detail.id))
  const mocks={'42/ui/layout/dialog.js':{dialog:async()=>{}},[shell+'screensavers.js']:{SAVERS:{fishtank:{label:'Corporate Fish Tank',start(){return()=>{}}},updates93:{label:'Installing Update 1 of 93',start(){throw Error('simulated start failure')}}}},[shell+'frames.js']:{watchFrameDocuments:()=>{}}}
  const m=await harness(mocks,f.globals).get(shell+'screensaver.js');m.start('fishtank',{test:true});assert.deepEqual(ids,['fishtank']);m.stop();m.start('updates93',{test:true});assert.equal(m.screensaver.active,false);assert.deepEqual(ids,['fishtank']);assert.equal(f.observers.size,0)
})

test('normal and Safe Mode restart play Solitaire before dispatching reboot; update restart plays before update screen', async () => {
  for (const choice of ['restart','safe','updates']) {
    const f=fixture(),calls=[]; let plan
    windowNode(f); f.win.confirm=()=>true
    f.win.addEventListener('ui:desktop.reboot',e=>{calls.push('reboot');assert.equal(e.detail.safeMode,choice==='safe');assert.equal(e.detail.solitairePlayed,true)})
    const mocks={'42/ui/layout/dialog.js':{dialog:async p=>{plan=p;return {isConnected:true,close(){this.isConnected=false}}},alert:async()=>{}},[shell+'settings.js']:{getOs:async()=>({})},[juicePath]:{juiceSettings:{solitaireShutdown:true},effectsQuality:()=> 'high'},[effectsPath]:{displayAllowed:()=>true,solitaireShutdown:async()=>{assert.equal(f.doc.querySelector('.ui-fullscreen--update'),null);calls.push('bounce')}},[shell+'snapshot.js']:{snapshot:()=> 'picture'}}
    const m=await harness(mocks,{...f.globals,Math:Object.assign(Object.create(Math),{random:()=>.9}),setTimeout:fn=>{queueMicrotask(fn);return 1}}).get(shell+'shutdown.js')
    if(choice==='updates') await m.restartWithUpdates()
    else {await m.showShutDownDialog();plan.content.content[1].content.find(p=>p.content[0].value===choice).content[0].onchange({target:{checked:true}});await plan.content.onsubmit({preventDefault(){}})}
    assert.deepEqual(calls,['bounce','reboot'])
  }
})
