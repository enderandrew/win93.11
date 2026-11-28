// Run from the website root:
// node --experimental-vm-modules --test tests/phase1.test.mjs
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const filename = '/c/save.txt'
const desktopPath = '/c/users/windows93/config/desktop.json5'
const quota = () => new DOMException('quota exceeded', 'QuotaExceededError')
const metadata = () => ({ b: 1, a: Date.now(), c: 1, m: 1 })
const system = { env: { USER: 'windows93', HOME: '/c/users/windows93', PWD: '/' } }
let failure = 0
let gate
let indexWrites = 0
const records = new Map()
const store = {
  async get(key) { return records.get(key) },
  async set(key, value) {
    if (gate) await gate.promise
    if (failure > 0) { failure--; throw quota() }
    records.set(key, structuredClone(value))
    indexWrites++
  },
  async delete(key) { records.delete(key) },
  async fromEntries(entries) { for (const [k, v] of entries) records.set(k, structuredClone(v)) },
}
const fakeFs = {
  async read() { throw Error('not configured') },
  async writeJSON5() { throw Error('not configured') },
}
const eventTarget = new EventTarget()
let uid = 0
const cache = new Map()
const caches = {
  async has(name) { return name === 'sys42-release-test' },
  async open() { return { async match(key) { return cache.get(key)?.clone() } } },
  async match() { throw Error('cross-release lookup must not be used') },
}
const context = vm.createContext({
  console: { ...console, warn() {}, error() {} },
  File, Blob, ReadableStream, WritableStream, TextEncoder, TextDecoder, TextDecoderStream,
  URL, URLSearchParams, DOMException, Response, structuredClone, queueMicrotask,
  setTimeout, clearTimeout, EventTarget,
  addEventListener: eventTarget.addEventListener.bind(eventTarget),
  removeEventListener: eventTarget.removeEventListener.bind(eventTarget),
  requestIdleCallback: fn => setTimeout(fn, 0), cancelIdleCallback: clearTimeout,
  location: { origin: 'https://example.test' }, caches,
  localStorage: { removeItem() {} },
})
const mocks = {
  '42/api/system.js': { system },
  '42/api/db/Database.js': { Database: class { stores = { store } } },
  '42/api/env/realm/inDesktopRealm.js': { inDesktopRealm: true },
  '42/api/fs/normalizeFilename.js': { normalizeFilename: value => value.replace(/^\$HOME/, system.env.HOME).replace(/\/$/, '') || '/' },
  '42/api/uid.js': { uid: () => 'new-' + ++uid },
  '42/api/load/loadFile.js': { loadFile: async () => { throw Error('unexpected network access') } },
  '42/api/io/setFileRelativePath.js': { setFileRelativePath() {} },
  '42/lib/syntax/path/getMimetype.js': { getMimetype: () => 'text/plain' },
  '42/lib/browser/updateCache.js': { updateCache() {} },
  '42/lib/syntax/glob.js': { glob: {}, Glob: class {} },
  '42/lib/event/dispatch.js': { dispatch() {} },
  '42/api/fs.js': { fs: fakeFs },
  '42/api/env/polyfill/globalThis.requestIdleCallback.js': {},
}
const modules = new Map()
async function load(key) {
  if (modules.has(key)) return modules.get(key)
  const promise = (async () => {
    if (Object.hasOwn(mocks, key)) {
      const values = mocks[key]
      return new vm.SyntheticModule(Object.keys(values), function () {
        for (const [name, value] of Object.entries(values)) this.setExport(name, value)
      }, { context, identifier: key })
    }
    return new vm.SourceTextModule(await readFile(path.join(root, key), 'utf8'), { context, identifier: key })
  })()
  modules.set(key, promise)
  return promise
}
async function importModule(key) {
  const mod = await load(key)
  if (mod.status === 'unlinked') await mod.link((specifier, ref) => load(path.posix.normalize(path.posix.join(path.posix.dirname(ref.identifier), specifier))))
  if (mod.status === 'linked') await mod.evaluate()
  return mod.namespace
}
const { FileLocator } = await importModule('42/api/fs/FileLocator.js')
const index = new FileLocator({}, { name: 'test', delimiter: '/' })
index.value = {}
system.fileIndex = index
mocks['42/api/fileIndex.js'] = { fileIndex: index }
const { BrowserDriver } = await importModule('42/api/fs/class/BrowserDriver.js')
const drivers = new Map()
async function makeDriver(mask) {
  const driver = new BrowserDriver(async key => drivers.get(key))
  driver.mask = mask
  driver.store = new Map()
  drivers.set(mask, driver)
  await driver.init()
  return driver
}
const src = await makeDriver(0x13)
const dst = await makeDriver(0x12)
async function reset() {
  gate = undefined; failure = 0; records.clear(); index.value = {}; src.store = new Map(); dst.store = new Map()
  await index.flush()
}
async function seed(driver = src) {
  const inode = ['original', driver.mask, metadata()]
  driver.store.set('original', new File(['original bytes'], 'save.txt'))
  await index.set(filename, inode)
  return inode
}
async function textAt(driver, id) { return (await driver.store.get(id)).text() }
function deferred() { let resolve; const promise = new Promise(r => resolve = r); return { promise, resolve } }

