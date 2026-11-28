import { ipc } from "./42/api/ipc.js"
import { FileIndex } from "./42/api/fs/FileIndex.js"
import { getDriver } from "./42/api/fs/getDriver.js"
import { getPathInfo } from "./42/lib/syntax/path/getPathInfo.js"
import { Database } from "./42/api/db/Database.js"

// eslint-disable-next-line prefer-destructuring
const self = /** @type {ServiceWorkerGlobalScope} */ (
  /** @type {unknown} */ (globalThis.self)
)

// [1] TODO: check if needed https://web.dev/articles/sw-range-requests
// https://github.com/GoogleChrome/workbox/blob/v7/packages/workbox-range-requests/src/createPartialResponse.ts

const MAX_CACHE_SIZE = 1.5 * 1024 ** 2 // 1.5 MiB

// Bump this after a deploy to make every visitor drop the files cached by
// the previous version (keep it in sync with 42.sw.bundle.js).
const CACHE_VERSION = 1
const CACHE_NAME = `fetched-v${CACHE_VERSION}`

async function dropOldCaches() {
  try {
    for (const key of await caches.keys()) {
      if (key !== CACHE_NAME && (key === "fetched" || key.startsWith("fetched-v"))) {
        await caches.delete(key)
      }
    }
  } catch (err) {
    d("🛰️💥 cache cleanup error", err)
  }
}

let db
let state
let fileIndex

const debug = 1
const d = debug ? (...args) => console.debug(t(), ...args) : () => {}
const dd = debug > 1 ? (...args) => console.debug(t(), ...args) : () => {}

function t(date) {
  if (!date) date = new Date()
  else if (typeof date === "number") date = new Date(date)
  return `${date.toLocaleTimeString("zh-CN")}`
}

async function getFileIndex() {
  if (fileIndex) return
  db ??= new Database({ name: "fileindex" })

  const res = await db.store.get("value").catch((err) => {
    d("🛰️💥 database error", err)
  })

  if (res) {
    fileIndex ??= new FileIndex()
    fileIndex.value = res
    state = "handshake-completed"
    d("🛰️ fileindex synced")
  } else {
    d("🛰️💥 fileindex empty")
  }
}

ipc
  .on("42_SW_HANDSHAKE", () => getFileIndex())
  .on("42_SW_WAKE", async () => {
    await getFileIndex()
    d("🛰️ wake")
  })
  .on("42_FILEINDEX_CHANGE", async (filename, mode, inode) => {
    try {
      await fileIndex?.[mode](filename, inode)
    } catch (err) {
      d(`🛰️💥 42_FILEINDEX_CHANGE error`, err)
    }
  })

// Immediate page control

self.addEventListener("install", () => {
  d("🛰️ install")
  state = "install"
  self.skipWaiting()
})
self.addEventListener("activate", (e) => {
  d("🛰️ activate")
  state = "activate"
  e.waitUntil(Promise.all([self.clients.claim(), dropOldCaches()]))
})

const REQUEST_INIT_KEYS = [
  "cache",
  "credentials",
  "headers",
  "integrity",
  "keepalive",
  "method",
  "mode",
  "priority",
  "redirect",
  "referrer",
  "referrerPolicy",
  "signal",
]

async function cloneRequest(url, request, requestInit = {}) {
  if (!requestInit.body) {
    let body
    if (request.headers.get("Content-Type")) body = await request.blob()
    requestInit.body = body
  }

  for (const key of REQUEST_INIT_KEYS) requestInit[key] ??= request[key]

  // A page or iframe load has the mode "navigate", which a Request can't be
  // built with (it throws): symlinked files failed to open in a window.
  if (requestInit.mode === "navigate") {
    requestInit.mode =
      new URL(url, location.origin).origin === location.origin
        ? "same-origin"
        : "cors"
  }

  return new Request(url, requestInit)
}

// Cached files are keyed by pathname alone (so "index.html?foo" still works
// offline), which means only responses that are the same for every request
// to that path may be kept.
function isStorable(req, res, pathname) {
  // a POST or HEAD answer must never be served to a later GET
  if (req.method !== "GET") return false
  // no partial content, redirects or opaque responses
  if (res.status !== 200 || (res.type !== "basic" && res.type !== "cors")) {
    return false
  }
  if (pathname === "/42.tar.gz" || pathname.startsWith("/42_DEV")) return false
  if (/no-store|private/i.test(res.headers.get("Cache-Control") ?? "")) {
    return false
  }
  // Static files come with a validator. Script output (PHP…) usually has
  // none and depends on its query string: never cache it.
  if (!res.headers.has("ETag") && !res.headers.has("Last-Modified")) {
    return false
  }
  const length = res.headers.get("Content-Length")
  return length === null || Number(length) < MAX_CACHE_SIZE
}

