// node --experimental-vm-modules --test tests/phase1.test.mjs tests/phase2.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import vm from 'node:vm'

const origin = 'https://w93.example'
const READY = '/.sys42-release-ready'
const MANIFEST = '/42.release.json'
const A = 'sys42-release-'
const B = 'sys42-rollback-'
const legacy = '26/11/26,12:00:00'
const url = value => new URL(typeof value === 'string' ? value : value.url, origin).href
const backupKey = value => '/.sys42-rollback/' + encodeURIComponent(url(value))
let failPut = () => false
let failDelete = () => false
class MockCache {
  constructor(name) { this.name = name; this.entries = new Map() }
  async put(key, response) {
    if (failPut(this.name, url(key))) throw new DOMException('quota', 'QuotaExceededError')
    this.entries.set(url(key), response.clone())
  }
  async match(key) { return this.entries.get(url(key))?.clone() }
  async keys() { return [...this.entries.keys()].map(key => new Request(key)) }
}
const store = new Map()
const cacheStorage = {
  async keys() { return [...store.keys()] },
  async has(name) { return store.has(name) },
  async open(name) { if (!store.has(name)) store.set(name, new MockCache(name)); return store.get(name) },
  async delete(name) { if (failDelete(name)) throw Error('interrupted cleanup'); return store.delete(name) },
  async match(key, options) {
    if (options?.cacheName) return store.get(options.cacheName)?.match(key)
    for (const cache of store.values()) { const response = await cache.match(key); if (response) return response }
  },
}
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: true } })
globalThis.location = { origin, href: origin + '/', host: 'w93.example' }
globalThis.caches = cacheStorage
let remote, downloads, manifestFailure, manifestStatus, archiveHeaders, archiveStatus, headRequests
const logs = []
globalThis.fetch = async (request, options) => {
  if (request === MANIFEST + '?original') {
    if (manifestFailure) throw Error('offline')
    if (manifestStatus !== 200) return new Response(null, { status: manifestStatus })
    return Response.json(remote.release)
  }
  if (request === '/42.tar.gz?original') {
    if (options?.method === 'HEAD') { headRequests++; return new Response(null, { status: archiveStatus, headers: archiveHeaders }) }
    downloads++; return new Response(remote.archive, { status: archiveStatus, headers: archiveHeaders })
  }
  throw Error('Unexpected fetch: ' + request)
}
const releaseModule = await import('../bios/release.js')
const { installRelease, getInstalledRelease, rollbackRelease, repairRelease, hasReleaseUpdate } = releaseModule

