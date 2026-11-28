const READY = "/.sys42-release-ready"
const MANIFEST = "/42.release.json"
const ACTIVE = "sys42-release-"
const BACKUP = "sys42-rollback-"
const BACKUP_PATH = "/.sys42-rollback/"
const REVISION = /^[\w-]{22}$/
const LEGACY = /^\d{2}\/\d{2}\/\d{2},\d{2}:\d{2}:\d{2}$/

function isReleaseName(name, prefix = ACTIVE) {
  return name.startsWith(prefix) && REVISION.test(name.slice(prefix.length))
}

function validRelease(release) {
  const { revision, timestamps } = release ?? {}
  return typeof revision === "string" && REVISION.test(revision) &&
    timestamps && typeof timestamps === "object" && !Array.isArray(timestamps) &&
    Object.entries(timestamps).every(([path, hash]) =>
      path.startsWith("/") && typeof hash === "string" && REVISION.test(hash),
    )
}

function toBase64URL(bytes) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "")
}

async function getRelease() {
  const response = await fetch(`${MANIFEST}?original`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  })
  // Older deployments publish only the tarball. A missing manifest is not
  // a failed integrity check; other HTTP errors and malformed manifests are.
  if (response.status === 404 || response.status === 410) return null
  if (!response.ok) throw new Error(`Could not fetch release manifest: HTTP ${response.status}`)
  const release = await response.json()
  if (!validRelease(release)) throw new Error("Invalid release revision")
  return { revision: release.revision, timestamps: release.timestamps }
}

// The archive-only compatibility path has no independently published digest.
// Use its actual bytes to identify the release and conservatively invalidate
// application/file catalog metadata when any part of the archive changes.
function archiveValidator(response) {
  const etag = response.headers.get("ETag")
  if (etag) return `etag:${etag}`
  const modified = response.headers.get("Last-Modified")
  return modified ? `modified:${modified}` : null
}

async function identifyArchive(archive, release, response) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", archive))
  const archiveHash = toBase64URL(digest)
  const hash = toBase64URL(digest.subarray(0, 16))
  const timestamps = release?.timestamps ?? {
    "/apps.cbor": hash,
    "/files.cbor": hash,
    "/c/programs": hash,
  }
  const metadata = new TextEncoder().encode(
    JSON.stringify({ archive: archiveHash, timestamps }),
  )
  const releaseDigest = await crypto.subtle.digest("SHA-256", metadata)
  const revision = toBase64URL(new Uint8Array(releaseDigest).subarray(0, 16))
  if (release && revision !== release.revision) {
    throw new Error("Archive does not match release manifest")
  }
  return release ?? {
    revision, timestamps, source: "archive", archiveValidator: archiveValidator(response),
  }
}

// Serialize installs and recovery across tabs where Web Locks is supported.
// The local queue also protects concurrent calls in browsers without Web Locks.
let pending = Promise.resolve()
function exclusive(fn) {
  const next = pending.then(() => navigator.locks
    ? navigator.locks.request("sys42-release-management", fn)
    : fn())
  pending = next.catch(() => {})
  return next
}

function backupKey(url) {
  return BACKUP_PATH + encodeURIComponent(new URL(url, location.origin).href)
}

function keyFor(path, backup) {
  return backup ? backupKey(path) : path
}

async function readReady(name, prefix = ACTIVE) {
  if (!isReleaseName(name, prefix) || !(await caches.has(name))) return null
  const cache = await caches.open(name)
  const backup = prefix === BACKUP
  const marker = await cache.match(keyFor(READY, backup))
  if (!marker?.ok || await marker.text() !== name.slice(prefix.length)) return null
  const response = await cache.match(keyFor(MANIFEST, backup))
  if (!response?.ok) return null
  let release
  try { release = await response.json() }
  catch (error) {
    if (error instanceof SyntaxError) return null
    throw error // storage/read failure is not evidence of an invalid cache
  }
  if (!validRelease(release) || release.revision !== name.slice(prefix.length)) return null
  // These are required by filesystem and application reconciliation.
  for (const path of ["/files.cbor", "/apps.cbor"]) {
    if (!(await cache.match(keyFor(path, backup)))?.ok) return null
  }
  return { name, cache, release }
}

async function readyEntries(prefix = ACTIVE) {
  const entries = []
  for (const name of await caches.keys()) {
    if (!isReleaseName(name, prefix)) continue
    const entry = await readReady(name, prefix)
    if (entry) entries.push(entry)
  }
  return entries
}

