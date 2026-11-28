/*
  PowerPoint 97-2003 (.ppt) reader for PowerPointless 93.

  Follows the persist directory from the "Current User" stream to each slide,
  then reads its drawing: shape positions, fills, outlines, pictures (PNG,
  JPEG and BMP) and text with basic formatting (font, size, bold, italic,
  underline, color, alignment, bullets). Same slide model as the .pptx reader.
*/
import { readOLE } from "./ole.js"

const T = {
  Document: 0x03e8, DocumentAtom: 0x03e9, Slide: 0x03ee, SlideAtom: 0x03ef, Notes: 0x03f0, MainMaster: 0x03f8,
  Environment: 0x03f2, FontCollection: 0x07d5, FontEntityAtom: 0x0fb7, ColorSchemeAtom: 0x07f0, SlideListWithText: 0x0ff0,
  SlidePersistAtom: 0x03f3, TextHeaderAtom: 0x0f9f, TextCharsAtom: 0x0fa0, TextBytesAtom: 0x0fa8, StyleTextPropAtom: 0x0fa1,
  OutlineTextRefAtom: 0x0f9e, PPDrawing: 0x040c, PPDrawingGroup: 0x040b, UserEditAtom: 0x0ff5, PersistDirectoryAtom: 0x1772,
  OEPlaceholderAtom: 0x0bc3, DggContainer: 0xf000, BStoreContainer: 0xf001, DgContainer: 0xf002, SpgrContainer: 0xf003,
  SpContainer: 0xf004, FBSE: 0xf007, FSPGR: 0xf009, FSP: 0xf00a, FOPT: 0xf00b, ClientTextbox: 0xf00d, ChildAnchor: 0xf00f,
  ClientAnchor: 0xf010, ClientData: 0xf011, InteractiveInfo: 0x0ff2,
}

const SHAPE_GEOM = { 1: "rect", 2: "roundRect", 3: "ellipse", 4: "diamond", 5: "triangle", 6: "rtTriangle", 7: "parallelogram", 9: "hexagon", 12: "star5", 13: "rightArrow", 56: "pentagon", 66: "leftArrow", 68: "upArrow", 67: "downArrow", 20: "line" }