// Real gzipped ustar fixture; use the production tar parser and SHA-256 logic.
function tar(files) {
  const blocks = []
  for (const [name, value] of Object.entries(files)) {
    const data = Buffer.from(value)
    const header = Buffer.alloc(512)
    header.write(name.replace(/^\//, ''), 0)
    const octal = (n, offset, length) => header.write(n.toString(8).padStart(length - 1, '0') + '\0', offset)
    octal(0o644, 100, 8); octal(0, 108, 8); octal(0, 116, 8); octal(data.length, 124, 12); octal(1700000000, 136, 12)
    header.fill(32, 148, 156); header[156] = 48; header.write('ustar\0', 257); header.write('00', 263)
    header.write([...header].reduce((a, b) => a + b, 0).toString(8).padStart(6, '0') + '\0 ', 148)
    blocks.push(header, data, Buffer.alloc((512 - data.length % 512) % 512))
  }
  blocks.push(Buffer.alloc(1024))
  return gzipSync(Buffer.concat(blocks))
}
async function fixture(version, options = {}) {
  const files = { '/files.cbor': 'files-' + version, '/apps.cbor': 'apps-' + version, '/desktop.js': 'desktop-' + version, '/empty.txt': '' }
  if (version === 'one') files['/removed.js'] = 'old'
  if (options.missing) delete files[options.missing]
  const archive = tar(files)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', archive))
  const timestamps = { '/apps.cbor': 'a'.repeat(22), '/files.cbor': 'b'.repeat(22) }
  const bytes = new TextEncoder().encode(JSON.stringify({ archive: Buffer.from(digest).toString('base64url'), timestamps }))
  const revision = Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).subarray(0, 16).toString('base64url')
  return { release: { revision, timestamps }, archive }
}
const one = await fixture('one'), two = await fixture('two'), three = await fixture('three')
function reset() { store.clear(); failPut = () => false; failDelete = () => false; remote = one; downloads = 0; manifestFailure = false; manifestStatus = archiveStatus = 200; archiveHeaders = {}; headRequests = 0; delete globalThis.sys42; navigator.onLine = true; delete navigator.serviceWorker }
async function install(fixture) { remote = fixture; return installRelease() }
async function text(key, name) { return (await cacheStorage.match(key, name ? { cacheName: name } : undefined))?.text() }

test('real tar installation verifies digest, required catalogs and empty files; repeated install skips download', async () => {
  reset(); await cacheStorage.open('pocketangband-assets'); await cacheStorage.open(legacy)
  assert.equal(await install(one), true)
  assert.equal(await text('/desktop.js'), 'desktop-one')
  assert.equal(await text('/empty.txt'), '')
  assert.equal(await text(READY), one.release.revision)
  assert.equal((await getInstalledRelease()).revision, one.release.revision)
  assert.equal(await install(one), false); assert.equal(downloads, 1)
  assert.ok(await cacheStorage.has('pocketangband-assets')); assert.ok(!await cacheStorage.has(legacy))
})
test('upgrade preserves unrelated caches and isolates previous assets from generic lookups', async () => {
  reset(); await cacheStorage.open('pwa-cache'); await install(one); await install(two)
  assert.deepEqual(await cacheStorage.keys(), ['pwa-cache', A + two.release.revision, B + one.release.revision])
  assert.equal(await text('/desktop.js'), 'desktop-two'); assert.equal(await text('/removed.js'), undefined)
  assert.equal(await text(backupKey('/removed.js'), B + one.release.revision), 'old')
  assert.equal((await getInstalledRelease()).revision, two.release.revision)
})
test('rollback restores the prior release, keeps current as the next rollback, and works offline', async () => {
  reset(); await install(one); await install(two); navigator.onLine = false
  assert.equal(await rollbackRelease(), true)
  assert.equal((await getInstalledRelease()).revision, one.release.revision)
  assert.equal(await text('/desktop.js'), 'desktop-one'); assert.equal(await text('/removed.js'), 'old')
  assert.equal(await text(backupKey('/desktop.js'), B + two.release.revision), 'desktop-two')
  assert.equal(await rollbackRelease(), true); assert.equal(await text('/desktop.js'), 'desktop-two')
})
test('third installation retains only one previous verified release', async () => {
  reset(); await install(one); await install(two); await install(three)
  assert.deepEqual(new Set(await cacheStorage.keys()), new Set([A + three.release.revision, B + two.release.revision]))
})
test('manifest failure or mismatched archive leaves the active release intact', async () => {
  reset(); await install(one); manifestFailure = true
  await assert.rejects(installRelease(), /offline/); manifestFailure = false
  remote = { release: two.release, archive: three.archive }
  await assert.rejects(installRelease(), /does not match/)
  assert.equal((await getInstalledRelease()).revision, one.release.revision)
  assert.equal(await text('/desktop.js'), 'desktop-one')
})
test('incomplete install after quota failure leaves prior release and unrelated cache', async () => {
  reset(); await install(one); await cacheStorage.open('game-cache')
  failPut = (name, key) => name === A + two.release.revision && key.endsWith('/desktop.js')
  await assert.rejects(install(two), /quota/)
  assert.ok(!await cacheStorage.has(A + two.release.revision)); assert.ok(await cacheStorage.has('game-cache'))
  assert.equal(await text('/desktop.js'), 'desktop-one')
})
test('failed rollback-copy creation cannot evict the active or previous backup', async () => {
  reset(); await install(one); await install(two)
  failPut = name => name === B + two.release.revision
  await assert.rejects(install(three), /quota/)
  assert.equal(await text('/desktop.js'), 'desktop-two')
  assert.ok(await cacheStorage.has(B + one.release.revision)); assert.ok(!await cacheStorage.has(A + three.release.revision))
})
test('archive missing required catalog is rejected even when its hash is valid', async () => {
  reset(); await install(one)
  await assert.rejects(install(await fixture('bad', { missing: '/apps.cbor' })), /missing \/apps.cbor/)
  assert.equal(await text('/desktop.js'), 'desktop-one')
})
test('startup removes incomplete and malformed active caches, not unrelated caches', async () => {
  reset(); await install(one)
  const incomplete = await cacheStorage.open(A + two.release.revision)
  await incomplete.put('/desktop.js', new Response('partial'))
  const malformed = await cacheStorage.open(A + three.release.revision)
  await malformed.put(READY, new Response('wrong'))
  await cacheStorage.open('sys42-release-unrelated-name')
  assert.equal((await getInstalledRelease()).revision, one.release.revision)
  assert.ok(!await cacheStorage.has(A + two.release.revision)); assert.ok(!await cacheStorage.has(A + three.release.revision))
  assert.ok(await cacheStorage.has('sys42-release-unrelated-name'))
})
test('interrupted activation is recovered after ready marker was committed', async () => {
  reset(); await install(one)
  failDelete = name => name === A + one.release.revision
  await assert.rejects(install(two), /interrupted cleanup/)
  failDelete = () => false
  assert.equal((await getInstalledRelease()).revision, two.release.revision)
  assert.equal(await text('/desktop.js'), 'desktop-two'); assert.ok(await cacheStorage.has(B + one.release.revision))
})
test('startup recovers backup when active cache was evicted', async () => {
  reset(); await install(one); await install(two); await cacheStorage.delete(A + two.release.revision)
  assert.equal((await getInstalledRelease()).revision, one.release.revision)
  assert.equal(await text('/desktop.js'), 'desktop-one')
})
test('concurrent install requests are serialized', async () => {
  reset(); const results = await Promise.all([install(one), install(one)])
  assert.deepEqual(results, [true, false]); assert.equal(downloads, 1)
})
test('BIOS repair affects only system cache names and worker registrations', async () => {
  reset(); await install(one); await install(two); await cacheStorage.open('game-assets'); await cacheStorage.open(legacy)
  const removed = []
  navigator.serviceWorker = { getRegistrations: async () => [
    { active: { scriptURL: origin + '/42.sw.js' }, unregister: async () => removed.push('system') },
    { active: { scriptURL: origin + '/c/games/pwa/sw.js' }, unregister: async () => removed.push('game') },
  ] }
  await repairRelease(); assert.deepEqual(await cacheStorage.keys(), ['game-assets']); assert.deepEqual(removed, ['system'])
})

// Archive-only deployment compatibility: absent manifests must not resurrect
// the old unverified timestamp-cache installer or discard unrelated caches.
test('missing manifest installs tarball with local content identity; preserves unrelated caches', async () => {
  reset(); manifestStatus = 404; archiveHeaders = { ETag: '"one"' }
  await cacheStorage.open('game-assets'); await cacheStorage.open(legacy)
  assert.equal(await install(one), true)
  const current = await getInstalledRelease()
  assert.equal(current.source, 'archive'); assert.match(current.revision, /^[\w-]{22}$/)
  assert.match(current.timestamps['/apps.cbor'], /^[\w-]{22}$/)
  assert.equal(await text('/desktop.js'), 'desktop-one')
  assert.ok(await cacheStorage.has('game-assets')); assert.ok(!await cacheStorage.has(legacy))
  assert.equal(await install(one), false)
  assert.equal((await getInstalledRelease()).revision, current.revision)
  globalThis.sys42 = { releaseRevision: current.revision }
  assert.equal(await hasReleaseUpdate(), false); assert.equal(headRequests, 1); assert.equal(downloads, 2)
  archiveHeaders = { ETag: '"two"' }; remote = two
  assert.equal(await hasReleaseUpdate(), true); assert.equal(downloads, 2)
  assert.equal(await installRelease(), true)
  assert.notEqual((await getInstalledRelease()).revision, current.revision)
  assert.equal(await text('/desktop.js'), 'desktop-two')
  assert.equal(await rollbackRelease(), true); assert.equal(await text('/desktop.js'), 'desktop-one')
})
test('manifest absence does not downgrade a previously manifest-verified release', async () => {
  reset(); await install(one); manifestStatus = 404; remote = two
  assert.equal(await installRelease(), false); assert.equal(downloads, 1)
  globalThis.sys42 = { releaseRevision: one.release.revision }
  assert.equal(await hasReleaseUpdate(), false); assert.equal(headRequests, 0)
  assert.equal(await text('/desktop.js'), 'desktop-one')
})
test('archive-only failure preserves previous release, including when catalogs are missing', async () => {
  reset(); manifestStatus = 410; await install(one); const current = await getInstalledRelease()
  archiveStatus = 404; await assert.rejects(install(two), /Missing cache tarball/)
  archiveStatus = 200; await assert.rejects(install(await fixture('bad', { missing: '/apps.cbor' })), /missing \/apps.cbor/)
  assert.equal((await getInstalledRelease()).revision, current.revision)
  assert.equal(await text('/desktop.js'), 'desktop-one')
})
test('invalid manifests and server errors never trigger archive-only fallback', async () => {
  reset(); manifestStatus = 503
  await assert.rejects(install(one), /HTTP 503/); assert.equal(downloads, 0)
  manifestStatus = 200; remote = { ...one, release: { revision: 'invalid', timestamps: {} } }
  await assert.rejects(installRelease(), /Invalid release revision/); assert.equal(downloads, 0)
})
test('archive-only headers are advisory; unchanged bytes refresh metadata without reinstall', async () => {
  reset(); manifestStatus = 404; await install(one)
  let current = await getInstalledRelease(); globalThis.sys42 = { releaseRevision: current.revision }
  assert.equal(await hasReleaseUpdate(), false); assert.equal(headRequests, 0)
  archiveHeaders = { 'Last-Modified': 'Fri, 27 Nov 2026 12:00:00 GMT' }
  assert.equal(await install(one), false)
  assert.equal((await getInstalledRelease()).archiveValidator, 'modified:Fri, 27 Nov 2026 12:00:00 GMT')
  assert.equal(await hasReleaseUpdate(), false); assert.equal(headRequests, 1)
})
test('generated manifest matches production archive verifier and archive-only identity', async () => {
  reset(); manifestStatus = 404; await install(one); const local = await getInstalledRelease()
  const dir = await mkdtemp(join(tmpdir(), 'sys42-manifest-'))
  try {
    const archive = join(dir, '42.tar.gz'), manifest = join(dir, '42.release.json')
    await writeFile(archive, one.archive)
    execFileSync(process.execPath, [fileURLToPath(new URL('../tools/generate-release-manifest.mjs', import.meta.url)), archive, manifest])
    const release = JSON.parse(await readFile(manifest, 'utf8'))
    assert.equal(release.revision, local.revision)
    assert.deepEqual(release.timestamps, local.timestamps)
    manifestStatus = 200
    assert.equal(await install({ archive: one.archive, release }), false)
    assert.equal((await getInstalledRelease()).source, undefined)
    assert.equal(downloads, 1)
    manifestStatus = 404
    assert.equal(await install(two), false)
    assert.equal(downloads, 1)
    reset(); assert.equal(await install({ archive: one.archive, release }), true)
    assert.equal((await getInstalledRelease()).revision, release.revision)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

// Load the actual Client module; substitute only browser APIs and IPC/index dependencies.
const source = await readFile(new URL('../42/api/os/network/client.js', import.meta.url), 'utf8')
class TrackedTarget extends EventTarget {
  listeners = new Map()
  addEventListener(type, fn, options) { super.addEventListener(type, fn, options); if (!this.listeners.has(type)) this.listeners.set(type, new Set()); this.listeners.get(type).add(fn) }
  removeEventListener(type, fn, options) { super.removeEventListener(type, fn, options); this.listeners.get(type)?.delete(fn) }
  count(type) { return this.listeners.get(type)?.size ?? 0 }
}
function worker(state = 'installing') { return Object.assign(new TrackedTarget(), { state, scriptURL: origin + '/42.sw.js' }) }
function registration(initial) { return Object.assign(new TrackedTarget(), initial) }
function container(register) { return Object.assign(new TrackedTarget(), { register, controller: null }) }
async function clientFixture(sw, options = {}) {
  let handshakeFail = options.handshakeFail, imports = 0, emitted = [], destroyed = 0
  const handlers = new Set()
  const context = vm.createContext({ navigator: { serviceWorker: sw, onLine: true }, location: { origin, host: 'w93.example' }, URL, setTimeout, clearTimeout, console: { warn(...args) { logs.push(args) }, debug() {} } })
  const mocks = {
    '../../env/runtime/inAutomated.js': { inAutomated: false },
    '../../ipc.js': { ipc: { bus() { return { emit(...args) { if (handshakeFail) { handshakeFail = false; throw Error('handshake failure') } emitted.push(args) }, destroy() { destroyed++ }, ask: async () => {} } } } },
    '../../fileIndex.js': { fileIndex: { on(_event, handler) { handlers.add(handler) }, off(_event, handler) { handlers.delete(handler) } } },
  }
  async function make(specifier) {
    if (!mocks[specifier]) throw Error('unexpected import ' + specifier)
    const values = mocks[specifier]
    const mod = new vm.SyntheticModule(Object.keys(values), function () { for (const [k, v] of Object.entries(values)) this.setExport(k, v) }, { context })
    await mod.link(() => {}); await mod.evaluate(); return mod
  }
  const module = new vm.SourceTextModule(source, { context, importModuleDynamically: async specifier => { imports++; return make(specifier) } })
  await module.link(make); await module.evaluate()
  return { client: module.namespace.client, handlers, emitted, get imports() { return imports }, get destroyed() { return destroyed } }
}
test('unsupported service worker does not prevent startup', async () => {
  const { client } = await clientFixture(undefined)
  assert.equal(await client.connect(), false); assert.equal(client.controller, undefined)
})
test('activation timeout removes listeners and later activation synchronizes', async () => {
  const w = worker(), reg = registration({ installing: w }), sw = container(async () => reg)
  const f = await clientFixture(sw)
  assert.equal(await f.client.connect({ timeout: 15 }), false)
  assert.equal(reg.count('updatefound'), 0); assert.equal(w.count('statechange'), 0)
  assert.equal(sw.count('controllerchange'), 1); assert.equal(f.handlers.size, 1)
  sw.controller = w; sw.dispatchEvent(new Event('controllerchange'))
  assert.equal(f.emitted[0][0], '42_SW_HANDSHAKE')
  await f.client.sync(); assert.equal(f.handlers.size, 1)
})
test('redundant installing worker fails immediately and permits retry', async () => {
  const w = worker(), reg = registration({ installing: w }), sw = container(async () => reg)
  const { client } = await clientFixture(sw)
  const pending = client.register({ timeout: 1000 })
  setTimeout(() => { w.state = 'redundant'; reg.installing = null; w.dispatchEvent(new Event('statechange')) }, 5)
  await assert.rejects(pending, /installation failed/)
  assert.equal(sw.count('controllerchange'), 0); assert.equal(w.count('statechange'), 0)
  const next = worker('activated'); sw.register = async () => registration({ active: next }); sw.controller = next
  assert.equal(await client.connect({ timeout: 15 }), true)
})
test('module registration failure falls back to bundled worker', async () => {
  const calls = [], w = worker('activated'), sw = container(async script => { calls.push(script); if (calls.length === 1) throw Error('module unsupported'); return registration({ active: w }) })
  sw.controller = w
  const { client } = await clientFixture(sw)
  assert.equal(await client.connect({ timeout: 20 }), true)
  assert.deepEqual(calls, [origin + '/42.sw.js', origin + '/42.sw.bundle.js'])
})
test('registration timeout does not start a racing bundled registration', async () => {
  let calls = 0; const sw = container(() => { calls++; return new Promise(() => {}) })
  const { client } = await clientFixture(sw)
  assert.equal(await client.connect({ timeout: 10, sync: false }), false); assert.equal(calls, 1)
  assert.equal(client.registering, undefined)
})
test('hard refresh returns promptly without a controlling worker', async () => {
  const w = worker('activated'), sw = container(async () => registration({ active: w }))
  const { client } = await clientFixture(sw)
  assert.equal(await client.connect({ timeout: 20, sync: false }), false)
  assert.equal(sw.count('controllerchange'), 0)
})
test('concurrent registration and synchronization requests coalesce', async () => {
  let calls = 0; const w = worker('activated'), sw = container(async () => { calls++; await new Promise(r => setTimeout(r, 3)); return registration({ active: w }) })
  sw.controller = w
  const f = await clientFixture(sw)
  await Promise.all([f.client.connect(), f.client.connect(), f.client.connect()])
  assert.equal(calls, 1); assert.equal(f.imports, 2); assert.equal(f.handlers.size, 1); assert.equal(f.emitted.length, 1)
})
test('failed initial handshake leaves sync retryable without duplicate listeners', async () => {
  const w = worker('activated'), sw = container(async () => registration({ active: w })); sw.controller = w
  const f = await clientFixture(sw, { handshakeFail: true })
  await assert.rejects(f.client.sync(), /handshake failure/)
  assert.equal(f.client.synced, false); assert.equal(f.handlers.size, 0); assert.equal(sw.count('controllerchange'), 0)
  await f.client.sync(); assert.equal(f.client.synced, true); assert.equal(f.handlers.size, 1); assert.equal(sw.count('controllerchange'), 1)
})

test('BIOS aliases stay identical; both desktop paths await imports and legacy installer is absent', async () => {
  const bios = await readFile(new URL('../bios/bios.js', import.meta.url), 'utf8')
  const boot = await readFile(new URL('../bios/boot.js', import.meta.url), 'utf8')
  assert.equal(bios, await readFile(new URL('../bios/bios__original.js', import.meta.url), 'utf8'))
  assert.equal(boot, await readFile(new URL('../bios/boot__original.js', import.meta.url), 'utf8'))
  assert.match(bios, /await import\("\.\.\/desktop\.js"\)/)
  assert.match(bios, /await boot\(\{ splash \}\)/)
  assert.match(boot, /await import\("\.\.\/desktop\.js"\)/)
  assert.doesNotMatch(boot, /42\.tar\.gz|caches\.delete|requestIdleCallback/)
  assert.match(bios, /forceUpdate \|\| !isReloaded/)
  const desktop = await readFile(new URL('../desktop.js', import.meta.url), 'utf8')
  assert.doesNotMatch(desktop, /loadCSS\(/); assert.match(desktop, /await os\.desktop\.loaded\?\.\(\)/)
})

test('transient cache read failure is not treated as an invalid release', async () => {
  reset(); await install(one)
  const cache = await cacheStorage.open(A + one.release.revision)
  const originalMatch = cache.match
  cache.match = async () => { throw Error('temporary storage failure') }
  await assert.rejects(getInstalledRelease(), /temporary storage failure/)
  assert.ok(await cacheStorage.has(A + one.release.revision))
  cache.match = originalMatch
  assert.equal((await getInstalledRelease()).revision, one.release.revision)
})

test('controller activation resolves registration and cleans temporary listeners', async () => {
  const w = worker('installing'), reg = registration({ installing: w }), sw = container(async () => reg)
  const f = await clientFixture(sw)
  const pending = f.client.connect({ timeout: 100 })
  setTimeout(() => { sw.controller = w; sw.dispatchEvent(new Event('controllerchange')) }, 5)
  assert.equal(await pending, true)
  assert.equal(sw.count('controllerchange'), 1); assert.equal(reg.count('updatefound'), 0)
  assert.equal(w.count('statechange'), 0)
})

// Execute boot.js itself with controllable dynamic imports; no real DOM is needed.
async function bootFixture({ failDesktop = false, splashStalls = false } = {}) {
  const code = await readFile(new URL('../bios/boot.js', import.meta.url), 'utf8')
  let removed = 0, splashRemoved = 0, splashStarted = 0, stylesLoaded = 0
  const desktop = { async removeBoot() { removed++ } }
  const bios = { el: { append() {} }, traceHeader() {} }
  const context = vm.createContext({ window: { sys42: { bios, desktop } }, document: { querySelector() { return { remove() { splashRemoved++ } } } }, AbortController, console: { warn() {} }, setTimeout: (fn, timeout) => setTimeout(fn, Math.min(timeout, 12)), clearTimeout })
  async function synthetic(values) {
    const m = new vm.SyntheticModule(Object.keys(values), function () { for (const [k, v] of Object.entries(values)) this.setExport(k, v) }, { context })
    await m.link(() => {}); await m.evaluate(); return m
  }
  const mod = new vm.SourceTextModule(code, { context, importModuleDynamically: async specifier => {
    if (specifier === './splash.js') return synthetic({ splash() { splashStarted++; return splashStalls ? new Promise(() => {}) : Promise.resolve() } })
    if (specifier === '../desktop.js') {
      if (failDesktop) throw Error('desktop import failed')
      await desktop.loaded(); return synthetic({})
    }
    throw Error('unexpected import ' + specifier)
  } })
  await mod.link(() => synthetic({ loadDesktopStyle() { stylesLoaded++; return Promise.resolve() } })); await mod.evaluate()
  return { boot: mod.namespace.boot, get removed() { return removed }, get splashRemoved() { return splashRemoved }, get splashStarted() { return splashStarted }, get stylesLoaded() { return stylesLoaded } }
}
test('no-splash boot awaits actual desktop initialization', async () => {
  const f = await bootFixture(); await f.boot({ splash: false })
  assert.equal(f.removed, 1); assert.equal(f.splashStarted, 0); assert.equal(f.stylesLoaded, 1)
})
test('failed desktop import rejects boot instead of being swallowed', async () => {
  const f = await bootFixture({ failDesktop: true }); await assert.rejects(f.boot({ splash: false }), /desktop import failed/)
  assert.equal(f.removed, 0); assert.equal(f.splashRemoved, 1)
})
test('stalled optional splash is bounded and cleaned up', async () => {
  const f = await bootFixture({ splashStalls: true }); await f.boot({ splash: true })
  assert.equal(f.splashStarted, 1); assert.equal(f.removed, 1); assert.equal(f.splashRemoved, 1)
})
