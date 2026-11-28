/*
  PowerPoint 2007+ (.pptx) reader for PowerPointless 93.

  Produces the slide model (see model.js): positioned shapes with fills,
  outlines and formatted text, pictures, tables, backgrounds and speaker
  notes. Placeholders take their position and text styles from the slide
  layout and master, the way PowerPoint does, and theme colors are resolved.
*/

let zipLib
export function loadJSZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip)
  zipLib ??= new Promise((resolve, reject) => {
    const s = document.createElement("script")
    s.src = new URL("./jszip.min.js", import.meta.url).href
    s.onload = () => (window.JSZip ? resolve(window.JSZip) : reject(new Error("JSZip did not load")))
    s.onerror = () => {
      zipLib = null
      reject(new Error("Could not load JSZip"))
    }
    document.head.append(s)
  })
  return zipLib
}

const A = "http://schemas.openxmlformats.org/drawingml/2006/main"
const P = "http://schemas.openxmlformats.org/presentationml/2006/main"
const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
const EMU = 9525 // per pixel at 96 dpi

const kids = (el, name) => (el ? [...el.children].filter((c) => c.localName === name) : [])
const kid = (el, name) => (el ? [...el.children].find((c) => c.localName === name) ?? null : null)
const path = (el, ...names) => names.reduce((e, n) => kid(e, n), el)
const num = (v, d = null) => (v === null || v === undefined || v === "" ? d : Number(v))

/* ---------- colors ---------- */

const PRESET = { black: "000000", white: "FFFFFF", red: "FF0000", green: "008000", blue: "0000FF", yellow: "FFFF00", gray: "808080", grey: "808080", darkGray: "A9A9A9", lightGray: "D3D3D3", orange: "FFA500", navy: "000080", purple: "800080" }

function hexToHsl(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h / 6, s, l]
}
function hslToHex(h, s, l) {
  const f = (p, q, t) => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  let r, g, b
  if (s === 0) r = g = b = l
  else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    r = f(p, q, h + 1 / 3)
    g = f(p, q, h)
    b = f(p, q, h - 1 / 3)
  }
  return [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase()
}

function applyMods(hex, el) {
  for (const m of el.children) {
    const v = num(m.getAttribute("val"), 0) / 100000
    if (m.localName === "lumMod" || m.localName === "lumOff") {
      const [h, s, l] = hexToHsl(hex)
      hex = hslToHex(h, s, m.localName === "lumMod" ? l * v : Math.min(1, l + v))
    } else if (m.localName === "tint") {
      hex = [0, 2, 4].map((i) => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * v).toString(16).padStart(2, "0")).join("").toUpperCase()
    } else if (m.localName === "shade") {
      hex = [0, 2, 4].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * v).toString(16).padStart(2, "0")).join("").toUpperCase()
    }
  }
  return hex
}

// read the color element inside el (solidFill, fgClr, etc.)
function readColor(el, ctx) {
  if (!el) return null
  const c = el.firstElementChild
  if (!c) return null
  let hex = null
  switch (c.localName) {
    case "srgbClr": hex = c.getAttribute("val")?.toUpperCase(); break
    case "sysClr": hex = (c.getAttribute("lastClr") ?? (c.getAttribute("val") === "window" ? "FFFFFF" : "000000")).toUpperCase(); break
    case "prstClr": hex = PRESET[c.getAttribute("val")] ?? "000000"; break
    case "scrgbClr": hex = ["r", "g", "b"].map((k) => Math.round((num(c.getAttribute(k), 0) / 100000) * 255).toString(16).padStart(2, "0")).join("").toUpperCase(); break
    case "schemeClr": {
      let name = c.getAttribute("val")
      if (name === "phClr") hex = ctx.phClr ?? null
      else {
        name = ctx.clrMap[name] ?? name
        hex = ctx.theme.colors[name] ?? null
      }
      break
    }
  }
  if (!hex) return null
  const alpha = kid(c, "alpha")
  if (alpha && num(alpha.getAttribute("val"), 100000) < 20000) return null // nearly invisible
  return applyMods(hex, c)
}

