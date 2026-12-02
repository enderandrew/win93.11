// node --experimental-vm-modules --test tests/features-phase2.test.mjs
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const diagnosticsPath = '42/api/os/diagnostics.js'
const panelPath = '42/ui/desktop/shell/diagnosticPanel.js'
const appPath = name => `c/programs/system/${name}/${name}.js`
const serial = x => JSON.parse(JSON.stringify(x))
const drain = async () => { await new Promise(setImmediate) }
function harness(mocks = {}, globals = {}) {
  const context = vm.createContext({ console, URL, Blob, Event, EventTarget, CustomEvent, AbortController, performance, setTimeout, clearTimeout, queueMicrotask, ...globals })
  const modules = new Map()
  const resolve = (specifier, ref) => specifier.startsWith('/') ? specifier.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(ref.identifier), specifier))
  async function load(key) {
    if (!modules.has(key)) modules.set(key, (async () => {
      if (Object.hasOwn(mocks, key)) {
        const exports = mocks[key]
        return new vm.SyntheticModule(Object.keys(exports), function () { for (const [name, value] of Object.entries(exports)) this.setExport(name, value) }, { context, identifier: key })
      }
      return new vm.SourceTextModule(await readFile(path.join(root, key), 'utf8'), { context, identifier: key })
    })())
    return modules.get(key)
  }
  return { async get(key) { const mod = await load(key); if (mod.status === 'unlinked') await mod.link((specifier, ref) => load(resolve(specifier, ref))); if (mod.status === 'linked') await mod.evaluate(); return mod.namespace } }
}
function fixture() {
  const win = new EventTarget(), doc = new EventTarget(), intervals = new Map(), observers = new Set()
  class Node extends EventTarget {
    constructor(tag) { super(); this.localName = tag; this.children = []; this.parentNode = null; this._text = ''; this.value = ''; this.className = ''; this.style = {}; this.attributes = {}; this.classList = { add() {}, remove() {}, toggle() {} } }
    get parentElement() { return this.parentNode }
    setAttribute(name, value) { this.attributes[name] = String(value) }
    focus() { doc.activeElement = this }
    replaceWith(n) { const p = this.parentNode; if (!p) return; const i = p.children.indexOf(this); n.remove(); p.children[i] = n; n.parentNode = p; this.parentNode = null }
    get isConnected() { return this === doc.body || !!this.parentNode?.isConnected }
    get lastChild() { return this.children.at(-1) }
    get textContent() { return this._text + this.children.map(c => c.textContent).join('') }
    set textContent(v) { this._text = String(v); this.replaceChildren() }
    append(...nodes) { for (const n of nodes) { n.remove(); n.parentNode = this; this.children.push(n) } }
    remove() { if (this.parentNode) { const p = this.parentNode; p.children.splice(p.children.indexOf(this), 1); this.parentNode = null } }
    replaceChildren(...n) { for (const c of [...this.children]) c.remove(); this.append(...n) }
    querySelectorAll(tag) { return this.children.flatMap(c => [...(c.localName === tag ? [c] : []), ...c.querySelectorAll(tag)]) }
    click() { this.dispatchEvent(new Event('click')) }
  }
  doc.body = new Node('body'); doc.documentElement = doc.body; doc.hidden = false; doc.createElement = t => new Node(t); doc.createComment = () => new Node('#comment'); doc.querySelectorAll = t => doc.body.querySelectorAll(t); doc.querySelector = t => doc.querySelectorAll(t)[0] ?? null
  win.name = 'desktop'; win.document = doc; win.innerHeight = 1080; win.innerWidth = 1920; win.performance = performance; win.navigator = { hardwareConcurrency: 8, onLine: true, storage: { estimate: async () => ({ usage: 1048576, quota: 104857600 }) } }; win.screen = { width: 1920, height: 1080 }; win.devicePixelRatio = 1; win.confirm = () => true
  let seq = 0, observeLongTasks
  class MutationObserver { constructor(fn) { this.fn = fn } observe() { observers.add(this) } disconnect() { observers.delete(this) } }
  class PerformanceObserver { static supportedEntryTypes = ['longtask']; constructor(fn) { this.fn = fn } observe() { observeLongTasks = this.fn } }
  win.PerformanceObserver = PerformanceObserver
  const globals = { window: win, top: win, document: doc, navigator: win.navigator, MutationObserver,
    setInterval(fn) { intervals.set(++seq, fn); return seq }, clearInterval(id) { intervals.delete(id) } }
  const fire = (type, props = {}) => { const event = new Event(type, { cancelable: true }); for (const [key, value] of Object.entries(props)) Object.defineProperty(event, key, { value }); win.dispatchEvent(event); return event }
  const mount = async (mod, opts = {}) => {
    const controller = new AbortController(); let ready; const app = { signal: controller.signal, ready: new Promise(r => { ready = r }), ...opts }
    const plan = mod.renderApp(app); const el = doc.createElement('div'); doc.body.append(el); plan.created(el); ready(); await drain();
    return { el, controller, btn: label => el.querySelectorAll('button').find(x => x.textContent === label) }
  }
  return { globals, win, doc, intervals, observers, mount, fire, observeLong: entries => observeLongTasks({ getEntries: () => entries }) }
}