export function parsePPT(buffer) {
  const ole = readOLE(buffer)
  const doc = ole.stream("PowerPoint Document")
  if (!doc) throw new Error("This file has no PowerPoint Document stream (is it really a .ppt?)")
  const dv = new DataView(doc.buffer, doc.byteOffset, doc.byteLength)
  const pictures = ole.stream("Pictures")

  const header = (off, view = dv) => ({
    ver: view.getUint16(off, true) & 0x0f,
    inst: view.getUint16(off, true) >> 4,
    type: view.getUint16(off + 2, true),
    len: view.getUint32(off + 4, true),
    off,
    data: off + 8,
  })
  // child records of a container
  const children = (rec, view = dv) => {
    const out = []
    for (let p = rec.data; p + 8 <= rec.data + rec.len && p + 8 <= view.byteLength; ) {
      const h = header(p, view)
      out.push(h)
      p += 8 + h.len
    }
    return out
  }
  const find = (rec, type, view) => children(rec, view).find((c) => c.type === type)

  /* the persist directory: persist id → offset of each top-level object */
  const cu = ole.stream("Current User")
  if (!cu) throw new Error("This .ppt is missing its Current User stream.")
  const cuv = new DataView(cu.buffer, cu.byteOffset, cu.byteLength)
  const token = cuv.getUint32(12, true)
  if (token === 0xf3d1c4df) throw new Error("This presentation is password protected. PowerPointless 93 respects your privacy (and cannot read it).")
  let editOff = cuv.getUint32(16, true)
  const persist = new Map()
  let docRef = null
  const seen = new Set()
  while (editOff && editOff < doc.length && !seen.has(editOff)) {
    seen.add(editOff)
    const h = header(editOff)
    if (h.type !== T.UserEditAtom) break
    const lastEdit = dv.getUint32(h.data + 8, true)
    const dirOff = dv.getUint32(h.data + 12, true)
    if (docRef === null) docRef = dv.getUint32(h.data + 16, true)
    const dir = header(dirOff)
    if (dir.type === T.PersistDirectoryAtom) {
      for (let p = dir.data; p < dir.data + dir.len; ) {
        const v = dv.getUint32(p, true)
        const start = v & 0xfffff
        const count = v >>> 20
        p += 4
        for (let i = 0; i < count; i++, p += 4) if (!persist.has(start + i)) persist.set(start + i, dv.getUint32(p, true))
      }
    }
    editOff = lastEdit
  }
  const docOff = persist.get(docRef)
  if (docOff === undefined) throw new Error("Could not find the presentation inside this .ppt file.")
  const docRec = header(docOff)

  /* document-level things: size, fonts, slide list, pictures */
  let width = 960
  let height = 720
  const docAtom = find(docRec, T.DocumentAtom)
  if (docAtom) {
    width = dv.getInt32(docAtom.data, true) / 6 // 576 master units per inch
    height = dv.getInt32(docAtom.data + 4, true) / 6
  }
  const fonts = []
  const env = find(docRec, T.Environment)
  const fontColl = env && find(env, T.FontCollection)
  for (const fe of fontColl ? children(fontColl).filter((c) => c.type === T.FontEntityAtom) : []) {
    let name = ""
    for (let i = 0; i < 32; i++) {
      const ch = dv.getUint16(fe.data + i * 2, true)
      if (!ch) break
      name += String.fromCharCode(ch)
    }
    fonts.push(name)
  }

  const readText = (rec) => {
    if (rec.type === T.TextCharsAtom) {
      let s = ""
      for (let i = 0; i + 1 < rec.len; i += 2) s += String.fromCharCode(dv.getUint16(rec.data + i, true))
      return s
    }
    return new TextDecoder("windows-1252").decode(doc.subarray(rec.data, rec.data + rec.len))
  }

  // SlideListWithText: per slide, the placeholder text blocks in order
  const slideList = []
  const notesText = new Map()
  for (const slwt of children(docRec).filter((c) => c.type === T.SlideListWithText)) {
    let current = null
    let block = null
    for (const c of children(slwt)) {
      if (c.type === T.SlidePersistAtom) {
        current = { persistId: dv.getUint32(c.data, true), slideId: dv.getUint32(c.data + 12, true), texts: [] }
        if (slwt.inst === 0) slideList.push(current)
        else if (slwt.inst === 2) notesText.set(current.slideId, current)
        block = null
      } else if (current && c.type === T.TextHeaderAtom) {
        block = { type: dv.getUint32(c.data, true), text: "", style: null }
        current.texts.push(block)
      } else if (block && (c.type === T.TextCharsAtom || c.type === T.TextBytesAtom)) block.text = readText(c)
      else if (block && c.type === T.StyleTextPropAtom) block.style = c
    }
  }

  // picture store
  const blips = []
  const dg = find(docRec, T.PPDrawingGroup)
  const dgg = dg && find(dg, T.DggContainer)
  const bstore = dgg && find(dgg, T.BStoreContainer)
  for (const fbse of bstore ? children(bstore).filter((c) => c.type === T.FBSE) : []) {
    const cbName = doc[fbse.data + 33]
    const foDelay = dv.getUint32(fbse.data + 28, true)
    let src = null
    try {
      if (fbse.len > 36 + cbName) src = blipToURL(header(fbse.data + 36 + cbName), doc, dv)
      else if (pictures && foDelay < pictures.length) {
        const pv = new DataView(pictures.buffer, pictures.byteOffset, pictures.byteLength)
        src = blipToURL(header(foDelay, pv), pictures, pv)
      }
    } catch {}
    blips.push(src)
  }

  /* drawing shapes */
  const colorOf = (cr, scheme) => {
    if (cr === undefined || cr === null) return null
    const flags = cr >>> 24
    if (flags & 0x08) return scheme[cr & 0xff] ?? null // scheme index
    return [cr & 0xff, (cr >> 8) & 0xff, (cr >> 16) & 0xff].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()
  }
  // text colors: [r, g, b, index]; index 0xFE means "use the RGB", 0-7 is the color scheme
  const textColor = (cr, scheme) => {
    const index = cr >>> 24
    if (index === 0xfe) return [cr & 0xff, (cr >> 8) & 0xff, (cr >> 16) & 0xff].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()
    return scheme?.[index] ?? null
  }
  const readScheme = (container) => {
    const atom = children(container).find((c) => c.type === T.ColorSchemeAtom && c.inst === 1) ?? find(container, T.ColorSchemeAtom)
    if (!atom) return null
    return Array.from({ length: 8 }, (_, i) => [0, 1, 2].map((k) => doc[atom.data + i * 4 + k].toString(16).padStart(2, "0")).join("").toUpperCase())
  }
  const readProps = (fopt) => {
    const props = new Map()
    const n = fopt.inst
    for (let i = 0; i < n; i++) {
      const id = dv.getUint16(fopt.data + i * 6, true) & 0x3fff
      props.set(id, dv.getUint32(fopt.data + i * 6 + 2, true))
    }
    return props
  }

  /* text formatting from StyleTextPropAtom */
  function parseStyle(rec, textLength) {
    const paras = []
    const chars = []
    if (!rec) return { paras, chars }
    let p = rec.data
    const end = rec.data + rec.len
    const u16 = () => ((p += 2), dv.getUint16(p - 2, true))
    const i16 = () => ((p += 2), dv.getInt16(p - 2, true))
    const u32 = () => ((p += 4), dv.getUint32(p - 4, true))
    let covered = 0
    while (covered < textLength + 1 && p + 6 <= end) {
      const count = u32()
      const level = u16()
      const m = u32()
      const pf = { count, level }
      if (m & 0x0f) pf.bulletFlags = u16()
      if (m & 0x80) pf.bulletChar = u16()
      if (m & 0x10) u16()
      if (m & 0x40) u16()
      if (m & 0x20) u32()
      if (m & 0x800) pf.align = u16()
      if (m & 0x1000) i16()
      if (m & 0x2000) i16()
      if (m & 0x4000) i16()
      if (m & 0x100) pf.marL = i16()
      if (m & 0x400) pf.indent = i16()
      if (m & 0x8000) u16()
      if (m & 0x100000) p += u16() * 4
      if (m & 0x10000) u16()
      if (m & 0xe0000) u16()
      if (m & 0x200000) u16()
      if (m & 0x800000) u16()
      if (m & 0x1000000) u32()
      paras.push(pf)
      covered += count
    }
    covered = 0
    while (covered < textLength + 1 && p + 8 <= end) {
      const count = u32()
      const m = u32()
      const cf = { count }
      if (m & 0xffff) {
        const st = u16()
        if (m & 0x1) cf.b = !!(st & 0x1)
        if (m & 0x2) cf.i = !!(st & 0x2)
        if (m & 0x4) cf.u = !!(st & 0x4)
      }
      if (m & 0x10000) cf.font = fonts[u16()]
      if (m & 0x200000) u16()
      if (m & 0x400000) u16()
      if (m & 0x800000) u16()
      if (m & 0x20000) cf.size = u16()
      if (m & 0x40000) cf.color = u32()
      if (m & 0x80000) {
        const pos = i16()
        cf.vert = pos > 0 ? "super" : pos < 0 ? "sub" : null
      }
      if (m & 0x100000) u32()
      if (m & 0x1000000) u16()
      if (m & 0x2000000) u16()
      if (m & 0x4000000) u32()
      chars.push(cf)
      covered += count
    }
    return { paras, chars }
  }

  const DEFAULT_SIZE = { 0: 44, 6: 44, 1: 28, 5: 32, 7: 24, 8: 20, 2: 12, 4: 18 }
  function buildText(block, scheme, anchor) {
    const text = block.text.replace(/\r$/, "")
    const { paras: pfs, chars: cfs } = parseStyle(block.style, text.length)
    const titleish = block.type === 0 || block.type === 6
    const bodyish = block.type === 1 || block.type === 7 || block.type === 8
    const baseSize = DEFAULT_SIZE[block.type] ?? 18
    // which paragraph/character style applies to each character
    const index = (runsList) => {
      const at = new Int32Array(text.length + 1).fill(-1)
      let pos = 0
      runsList.forEach((r, i) => {
        for (let k = 0; k < r.count && pos <= text.length; k++) at[pos++] = i
      })
      return at
    }
    const pfAt = index(pfs)
    const cfAt = index(cfs)
    const out = []
    let start = 0
    for (const line of text.split("\r")) {
      const pf = pfs[pfAt[start]] ?? {}
      const level = pf.level ?? 0
      const size = baseSize - (bodyish ? level * 4 : 0)
      const runs = []
      let k = 0
      while (k < line.length) {
        if (line[k] === "\x0b") {
          runs.push({ br: true })
          k++
          continue
        }
        const ci = cfAt[start + k]
        let j = k
        while (j < line.length && line[j] !== "\x0b" && cfAt[start + j] === ci) j++
        const cf = cfs[ci] ?? {}
        runs.push({
          text: line.slice(k, j),
          b: cf.b ?? false,
          i: cf.i ?? false,
          u: cf.u ?? false,
          size: cf.size ?? size,
          font: cf.font ?? null,
          color: cf.color !== undefined ? textColor(cf.color, scheme) : scheme ? (titleish ? scheme[3] : scheme[1]) : null,
          vert: cf.vert ?? null,
        })
        k = j
      }
      const hasBullet = pf.bulletFlags !== undefined ? !!(pf.bulletFlags & 1) : bodyish
      const align = pf.align !== undefined ? ["left", "center", "right", "justify"][pf.align] ?? "left" : block.type === 6 || block.type === 5 ? "center" : "left"
      out.push({
        level,
        align,
        marL: pf.marL !== undefined ? Math.max(pf.marL, pf.indent ?? 0) / 6 : bodyish ? level * 36 + (hasBullet ? 27 : 0) : 0,
        indent: pf.marL !== undefined && pf.indent !== undefined && hasBullet ? -Math.max(12, (pf.marL - pf.indent) / 6) : hasBullet ? -24 : 0,
        bullet: hasBullet && line.trim() ? (pf.bulletChar ? String.fromCharCode(pf.bulletChar) : "•") : null,
        spaceBefore: bodyish ? 4 : 0,
        size,
        runs,
      })
      start += line.length + 1
    }
    return { anchor, insets: [9.6, 4.8, 9.6, 4.8], wrap: true, scale: 1, paras: out }
  }

  function readDrawing(container, scheme, slideTexts) {
    const shapes = []
    let background = undefined
    const drawing = find(container, T.PPDrawing)
    const dgc = drawing && find(drawing, T.DgContainer)
    if (!dgc) return { shapes, background }
    let outlineIndex = 0

    function shapeFrom(sp, xform) {
      const recs = children(sp)
      const fsp = recs.find((r) => r.type === T.FSP)
      if (!fsp) return null
      const flags = dv.getUint32(fsp.data + 4, true)
      if (flags & 0x8) return null // deleted
      const props = recs.find((r) => r.type === T.FOPT) ? readProps(recs.find((r) => r.type === T.FOPT)) : new Map()
      const fillBool = props.get(0x01bf)
      const lineBool = props.get(0x01ff)
      const shapeType = fsp.inst
      const fillOn = fillBool !== undefined && fillBool & 0x100000 ? !!(fillBool & 0x10) : ![202, 75, 0].includes(shapeType)
      const lineOn = lineBool !== undefined && lineBool & 0x80000 ? !!(lineBool & 0x08) : ![202, 75, 0].includes(shapeType)
      const fill = fillOn ? colorOf(props.get(0x0181) ?? 0x08000004, scheme) ?? "FFFFFF" : null
      if (flags & 0x400) {
        background = fill ?? "FFFFFF"
        return null
      }
      let anchor = null
      const ca = recs.find((r) => r.type === T.ClientAnchor)
      const ch = recs.find((r) => r.type === T.ChildAnchor)
      if (ca) {
        if (ca.len >= 16) anchor = [dv.getInt32(ca.data + 4, true), dv.getInt32(ca.data, true), dv.getInt32(ca.data + 8, true), dv.getInt32(ca.data + 12, true)]
        else anchor = [dv.getInt16(ca.data + 2, true), dv.getInt16(ca.data, true), dv.getInt16(ca.data + 4, true), dv.getInt16(ca.data + 6, true)]
        // [left, top, right, bottom] in master units
        anchor = anchor.map((v) => v / 6)
      } else if (ch) {
        anchor = [0, 4, 8, 12].map((o) => dv.getInt32(ch.data + o, true))
        anchor = xform(anchor)
      }
      if (!anchor) return null
      const [l, t, r, b] = anchor
      const rotation = props.get(0x0004)
      const geomShape = { x: l, y: t, w: r - l, h: b - t, rot: rotation ? ((rotation | 0) / 65536) : 0, flipH: !!(flags & 0x40), flipV: !!(flags & 0x80) }

      // pictures
      const pib = props.get(0x0104)
      if (pib && blips[pib - 1]) return { kind: "image", ...geomShape, src: blips[pib - 1] }

      // text
      let text = null
      const tb = recs.find((r) => r.type === T.ClientTextbox)
      const anchorText = props.get(0x0087) ?? 0
      const vAnchor = [0, 3, 6, 8].includes(anchorText) ? "top" : [1, 4, 7, 9].includes(anchorText) ? "middle" : "bottom"
      if (tb) {
        const tbRecs = children(tb)
        const ref = tbRecs.find((r) => r.type === T.OutlineTextRefAtom)
        let block = null
        if (ref) block = slideTexts?.[dv.getUint32(ref.data, true)] ?? slideTexts?.[outlineIndex++]
        else {
          const th = tbRecs.find((r) => r.type === T.TextHeaderAtom)
          const tc = tbRecs.find((r) => r.type === T.TextCharsAtom || r.type === T.TextBytesAtom)
          if (tc) block = { type: th ? dv.getUint32(th.data, true) : 4, text: readText(tc), style: tbRecs.find((r) => r.type === T.StyleTextPropAtom) ?? null }
        }
        if (block && block.text) text = buildText(block, scheme, vAnchor)
      }
      const lineColor = lineOn ? colorOf(props.get(0x01c0) ?? 0x08000001, scheme) ?? "000000" : null
      const lineWidth = props.get(0x01cb) ? props.get(0x01cb) / 9525 : 1
      if (shapeType === 20) return { kind: "line", ...geomShape, line: { color: lineColor ?? "000000", width: lineWidth } }
      return { kind: "shape", ...geomShape, geom: SHAPE_GEOM[shapeType] ?? "rect", fill, line: lineColor ? { color: lineColor, width: Math.max(0.5, lineWidth) } : null, text }
    }

    function walkGroup(grp, xform) {
      const items = children(grp)
      // the first SpContainer describes the group itself
      const first = items.find((r) => r.type === T.SpContainer)
      let inner = xform
      if (first) {
        const recs = children(first)
        const fspgr = recs.find((r) => r.type === T.FSPGR)
        const ca = recs.find((r) => r.type === T.ClientAnchor)
        const ch = recs.find((r) => r.type === T.ChildAnchor)
        if (fspgr && (ca || ch)) {
          const g = [0, 4, 8, 12].map((o) => dv.getInt32(fspgr.data + o, true))
          let box
          if (ca) box = (ca.len >= 16 ? [4, 0, 8, 12].map((o) => dv.getInt32(ca.data + o, true)) : [2, 0, 4, 6].map((o) => dv.getInt16(ca.data + o, true))).map((v) => v / 6)
          else box = xform([0, 4, 8, 12].map((o) => dv.getInt32(ch.data + o, true)))
          const sx = (box[2] - box[0]) / (g[2] - g[0] || 1)
          const sy = (box[3] - box[1]) / (g[3] - g[1] || 1)
          inner = ([l, t, r, b]) => [box[0] + (l - g[0]) * sx, box[1] + (t - g[1]) * sy, box[0] + (r - g[0]) * sx, box[1] + (b - g[1]) * sy]
        }
      }
      for (const item of items) {
        if (item === first) continue
        if (item.type === T.SpContainer) {
          const s = shapeFrom(item, inner)
          if (s) shapes.push(s)
        } else if (item.type === T.SpgrContainer) walkGroup(item, inner)
      }
    }
    for (const c of children(dgc)) {
      if (c.type === T.SpgrContainer) walkGroup(c, (a) => a)
      else if (c.type === T.SpContainer) shapeFrom(c, (a) => a) // background shape
    }
    return { shapes, background }
  }

  /* slides */
  const slides = []
  for (const entry of slideList) {
    const off = persist.get(entry.persistId)
    if (off === undefined) continue
    const slide = header(off)
    if (slide.type !== T.Slide) continue
    const atom = find(slide, T.SlideAtom)
    const masterId = atom ? dv.getUint32(atom.data + 12, true) : null
    const notesId = atom ? dv.getUint32(atom.data + 16, true) : null
    const flags = atom ? dv.getUint16(atom.data + 20, true) : 0x7
    const masterOff = masterId ? persist.get(masterId) : undefined
    const master = masterOff !== undefined ? header(masterOff) : null
    const scheme = (!(flags & 0x2) && readScheme(slide)) || (master && readScheme(master)) || ["FFFFFF", "000000", "808080", "000000", "BBE0E3", "333399", "009999", "99CC00"]
    const { shapes, background } = readDrawing(slide, scheme, entry.texts)
    let bg = flags & 0x4 ? undefined : background
    if (bg === undefined && master) bg = readDrawing(master, scheme, []).background
    const notes = notesId ? (notesText.get(notesId)?.texts ?? []).filter((t) => t.type === 2).map((t) => t.text.replace(/\r/g, "\n")).join("\n").trim() : ""
    slides.push({ bg: bg ?? scheme[0] ?? "FFFFFF", shapes, notes, hidden: false })
  }
  return { width, height, slides }
}