/* ---------- fills ---------- */

async function readFill(spPr, ctx) {
  if (!spPr) return undefined
  if (kid(spPr, "noFill")) return null
  const solid = kid(spPr, "solidFill")
  if (solid) return readColor(solid, ctx)
  const grad = kid(spPr, "gradFill")
  if (grad) {
    const stops = kids(kid(grad, "gsLst"), "gs").map((gs) => [num(gs.getAttribute("pos"), 0) / 1000, readColor(gs, ctx)])
    const lin = kid(grad, "lin")
    const angle = lin ? num(lin.getAttribute("ang"), 0) / 60000 + 90 : 180
    const css = stops.filter(([, c]) => c).map(([pos, c]) => `#${c} ${pos}%`).join(", ")
    return css ? { gradient: `linear-gradient(${angle}deg, ${css})`, color: stops[0]?.[1] } : undefined
  }
  const blip = kid(spPr, "blipFill")
  if (blip) {
    const src = await ctx.image(path(blip, "blip")?.getAttributeNS(R, "embed"))
    return src ? { image: src } : undefined
  }
  const patt = kid(spPr, "pattFill")
  if (patt) return readColor(kid(patt, "fgClr"), ctx)
  return undefined
}

function readLine(spPr, ctx, styleLine) {
  const ln = kid(spPr, "ln")
  if (ln && kid(ln, "noFill")) return null
  const color = ln && kid(ln, "solidFill") ? readColor(kid(ln, "solidFill"), ctx) : styleLine?.color
  if (!color) return null
  const w = ln?.getAttribute("w") ? num(ln.getAttribute("w")) / EMU : styleLine?.width ?? 1
  const dash = kid(ln, "prstDash")?.getAttribute("val")
  return { color, width: Math.max(0.5, w), dash: dash && dash !== "solid" ? "dashed" : "solid" }
}

/* ---------- text ---------- */

// pull the paragraph-level and run-level defaults out of a lvlNpPr / pPr element
function levelProps(pPr, ctx) {
  if (!pPr) return {}
  const out = {}
  const algn = pPr.getAttribute("algn")
  if (algn) out.align = { l: "left", ctr: "center", r: "right", just: "justify", dist: "justify" }[algn] ?? "left"
  if (pPr.hasAttribute("marL")) out.marL = num(pPr.getAttribute("marL")) / EMU
  if (pPr.hasAttribute("indent")) out.indent = num(pPr.getAttribute("indent")) / EMU
  if (kid(pPr, "buNone")) out.bullet = null
  else if (kid(pPr, "buChar")) out.bullet = kid(pPr, "buChar").getAttribute("char") || "•"
  else if (kid(pPr, "buAutoNum")) out.bullet = { auto: kid(pPr, "buAutoNum").getAttribute("type") ?? "arabicPeriod" }
  if (kid(pPr, "buClr")) out.buColor = readColor(kid(pPr, "buClr"), ctx)
  const spcBef = path(pPr, "spcBef", "spcPts")
  if (spcBef) out.spaceBefore = num(spcBef.getAttribute("val")) / 100
  const lnSpc = path(pPr, "lnSpc", "spcPct")
  if (lnSpc) out.lineHeight = num(lnSpc.getAttribute("val")) / 100000
  const def = kid(pPr, "defRPr")
  if (def) out.run = runProps(def, ctx)
  return out
}