const inboxPath = '42/api/os/notifications.js'
const parodyPath = '42/ui/desktop/shell/parodyCatalog.js'
const osPath = '42/api/os.js'
const shutdownPath = '42/ui/desktop/shell/shutdown.js'
const settingsPath = '42/ui/desktop/shell/settings.js'
const trayPath = '42/ui/desktop/shell/balloon.js'
const memoryStorage = () => {
  const map = new Map()
  return { getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k), map }
}

test('notification inbox bounds, persists, filters unsafe actions, restores read state and preferences', async () => {
  const { createInbox } = await harness().get(inboxPath)
  const storage = memoryStorage(), j = createInbox(storage, 'user', 3)
  for (let i=0; i<5; i++) j.add({ title: String(i), message: 'x'.repeat(2000), source: 'Assistant', time: 123, action: i === 4 ? 'eventvwr' : 'format c:' })
  assert.deepEqual(serial(j.list().map(e=>e.id)), [5,4,3])
  assert.equal(j.list()[0].message.length, 1000); assert.equal(j.list()[0].action, 'eventvwr'); assert.equal(j.list()[1].action, undefined)
  const copy = j.list(); copy[0].title = 'changed'; assert.equal(j.list()[0].title, '4')
  j.markRead(5); assert.equal(j.unread,2); j.setDnd(true); j.setMuted('Assistant',true)
  const restored = createInbox(storage,'user',3)
  assert.equal(restored.unread,2); assert.equal(restored.dnd,true); assert.equal(restored.isMuted('Assistant'),true)
  assert.equal(restored.shouldPresent('Other','info'),false); assert.equal(restored.shouldPresent('Assistant','error'),true)
  restored.setDnd(false); assert.equal(restored.shouldPresent('Assistant','warning'),false); assert.equal(restored.shouldPresent('Other','info'),true)
  restored.dismiss(4); restored.markAllRead(); assert.equal(restored.unread,0); assert.equal(restored.list().length,2)
  restored.clear(); const after = createInbox(storage,'user',3); assert.equal(after.list().length,0); assert.equal(after.add({title:'next'}).id,6)
})

test('storage corruption and quota failures preserve a usable in-memory inbox; sequential tabs synchronize', async () => {
  const { createInbox } = await harness().get(inboxPath), storage=memoryStorage()
  storage.setItem('bad','{broken'); const bad=createInbox(storage,'bad'); assert.equal(bad.add({title:'Recovered'}).id,1)
  const unavailable=createInbox({ getItem(){throw Error('blocked')},setItem(){throw Error('quota')} },'bad')
  unavailable.add({title:'Still usable'}); unavailable.setDnd(true); assert.equal(unavailable.list().length,1); assert.equal(unavailable.dnd,true)
  const a=createInbox(storage,'tabs'), b=createInbox(storage,'tabs')
  a.add({title:'a'}); b.add({title:'b'}); a.sync(); assert.deepEqual(serial(a.list().map(e=>e.title)),['b','a'])
  b.clear(); a.sync(); assert.equal(a.list().length,0)
  assert.throws(()=>createInbox(storage,'x',0), /capacity/)
})