async function store(pathname, res) {
  try {
    if (res.headers.get("Content-Length") === null) {
      // chunked or compressed: the size is only known once it's read
      const blob = await res.blob()
      if (blob.size >= MAX_CACHE_SIZE) return
      res = new Response(blob, {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers,
      })
    }
    const cache = await caches.open(CACHE_NAME)
    await cache.put(pathname, res)
  } catch (err) {
    d("🛰️💥 cache store error", pathname, err)
  }
}

// [1] "Accept-Ranges: bytes" is announced for the files of the virtual
// filesystem, so honor it: Safari won't play audio or video without a 206,
// and it's what makes seeking in a big file cheap.
function respondWithBlob(range, blob, headers) {
  const { size } = blob
  // one range only ("bytes=0-99", "bytes=100-", "bytes=-100"); anything
  // else gets the whole file, which is always a valid answer
  const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : undefined

  const backwards =
    match && match[1] !== "" && match[2] !== "" && Number(match[2]) < Number(match[1])

  if (!match || (match[1] === "" && match[2] === "") || backwards) {
    headers["Content-Length"] = size
    return new Response(blob, { headers })
  }

  let start
  let end
  if (match[1] === "") {
    // the last N bytes
    const suffix = Number(match[2])
    start = Math.max(0, size - suffix)
    end = suffix === 0 ? -1 : size - 1
  } else {
    start = Number(match[1])
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1)
  }

  if (start > end || start >= size) {
    headers["Content-Range"] = `bytes */${size}`
    headers["Content-Length"] = 0
    return new Response(null, { headers, status: 416 })
  }

  headers["Content-Range"] = `bytes ${start}-${end}/${size}`
  headers["Content-Length"] = end - start + 1
  return new Response(blob.slice(start, end + 1, blob.type), {
    headers,
    status: 206,
  })
}

async function fromCacheOrNetwork(req, pathname, forcePathname) {
  let res
  if (req.method === "GET" || req.method === "HEAD") {
    res = await caches.match(pathname)
    if (res) return res
  }

  if (forcePathname) req = await cloneRequest(pathname, req)
  res =
    req.destination === "iframe"
      ? await fetch(req, {
          credentials: "same-origin",
          headers: {
            "Sec-Fetch-Dest": req.destination,
            "X-Sec-Fetch-Dest": req.destination,
          },
        })
      : await fetch(req, { credentials: "same-origin" })

  if (isStorable(req, res, pathname)) store(pathname, res.clone())

  return res
}

let handshakeRequestPromise
self.addEventListener("fetch", (e) => {
  const req = e.request
  let { origin, pathname, searchParams } = new URL(req.url)

  // if (searchParams.has("clear-site-data")) {
  //   if (searchParams.has("empty")) return false
  //   headers["Clear-Site-Data"] = '"cache", "storage"'
  // }

  // if (req.destination === "iframe") console.log("🛰️ iframe:", req)

  if (
    origin !== location.origin ||
    (searchParams.has("original") && navigator.onLine) ||
    pathname.startsWith("/shop")
  ) {
    return
  }

  try {
    pathname = decodeURI(pathname)
  } catch {}
  if (pathname.endsWith("/")) pathname += "index.html"

  if (
    (pathname === "/index.html" || pathname === "/42.system.js") &&
    navigator.onLine
  ) {
    return
  }

  e.respondWith(
    (async () => {
      if (!fileIndex) {
        dd(`🛰️ state: ${state}`)
        if (state) return fromCacheOrNetwork(req, pathname)

        // If `state` is undefined the service worker was resumed
        // from an sleeping state. We need to request fileIndex again.
        handshakeRequestPromise ??= getFileIndex()
        await handshakeRequestPromise
        if (!fileIndex) {
          state = "handshake-failed"
          d("🛰️ handshake failed")
          return fromCacheOrNetwork(req, pathname)
        }
      }

      handshakeRequestPromise = undefined

      let inode = fileIndex.get(pathname)
      if (!inode) return fromCacheOrNetwork(req, pathname)

      // Check if symlink
      if (typeof inode === "string") {
        pathname = inode
        if (
          pathname.startsWith("http://") ||
          pathname.startsWith("https://") ||
          pathname.startsWith("//")
        ) {
          return fromCacheOrNetwork(req, pathname, true)
        }
        inode = fileIndex.get(pathname)
        if (!inode) return fromCacheOrNetwork(req, pathname, true)
      }

      const { headers } = getPathInfo(pathname, {
        headers: {
          "Accept-Ranges": "bytes", // [1]
          "Cross-Origin-Opener-Policy": "same-origin",
          "Cross-Origin-Embedder-Policy": "credentialless",
        },
      })

      try {
        const driver = await getDriver(inode[1])
        const blob = await driver.open(pathname)
        return respondWithBlob(req.headers.get("Range"), blob, headers)
      } catch (err) {
        const status = err.errno === 2 ? 404 : 500
        return new Response(err, { headers, status })
      }
    })(),
  )
})

self.addEventListener("error", (e) => {
  d("🛰️💥 error", e)
})

self.addEventListener("unhandledrejection", (e) => {
  d("🛰️💥 unhandled rejection", e)
})