function runProps(rPr, ctx) {
  if (!rPr) return {}
  const out = {}
  if (rPr.hasAttribute("sz")) out.size = num(rPr.getAttribute("sz")) / 100
  if (rPr.hasAttribute("b")) out.b = ["1", "true"].includes(rPr.getAttribute("b"))
  if (rPr.hasAttribute("i")) out.i = ["1", "true"].includes(rPr.getAttribute("i"))
  if (rPr.hasAttribute("u")) out.u = rPr.getAttribute("u") !== "none"
  if (rPr.hasAttribute("strike")) out.s = rPr.getAttribute("strike") !== "noStrike"
  if (rPr.hasAttribute("baseline")) {
    const b = num(rPr.getAttribute("baseline"))
    out.vert = b > 0 ? "super" : b < 0 ? "sub" : null
  }
  if (rPr.hasAttribute("cap")) out.caps = rPr.getAttribute("cap") === "all"
  const fill = kid(rPr, "solidFill")
  if (fill) out.color = readColor(fill, ctx)
  const hl = kid(rPr, "highlight")
  if (hl) out.bg = readColor(hl, ctx)
  const latin = kid(rPr, "latin")?.getAttribute("typeface")
  if (latin) out.font = latin === "+mj-lt" ? ctx.theme.major : latin === "+mn-lt" ? ctx.theme.minor : latin
  return out
}

const lvlOf = (lstStyle, lvl) => kid(lstStyle, `lvl${lvl + 1}pPr`)

function mergeLevel(...layers) {
  const out = { run: {} }
  for (const l of layers) {
    if (!l) continue
    for (const [k, v] of Object.entries(l)) {
      if (k === "run") Object.assign(out.run, Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)))
      else if (v !== undefined) out[k] = v
    }
  }
  return out
}

async function readTextBody(txBody, ctx, inherit) {
  if (!txBody) return null
  const bodyPr = kid(txBody, "bodyPr")
  const pick = (attr) => bodyPr?.getAttribute(attr) ?? inherit.bodyPr.map((b) => b?.getAttribute(attr)).find((v) => v !== null && v !== undefined) ?? null
  const ins = (attr, d) => num(pick(attr), d) / EMU
  const anchor = pick("anchor") ?? "t"
  const autofit = kid(bodyPr, "normAutofit") ?? inherit.bodyPr.map((b) => kid(b, "normAutofit")).find(Boolean)
  const scale = autofit?.getAttribute("fontScale") ? num(autofit.getAttribute("fontScale")) / 100000 : 1
  const vert = pick("vert")
  const body = {
    anchor: anchor === "ctr" ? "middle" : anchor === "b" ? "bottom" : "top",
    insets: [ins("lIns", 91440), ins("tIns", 45720), ins("rIns", 91440), ins("bIns", 45720)],
    wrap: pick("wrap") !== "none",
    scale,
    vertical: vert && vert !== "horz" ? vert : null,
    paras: [],
  }
  const lst = kid(txBody, "lstStyle")
  const autoNumbers = {}
  for (const p of kids(txBody, "p")) {
    const pPr = kid(p, "pPr")
    const lvl = num(pPr?.getAttribute("lvl"), 0)
    const props = mergeLevel(
      ...inherit.levels.map((src) => levelProps(lvlOf(src, lvl), ctx)),
      levelProps(lvlOf(lst, lvl), ctx),
      levelProps(pPr, ctx),
    )
    const runs = []
    for (const r of p.children) {
      if (r.localName === "r" || r.localName === "fld") {
        const t = kid(r, "t")?.textContent ?? ""
        const rp = { ...props.run, ...runProps(kid(r, "rPr"), ctx) }
        const link = path(r, "rPr", "hlinkClick")?.getAttributeNS(R, "id")
        let text = t
        if (r.localName === "fld" && /slidenum/i.test(r.getAttribute("type") ?? "")) text = "‹#›"
        runs.push({ text: rp.caps ? text.toUpperCase() : text, ...rp, href: link ? ctx.rels[link]?.target ?? null : null })
      } else if (r.localName === "br") runs.push({ br: true })
    }
    // empty paragraphs keep their height via endParaRPr
    const endSize = runProps(kid(p, "endParaRPr"), ctx).size
    let bullet = props.bullet ?? null
    if (runs.every((r) => r.br || !r.text)) bullet = null
    if (bullet && typeof bullet === "object") {
      autoNumbers[lvl] = (autoNumbers[lvl] ?? 0) + 1
      for (const k of Object.keys(autoNumbers)) if (Number(k) > lvl) delete autoNumbers[k]
      const n = autoNumbers[lvl]
      const type = bullet.auto
      bullet = /alpha/i.test(type) ? String.fromCharCode((/UcP|UcParen|Uc/.test(type) ? 64 : 96) + n) + (/Paren/.test(type) ? ")" : ".") : /roman/i.test(type) ? toRoman(n) + "." : `${n}${/Paren/.test(type) ? ")" : "."}`
    } else if (!bullet) for (const k of Object.keys(autoNumbers)) delete autoNumbers[k]
    body.paras.push({
      level: lvl,
      align: props.align ?? "left",
      marL: props.marL ?? 0,
      indent: props.indent ?? 0,
      bullet,
      buColor: props.buColor ?? null,
      spaceBefore: props.spaceBefore ?? 0,
      lineHeight: props.lineHeight ?? null,
      size: runs.find((r) => r.size)?.size ?? endSize ?? props.run.size ?? 18,
      runs,
    })
  }
  return body
}

