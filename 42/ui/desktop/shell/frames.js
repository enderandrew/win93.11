// Same-origin frame documents are discovered on insertion and navigation.
// Track document identity: navigating a frame creates a fresh document.
const watchers = new Map()
const hooked = new WeakMap()
let started = false

function visit(frameEl, deep = false) {
  let doc
  try { doc = frameEl.contentDocument } catch { return }
  if (!doc?.defaultView) return
  for (const [fn, seen] of watchers) {
    if (seen.has(doc)) continue
    seen.add(doc)
    try { fn(doc.defaultView, doc, frameEl) } catch {}
  }
  const fresh = hook(doc)
  if (fresh || deep) scan(doc, deep)
}

function scan(root, deep = false) {
  try { for (const el of root.querySelectorAll("iframe")) visit(el, deep) }
  catch {} // a nested frame may navigate while we inspect it
}

function hook(doc) {
  if (hooked.has(doc)) return false
  const onLoad = (event) => {
    if (event.target?.localName === "iframe") visit(event.target)
  }
  doc.addEventListener("load", onLoad, true)
  let observer
  if (typeof MutationObserver !== "undefined") {
    observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1 || !node.isConnected) continue
          if (node.localName === "iframe") visit(node)
          else if (node.childElementCount) scan(node)
        }
      }
    })
    observer.observe(doc, { childList: true, subtree: true })
  }
  hooked.set(doc, observer)
  // Observers and listeners are owned by their document, not a strong
  // global list. Explicitly disconnect when the frame is discarded.
  if (doc !== document) {
    const win = doc.defaultView
    const cleanup = event => {
      if (event.persisted) return
      observer?.disconnect()
      doc.removeEventListener("load", onLoad, true)
      win.removeEventListener("pagehide", cleanup)
      hooked.delete(doc)
    }
    win.addEventListener("pagehide", cleanup)
  }
  return true
}

export function watchFrameDocuments(fn) {
  if (!watchers.has(fn)) watchers.set(fn, new WeakSet())
  if (!started) {
    started = true
    hook(document)
    // Compatibility fallback for missed loads / unusual embedding behavior.
    setInterval(() => { if (!document.hidden) scan(document, true) }, 30000)
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) scan(document, true)
    })
  }
  // Newly registered watchers must see existing nested documents too.
  scan(document, true)
  return () => watchers.delete(fn)
}