// Rollback uses encoded request URLs so caches.match(realAssetURL) cannot
// accidentally pick an old asset, even if the worker searches all caches.
async function backupRelease(entry) {
  const name = BACKUP + entry.release.revision
  if (await readReady(name, BACKUP)) return name
  await caches.delete(name)
  const backup = await caches.open(name)
  try {
    for (const request of await entry.cache.keys()) {
      if (request.url === new URL(READY, location.origin).href) continue
      const response = await entry.cache.match(request)
      if (!response) throw new Error("Release changed during backup")
      await backup.put(backupKey(request.url), response)
    }
    await backup.put(backupKey(READY), new Response(entry.release.revision))
    if (!(await readReady(name, BACKUP))) throw new Error("Rollback copy is incomplete")
    return name
  } catch (error) {
    await caches.delete(name)
    throw error
  }
}

async function finishActivation(current, previous) {
  // Do not remove any active cache until its rollback copy is complete.
  const keep = previous && await backupRelease(previous)
  for (const name of await caches.keys()) {
    if (name !== current.name && (isReleaseName(name) || LEGACY.test(name))) {
      await caches.delete(name)
    }
  }
  // Retain one previous release; on ordinary startup preserve it.
  if (keep) {
    for (const name of await caches.keys()) {
      if (isReleaseName(name, BACKUP) && name !== keep) await caches.delete(name)
    }
  }
}

async function recoverActive() {
  const entries = await readyEntries()
  const current = entries.at(-1)
  if (current) {
    // Recover a crash after publishing a ready marker but before pruning.
    await finishActivation(current, entries.at(-2))
    return current
  }
  for (const name of await caches.keys()) {
    if (isReleaseName(name)) await caches.delete(name)
  }
  // If the active cache was evicted, recover the last complete backup.
  const backup = (await readyEntries(BACKUP)).at(-1)
  if (backup) return restoreBackup(backup)
  return null
}

async function restoreBackup(backup, previous) {
  const name = ACTIVE + backup.release.revision
  await caches.delete(name)
  const cache = await caches.open(name)
  try {
    const prefix = new URL(BACKUP_PATH, location.origin).href
    for (const request of await backup.cache.keys()) {
      if (request.url === new URL(backupKey(READY), location.origin).href) continue
      if (!request.url.startsWith(prefix)) throw new Error("Invalid rollback key")
      const url = new URL(decodeURIComponent(request.url.slice(prefix.length)))
      if (url.origin !== location.origin) throw new Error("Invalid rollback origin")
      const response = await backup.cache.match(request)
      if (!response) throw new Error("Rollback data missing")
      await cache.put(url.href, response)
    }
    if (previous) await backupRelease(previous)
    await cache.put(READY, new Response(backup.release.revision))
    const current = await readReady(name)
    if (!current) throw new Error("Restored release is incomplete")
    await finishActivation(current, previous)
    // The restored revision is active, not its own rollback candidate.
    await caches.delete(backup.name)
    return current
  } catch (error) {
    // Once ready, keep the complete cache if pruning was interrupted.
    if (!(await readReady(name))) await caches.delete(name)
    throw error
  }
}

export async function getInstalledRelease() {
  if (!globalThis.caches) return null
  return exclusive(async () => (await recoverActive())?.release ?? null)
}

/** Restore the previous installed system assets, not user files or settings. */
export async function rollbackRelease() {
  if (!globalThis.caches) return false
  return exclusive(async () => {
    const current = await recoverActive()
    const backup = (await readyEntries(BACKUP))
      .filter((entry) => entry.release.revision !== current?.release.revision).at(-1)
    if (!backup) return false
    await restoreBackup(backup, current)
    return true
  })
}

