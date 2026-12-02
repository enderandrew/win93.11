// Static picture of a window, for taskbar thumbnails and the Alt+` switcher.
//
// The window's HTML and the page's CSS go into an SVG <foreignObject> shown
// as an <img>: nothing in it runs (no custom element wakes up, no iframe
// reloads). Images and canvases are inlined as data URLs; iframes become a
// static image of an accessible game canvas, or a labelled fallback for protected content.

let cssCache
let cssCacheKey
let cssCacheTime = 0
const now = () => performance.now()

function collectCSS() {
  const key = `${document.styleSheets.length}|${document.documentElement.className}|${document.documentElement.getAttribute("style")}`
  if (cssCache && key === cssCacheKey && now() - cssCacheTime < 10000) return cssCache
  const parts = []
  const walk = (sheet, out) => {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.type === CSSRule.FONT_FACE_RULE) continue // can't load in an image
        if (rule.type === CSSRule.IMPORT_RULE) {
          if (!rule.styleSheet) continue
          const inner = []
          walk(rule.styleSheet, inner)
          let text = inner.join("\n")
          if (rule.layerName != null) text = `@layer ${rule.layerName} {\n${text}\n}`
          const media = rule.media?.mediaText
          if (media && media !== "all") text = `@media ${media} {\n${text}\n}`
          out.push(text)
          continue
        }
        out.push(rule.cssText)
      }
    } catch {} // cross-origin sheet
  }
  for (const sheet of document.styleSheets) walk(sheet, parts)
  cssCache = parts.join("\n")
  cssCacheKey = key
  cssCacheTime = now()
  return cssCache
}

// A conservative budget for encoded strings (UTF-16 worst case). The
// browser's decoded image/compositor allocations are outside this budget.
const IMAGE_BUDGET = 4 * 1024 * 1024
const SNAPSHOT_BUDGET = 12 * 1024 * 1024
const SNAPSHOT_TTL = 750
const imageCache = new Map()
const pictures = new Map()
const watchedDialogs = new WeakSet()
let imageBytes = 0
let pictureBytes = 0

function entrySize(key, value) {
  return 2 * (value.src.length + (value.key?.length ?? 0) + (typeof key === "string" ? key.length : 0))
}

function boundedPut(cache, key, value, bytes, budget, maxEntries) {
  if (cache.has(key)) {
    bytes -= entrySize(key, cache.get(key))
    cache.delete(key)
  }
  const size = entrySize(key, value)
  if (size > budget) return bytes
  while ((bytes + size > budget || cache.size >= maxEntries) && cache.size) {
    const oldest = cache.keys().next().value
    bytes -= entrySize(oldest, cache.get(oldest))
    cache.delete(oldest)
  }
  cache.set(key, value)
  return bytes + size
}

function cached(cache, key) {
  const entry = cache.get(key)
  if (entry) { cache.delete(key); cache.set(key, entry) }
  return entry
}

function thumbnailData(source, width, height, maxWidth = 360, maxHeight = 240, rejectTransparent = false) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return ""
  const scale = Math.min(1, maxWidth / width, maxHeight / height)
  // Always use a small temporary backing store for game previews. In particular,
  // never change the game's own canvas dimensions or request a new context on it.
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  try {
    const ctx = canvas.getContext("2d")
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
    // WebGL buffers can be discarded between frames; a transparent buffer is
    // not a useful preview. Don't confuse a black/opaque game screen with one.
    if (rejectTransparent && typeof ctx.getImageData === "function") {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      let opaque = false
      for (let i = 3; i < data.length; i += 4) if (data[i]) { opaque = true; break }
      if (!opaque) return ""
    }
    const src = canvas.toDataURL()
    return src === "data:," ? "" : src
  } finally { canvas.width = canvas.height = 0 }
}

