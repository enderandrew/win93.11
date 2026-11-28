// Static picture of a window, for taskbar thumbnails and the Alt+` switcher.
//
// The window's HTML and the page's CSS go into an SVG <foreignObject> shown
// as an <img>: nothing in it runs (no custom element wakes up, no iframe
// reloads). Images and canvases are inlined as data URLs; iframes become a
// plain panel with the app's icon, since their content can't be copied.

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

function thumbnailData(source, width, height, maxWidth = 360, maxHeight = 240) {
  if (!width || !height) return ""
  const scale = Math.min(1, maxWidth / width, maxHeight / height)
  // Read WebGL canvases directly when already small; for large canvases
  // draw into a bounded backing store before encoding.
  if (scale === 1 && source.localName === "canvas") return source.toDataURL()
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL()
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
      url = thumbnailData(canvas, canvas.width, canvas.height)
    } catch {}
    const r = canvas.getBoundingClientRect()
    return `<img class="${escapeAttr(canvas.className)}" src="${url}" style="width:${r.width}px;height:${r.height}px;display:block"/>`
  })
  const iframeSwaps = iframes.map((iframe) => {
    const r = iframe.getBoundingClientRect()
    let inner = ""
    // same-origin iframe: its canvas is what people want to see (games!)
    try {
      const c = iframe.contentDocument?.querySelector("canvas")
      if (c && c.width > 0) inner = `<img src="${thumbnailData(c, c.width, c.height)}" style="width:100%;height:100%;object-fit:contain"/>`
    } catch {}
    if (!inner && appIcon) inner = `<img src="${escapeAttr(appIcon)}" style="width:32px;height:32px;margin:auto"/>`
    return `<div style="width:${r.width}px;height:${r.height}px;display:flex;background:#fff">${inner}</div>`
  })

  // the live tree is serialized as-is (moving an iframe would reload it),
  // then images, canvases and iframes are swapped in document order
  const serializer = new XMLSerializer()
  let html = [...dialogEl.childNodes].map((n) => serializer.serializeToString(n)).join("")
  let i = 0
  html = html.replace(/<img\b[^>]*>/g, () => imgSwaps[i++] ?? "")
  i = 0
  html = html.replace(/<canvas\b[^>]*>[\s\S]*?<\/canvas>|<canvas\b[^>]*\/>/g, () => canvasSwaps[i++] ?? "")
  i = 0
  html = html.replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>|<iframe\b[^>]*\/>/g, () => iframeSwaps[i++] ?? "")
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
