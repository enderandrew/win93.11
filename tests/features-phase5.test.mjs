// node --experimental-vm-modules --test tests/features-phase5.test.mjs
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
  doc.body = new Node('body'); doc.documentElement = doc.body; doc.documentElement.classList = new Set(['theme--cyberpunk']); doc.hidden = false; doc.createElement = t => new Node(t); doc.createComment = () => new Node('#comment'); doc.querySelectorAll = t => doc.body.querySelectorAll(t); doc.querySelector = t => doc.querySelectorAll(t)[0] ?? null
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


const editionsPath = '42/ui/desktop/shell/editions.js'
const shell = '42/ui/desktop/shell/'
test('edition catalog covers existing theme messages and uses a safe fallback', async () => {
  const h = harness(); const {EDITIONS, editionFor, activeEdition, editionReaction} = await h.get(editionsPath); const {THEME_MESSAGES} = await h.get(shell+'parodyCatalog.js'); const {ACTION_COMMANDS} = await h.get('42/api/os/notifications.js');
  assert.deepEqual(Object.keys(EDITIONS).sort(), Object.keys(THEME_MESSAGES).sort());
  assert.equal(editionFor('constructor').name, 'Premium Edition'); assert.equal(editionFor('__proto__').key,'default');
  assert.equal(activeEdition({classList:['themed','theme--cyberpunk']}).key,'cyberpunk');
  for (const e of Object.values(EDITIONS)) { assert.ok(Object.isFrozen(e)); assert.ok(ACTION_COMMANDS.includes(e.action)); assert.ok(editionReaction(e.key,e.action).includes(e.source)); assert.equal(editionReaction(e.key,'not-a-command'),undefined) }
})
test('Edition Explorer updates branding, links support, records notifications, and disposes observer', async () => {
  const f=fixture(), notes=[], launched=[], collected=[], unlocked=[];
  const h=harness({'42/api/os.js':{os:{apps:{getManifest:()=>({})},exec:async c=>launched.push(c),notify:async n=>notes.push(n)}},'42/api/os/achievements.js':{achievements:{collect:async (...x)=>collected.push(x),unlock:async id=>unlocked.push(id)}}},f.globals);
  const app=await f.mount(await h.get(appPath('EditionExplorer93')));
  assert.ok(app.el.textContent.includes('Neuromancer Edition'));
  app.btn('Edition support').click(); await drain(); assert.equal(launched[0],'wifi93');
  app.btn('Request an edition message').click(); await drain(); assert.equal(notes[0].action,'wifi93'); assert.deepEqual(collected[0],['system.editionMessages','cyberpunk']);
  f.doc.documentElement.classList=new Set(['theme--lcars']); for(const o of [...f.observers]) o.fn([]);
  assert.ok(app.el.textContent.includes('Starfleet Edition'));
  app.btn('Edition support').click(); await drain(); assert.equal(launched[1],'devmangler');
  for(let i=0;i<6;i++) app.btn('Build 93.11').click(); await drain();
  assert.deepEqual(unlocked,['system.build42']); assert.equal(notes.filter(n=>n.title==='Build 42 unlocked').length,1);
  app.controller.abort(); assert.equal(f.observers.size,0);
})
test('new native application manifest and integration points are present', async () => {
  const manifest=JSON.parse(await readFile(path.join(root,'c/programs/system/EditionExplorer93/app.manifest.json5'),'utf8')); assert.equal(manifest.command,'editions93');
  for (const file of [manifest.module,manifest.about,'icon-16.png','icon-32.png']) assert.ok((await readFile(path.join(root,'c/programs/system/EditionExplorer93',file))).length);
  const tips=await readFile(path.join(root,shell,'assistantLines.js'),'utf8'); assert.match(tips,/Edition Explorer.*editions93/);
  const catalog=await readFile(path.join(root,'42/api/os/achievements/catalog.js'),'utf8'); for(const id of ['system.build42','system.featureTour','system.editionExplorer','system.editionMessages']) assert.ok(catalog.includes(id));
})