// Games sometimes create a hidden scratch canvas before the actual playfield,
// or embed their renderer in another frame. Rank by displayed area, not DOM
// order or the dimensions of a hidden high-resolution backing buffer.
export function frameCanvasPreview(frame) {
  const candidates = [], seen = new Set(), queue = [{ frame, depth: 0 }]
  let frames = 0
  while (queue.length && frames < 16 && candidates.length < 64) {
    const { frame: current, depth } = queue.shift()
    if (seen.has(current)) continue
    seen.add(current); frames++
    try {
      const doc = current.contentDocument
      if (!doc) continue // cross-origin or opaque sandbox: no bypass
      for (const canvas of doc.querySelectorAll("canvas")) {
        if (candidates.length >= 64) break
        if (!(canvas.width > 0 && canvas.height > 0)) continue
        const r = canvas.getBoundingClientRect()
        const style = doc.defaultView?.getComputedStyle(canvas)
        if (!(r.width > 0 && r.height > 0) || style?.display === "none" || style?.visibility === "hidden" || style?.opacity === "0") continue
        candidates.push({ canvas, area: r.width * r.height })
      }
      if (depth < 3) for (const child of doc.querySelectorAll("iframe")) {
        if (queue.length >= 16) break
        const r = child.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) queue.push({ frame: child, depth: depth + 1 })
      }
    } catch {} // inaccessible frame or disappearing renderer
  }
  candidates.sort((a, b) => b.area - a.area)
  for (const { canvas } of candidates.slice(0, 6)) {
    try {
      const src = thumbnailData(canvas, canvas.width, canvas.height, 360, 240, true)
      if (src) return src
    } catch {} // tainted or lost rendering context; try another visible canvas
  }
  return ""
}

function imageToDataURL(img) {
  const src = img.currentSrc || img.src
  if (!src || !img.complete || !img.naturalWidth) return ""
  const key = `${src}|${img.naturalWidth}x${img.naturalHeight}`
  const entry = cached(imageCache, key)
  if (entry && now() - entry.time < 10000) return entry.src
  let url = ""
  try { url = thumbnailData(img, img.naturalWidth, img.naturalHeight) }
  catch {} // tainted; do not cache failures or incomplete images
  if (url && !src.startsWith("data:") && key.length < 2048) {
    imageBytes = boundedPut(imageCache, key, { src: url, time: now() }, imageBytes, IMAGE_BUDGET, 256)
  }
  return url
}

const escapeAttr = (str) =>
  String(str).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;")

/**
 * @param {HTMLElement} dialogEl
 * @returns {string | undefined} an image URL
 */
export function forgetSnapshot(dialogEl) {
  const entry = pictures.get(dialogEl)
  if (entry) pictureBytes -= entrySize(dialogEl, entry)
  pictures.delete(dialogEl)
}

export function snapshot(dialogEl, appIcon) {
  // Prune closed windows before any lookup. Consumers also clear on close.
  for (const el of pictures.keys()) if (!el.isConnected) forgetSnapshot(el)
  if (!dialogEl.isConnected) return
  const entry = cached(pictures, dialogEl)
  if (dialogEl.minimized || dialogEl.classList.contains("hide")) return entry?.src
  const key = `${dialogEl.offsetWidth}x${dialogEl.offsetHeight}|${appIcon}|${document.documentElement.className}|${document.documentElement.getAttribute("style")}`
  if (entry?.key === key && now() - entry.time < SNAPSHOT_TTL) return entry.src
  const src = capture(dialogEl, appIcon)
  if (src) {
    pictureBytes = boundedPut(pictures, dialogEl, { src, key, time: now() }, pictureBytes, SNAPSHOT_BUDGET, 24)
    if (!watchedDialogs.has(dialogEl)) {
      watchedDialogs.add(dialogEl)
      dialogEl.addEventListener("ui:dialog.destroy", () => forgetSnapshot(dialogEl), { once: true })
    }
  }
  return src ?? entry?.src
}