function toRoman(n) {
  const map = [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]
  let out = ""
  for (const [v, s] of map) while (n >= v) (out += s), (n -= v)
  return out
}

/* ---------- placeholders ---------- */

function phOf(sp) {
  const ph = sp.getElementsByTagNameNS(P, "ph")[0]
  if (!ph) return null
  return { type: ph.getAttribute("type") ?? "obj", idx: ph.getAttribute("idx") }
}
const phFamily = (type) => (type === "ctrTitle" || type === "title" ? "title" : ["body", "subTitle", "obj", "tbl", "chart", "pic", "media", "clipArt", "dgm"].includes(type) ? "body" : type)

function findPh(doc, ph) {
  if (!doc || !ph) return null
  const sps = [...doc.getElementsByTagNameNS(P, "sp")]
  const withPh = sps.map((sp) => [sp, phOf(sp)]).filter(([, p]) => p)
  if (ph.idx !== null && ph.idx !== undefined) {
    const byIdx = withPh.find(([, p]) => p.idx === ph.idx)
    if (byIdx) return byIdx[0]
  }
  const exact = withPh.find(([, p]) => p.type === ph.type)
  if (exact) return exact[0]
  const fam = withPh.find(([, p]) => phFamily(p.type) === phFamily(ph.type))
  return fam?.[0] ?? null
}

/* ---------- reading the package ---------- */