test('mkdir existing directory preserves children; file collision rejected', async () => {
  await reset(); await seed(); await src.writeDir('/c')
  assert.equal(await textAt(src, index.get(filename)[0]), 'original bytes')
  await assert.rejects(src.writeDir(filename), { code: 'EEXIST' })
  await assert.rejects(src.writeDir(filename + '/nested'), { code: 'ENOTDIR' })
})
test('migration destination quota failure leaves original bytes and metadata', async () => {
  await reset(); const old = await seed()
  dst.store.set = () => { throw quota() }
  await assert.rejects(dst.write(filename, 'replacement'), { name: 'QuotaExceededError' })
  assert.equal(index.get(filename), old)
  assert.equal(await textAt(src, old[0]), 'original bytes')
  assert.equal(dst.store.size, 0)
})
test('migration waits for metadata commit before old bytes are removed', async () => {
  await reset(); const old = await seed(); gate = deferred()
  let finished = false
  const write = dst.write(filename, 'replacement').then(() => { finished = true })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(finished, false); assert.equal(src.store.has(old[0]), true)
  gate.resolve(); gate = undefined; await write
  assert.equal(await textAt(dst, index.get(filename)[0]), 'replacement')
  assert.equal(src.store.has(old[0]), false)
  assert.equal(records.get('value').c['save.txt'][1], dst.mask)
})
test('failed index commit restores original and discards staged bytes', async () => {
  await reset(); const old = await seed(); failure = 1
  await assert.rejects(dst.write(filename, 'replacement'), { name: 'QuotaExceededError' })
  assert.equal(index.get(filename), old); assert.equal(dst.store.size, 0)
  assert.equal(await textAt(src, old[0]), 'original bytes')
  assert.equal(records.get('value').c['save.txt'][0], old[0])
})
test('failed rollback retains both sets of bytes', async () => {
  await reset(); const old = await seed(); failure = 2
  await assert.rejects(dst.write(filename, 'replacement'), { name: 'QuotaExceededError' })
  assert.equal(index.get(filename), old); assert.equal(dst.store.size, 1)
  assert.equal(await textAt(src, old[0]), 'original bytes')
})
test('same-driver overwrite failure preserves original', async () => {
  await reset(); const old = await seed(); failure = 1
  await assert.rejects(src.write(filename, 'replacement'))
  assert.equal(index.get(filename), old); assert.equal(src.store.size, 1)
  assert.equal(await textAt(src, old[0]), 'original bytes')
})
test('delete metadata failure preserves bytes and index', async () => {
  await reset(); const old = await seed(); failure = 1
  await assert.rejects(src.delete(filename))
  assert.equal(index.get(filename), old); assert.equal(src.store.has(old[0]), true)
  await src.delete(filename); assert.equal(index.has(filename), false); assert.equal(src.store.size, 0)
})
test('missing persistent data does not erase index', async () => {
  await reset(); const old = await seed(); src.store.delete(old[0])
  await assert.rejects(src.open(filename), { code: 'EIO' })
  assert.equal(index.get(filename), old)
})
test('rename is persisted in a single index transaction; failed move rolls back', async () => {
  await reset(); const old = await seed(); const before = indexWrites
  await index.move(filename, '/c/renamed.txt')
  assert.equal(indexWrites - before, 1); assert.equal(index.has(filename), false)
  assert.equal(index.get('/c/renamed.txt'), old)
  failure = 1
  await assert.rejects(index.move('/c/renamed.txt', filename))
  assert.equal(index.get('/c/renamed.txt'), old); assert.equal(index.has(filename), false)
  await assert.rejects(index.move('/c', '/c/sub'), { code: 'EINVAL' })
})
test('OPFS staged write, append, abort and metadata rollback', async () => {
  await reset(); const old = await seed(); const bytes = new Map()
  class Handle {
    constructor(id) { this.id = id }
    async getFile() { return bytes.get(this.id) }
    async createWritable() {
      const chunks = []; const id = this.id
      return { async write(chunk) { chunks.push(chunk) }, async close() { bytes.set(id, new File(chunks, id)) }, async abort() {} }
    }
  }
  context.FileSystemFileHandle = Handle
  context.navigator = { storage: { async getDirectory() { return { async getDirectoryHandle() { return {
    async getFileHandle(id, { create } = {}) { if (!bytes.has(id)) { if (!create) throw new DOMException('missing', 'NotFoundError'); bytes.set(id, new File([], id)) } return new Handle(id) },
    async removeEntry(id) { bytes.delete(id) },
  } } } } } }
  const { driver } = await importModule('42/api/fs/driver/opfsDriver.js')
  const opfs = await driver(async mask => drivers.get(mask)); drivers.set(opfs.mask, opfs)
  failure = 1; await assert.rejects(opfs.write(filename, 'bad')); assert.equal(index.get(filename), old); assert.equal(bytes.size, 0)
  await opfs.write(filename, 'new'); assert.equal(src.store.size, 0)
  await opfs.append(filename, '!'); assert.equal(await (await opfs.open(filename)).text(), 'new!'); assert.equal(bytes.size, 1)
  const writer = (await opfs.sink(filename)).getWriter(); await writer.write('not committed'); await writer.abort()
  assert.equal(await (await opfs.open(filename)).text(), 'new!'); assert.equal(bytes.size, 1)
})
const { ConfigFile } = await importModule('42/api/os/ConfigFile.js')
const { persist, ConfigParseError } = await importModule('42/api/persist.js')
test('configuration read distinguishes parser errors from storage failures', async () => {
  fakeFs.read = async () => '{ broken'
  await assert.rejects(persist.get('/config.json5'), ConfigParseError)
  fakeFs.read = async () => { throw quota() }
  await assert.rejects(persist.get('/config.json5'), { name: 'QuotaExceededError' })
})
test('malformed configuration uses defaults and does not save implicitly', async () => {
  await reset(); await index.set('/config.json5', 0)
  fakeFs.read = async () => '{ broken'; let saves = 0
  fakeFs.writeJSON5 = async () => { saves++ }
  class Config extends ConfigFile { async postload() { await this.save({ immediate: true }) } }
  const cfg = new Config('/config.json5', { good: true }); await cfg.init()
  assert.equal(cfg.value.good, true); assert.equal(saves, 0)
  await assert.rejects(cfg.save({ immediate: true }), /not saved/); assert.equal(saves, 0)
  // Explicit reset permits replacement even if postload auto-saves.
  await cfg.reset(); assert.equal(saves, 1)
})
test('storage read failure is surfaced, no configuration reset; failed save rejects', async () => {
  await reset(); await index.set('/config.json5', 0)
  fakeFs.read = async () => { throw quota() }; let saves = 0
  fakeFs.writeJSON5 = async () => { saves++ }
  const cfg = new ConfigFile('/config.json5', { good: true }); cfg.ready.catch(() => {})
  await assert.rejects(cfg.init(), { name: 'QuotaExceededError' }); assert.equal(saves, 0)
  fakeFs.read = async () => '{good:true}'
  const valid = new ConfigFile('/config.json5'); await valid.init()
  fakeFs.writeJSON5 = async () => { throw quota() }
  await assert.rejects(valid.save({ immediate: true }), { name: 'QuotaExceededError' })
})
test('missing configuration gets defaults persisted', async () => {
  await reset(); let saves = 0; fakeFs.writeJSON5 = async () => { saves++ }
  const cfg = new ConfigFile('/config.json5', { good: true }); await cfg.init()
  assert.equal(cfg.value.good, true); assert.equal(saves, 1)
})
test('release reconciliation reads both files from the selected cache and commits revision', async () => {
  await reset(); cache.clear()
  const { CBOR } = await importModule('42/formats/data/CBOR.js')
  const { reconcileRelease } = await importModule('42/api/fs/reconcileRelease.js')
  // Objects constructed inside the VM match the production decoder's realm.
  const baseline = vm.runInContext('({ c: { users: { windows93: { config: { "desktop.json5": 0 } } }, "new.txt": 0 } })', context)
  index.value = structuredClone(baseline)
  cache.set('/files.cbor', new Response(CBOR.encode(baseline)))
  cache.set(desktopPath, new Response('{ icons: {}, wallpaper: "new" }'))
  await reconcileRelease({ revision: 'test' })
  assert.equal(records.get('releaseRevision'), 'test'); assert.equal(records.get('release').desktop.wallpaper, 'new')
  await reconcileRelease({ revision: 'test' })
})
test('reset URL code requires confirmation, exact parameter and strips trigger', async () => {
  const bios = await readFile(path.join(root, 'bios/bios.js'), 'utf8')
  assert.equal(bios, await readFile(path.join(root, 'bios/bios__original.js'), 'utf8'))
  const start = bios.indexOf('  const url = new URL(location.href)')
  const end = bios.indexOf('\n  async function start()', start)
  assert.ok(start >= 0 && end > start)
  const block = bios.slice(start, end).replace(/await import\(\s*"\.\.\/42\/lib\/browser\/resetAllData\.js\?original"\s*\)/, '({ resetAllData: mockedReset })')
  const run = async (search, accept) => {
    let calls = 0, prompts = 0, cleaned
    const sandbox = { URL, location: { href: 'https://example.test/' + search }, window: { history: { replaceState(_state, _unused, href) { cleaned = href } } }, confirmReset: () => { prompts++; return accept }, mockedReset: async () => { calls++; return [[], [], []] } }
    await vm.runInNewContext('(async () => { let isReloaded = true; ' + block + '})()', sandbox)
    return { calls, prompts, cleaned }
  }
  assert.equal((await run('?other=reset-data', true)).calls, 0)
  assert.equal((await run('?reset-data', false)).calls, 0)
  const accepted = await run('?reset-data&app=clock', true)
  assert.equal(accepted.calls, 1); assert.equal(accepted.prompts, 1); assert.equal(accepted.cleaned, 'https://example.test/?app=clock')
  assert.equal((await run('?reset-data&unregistered', true)).calls, 0)
})