function capture(dialogEl, appIcon) {
  const { offsetWidth: width, offsetHeight: height } = dialogEl
  if (!width || !height) return

  const imgs = [...dialogEl.querySelectorAll("img")]
  const canvases = [...dialogEl.querySelectorAll("canvas")]
  const iframes = [...dialogEl.querySelectorAll("iframe")]

  const imgSwaps = imgs.map(
    (img) =>
      `<img class="${escapeAttr(img.className)}" style="${escapeAttr(img.getAttribute("style") ?? "")}" src="${escapeAttr(imageToDataURL(img))}" width="${img.width}" height="${img.height}"/>`,
  )
  const canvasSwaps = canvases.map((canvas) => {
    let url = ""
    try {
      url = thumbnailData(canvas, canvas.width, canvas.height, 360, 240, true)
    } catch {}
    const r = canvas.getBoundingClientRect()
    const style = `${canvas.getAttribute?.("style") ?? ""};width:${r.width}px!important;height:${r.height}px!important;max-width:none;max-height:none;object-fit:contain`
    return `<img class="${escapeAttr(canvas.className ?? "")}" src="${escapeAttr(url)}" style="${escapeAttr(style)}"/>`
  })
  const iframeSwaps = iframes.map((iframe) => {
    const r = iframe.getBoundingClientRect()
    const src = frameCanvasPreview(iframe)
    // Explicit dimensions prevent theme-wide img/flex rules from collapsing
    // a canvas picture into a tiny icon in the static SVG document.
    const w = Math.max(0, r.width), h = Math.max(0, r.height)
    const inner = src
      ? `<img src="${escapeAttr(src)}" width="${Math.round(w)}" height="${Math.round(h)}" style="display:block!important;width:${w}px!important;height:${h}px!important;max-width:none!important;max-height:none!important;object-fit:contain;flex:none"/>`
      : `<div style="margin:auto;text-align:center;font:12px sans-serif;color:#555">${appIcon ? `<img src="${escapeAttr(appIcon)}" width="32" height="32" style="display:block;width:32px;height:32px;margin:0 auto 6px"/>` : ""}Preview unavailable</div>`
    return `<div style="width:${w}px;height:${h}px;display:flex;flex:none;overflow:hidden;background:#fff">${inner}</div>`
  })

  // the live tree is serialized as-is (moving an iframe would reload it),
  // then images, canvases and iframes are swapped in document order
  const serializer = new XMLSerializer()
  let html = [...dialogEl.childNodes].map((n) => serializer.serializeToString(n)).join("")
  let i = 0
  html = html.replace(/<img\b[^>]*>/g, () => imgSwaps[i++] ?? "")
  i = 0
  html = html.replace(/<canvas\b[^>]*\/>|<canvas\b[^>]*>[\s\S]*?<\/canvas>/g, () => canvasSwaps[i++] ?? "")
  i = 0
  html = html.replace(/<iframe\b[^>]*\/>|<iframe\b[^>]*>[\s\S]*?<\/iframe>/g, () => iframeSwaps[i++] ?? "")
  // scripts never run in an image, but keep the payload small
  html = html.replace(/<script\b[\s\S]*?<\/script>/g, "")

  // the window's own tag, minus its position (cloning it would run its code)
  const attrs = [...dialogEl.attributes]
    .filter(({ name }) => name !== "id" && name !== "style")
    .map(({ name, value }) => `${name}="${escapeAttr(value)}"`)
  const style = `${dialogEl.getAttribute("style") ?? ""};translate:none;position:static;opacity:1;margin:0;width:${width}px;height:${height}px;rotate:none;animation:none;box-shadow:none`
  const open = `<${dialogEl.localName} ${attrs.join(" ")} style="${escapeAttr(style)}">`
  const tag = dialogEl.localName

  const root = document.documentElement
  const ratio = Math.min(1, 360 / width, 240 / height)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.max(1, Math.round(width * ratio))}" height="${Math.max(1, Math.round(height * ratio))}" viewBox="0 0 ${width} ${height}">
<foreignObject x="0" y="0" width="100%" height="100%">
<div xmlns="http://www.w3.org/1999/xhtml" class="${escapeAttr(root.className)} ${escapeAttr(document.body.className)}" style="${escapeAttr(root.getAttribute("style") ?? "")};width:${width}px;height:${height}px;position:relative;overflow:hidden">
<style><![CDATA[${collectCSS().replaceAll("]]>", "")}]]></style>
${open}${html}</${tag}>
</div>
</foreignObject>
</svg>`

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