export async function parsePPTX(buffer) {
  const JSZip = await loadJSZip()
  const zip = await JSZip.loadAsync(buffer)
  const cache = new Map()
  const xml = async (p) => {
    if (!p) return null
    if (cache.has(p)) return cache.get(p)
    const f = zip.file(p)
    const doc = f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null
    cache.set(p, doc)
    return doc
  }
  const relsOf = async (part) => {
    const dir = part.slice(0, part.lastIndexOf("/"))
    const name = part.slice(part.lastIndexOf("/") + 1)
    const doc = await xml(`${dir}/_rels/${name}.rels`)
    const rels = {}
    for (const r of doc?.getElementsByTagName("Relationship") ?? []) {
      const target = r.getAttribute("Target")
      const external = r.getAttribute("TargetMode") === "External"
      rels[r.getAttribute("Id")] = { type: r.getAttribute("Type").split("/").pop(), target: external ? target : resolvePath(dir, target), external }
    }
    return rels
  }
  const resolvePath = (dir, target) => {
    if (target.startsWith("/")) return target.slice(1)
    const parts = dir.split("/")
    for (const seg of target.split("/")) {
      if (seg === "..") parts.pop()
      else if (seg !== ".") parts.push(seg)
    }
    return parts.join("/")
  }
  const relOfType = (rels, type) => Object.values(rels).find((r) => r.type === type)

  const pres = await xml("ppt/presentation.xml")
  if (!pres) throw new Error("This zip file has no ppt/presentation.xml (is it really a .pptx?)")
  const presRels = await relsOf("ppt/presentation.xml")
  const sz = pres.getElementsByTagNameNS(P, "sldSz")[0]
  const width = num(sz?.getAttribute("cx"), 9144000) / EMU
  const height = num(sz?.getAttribute("cy"), 6858000) / EMU
  const defaultTextStyle = pres.getElementsByTagNameNS(P, "defaultTextStyle")[0] ?? null

  const images = new Map()
  const imageLoader = (rels) => async (rid) => {
    const rel = rels[rid]
    if (!rel || rel.external) return null
    if (images.has(rel.target)) return images.get(rel.target)
    const f = zip.file(rel.target)
    if (!f) return null
    const ext = rel.target.split(".").pop().toLowerCase()
    const mime = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", svg: "image/svg+xml", webp: "image/webp", tif: "image/tiff", tiff: "image/tiff" }[ext]
    const src = mime ? `data:${mime};base64,${await f.async("base64")}` : null // EMF/WMF can't be shown
    images.set(rel.target, src)
    return src
  }

  // themes and masters are shared by many slides
  const themes = new Map()
  async function loadTheme(p) {
    if (themes.has(p)) return themes.get(p)
    const doc = await xml(p)
    const colors = {}
    const scheme = doc?.getElementsByTagNameNS(A, "clrScheme")[0]
    for (const c of scheme?.children ?? []) {
      const v = c.firstElementChild
      colors[c.localName] = (v?.getAttribute("lastClr") ?? v?.getAttribute("val") ?? "000000").toUpperCase()
    }
    const font = (n) => doc?.getElementsByTagNameNS(A, n)[0]?.getElementsByTagNameNS(A, "latin")[0]?.getAttribute("typeface") ?? null
    const theme = { colors, major: font("majorFont") ?? "Calibri Light", minor: font("minorFont") ?? "Calibri" }
    themes.set(p, theme)
    return theme
  }

  const slides = []
  const order = [...(pres.getElementsByTagNameNS(P, "sldId") ?? [])].map((s) => presRels[s.getAttributeNS(R, "id")]?.target).filter(Boolean)
  for (const slidePath of order) {
    const slideDoc = await xml(slidePath)
    if (!slideDoc) continue
    const slideRels = await relsOf(slidePath)
    const layoutPath = relOfType(slideRels, "slideLayout")?.target
    const layoutDoc = await xml(layoutPath)
    const layoutRels = layoutPath ? await relsOf(layoutPath) : {}
    const masterPath = relOfType(layoutRels, "slideMaster")?.target
    const masterDoc = await xml(masterPath)
    const masterRels = masterPath ? await relsOf(masterPath) : {}
    const theme = await loadTheme(relOfType(masterRels, "theme")?.target)
    const clrMapEl = masterDoc?.getElementsByTagNameNS(P, "clrMap")[0]
    const clrMap = {}
    for (const a of clrMapEl?.attributes ?? []) clrMap[a.name] = a.value
    const override = slideDoc.getElementsByTagNameNS(A, "overrideClrMapping")[0]
    for (const a of override?.attributes ?? []) clrMap[a.name] = a.value

    const ctxFor = (rels) => ({ theme, clrMap, rels, image: imageLoader(rels), phClr: null })
    const ctx = ctxFor(slideRels)
    const txStyles = masterDoc?.getElementsByTagNameNS(P, "txStyles")[0]

    /* background: slide → layout → master */
    let bg = null
    for (const [doc, rels] of [[slideDoc, slideRels], [layoutDoc, layoutRels], [masterDoc, masterRels]]) {
      const bgEl = doc?.getElementsByTagNameNS(P, "bg")[0]
      if (!bgEl) continue
      const c = ctxFor(rels)
      const bgPr = kid(bgEl, "bgPr")
      if (bgPr) {
        const fill = await readFill(bgPr, c)
        if (fill !== undefined) {
          bg = fill
          break
        }
      }
      const bgRef = kid(bgEl, "bgRef")
      if (bgRef) {
        bg = readColor(bgRef, c)
        break
      }
    }

    const shapes = []
    const showMaster = slideDoc.documentElement.getAttribute("showMasterSp") !== "0"
    const layoutShowMaster = layoutDoc?.documentElement.getAttribute("showMasterSp") !== "0"

    async function walk(tree, c, source, xform = (x, y, w, h) => [x, y, w, h]) {
      for (const node of tree?.children ?? []) {
        const name = node.localName
        if (name === "sp" || name === "cxnSp") {
          const ph = phOf(node)
          if (source !== "slide" && ph) continue // layout/master placeholders are just prompts
          const shape = await readShape(node, c, ph)
          if (shape) {
            ;[shape.x, shape.y, shape.w, shape.h] = xform(shape.x, shape.y, shape.w, shape.h)
            shapes.push(shape)
          }
        } else if (name === "pic") {
          const ph = phOf(node)
          if (source !== "slide" && ph) continue
          const xfrm = await placeOf(node, ph)
          const src = await c.image(node.getElementsByTagNameNS(A, "blip")[0]?.getAttributeNS(R, "embed"))
          if (!xfrm) continue
          const [x, y, w, h] = xform(xfrm.x, xfrm.y, xfrm.w, xfrm.h)
          shapes.push({ kind: src ? "image" : "shape", src, x, y, w, h, rot: xfrm.rot, flipH: xfrm.flipH, flipV: xfrm.flipV, geom: "rect", fill: src ? null : "DDDDDD", line: null, text: src ? null : { anchor: "middle", insets: [4, 4, 4, 4], wrap: true, scale: 1, paras: [{ align: "center", level: 0, marL: 0, indent: 0, bullet: null, size: 12, runs: [{ text: "[picture in a format from 1993]", i: true, color: "666666", size: 12 }] }] } })
        } else if (name === "grpSp") {
          const x = path(node, "grpSpPr", "xfrm")
          if (!x) {
            await walk(node, c, source, xform)
            continue
          }
          const off = kid(x, "off")
          const ext = kid(x, "ext")
          const chOff = kid(x, "chOff")
          const chExt = kid(x, "chExt")
          const ox = num(off?.getAttribute("x"), 0) / EMU
          const oy = num(off?.getAttribute("y"), 0) / EMU
          const cx = num(chOff?.getAttribute("x"), 0) / EMU
          const cy = num(chOff?.getAttribute("y"), 0) / EMU
          const sx = num(chExt?.getAttribute("cx"), 0) ? num(ext.getAttribute("cx")) / num(chExt.getAttribute("cx")) : 1
          const sy = num(chExt?.getAttribute("cy"), 0) ? num(ext.getAttribute("cy")) / num(chExt.getAttribute("cy")) : 1
          await walk(node, c, source, (X, Y, W, H) => xform(ox + (X - cx) * sx, oy + (Y - cy) * sy, W * sx, H * sy))
        } else if (name === "graphicFrame") {
          const frame = await readGraphicFrame(node, c)
          if (frame) {
            ;[frame.x, frame.y, frame.w, frame.h] = xform(frame.x, frame.y, frame.w, frame.h)
            shapes.push(frame)
          }
        } else if (name === "AlternateContent") {
          const fallback = kid(node, "Fallback") ?? kid(node, "Choice")
          if (fallback) await walk(fallback, c, source, xform)
        }
      }
    }

    // where a shape goes: its own xfrm, or its placeholder's on the layout/master
    async function placeOf(node, ph) {
      const read = (el) => {
        const x = el?.getElementsByTagNameNS(A, "xfrm")[0]
        if (!x || !kid(x, "off")) return null
        return {
          x: num(kid(x, "off").getAttribute("x"), 0) / EMU,
          y: num(kid(x, "off").getAttribute("y"), 0) / EMU,
          w: num(kid(x, "ext")?.getAttribute("cx"), 0) / EMU,
          h: num(kid(x, "ext")?.getAttribute("cy"), 0) / EMU,
          rot: num(x.getAttribute("rot"), 0) / 60000,
          flipH: x.getAttribute("flipH") === "1",
          flipV: x.getAttribute("flipV") === "1",
        }
      }
      const spPr = kid(node, "spPr")
      return read(spPr) ?? (ph ? read(kid(findPh(layoutDoc, ph), "spPr")) ?? read(kid(findPh(masterDoc, ph), "spPr")) : null)
    }

    async function readShape(node, c, ph) {
      const place = await placeOf(node, ph)
      if (!place) return null
      const spPr = kid(node, "spPr")
      const style = kid(node, "style")
      const layoutPh = ph ? findPh(layoutDoc, ph) : null
      const masterPh = ph ? findPh(masterDoc, ph) : null
      let fill = await readFill(spPr, c)
      if (fill === undefined && ph) fill = (await readFill(kid(layoutPh, "spPr"), c)) ?? (await readFill(kid(masterPh, "spPr"), c))
      if (fill === undefined && style) fill = readColor(kid(style, "fillRef"), c)
      if (fill === undefined) fill = null
      const lnRef = style ? kid(style, "lnRef") : null
      const styleLine = lnRef && num(lnRef.getAttribute("idx"), 0) > 0 ? { color: readColor(lnRef, c), width: 1 } : null
      const line = readLine(spPr, c, styleLine)
      const geom = path(spPr, "prstGeom")?.getAttribute("prst") ?? (path(spPr, "custGeom") ? "rect" : "rect")
      // text styles: master txStyles → master ph → layout ph → shape
      const family = ph ? phFamily(ph.type) : "other"
      const txStyle = kid(txStyles, family === "title" ? "titleStyle" : family === "body" ? "bodyStyle" : "otherStyle")
      const levels = [defaultTextStyle, txStyle, path(masterPh, "txBody", "lstStyle"), path(layoutPh, "txBody", "lstStyle")]
      if (style && kid(style, "fontRef")) {
        const fontColor = readColor(kid(style, "fontRef"), c)
        if (fontColor) levels.push(fakeLevelStyle(fontColor))
      }
      const bodyPr = [path(layoutPh, "txBody", "bodyPr"), path(masterPh, "txBody", "bodyPr")]
      const text = await readTextBody(kid(node, "txBody"), c, { levels, bodyPr })
      if (text && ph?.type === "subTitle") for (const p of text.paras) p.bullet = null
      if (node.localName === "cxnSp") return { kind: "line", ...place, line: line ?? { color: "000000", width: 1 }, geom: "line" }
      return { kind: "shape", ...place, geom, fill, line, text, ph: ph?.type ?? null }
    }

    // a <lstStyle>-shaped element that sets a font color on every level
    function fakeLevelStyle(color) {
      const doc = document.implementation.createDocument(A, "lstStyle")
      const root = doc.documentElement
      for (let i = 1; i <= 9; i++) {
        const lvl = doc.createElementNS(A, `lvl${i}pPr`)
        const def = doc.createElementNS(A, "defRPr")
        const fill = doc.createElementNS(A, "solidFill")
        const clr = doc.createElementNS(A, "srgbClr")
        clr.setAttribute("val", color)
        fill.append(clr)
        def.append(fill)
        lvl.append(def)
        root.append(lvl)
      }
      return root
    }

    async function readGraphicFrame(node, c) {
      const x = kid(node, "xfrm")
      if (!x) return null
      const place = {
        x: num(kid(x, "off")?.getAttribute("x"), 0) / EMU,
        y: num(kid(x, "off")?.getAttribute("y"), 0) / EMU,
        w: num(kid(x, "ext")?.getAttribute("cx"), 0) / EMU,
        h: num(kid(x, "ext")?.getAttribute("cy"), 0) / EMU,
        rot: 0,
      }
      const data = node.getElementsByTagNameNS(A, "graphicData")[0]
      const tbl = data?.getElementsByTagNameNS(A, "tbl")[0]
      if (tbl) {
        const tblPr = kid(tbl, "tblPr")
        const firstRow = tblPr?.getAttribute("firstRow") === "1"
        const bandRow = tblPr?.getAttribute("bandRow") === "1"
        const accent = c.theme.colors[c.clrMap.accent1 ?? "accent1"] ?? c.theme.colors.accent1 ?? "4472C4"
        const cols = kids(kid(tbl, "tblGrid"), "gridCol").map((g) => num(g.getAttribute("w"), 0) / EMU)
        const rows = []
        for (const [ri, tr] of kids(tbl, "tr").entries()) {
          const cells = []
          for (const tc of kids(tr, "tc")) {
            if (tc.getAttribute("hMerge") === "1" || tc.getAttribute("vMerge") === "1") {
              cells.push(null)
              continue
            }
            const header = firstRow && ri === 0
            const tcPr = kid(tc, "tcPr")
            let fill = await readFill(tcPr, c)
            if (fill === undefined) fill = header ? accent : bandRow ? tint(accent, ri % 2 ? 0.2 : 0.4) : null
            const levels = [defaultTextStyle, kid(txStyles, "otherStyle")]
            if (header) levels.push(fakeLevelStyle("FFFFFF"))
            const text = await readTextBody(kid(tc, "txBody"), c, { levels, bodyPr: [] })
            if (header && text) for (const p of text.paras) for (const r of p.runs) if (r.b === undefined) r.b = true
            cells.push({ text, fill, colSpan: num(tc.getAttribute("gridSpan"), 1), rowSpan: num(tc.getAttribute("rowSpan"), 1) })
          }
          rows.push({ h: num(tr.getAttribute("h"), 0) / EMU, cells })
        }
        return { kind: "table", ...place, cols, rows }
      }
      if (data?.getAttribute("uri")?.includes("chart")) return { kind: "chart", ...place }
      return { kind: "shape", ...place, geom: "rect", fill: "EEEEEE", line: { color: "999999", width: 1, dash: "dashed" }, text: null }
    }

    if (showMaster && layoutShowMaster) await walk(path(masterDoc?.documentElement, "cSld", "spTree"), ctxFor(masterRels), "master")
    if (showMaster) await walk(path(layoutDoc?.documentElement, "cSld", "spTree"), ctxFor(layoutRels), "layout")
    await walk(path(slideDoc.documentElement, "cSld", "spTree"), ctx, "slide")

    /* speaker notes */
    let notes = ""
    const notesPath = relOfType(slideRels, "notesSlide")?.target
    const notesDoc = await xml(notesPath)
    if (notesDoc) {
      for (const sp of notesDoc.getElementsByTagNameNS(P, "sp")) {
        const ph = phOf(sp)
        if (ph?.type !== "body") continue
        notes = kids(kid(sp, "txBody"), "p")
          .map((p) => [...p.getElementsByTagNameNS(A, "t")].map((t) => t.textContent).join(""))
          .join("\n")
          .trim()
      }
    }
    slides.push({ bg, shapes, notes, hidden: slideDoc.documentElement.getAttribute("show") === "0" })
  }
  return { width, height, slides }
}

function tint(hex, amount) {
  return [0, 2, 4].map((i) => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * amount).toString(16).padStart(2, "0")).join("").toUpperCase()
}