// Phase 3: exercise the new batching and Blob-based sink with the Phase 1
// failure-injection fixtures, including the original copy-on-write contract.
test('bulk index batching coalesces separate tasks and waits for durable commit', async () => {
  await reset(); const before = indexWrites; gate = deferred()
  let finished = 0
  const batch = index.withWriteBatch(async () => {
    const a = index.set('/c/a', 0).then(() => finished++)
    await Promise.resolve()
    const b = index.set('/c/b', 0).then(() => finished++)
    await Promise.all([a, b])
  })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(finished, 0)
  gate.resolve(); gate = undefined; await batch
  assert.equal(finished, 2); assert.equal(indexWrites - before, 1)
  assert.deepEqual(records.get('value').c, { a: 0, b: 0 })
})
test('failed batched inode commits preserve both original files', async () => {
  await reset(); const old = await seed()
  const second = ['second', src.mask, metadata()]
  src.store.set('second', new File(['second bytes'], 'second.txt'))
  await index.set('/c/second.txt', second)
  failure = 1
  const results = await index.withWriteBatch(() => Promise.allSettled([
    dst.write(filename, 'new one'), dst.write('/c/second.txt', 'new two'),
  ]))
  assert.deepEqual(results.map(r => r.status), ['rejected', 'rejected'])
  assert.equal(index.get(filename), old); assert.equal(index.get('/c/second.txt'), second)
  assert.equal(await textAt(src, old[0]), 'original bytes')
  assert.equal(await textAt(src, second[0]), 'second bytes')
  assert.equal(records.get('value').c['save.txt'][0], old[0])
  assert.equal(records.get('value').c['second.txt'][0], second[0])
})
test('Blob sink snapshots mutable chunks and discards aborted writes', async () => {
  await reset(); const old = await seed()
  let writer = (await dst.sink(filename)).getWriter()
  const bytes = new Uint8Array([65, 66])
  await writer.write(bytes); bytes[0] = 88
  await writer.write(new Uint8Array([67])); await writer.close()
  assert.equal(await textAt(dst, index.get(filename)[0]), 'ABC')
  assert.equal(src.store.has(old[0]), false)
  const saved = index.get(filename)
  writer = (await dst.sink(filename)).getWriter()
  await writer.write(new Uint8Array([90])); await writer.abort('cancelled')
  assert.equal(index.get(filename), saved)
  assert.equal(await textAt(dst, saved[0]), 'ABC')
})
test('flush starts a pending bulk save without waiting for the batch timer', async () => {
  await reset(); const before = indexWrites
  await index.withWriteBatch(async () => {
    const pending = index.set('/c/flush.txt', 0)
    await index.flush(); await pending
    assert.equal(indexWrites - before, 1)
    assert.equal(records.get('value').c['flush.txt'], 0)
  })
})