test('existing presenters feed one diagnostic event and one shared, profile-isolated history entry', async () => {
  const f=fixture(), storage=memoryStorage(); f.win.localStorage=storage; f.win.os={env:{HOME:'/c/users/windows93'}}
  const h=harness({},f.globals), d=await h.get(diagnosticsPath), n=await h.get(inboxPath)
  const second=await harness({},f.globals).get(inboxPath)
  d.recordNotification('Assistant','C.A.R.O.L.','Test record',{simulated:true,action:'eventvwr'})
  assert.equal(d.diagnostics.list().length,1); assert.equal(n.notifications.list().length,1); assert.equal(second.notifications.unread,1)
  assert.equal(second.notifications.list()[0].action,'eventvwr'); second.notifications.markAllRead(); assert.equal(n.notifications.unread,0)
  f.win.os.env.HOME='/c/users/hal9000'; assert.equal(n.notifications.list().length,0)
  d.recordNotification('System','HAL','Different profile'); assert.equal(n.notifications.list().length,1)
  f.win.os.env.HOME='/c/users/windows93'; assert.equal(n.notifications.list()[0].title,'C.A.R.O.L.')
  const fresh=fixture(); fresh.win.localStorage=storage; fresh.win.os={env:{HOME:'/c/users/windows93'}}
  const reloaded=(await harness({},fresh.globals).get(inboxPath)).notifications
  assert.equal(reloaded.list()[0].title,'C.A.R.O.L.'); assert.equal(reloaded.unread,0)
})

test('tray balloons record suppressed messages, preserve errors and explicitly requested interactive UI', async () => {
  const f=fixture(), h=harness({},f.globals), {notifications}=await h.get(inboxPath), {trayBalloon}=await h.get(trayPath)
  notifications.setDnd(true)
  const silent=trayBalloon({source:'Windows Nags',title:'Quiet nag',text:'Nothing happened',actionCommand:'winupdate93',simulated:true})
  assert.equal(silent.el,null); assert.equal(f.doc.body.children.length,0); assert.equal(notifications.list()[0].action,'winupdate93')
  const err=trayBalloon({title:'Error',level:'error',text:'Real error'}); assert.ok(err.el.isConnected); err.close()
  const manual=trayBalloon({title:'Manual device menu',force:true,buttons:[{label:'OK'}]}); assert.ok(manual.el.isConnected); manual.close()
  assert.equal(notifications.list().length,3); assert.equal(f.doc.body.children.length,0)
})

test('actual toast renderer preserves close contract when muted and does not suppress errors or permanent UI', async () => {
  const f=fixture(); let animations=0; let timers=0
  const mocks={
    '42/api/gui/Component.js':{Component:class {static define(){}}},
    '42/lib/timing/untilIdle.js':{untilIdle:async()=>{}},
    '42/api/gui/normalizePlanIcon.js':{normalizePlanIcon:async()=>null},
    '42/api/gui/render.js':{toPlanObject:p=>typeof p==='object'?p:{content:p},render:p=>{const el=f.doc.createElement(p.tag); el.querySelector=selector=>({textContent:selector.includes('__title')?'Test title':'Test message'}); return el}},
    '42/lib/type/any/isErrorLike.js':{isErrorLike:()=>false},
    '42/lib/type/element/animate.js':{animateTo:async()=>{animations++},animateFrom:async()=>{animations++}},
    '42/lib/type/error/normalizeError.js':{normalizeError:e=>e},
    '42/lib/type/promise/defer.js':{defer:()=>{let resolve;const p=new Promise(r=>resolve=r);p.resolve=resolve;return p}},
    '42/lib/type/any/isInstanceOf.js':{isInstanceOf:()=>false},
    '42/formats/language/Markdown.js':{Markdown:{escape:x=>x}},
  }
  const h=harness(mocks,{...f.globals,setTimeout:()=>++timers,clearTimeout:()=>{}})
  const {notifications}=await h.get(inboxPath), {balloon}=await h.get('42/ui/layout/toast.js')
  notifications.setDnd(true)
  const suppressed=await balloon('Plain legacy toast','ui-toast',{})
  assert.equal(suppressed.isConnected,false); await suppressed.closed; await suppressed.close(); assert.equal(animations,0); assert.equal(timers,0)
  const explicit=await balloon({content:{tag:'span',text:'Managed notice'}},'ui-toast',{notificationSource:'System',notificationPassive:true,notificationAction:'eventvwr'})
  assert.equal(explicit.isConnected,false); assert.equal(notifications.list()[0].action,'eventvwr')
  const error=await balloon('Real error','ui-toast',{picto:'error'}); assert.equal(error.isConnected,true); await error.close(); assert.equal(error.isConnected,false)
  const progress=await balloon('Important progress','ui-toast',{timeout:false}); assert.equal(progress.isConnected,true); await progress.close()
  const anchored=await balloon('Context-sensitive help','ui-notif',{timeout:false}); assert.ok(anchored.isConnected); await anchored.close()
  assert.equal(notifications.list().length,5)
})