/* An OfficeArt BLIP record → data: URL (PNG, JPEG and DIB only; EMF/WMF can't be shown) */
function blipToURL(h, bytes, view) {
  const uids = (inst, one) => (inst === one ? 1 : 2)
  let start
  let mime
  if (h.type === 0xf01e) (mime = "image/png"), (start = h.data + 16 * uids(h.inst, 0x6e0) + 1)
  else if (h.type === 0xf01d || h.type === 0xf02a) (mime = "image/jpeg"), (start = h.data + 16 * (h.inst === 0x46a || h.inst === 0x6e2 ? 1 : 2) + 1)
  else if (h.type === 0xf01f) {
    // DIB: add a BMP file header
    const s = h.data + 16 * uids(h.inst, 0x7a8) + 1
    const dib = bytes.subarray(s, h.data + h.len)
    const headerSize = view.getUint32(s, true)
    const bitCount = view.getUint16(s + 14, true)
    const colors = view.getUint32(s + 32, true) || (bitCount <= 8 ? 1 << bitCount : 0)
    const bmp = new Uint8Array(14 + dib.length)
    const bv = new DataView(bmp.buffer)
    bmp[0] = 0x42
    bmp[1] = 0x4d
    bv.setUint32(2, bmp.length, true)
    bv.setUint32(10, 14 + headerSize + colors * 4, true)
    bmp.set(dib, 14)
    return `data:image/bmp;base64,${base64(bmp)}`
  } else return null
  return `data:${mime};base64,${base64(bytes.subarray(start, h.data + h.len))}`
}

function base64(u8) {
  let s = ""
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  return btoa(s)
}
