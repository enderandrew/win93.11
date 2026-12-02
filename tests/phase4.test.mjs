// node --experimental-vm-modules --test tests/phase4.test.mjs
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

const shell = '42/ui/desktop/shell/'
function fixture() {
  let now = 1000, seq = 0
  const timers = new Map(), frames = new Map(), observers = new Set()
  const doc = new EventTarget(), win = new EventTarget()
  class Node extends EventTarget {
    constructor(tag) {
      super(); this.nodeType=1; this.localName=tag; this.children=[]; this.parentElement=null; this.dataset={}; this.style={removeProperty(k){delete this[k]}}; this.attributes={}; this.value=''; this.textContent=''; this._classes=new Set(); this.classList={add:(...c)=>c.forEach(x=>this._classes.add(x)),remove:(...c)=>c.forEach(x=>this._classes.delete(x)),contains:c=>this._classes.has(c),[Symbol.iterator]:()=>this._classes.values()}; this.inert=false; this.clientWidth=180; this.clientHeight=130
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
  const globals={document:doc,window:win,localStorage,sessionStorage:localStorage,Date:FakeDate,CustomEvent:CE,AbortController,MutationObserver:Observer,ResizeObserver:Observer,Image:class extends Node{constructor(){super('img')}},Element:Node,innerWidth:1920,innerHeight:1080,devicePixelRatio:2,navigator:{hardwareConcurrency:8,deviceMemory:8},matchMedia:()=>motion,performance:{now:()=>now},setTimeout:(f,m)=>setTimer(f,m),clearTimeout:id=>timers.delete(id),setInterval:(f,m)=>setTimer(f,m,true),clearInterval:id=>timers.delete(id),requestAnimationFrame:f=>(frames.set(++seq,f),seq),cancelAnimationFrame:id=>frames.delete(id),requestIdleCallback:()=>{},addEventListener:win.addEventListener.bind(win),removeEventListener:win.removeEventListener.bind(win)}
  function event(target,type,props={}){const e=new Event(type,{cancelable:true});for(const [k,v] of Object.entries(props))Object.defineProperty(e,k,{value:v});target.dispatchEvent(e);return e}
  return {doc,win,globals,Node,motion,timers,frames,observers,advance,render,event,storage,notify(){for(const o of [...observers])o.fn([])},hide(v){doc.hidden=v;event(doc,'visibilitychange')}}
}
function osFixture(ready=Promise.resolve()) {
  const launches=[], commands=[]
  const os={apps:{ready,value:{Test:{name:'Test',command:'test',manifestPath:'/c/programs/test/app/manifest.json',icons:[]}},launch:name=>launches.push(name)},env:{HOME:'/c/users/test'},exec:c=>commands.push(c)}
  return {os,launches,commands}
}
test('Start menu cancels pending opens, ignores stale work, and Enter launches only actual results', async()=>{
  const f=fixture(), gate=deferred(), {os,launches,commands}=osFixture(gate.promise)
  const h=harness({'42/api/os.js':{os},[shell+'settings.js']:{getShellSettings:async()=>({recent:[]})}},f.globals), m=await h.get(shell+'startMenu7.js');m.initStartMenu7()
  const a=m.toggleStartMenu7();await m.toggleStartMenu7();gate.resolve();await a
  assert.equal(f.doc.querySelectorAll('.ui-start7').length,0)
  await m.toggleStartMenu7();assert.equal(f.doc.querySelectorAll('.ui-start7').length,1)
  const input=f.doc.querySelector('input');input.value='test';f.event(input,'input');f.event(input,'keydown',{key:'Enter'});assert.deepEqual(launches,['Test']);assert.equal(f.storage.has('w93.start7.recent'),false)
  await m.toggleStartMenu7();const search=f.doc.querySelector('input');search.value='unmatched';f.event(search,'input');f.event(search,'keydown',{key:'Enter'});assert.deepEqual(commands,['unmatched'])
  await m.toggleStartMenu7();const empty=f.doc.querySelector('input');f.event(empty,'keydown',{key:'Enter'});assert.equal(launches.length,1);assert.ok(f.doc.querySelector('.ui-start7'))
  f.event(f.win,'keydown',{key:'Escape'});assert.equal(f.doc.querySelector('.ui-start7'),null)
})
test('Escape cancels Start menu while app catalog is still loading',async()=>{
  const f=fixture(), gate=deferred(), {os}=osFixture(gate.promise), h=harness({'42/api/os.js':{os},[shell+'settings.js']:{getShellSettings:async()=>({recent:[]})}},f.globals), m=await h.get(shell+'startMenu7.js')
  const a=m.toggleStartMenu7();f.event(f.win,'keydown',{key:'Escape'});gate.resolve();await a;assert.equal(f.doc.querySelector('.ui-start7'),null)
})
test('visible intervals pause, refresh on return and dispose listeners',async()=>{
  const f=fixture(),h=harness({},f.globals),{visibleInterval}=await h.get(shell+'visibleInterval.js');let ticks=0
  const stop=visibleInterval(()=>ticks++,1000);assert.equal(ticks,1);assert.equal(f.timers.size,1);f.advance(1000);assert.equal(ticks,2)
  f.hide(true);assert.equal(f.timers.size,0);f.advance(5000);assert.equal(ticks,2);f.hide(false);assert.equal(ticks,3);stop();f.hide(true);f.hide(false);assert.equal(f.timers.size,0);assert.equal(ticks,3)
})
test('compact Task Manager coalesces opens, preserves row identity and focus and releases on removal',async()=>{
  const f=fixture(),app=new f.Node('ui-dialog');app.title='First app';f.doc.body.append(app);let calls=0,dlg
  const mocks={'42/ui/layout/dialog.js':{dialog:async opts=>{calls++;dlg=new f.Node('ui-dialog');f.doc.body.append(dlg);for(const c of opts.content.content){if(c.created){const e=new f.Node('div');dlg.append(e);c.created(e)}}return dlg},alert:async()=>{},confirm:async()=>true},[shell+'frameKeys.js']:{shortcutTests:[]},[shell+'settings.js']:{getOs:async()=>({apps:{ready:Promise.resolve(),value:{}}})}}
  const h=harness(mocks,f.globals),m=await h.get(shell+'taskManager.js');const [a,b]=await Promise.all([m.showCompactTaskManager(),m.showCompactTaskManager()]);assert.equal(a,b);assert.equal(calls,1)
  const row=dlg.querySelector('tbody').children[0];row.focus();assert.equal(row.ariaSelected,'true');app.title='Renamed';f.advance(1500);assert.equal(dlg.querySelector('tbody').children[0],row);assert.equal(f.doc.activeElement,row);assert.equal(row.children[0].textContent,'Renamed')
  f.hide(true);assert.equal(f.timers.size,0);f.hide(false);assert.equal(dlg.querySelector('tbody').children[0],row);app.remove();f.advance(1500);assert.notEqual(dlg.querySelector('tbody').children[0],row)
  dlg.remove();f.notify();assert.equal(f.timers.size,0);assert.equal(f.observers.size,0);await m.showCompactTaskManager();assert.equal(calls,2);dlg.remove();f.notify()
})
function saverFixture(){const f=fixture();let starts=0,stops=0;const options=[];f.storage.set('w93.screensaver',JSON.stringify({minutes:0,password:false}));const mocks={'42/ui/layout/dialog.js':{dialog:async()=>{}},[shell+'screensavers.js']:{SAVERS:{starfield:{label:'Stars',start(el,o){starts++;options.push(o);return()=>stops++}}}},[shell+'frames.js']:{watchFrameDocuments:()=>{}}};return {...f,options,stats:()=>({starts,stops}),h:harness(mocks,f.globals)}}
test('screensaver isolates desktop, restores prior inert state and uses draft password/text',async()=>{
  const f=saverFixture(),m=await f.h.get(shell+'screensaver.js'),prior=f.doc.activeElement,other=new f.Node('div');other.inert=true;f.doc.body.append(other)
  m.start('starfield',{test:true,password:true,text:'draft'});const owner=f.doc.querySelector('.ui-screensaver');assert.equal(prior.inert,true);assert.equal(f.doc.activeElement,owner);assert.equal(f.options[0].text,'draft');const newEl=new f.Node('div');f.doc.body.append(newEl);f.notify();assert.equal(newEl.inert,true)
  f.advance(801);f.event(f.win,'keydown',{key:'a'});const prompt=owner.querySelector('form');assert.ok(prompt);prompt.querySelector('.cancel').click();await Promise.resolve();assert.equal(owner.style.cursor,'none');assert.equal(f.doc.activeElement,owner);assert.equal(f.timers.size,0)
  m.stop();assert.equal(prior.inert,false);assert.equal(other.inert,true);assert.equal(newEl.inert,false);assert.equal(f.doc.activeElement,prior);assert.deepEqual(f.stats(),{starts:1,stops:1});assert.equal(f.observers.size,0)
})
test('stopping a pending password acceptance cannot close a later saver session',async()=>{
  const f=saverFixture(),m=await f.h.get(shell+'screensaver.js');m.start('starfield',{password:true});f.advance(401);f.event(f.win,'keydown',{key:'a'});let form=f.doc.querySelector('form');form.querySelector('input').value='anything';f.event(form,'submit');assert.ok(f.timers.size>0);m.stop();assert.equal(f.timers.size,0);m.start('starfield',{password:false});await Promise.resolve();f.advance(1000);assert.equal(m.screensaver.active,true);assert.deepEqual(f.stats(),{starts:2,stops:1});m.stop();assert.equal(f.timers.size,0)
})
test('screensaver canvas preview throttles rendering and releases RAF, resize observer and pixels',async()=>{
  const f=fixture(),h=harness({},f.globals),{SAVERS}=await h.get(shell+'screensavers.js');const el=new f.Node('div');f.doc.body.append(el);let draws=0;const old=el.append.bind(el);el.append=(...nodes)=>{for(const n of nodes)if(n.localName==='canvas'){const c=n.getContext();c.fillRect=()=>draws++;n.getContext=()=>c}old(...nodes)}
  const stop=SAVERS.starfield.start(el,{preview:true,text:'test'});const canvas=el.querySelector('canvas');assert.equal(canvas.width,180);f.render(17);f.render(17);f.render(17);assert.equal(draws,2);f.hide(true);assert.equal(f.frames.size,0);f.hide(false);f.render(17);assert.equal(draws,3);stop();assert.equal(canvas.width,1);assert.equal(f.frames.size,0);assert.equal(f.observers.size,0)
})
test('Juice auto quality, explicit budgets, idle backing-store release and reduced motion',async()=>{
  const f=fixture(),h=harness({'42/lib/audio/mixer.js':{mixer:{context:{state:'suspended'}}},'42/lib/cssom/cssVar.js':{cssVar:{get:()=>''}}},f.globals),m=await h.get(shell+'juice.js');m.initJuice();assert.equal(m.effectsQuality(),'high');f.globals.navigator.hardwareConcurrency=2;assert.equal(m.effectsQuality(),'low');m.juiceSettings.quality='high';assert.equal(m.effectsQuality(),'high')
  m.burst({left:0,top:0,right:100,bottom:100,width:100,height:100},'sparkle',3);f.render();const canvas=f.doc.querySelector('canvas');assert.equal(canvas.width,3840);assert.equal(canvas.height,2160);for(let i=0;i<70;i++)f.render(17);f.advance(750);assert.equal(canvas.width,1);assert.equal(f.doc.querySelector('canvas'),null)
  m.burst({left:0,top:0,right:100,bottom:100,width:100,height:100},'sparkle',3);f.render();f.hide(true);assert.equal(f.doc.querySelector('canvas'),null);assert.equal(f.frames.size,0);f.hide(false);f.motion.matches=true;f.event(f.motion,'change');assert.equal(m.effectsQuality(),'off');m.burst({left:0,top:0,right:100,bottom:100,width:100,height:100});assert.equal(f.frames.size,0)
})
test('full Task Manager launch shares one pending application start',async()=>{
  const f=fixture(),gate=deferred();let calls=0
  const mocks={'42/ui/layout/dialog.js':{dialog:async()=>{throw Error('unexpected fallback')},alert:async()=>{},confirm:async()=>true},[shell+'frameKeys.js']:{shortcutTests:[]},[shell+'settings.js']:{getOs:async()=>({apps:{ready:gate.promise,value:{manager:{command:'taskmgr'}}},exec:async()=>{calls++;return 'opened'}})}}
  const h=harness(mocks,f.globals),m=await h.get(shell+'taskManager.js');const a=m.showTaskManager(),b=m.showTaskManager();gate.resolve();assert.deepEqual(await Promise.all([a,b]),['opened','opened']);assert.equal(calls,1)
})
test('assistant saver cancels first speech, repeating speech and bubble timeout',async()=>{
  const f=fixture(),h=harness({},f.globals),{SAVERS}=await h.get(shell+'screensavers.js');const el=new f.Node('div');f.doc.body.append(el)
  let stop=SAVERS.assistants.start(el,{preview:true});assert.equal(f.timers.size,1);stop();assert.equal(f.timers.size,0);assert.equal(f.frames.size,0)
  stop=SAVERS.assistants.start(el,{preview:true});f.advance(1500);assert.equal(f.timers.size,2);stop();assert.equal(f.timers.size,0);assert.equal(f.frames.size,0);assert.equal(el.children.length,0)
})
test('frozen trails cap retained copies and clear all scheduled removal timers when disabled',async()=>{
  const f=fixture(),h=harness({[shell+'snapshot.js']:{snapshot:()=>null},[shell+'settings.js']:{getShellSettings:async()=>({trails:true})}},f.globals),m=await h.get(shell+'trails.js');await m.initTrails()
  const d=new f.Node('ui-dialog');d.dataset.trails='outline';f.doc.body.append(d);let x=0;d.getBoundingClientRect=()=>({left:x,top:0,width:100,height:30});f.event(f.doc,'ui:dialog.drag-start',{target:d});for(let i=0;i<100;i++){x+=20;f.event(f.doc,'ui:dialog.dragging',{target:d})}assert.equal(f.doc.querySelectorAll('.ui-trail').length,60)
  f.event(f.doc,'ui:dialog.drag-stop',{target:d});assert.equal(f.timers.size,60);m.trails.enabled=false;assert.equal(f.doc.querySelectorAll('.ui-trail').length,0);assert.equal(f.timers.size,0)
})
test('Alt+Tab drops closing windows and never commits a disconnected selection',async()=>{
  const f=fixture(),h=harness({[shell+'snapshot.js']:{snapshot:()=>null}},f.globals),m=await h.get(shell+'altTab.js');let active=0
  const make=(name,z)=>{const d=new f.Node('ui-dialog');d.title=name;d.z=z;d.activate=()=>active++;f.doc.body.append(d);const b=new f.Node('button');b.className='ui-dock__button';b.dialogEl=d;f.doc.body.append(b);return d};const a=make('one',2),b=make('two',1)
  m.initAltTab();f.event(f.win,'keydown',{altKey:true,code:'Backquote',key:'`'});assert.equal(m.isAltTabOpen(),true);f.event(f.doc,'ui:dialog.close',{target:b});b.remove();f.event(f.win,'keyup',{key:'Alt',altKey:false});assert.equal(active,1);assert.equal(m.isAltTabOpen(),false)
  f.event(f.win,'keydown',{altKey:true,code:'Backquote',key:'`'});a.remove();f.event(f.win,'keyup',{key:'Alt',altKey:false});assert.equal(active,1)
})