test('parody catalogs have 93 distinct SSIDs, varied update metadata and theme-specific messages', async () => {
  const {WIFI_NETWORKS,scanNetworks,UPDATES,THEME_MESSAGES,getThemeMessage,NAG_MESSAGES}=await harness().get(parodyPath)
  assert.equal(WIFI_NETWORKS.length,93); assert.equal(new Set(WIFI_NETWORKS).size,93)
  const sample=scanNetworks(()=>.5); assert.equal(sample.length,12); assert.equal(new Set(sample.map(n=>n.name)).size,12); assert.ok(sample.every(n=>n.strength>=1&&n.strength<=4))
  assert.equal(UPDATES.length,6); assert.equal(new Set(UPDATES.map(u=>u[0])).size,6); assert.ok(UPDATES.every(u=>u[0].startsWith('KB')&&u[2].startsWith('0x')))
  assert.equal(Object.keys(THEME_MESSAGES).length,17); assert.match(getThemeMessage('cyberpunk',()=>0)[1],/Wake up, Neo/); assert.match(getThemeMessage('cyberpunk',()=>.25)[1],/Gibson/)
  assert.equal(getThemeMessage('__proto__'),undefined); assert.equal(getThemeMessage('unknown'),undefined); assert.equal(NAG_MESSAGES.length,11); assert.ok(NAG_MESSAGES.some(([title])=>title==='Operator Orientation'))
})

test('all eight new and previous diagnostic commands have assistant tips, app reactions and registered achievement hooks', async () => {
  const {CHARACTERS,TIPS,APP_LINES}=await harness().get('42/ui/desktop/shell/assistantLines.js')
  const {CATALOG}=await harness().get('42/api/os/achievements/catalog.js')
  assert.equal(Object.keys(CHARACTERS).length,10); assert.ok(CHARACTERS.carol.lines.some(l=>String(l).includes('pod bay doors'))); assert.ok(CHARACTERS.dosghost.art.includes('<svg')); assert.ok(CHARACTERS.synergy.art.includes('<svg'))
  for (const command of ['eventvwr','devmangler','perfmon','winsat','storageinspect','actioncenter','wifi93','winupdate93']) {
    assert.ok(TIPS.some(t=>t[1]?.[1]===command),`Missing tip for ${command}`); assert.ok(APP_LINES[command]?.length,`Missing reaction for ${command}`)
  }
  const ids=['eventvwr','devices','perfmon','winsat','storageinspect','actioncenter','dnd','wifi','wifiroam','updatecenter','updatefailed','themeeggs']
  for (const id of ids) assert.ok(CATALOG.some(e=>e.id===`system.${id}`),id)
  assert.equal(CATALOG.find(e=>e.id==='system.assistants').goal,10)
  assert.equal(new Set(CATALOG.map(e=>e.id)).size,CATALOG.length)
})