/** Install and verify a release before the desktop starts. */
export async function installRelease() {
  if (!globalThis.caches) return false
  return exclusive(async () => {
    const previous = await recoverActive()
    const manifest = await getRelease()
    if (manifest && previous?.release.revision === manifest.revision) {
      // A matching published manifest confirms the locally derived identity.
      if (previous.release.source === "archive") {
        await previous.cache.put(MANIFEST, Response.json(manifest))
      }
      return false
    }
    // Do not silently downgrade a manifest-verified installation if its
    // published manifest disappears. Existing tarball-only deployments may
    // continue using locally identified archives.
    if (!manifest && previous && previous.release.source !== "archive") return false

    const response = await fetch("/42.tar.gz?original", { cache: "no-store" })
    if (!response.ok) throw new Error("Missing cache tarball")
    const archive = await response.arrayBuffer()
    const release = await identifyArchive(archive, manifest, response)
    const { revision } = release
    if (previous?.release.revision === revision) {
      // Refresh the advisory server validator if only the headers changed.
      if (!manifest && previous.release.archiveValidator !== release.archiveValidator) {
        await previous.cache.put(MANIFEST, Response.json(release))
      }
      return false
    }

    const [{ tarExtractPipe }, { getExtname }, { extnames }] = await Promise.all([
      import("../42/formats/compression/tar/tarExtractPipe.js"),
      import("../42/lib/syntax/path/getExtname.js"),
      import("../42/lib/constant/FILE_TYPES.js"),
    ])
    const name = ACTIVE + revision
    await caches.delete(name)
    const cache = await caches.open(name)
    try {
      for await (const entry of new Blob([archive]).stream()
        .pipeThrough(tarExtractPipe({ gzip: true }))) {
        if (!entry || entry.type !== "file") continue
        const { name: filename, size, file, mtime } = entry
        const url = new URL(filename, location.origin)
        if (url.origin !== location.origin || url.pathname === READY ||
          url.pathname.startsWith(BACKUP_PATH)) {
          throw new Error(`Invalid release archive path: ${filename}`)
        }
        if (url.pathname === MANIFEST) continue
        const type = extnames[getExtname(filename)]
        const headers = {
          "Accept-Ranges": "bytes",
          "Content-Type": type
            ? type.mimetype + (type.charset ? `; charset=${type.charset}` : "")
            : "application/octet-stream",
          "Content-Length": size,
          "Cross-Origin-Opener-Policy": "same-origin",
          "Cross-Origin-Embedder-Policy": "credentialless",
        }
        if (mtime) headers["Last-Modified"] = new Date(mtime).toUTCString()
        await cache.put(url.href, new Response(file ?? new Blob(), { headers }))
      }
      for (const path of ["/files.cbor", "/apps.cbor"]) {
        if (!(await cache.match(path))?.ok) throw new Error(`Release archive missing ${path}`)
      }
      await cache.put(MANIFEST, Response.json(release))
      if (previous) await backupRelease(previous)
      // Last write is the commit marker. Before it, the old cache stays live.
      await cache.put(READY, new Response(revision))
      await finishActivation({ name, cache, release }, previous)
    } catch (error) {
      if (!(await readReady(name))) await caches.delete(name)
      throw error
    }
    return true
  })
}

/** Clear only system-owned caches (and system workers) for BIOS repair. */
export async function repairRelease() {
  return exclusive(async () => {
    if (globalThis.caches) {
      for (const name of await caches.keys()) {
        if (isReleaseName(name) || isReleaseName(name, BACKUP) || LEGACY.test(name)) {
          await caches.delete(name)
        }
      }
    }
    if (navigator.serviceWorker) {
      for (const reg of await navigator.serviceWorker.getRegistrations()) {
        const workers = [reg.active, reg.waiting, reg.installing].filter(Boolean)
        if (workers.some(worker => {
          const url = new URL(worker.scriptURL)
          return url.origin === location.origin && ["/42.sw.js", "/42.sw.bundle.js"].includes(url.pathname)
        })) await reg.unregister()
      }
    }
  })
}

/** Check the manifest or advisory archive headers without downloading the tarball. */
export async function hasReleaseUpdate() {
  if (!navigator.onLine || !globalThis.caches) return false
  const revision = globalThis.sys42?.releaseRevision
  const manifest = await getRelease()
  if (manifest) return manifest.revision !== revision
  const current = revision && await readReady(ACTIVE + revision)
  if (current?.release.source !== "archive" || !current.release.archiveValidator) return false
  // HEAD is only an update hint. The actual downloaded bytes determine the
  // revision on the next installation. Servers without validators are checked
  // on normal non-reload boots instead.
  const response = await fetch("/42.tar.gz?original", {
    method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) return false
  const validator = archiveValidator(response)
  const old = current.release.archiveValidator
  // A server may expose different headers for HEAD and GET; do not report an
  // update based only on a change in the kind of validator returned.
  return Boolean(validator && validator.split(":", 1)[0] === old.split(":", 1)[0] && validator !== old)
}

/** Check after startup without changing the running release. */
export async function checkRelease() {
  if (!(await hasReleaseUpdate())) return
  const { confirm } = await import("../42/ui/layout/dialog.js")
  if (await confirm({
    label: "Update Available",
    message: "%md **An update is available.**\n  Save your work before restarting.",
    icon: "apps/install",
    agree: "Restart to update",
    decline: "Later",
  })) {
    // A same-URL navigation may be classified as reload; explicitly request installation.
    const url = new URL(location.href)
    url.searchParams.set("sys42-update", "1")
    location.assign(url.href)
  }
}
