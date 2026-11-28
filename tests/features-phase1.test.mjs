// node --experimental-vm-modules --test tests/features-phase1.test.mjs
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
const drain = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }
function harness(mocks = {}, globals = {}) {
  const context = vm.createContext({ console, URL, Blob, Event, EventTarget, AbortController, performance, setTimeout, clearTimeout, queueMicrotask, ...globals })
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
    constructor(tag) { super(); this.localName = tag; this.children = []; this.parentNode = null; this._text = ''; this.value = ''; this.className = '' }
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
  doc.body = new Node('body'); doc.hidden = false; doc.createElement = t => new Node(t); doc.querySelectorAll = t => doc.body.querySelectorAll(t)
  win.name = 'desktop'; win.document = doc; win.performance = performance; win.navigator = { hardwareConcurrency: 8, onLine: true, storage: { estimate: async () => ({ usage: 1048576, quota: 104857600 }) } }; win.screen = { width: 1920, height: 1080 }; win.devicePixelRatio = 1; win.confirm = () => true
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

test('journal is bounded, immutable, newest first and safe to clear/reuse', async () => {
  const { createJournal } = await harness().get(diagnosticsPath)
  const j = createJournal(3, () => 123)
  for (let i = 0; i < 5; i++) j.record({ title: String(i), message: 'x'.repeat(2000), level: 'nonsense', simulated: i % 2 })
  const entries = j.list()
  assert.deepEqual(serial(entries.map(e => e.id)), [5, 4, 3]); assert.equal(entries[0].message.length, 1000)
  assert.equal(entries[0].level, 'info'); assert.equal(entries[0].time, 123); assert.ok(Object.isFrozen(entries[0]))
  entries.pop(); assert.equal(j.list().length, 3)
  j.clear(); assert.equal(j.list().length, 0); assert.equal(j.record({ title: 'next' }).id, 6)
  assert.throws(() => createJournal(0), /capacity/)
})

test('same desktop realm shares notification history across module instances', async () => {
  const f = fixture(); const a = await harness({}, f.globals).get(diagnosticsPath); const b = await harness({}, f.globals).get(diagnosticsPath)
  a.recordNotification('Assistant', 'C.A.R.O.L.', 'Test subject online.', { simulated: true }); b.recordNotification('Tray', 'Low Disk Space', '93 bytes free', { level: 'warning' })
  const list = a.diagnostics.list(); assert.equal(list.length, 2); assert.equal(list[0].source, 'Tray'); assert.equal(list[1].kind, 'notification'); assert.equal(list[1].simulated, true)
  assert.equal(b.diagnostics.version, 2)
})

test('boot history, errors, window events, network, long tasks and metadata counters', async () => {
  const f = fixture(); const d = await harness({}, f.globals).get(diagnosticsPath); let onChange
  const os = { releaseRevision: 'test-rev', bios: { diagnosticEvents: [{ source: 'BIOS', title: 'Earlier warning', time: 1, level: 'warning' }] }, fileIndex: { on(name, fn) { assert.equal(name, 'change'); onChange = fn } } }
  d.initDiagnostics(os); d.initDiagnostics(os); assert.equal(os.bios.diagnosticEvents.length, 0); assert.equal(d.diagnostics.list().length, 2)
  const dialog = { localName: 'ui-dialog', label: 'Test app' }; f.fire('ui:dialog.open', { target: dialog });
  f.fire('ui:dialog.close', { target: dialog }); const cancel = f.fire('ui:dialog.close', { target: dialog }); cancel.preventDefault(); await drain()
  f.fire('error', { message: 'Test error' }); f.fire('unhandledrejection', { reason: new Error('Rejected') }); f.fire('offline'); onChange(); onChange()
  f.observeLong([{ duration: 53 }, { duration: 80 }]); d.markDesktopReady(); d.markDesktopReady()
  const entries = d.diagnostics.list(); assert.equal(entries.filter(e => e.title === 'Window close requested').length, 1); assert.equal(entries.filter(e => e.title === 'Desktop ready').length, 1)
  assert.ok(entries.some(e => e.message === 'Rejected')); assert.ok(entries.some(e => e.title === 'Browser offline')); assert.ok(entries.some(e => e.title === 'Earlier warning' && e.time === 1))
  const snap = d.diagnostics.snapshot(); assert.equal(snap.indexChanges, 2); assert.equal(snap.longTaskMs, 133); assert.equal(snap.longTasks, 2); assert.equal(snap.lastLongTaskMs, 80); assert.ok(snap.desktopReady >= snap.desktopStart)
})

test('index inspector counts descriptors without reading bytes or following links, and yields', async () => {
  const { inspectIndex } = await harness().get(diagnosticsPath)
  const tree = { c: { a: 0, b: ['id', 0x13, {}], link: '/c/a', x: { c: ['id2', 0x14, {}], empty: {} } }, invalid: null }
  const before = JSON.stringify(tree); let yields = 0
  const result = await inspectIndex(tree, { chunk: 2, yieldTask: async () => { yields++ } })
  assert.deepEqual(serial(result), { directories: 3, shipped: 1, links: 1, inodes: 2, unknown: 1, drivers: { '0x13': 1, '0x14': 1 } }); assert.ok(yields >= 3); assert.equal(JSON.stringify(tree), before)
  const loop = {}; loop.self = loop; assert.equal((await inspectIndex(loop)).unknown, 1)
})

test('index scan honors cancellation, including the empty-catalog case', async () => {
  const { inspectIndex } = await harness().get(diagnosticsPath); const controller = new AbortController()
  await assert.rejects(inspectIndex({ a: 0, b: 0 }, { chunk: 1, signal: controller.signal, yieldTask: async () => controller.abort() }), { name: 'AbortError' })
  await assert.rejects(inspectIndex({}, { signal: controller.signal }), { name: 'AbortError' })
  await assert.rejects(inspectIndex({}, { chunk: 0 }), /chunk size/)
})

test('capability inspection reports real browser API absence, labels simulated printer', async () => {
  const { capabilityRows } = await harness().get(diagnosticsPath)
  const rows = capabilityRows({ navigator: { hardwareConcurrency: 4, onLine: false }, screen: { width: 800, height: 600 }, devicePixelRatio: 2 })
  assert.match(rows[0][1], /4 logical/); assert.match(rows[2][1], /Unavailable/); assert.match(rows[6][1], /offline/); assert.match(rows.at(-1)[1], /SIMULATED/)
})

test('bounded assessment reports measured work, yields and aborts', async () => {
  const { benchmark } = await harness().get(appPath('ExperienceIndigestion'))
  let t = 0, yields = 0; const r = await benchmark({ now: () => t++, batches: 3, yieldTask: async () => { yields++ } });
  assert.equal(r.operations, 150000); assert.equal(r.elapsed, 3); assert.equal(yields, 3); assert.ok(Number.isInteger(r.checksum))
  const c = new AbortController(); await assert.rejects(benchmark({ signal: c.signal, yieldTask: async () => c.abort() }), { name: 'AbortError' })
})

test('native panel waits for app.ready, suspends refreshes and disposes with app', async () => {
  const f = fixture(); const { panel } = await harness({}, f.globals).get(panelPath); let resolve; let ticks = 0; const c = new AbortController(); const app = { ready: new Promise(r => resolve = r), signal: c.signal }
  const plan = panel(app, 'Title', 'Subtitle', (root, { interval }) => interval(() => ticks++, 1000)); const el = f.doc.createElement('div'); plan.created(el); await drain(); assert.equal(ticks, 0)
  f.doc.body.append(el); resolve(); await drain(); assert.equal(ticks, 1); assert.equal(f.intervals.size, 1)
  f.doc.hidden = true; f.doc.dispatchEvent(new Event('visibilitychange')); assert.equal(f.intervals.size, 0)
  f.doc.hidden = false; f.doc.dispatchEvent(new Event('visibilitychange')); assert.equal(ticks, 2)
  c.abort(); assert.equal(f.intervals.size, 0); assert.equal(f.observers.size, 0)
})

test('Event Viewer renders and filters live notification history as text', async () => {
  const f = fixture(); const h = harness({}, f.globals); const d = await h.get(diagnosticsPath); const mod = await h.get(appPath('EventViewer'))
  d.diagnostics.record({ title: 'System event', message: 'Real' }); d.recordNotification('Assistant', 'C.A.R.O.L.', '<img onerror=alert(1)>', { simulated: true });
  const { el, controller, btn } = await f.mount(mod); assert.match(el.textContent, /System event/); assert.match(el.textContent, /<img onerror=alert\(1\)>/); assert.equal(el.querySelectorAll('img').length, 0)
  const [kind] = el.querySelectorAll('select'); kind.value = 'notification'; el.querySelectorAll('select')[1].value = 'all'; kind.dispatchEvent(new Event('input'))
  assert.doesNotMatch(el.textContent, /System eventReal/); assert.match(el.textContent, /C.A.R.O.L./)
  btn('Clear log').click(); assert.equal(d.diagnostics.list().length, 0); controller.abort(); assert.equal(f.intervals.size, 0)
})

test('Device Mangler, Performance Monitor, Storage Inspector and benchmark render native panels', async () => {
  const f = fixture(); const h = harness({ '42/api/os.js': { os: { fileIndex: { value: { c: { shipped: 0, inode: ['id', 0x13, {}] } } } } } }, f.globals)
  const device = await f.mount(await h.get(appPath('DeviceMangler'))); assert.match(device.el.textContent, /8 logical processors/); device.btn('Check for drivers').click(); assert.match(device.el.textContent, /No downloads/)
  const perf = await f.mount(await h.get(appPath('PerformanceMonitor'))); assert.match(perf.el.textContent, /Long tasks/); assert.match(perf.el.textContent, /Unsupported/)
  const storage = await f.mount(await h.get(appPath('StorageInspector'))); storage.btn('Analyze virtual disk').click(); await drain(); await new Promise(r => setTimeout(r, 5)); assert.match(storage.el.textContent, /IndexedDB1/); assert.match(storage.el.textContent, /No data modified/)
  const exp = await f.mount(await h.get(appPath('ExperienceIndigestion'))); exp.btn('Run assessment').click(); for (let i = 0; i < 100 && exp.btn('Run assessment').disabled; i++) await new Promise(r => setTimeout(r, 2)); assert.match(exp.el.textContent, /400,000 iterations/); assert.match(exp.el.textContent, /fictional/)
  for (const panel of [device, perf, storage, exp]) panel.controller.abort(); assert.equal(f.intervals.size, 0); assert.equal(f.observers.size, 0)
})

test('all new app manifests have unique commands, module and icons', async () => {
  const names = ['EventViewer','DeviceMangler','PerformanceMonitor','ExperienceIndigestion','StorageInspector']; const commands = new Set()
  for (const name of names) {
    const dir = path.join(root, 'c/programs/system', name); const manifest = JSON.parse(await readFile(path.join(dir, 'app.manifest.json5'), 'utf8'))
    assert.ok(!commands.has(manifest.command)); commands.add(manifest.command); assert.ok(manifest.categories.includes('System'))
    assert.ok((await readFile(path.join(dir, manifest.module), 'utf8')).includes('renderApp'))
    for (const size of [16, 32]) { const png = await readFile(path.join(dir, `icon-${size}.png`)); assert.equal(png.readUInt32BE(16), size); assert.equal(png.readUInt32BE(20), size) }
  }
})