test('Action Center native app reads, dismisses, mutes and opens safe linked utilities', async () => {
  const f=fixture(), launched=[], unlocked=[]; const os={apps:{getManifest:()=>({})},exec:async cmd=>launched.push(cmd),achievements:{unlock:async id=>unlocked.push(id)}}
  const h=harness({[osPath]:{os}},f.globals), {notifications}=await h.get(inboxPath)
  notifications.add({title:'Report ready',message:'Example',source:'System',action:'eventvwr'}); notifications.add({title:'Test nag',source:'Windows Nags',simulated:true})
  const a=await f.mount(await h.get(appPath('ActionCenter')))
  assert.match(a.el.textContent,/2 unread/); assert.match(a.el.textContent,/Test nag/)
  a.btn('Open utility').click(); await drain(); assert.deepEqual(launched,['eventvwr']); assert.equal(notifications.unread,1)
  a.btn('Mark all read').click(); assert.equal(notifications.unread,0)
  const dnd=a.el.querySelectorAll('input')[0]; dnd.checked=true; dnd.dispatchEvent(new Event('change')); await drain(); assert.equal(notifications.dnd,true); assert.deepEqual(unlocked,['system.dnd'])
  const prefs=a.el.querySelectorAll('select')[2]; prefs.value='Windows Nags'; prefs.dispatchEvent(new Event('change')); a.btn('Mute selected source').click(); assert.equal(notifications.isMuted('Windows Nags'),true)
  a.btn('Dismiss').click(); assert.equal(notifications.list().length,1)
  a.btn('Clear history').click(); assert.equal(notifications.list().length,0); assert.equal(notifications.isMuted('Windows Nags'),true)
  a.controller.abort(); assert.equal(f.intervals.size,0); assert.equal(f.observers.size,0)
})

test('Wireless selector changes simulated connection only, sends notification, earns achievements and releases timer', async () => {
  const f=fixture(), sent=[], unlocked=[], collected=[]
  const os={notify:async e=>sent.push(e),achievements:{unlock:async id=>unlocked.push(id),collect:async(id,value)=>collected.push([id,value])}}
  const h=harness({[osPath]:{os}},{...f.globals,fetch:()=>{throw Error('No network requests allowed')}})
  const a=await f.mount(await h.get(appPath('WirelessNetworks')))
  assert.equal(a.el.querySelectorAll('input').length,12); assert.match(a.el.textContent,/Actual browser: online/)
  a.btn('Connect').click(); await drain(); assert.equal(sent.length,1); assert.equal(sent[0].simulated,true); assert.equal(sent[0].action,'wifi93'); assert.deepEqual(unlocked,['system.wifi']); assert.equal(collected[0][0],'system.wifiroam')
  assert.match(a.el.textContent,/· Connected/); assert.equal(a.btn('Connect').disabled,true)
  a.btn('Refresh network list').click(); assert.match(a.el.textContent,/· Connected/)
  f.win.navigator.onLine=false; for(const fn of f.intervals.values())fn(); assert.match(a.el.textContent,/Actual browser: offline/)
  a.btn('Disconnect').click(); assert.match(a.el.textContent,/Simulated connection: disconnected/)
  a.controller.abort(); assert.equal(f.intervals.size,0)
})

test('Windows Update app shows persistent simulated history and requires confirmation before reload', async () => {
  const f=fixture(), sent=[];let restarts=0,confirm=false;f.win.confirm=()=>confirm
  const os={notify:async e=>sent.push(e),exec:async()=>{}}
  const h=harness({[osPath]:{os},[shutdownPath]:{restartWithUpdates:async()=>{restarts++}}},f.globals)
  const {notifications}=await h.get(inboxPath);notifications.add({source:'Windows Update',title:'Update 1 of 93 failed successfully (KB0000042)',message:'Simulated',simulated:true})
  const a=await f.mount(await h.get(appPath('WindowsUpdate93')))
  assert.match(a.el.textContent,/KB0000042/); assert.match(a.el.textContent,/failed successfully/)
  a.btn('Check for updates').click();await drain();assert.equal(sent[0].simulated,true)
  a.btn('Restart and fail successfully').click();await drain();assert.equal(restarts,0);confirm=true;a.btn('Restart and fail successfully').click();await drain();assert.equal(restarts,1)
  a.controller.abort();assert.equal(f.intervals.size,0)
})

test('actual simulated update screen logs KB and failure once, unlocks reboot achievement and prevents duplicate restart', async () => {
  const f=fixture(), unlocked=[];let reboots=0;f.win.addEventListener('ui:desktop.reboot',()=>reboots++)
  const h=harness({[settingsPath]:{getOs:async()=>({achievements:{unlock:async(id,opts)=>unlocked.push([id,opts])}})},'42/ui/layout/dialog.js':{dialog:async()=>{},alert:async()=>{}}},{...f.globals,setTimeout:fn=>{queueMicrotask(fn);return 1}})
  const {restartWithUpdates}=await h.get(shutdownPath),{notifications}=await h.get(inboxPath)
  await Promise.all([restartWithUpdates(),restartWithUpdates()]);assert.equal(reboots,1);assert.equal(notifications.list().length,1)
  const e=notifications.list()[0];assert.equal(e.source,'Windows Update');assert.equal(e.simulated,true);assert.match(e.title,/Update 1 of 93 failed successfully \(KB/);assert.match(e.message,/0x/);assert.equal(unlocked[0][0],'system.updatefailed');assert.equal(unlocked[0][1].silent,true)
})

test('nag scheduler is idempotent, defers while hidden, and emits theme messages once per theme', async () => {
  const f=fixture(), timers=new Map(), balloons=[], messages=[], collected=[];let now=0,id=0,nags=true
  class Clock extends Date {static now(){return now}}
  f.doc.documentElement.classList=new Set(['theme--cyberpunk'])
  const os={notify:async e=>messages.push(e),apps:{getManifest:()=>({})},achievements:{collect:async(id,theme)=>collected.push([id,theme])}}
  const h=harness({[settingsPath]:{getOs:async()=>os,getShellSettings:async()=>({nags})},[trayPath]:{trayBalloon:e=>balloons.push(e)}},{...f.globals,Date:Clock,setTimeout:(fn,ms)=>{timers.set(++id,{fn,ms});return id},clearTimeout:n=>timers.delete(n)})
  const {initNags}=await h.get('42/ui/desktop/shell/nags.js');initNags();initNags();assert.equal(timers.size,7);assert.equal(f.intervals.size,1)
  now=60_000;for(const fn of f.intervals.values())await fn();await drain();assert.equal(messages.length,1);assert.equal(collected[0][1],'cyberpunk')
  now=120_000;for(const fn of f.intervals.values())await fn();await drain();assert.equal(messages.length,1)
  const first=[...timers.entries()].find(([,t])=>t.ms===180_000);f.doc.hidden=true;timers.delete(first[0]);await first[1].fn();assert.equal(balloons.length,0)
  const deferred=[...timers.entries()].find(([,t])=>t.ms===60_000);assert.ok(deferred);f.doc.hidden=false;now=240_000;await deferred[1].fn();assert.equal(balloons.length,1);assert.equal(balloons[0].source,'Windows Update')
  f.doc.documentElement.classList=new Set(['theme--lcars']);now=600_000;for(const fn of f.intervals.values())await fn();await drain();assert.equal(messages.length,2)
  nags=false;f.doc.documentElement.classList=new Set(['theme--pipboy']);now=1_000_000;for(const fn of f.intervals.values())await fn();await drain();assert.equal(messages.length,2)
})

test('new native app manifests have distinct commands, actual modules and PNG icons', async () => {
  const commands=new Set()
  for(const name of ['ActionCenter','WirelessNetworks','WindowsUpdate93']) {
    const dir=path.join(root,'c/programs/system',name), manifest=JSON.parse(await readFile(path.join(dir,'app.manifest.json5'),'utf8'))
    assert.ok(!commands.has(manifest.command));commands.add(manifest.command);assert.equal(manifest.solo,true);assert.ok((await readFile(path.join(dir,manifest.module),'utf8')).includes('export function renderApp'))
    for(const size of [16,32]) { const png=await readFile(path.join(dir,`icon-${size}.png`));assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size) }
  }
  assert.deepEqual([...commands].sort(),['actioncenter','wifi93','winupdate93'])
})
