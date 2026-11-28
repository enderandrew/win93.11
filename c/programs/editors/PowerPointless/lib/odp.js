/*
  OpenDocument Presentation (.odp) reader for PowerPointless 93.
  Produces the same slide model as the .pptx reader.
*/
import { loadJSZip } from "./pptx.js"

const NS = {
  office: "urn:oasis:names:tc:opendocument:xmlns:office:1.0",
  style: "urn:oasis:names:tc:opendocument:xmlns:style:1.0",
  text: "urn:oasis:names:tc:opendocument:xmlns:text:1.0",
  table: "urn:oasis:names:tc:opendocument:xmlns:table:1.0",
  draw: "urn:oasis:names:tc:opendocument:xmlns:drawing:1.0",
  fo: "urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0",
  xlink: "http://www.w3.org/1999/xlink",
  svg: "urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0",
  presentation: "urn:oasis:names:tc:opendocument:xmlns:presentation:1.0",
}
const at = (el, ns, name) => el?.getAttributeNS(NS[ns], name) ?? null
const toPx = (len) => {
  const m = /^(-?[\d.]+)(in|cm|mm|pt|px|pc)$/.exec(len ?? "")
  return m ? Number(m[1]) * { in: 96, cm: 37.795, mm: 3.7795, pt: 4 / 3, px: 1, pc: 16 }[m[2]] : null
}
const hex = (c) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c.slice(1).toUpperCase() : null)

export async function parseODP(buffer) {
  const JSZip = await loadJSZip()
  const zip = await JSZip.loadAsync(buffer)
  const read = async (p) => {
    const f = zip.file(p)
    return f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null
  }
  const content = await read("content.xml")
  if (!content) throw new Error("This file has no content.xml (is it really an .odp?)")
  const stylesDoc = await read("styles.xml")

  /* all styles, by name */
  const styles = new Map()
  const listStyles = new Map()
  const pageLayouts = new Map()
  for (const doc of [stylesDoc, content]) {
    if (!doc) continue
    for (const st of doc.getElementsByTagNameNS(NS.style, "style")) styles.set(`${at(st, "style", "family")}:${at(st, "style", "name")}`, st)
    for (const st of doc.getElementsByTagNameNS(NS.text, "list-style")) listStyles.set(at(st, "style", "name"), st)
    for (const pl of doc.getElementsByTagNameNS(NS.style, "page-layout")) pageLayouts.set(at(pl, "style", "name"), pl)
    for (const st of doc.getElementsByTagNameNS(NS.style, "default-style")) styles.set(`${at(st, "style", "family")}:__default`, st)
  }
  const findStyle = (family, name) => (name ? styles.get(`${family}:${name}`) ?? null : null)

  // collect properties along the parent chain (nearest wins)
  function chain(family, name) {
    const out = []
    for (let st = findStyle(family, name), n = 0; st && n < 12; n++) {
      out.unshift(st)
      st = findStyle(family, at(st, "style", "parent-style-name"))
    }
    const def = styles.get(`${family}:__default`)
    if (def) out.unshift(def)
    return out
  }
  function textProps(stylesList) {
    const run = {}
    for (const st of stylesList) {
      const tp = [...st.children].find((c) => c.localName === "text-properties")
      if (!tp) continue
      const size = at(tp, "fo", "font-size")
      if (size && /pt$/.test(size)) run.size = parseFloat(size)
      const w = at(tp, "fo", "font-weight")
      if (w) run.b = w === "bold" || Number(w) >= 600
      const fs = at(tp, "fo", "font-style")
      if (fs) run.i = fs === "italic"
      const u = at(tp, "style", "text-underline-style")
      if (u) run.u = u !== "none"
      const lt = at(tp, "style", "text-line-through-style")
      if (lt) run.s = lt !== "none"
      const color = hex(at(tp, "fo", "color"))
      if (color) run.color = color
      const bg = hex(at(tp, "fo", "background-color"))
      if (bg) run.bg = bg
      const font = at(tp, "fo", "font-family") ?? at(tp, "style", "font-name")
      if (font) run.font = font.replace(/['"]/g, "")
      const pos = at(tp, "style", "text-position")
      if (pos) run.vert = /^(super|[1-9])/.test(pos) ? "super" : /^(sub|-)/.test(pos) ? "sub" : null
    }
    return run
  }
  function paraProps(stylesList) {
    const out = {}
    for (const st of stylesList) {
      const pp = [...st.children].find((c) => c.localName === "paragraph-properties")
      const align = at(pp, "fo", "text-align")
      if (align) out.align = align === "center" ? "center" : align === "end" || align === "right" ? "right" : align === "justify" ? "justify" : "left"
      const before = toPx(at(pp, "fo", "margin-top"))
      if (before) out.spaceBefore = before * 0.75
    }
    return out
  }
  function graphicProps(stylesList) {
    const out = {}
    for (const st of stylesList) {
      const gp = [...st.children].find((c) => c.localName === "graphic-properties" || c.localName === "drawing-page-properties")
      if (!gp) continue
      const fill = at(gp, "draw", "fill")
      if (fill) out.fillMode = fill
      const fc = hex(at(gp, "draw", "fill-color"))
      if (fc) out.fillColor = fc
      if (at(gp, "draw", "fill-image-name")) out.fillImage = at(gp, "draw", "fill-image-name")
      const stroke = at(gp, "draw", "stroke")
      if (stroke) out.stroke = stroke
      const sc = hex(at(gp, "svg", "stroke-color"))
      if (sc) out.strokeColor = sc
      const sw = toPx(at(gp, "svg", "stroke-width"))
      if (sw !== null) out.strokeWidth = sw
      const va = at(gp, "draw", "textarea-vertical-align")
      if (va) out.anchor = va
      for (const side of ["left", "top", "right", "bottom"]) {
        const v = toPx(at(gp, "fo", `padding-${side}`))
        if (v !== null) out[`pad-${side}`] = v
      }
      if (at(gp, "fo", "wrap-option") === "no-wrap") out.nowrap = true
    }
    return out
  }

  const images = new Map()
  async function imageSrc(href) {
    if (!href || /^https?:/.test(href)) return null
    if (images.has(href)) return images.get(href)
    const f = zip.file(href.replace(/^\.\//, ""))
    let src = null
    if (f) {
      const ext = href.split(".").pop().toLowerCase()
      const mime = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", svg: "image/svg+xml", bmp: "image/bmp", webp: "image/webp" }[ext]
      if (mime) src = `data:${mime};base64,${await f.async("base64")}`
    }
    images.set(href, src)
    return src
  }

  /* text */
  function readParagraphs(container, base, { master, cls }) {
    const paras = []
    const listCounters = []
    const walkBlock = (el, depth, listStyleName) => {
      for (const node of el.children) {
        if (node.localName === "p" || node.localName === "h") {
          const pStyles = chain("paragraph", at(node, "text", "style-name"))
          // outline levels have their own presentation styles
          let levelBase = base
          if (cls === "outline" && depth > 0 && master) {
            levelBase = { ...base, ...textProps(chain("presentation", `${master}-outline${depth}`)) }
          }
          const run = { ...levelBase, ...textProps(pStyles) }
          const pp = { ...paraProps(chain("presentation", master && cls ? `${master}-${cls === "outline" ? `outline${Math.max(1, depth)}` : cls}` : null)), ...paraProps(pStyles) }
          const runs = []
          readInline(node, run, runs)
          let bullet = null
          if (depth > 0) {
            const ls = listStyles.get(listStyleName)
            const lvl = ls ? [...ls.children].find((c) => at(c, "text", "level") === String(depth)) ?? ls.firstElementChild : null
            if (lvl?.localName === "list-level-style-bullet") bullet = at(lvl, "text", "bullet-char") || "•"
            else if (lvl?.localName === "list-level-style-number" && at(lvl, "style", "num-format")) {
              listCounters[depth] = (listCounters[depth] ?? 0) + 1
              bullet = `${listCounters[depth]}${at(lvl, "style", "num-suffix") ?? "."}`
            } else if (!ls && cls === "outline") bullet = "•"
          }
          if (!runs.some((r) => r.text)) bullet = null
          paras.push({
            level: Math.max(0, depth - 1),
            align: pp.align ?? "left",
            marL: depth > 0 ? (depth - 1) * 36 + (bullet ? 28 : 0) : 0,
            indent: bullet ? -24 : 0,
            bullet,
            spaceBefore: pp.spaceBefore ?? 0,
            size: run.size ?? 18,
            runs,
          })
        } else if (node.localName === "list") {
          const name = at(node, "text", "style-name") ?? listStyleName
          for (const item of node.children) if (item.localName === "list-item" || item.localName === "list-header") walkBlock(item, depth + 1, name)
        }
      }
    }
    walkBlock(container, cls === "outline" ? 0 : 0, null)
    return paras
  }
  function readInline(el, fmt, runs, href = null) {
    for (const node of el.childNodes) {
      if (node.nodeType === 3) {
        const t = node.nodeValue.replace(/\s+/g, " ")
        if (t) runs.push({ text: t, ...fmt, href })
        continue
      }
      if (node.nodeType !== 1 || node.namespaceURI !== NS.text) continue
      const n = node.localName
      if (n === "span") readInline(node, { ...fmt, ...textProps(chain("text", at(node, "text", "style-name"))) }, runs, href)
      else if (n === "a") readInline(node, fmt, runs, at(node, "xlink", "href"))
      else if (n === "s") runs.push({ text: " ".repeat(Number(at(node, "text", "c") || 1)), ...fmt })
      else if (n === "tab") runs.push({ text: "\t", ...fmt })
      else if (n === "line-break") runs.push({ br: true })
      else if (n === "page-number") runs.push({ text: "‹#›", ...fmt })
      else readInline(node, fmt, runs, href)
    }
  }

  const fillOf = (g) => (g.fillMode === "solid" || g.fillMode === "gradient" ? g.fillColor ?? null : null)

  async function readShapes(container, { master, isMaster }) {
    const shapes = []
    for (const node of container.children) {
      if (node.namespaceURI !== NS.draw) continue
      const name = node.localName
      if (name === "g") {
        shapes.push(...(await readShapes(node, { master, isMaster })))
        continue
      }
      const cls = at(node, "presentation", "class")
      if (isMaster && (at(node, "presentation", "placeholder") === "true" || cls)) continue
      if (cls === "notes") continue
      let x = toPx(at(node, "svg", "x")) ?? 0
      let y = toPx(at(node, "svg", "y")) ?? 0
      const w = toPx(at(node, "svg", "width")) ?? 0
      const h = toPx(at(node, "svg", "height")) ?? 0
      let rot = 0
      const tf = at(node, "draw", "transform")
      if (tf) {
        const r = /rotate\s*\(\s*(-?[\d.]+)/.exec(tf)
        const t = /translate\s*\(\s*(-?[\d.]+\w*)\s+(-?[\d.]+\w*)/.exec(tf)
        if (r) rot = (-Number(r[1]) * 180) / Math.PI
        if (t) {
          // rotated shapes are positioned by their transform; convert to an unrotated box
          const tx = toPx(t[1]) ?? 0
          const ty = toPx(t[2]) ?? 0
          const rad = (rot * Math.PI) / 180
          const cx = tx + (w / 2) * Math.cos(rad) - (h / 2) * Math.sin(rad)
          const cy = ty + (w / 2) * Math.sin(rad) + (h / 2) * Math.cos(rad)
          x = cx - w / 2
          y = cy - h / 2
        }
      }
      const gStyles = [...chain("presentation", at(node, "presentation", "style-name")), ...chain("graphic", at(node, "draw", "style-name"))]
      const g = graphicProps(gStyles)
      const base = textProps(gStyles)
      const frameCls = cls === "title" || cls === "subtitle" || cls === "outline" ? cls : null
      const textOpts = { master, cls: frameCls }
      const box = (paras) => ({
        anchor: g.anchor === "middle" ? "middle" : g.anchor === "bottom" ? "bottom" : "top",
        insets: [g["pad-left"] ?? 10, g["pad-top"] ?? 5, g["pad-right"] ?? 10, g["pad-bottom"] ?? 5],
        wrap: !g.nowrap,
        scale: 1,
        paras,
      })
      const line = g.stroke && g.stroke !== "none" ? { color: g.strokeColor ?? "000000", width: Math.max(1, g.strokeWidth ?? 1), dash: g.stroke === "dash" ? "dashed" : "solid" } : null
      if (name === "frame") {
        const img = [...node.children].find((c) => c.localName === "image")
        const tb = [...node.children].find((c) => c.localName === "text-box")
        const tbl = [...node.children].find((c) => c.localName === "table")
        const obj = [...node.children].find((c) => c.localName === "object")
        if (tb) {
          shapes.push({ kind: "shape", x, y, w, h, rot, geom: "rect", fill: fillOf(g), line, text: box(readParagraphs(tb, base, textOpts)), ph: cls })
        } else if (tbl) {
          const rows = []
          for (const tr of tbl.getElementsByTagNameNS(NS.table, "table-row")) {
            const cells = []
            for (const tc of tr.children) {
              if (tc.localName === "covered-table-cell") {
                cells.push(null)
                continue
              }
              if (tc.localName !== "table-cell") continue
              const cg = graphicProps(chain("table-cell", at(tc, "table", "style-name")))
              const text = box(readParagraphs(tc, {}, {}))
              let fill = cg.fillMode === "solid" ? cg.fillColor ?? null : null
              // white text on no fill came from a table template we don't read; give it the usual blue
              const runs = text.paras.flatMap((p) => p.runs).filter((r) => r.text)
              if (!fill && runs.length && runs.every((r) => r.color === "FFFFFF")) fill = "4472C4"
              cells.push({ text, fill, colSpan: Number(at(tc, "table", "number-columns-spanned") || 1), rowSpan: Number(at(tc, "table", "number-rows-spanned") || 1) })
            }
            rows.push({ h: 0, cells })
          }
          const n = Math.max(1, ...rows.map((r) => r.cells.length))
          shapes.push({ kind: "table", x, y, w, h, rot, cols: Array(n).fill(w / n), rows })
        } else if (obj) shapes.push({ kind: "chart", x, y, w, h, rot })
        else if (img) {
          const src = await imageSrc(at(img, "xlink", "href"))
          if (src) shapes.push({ kind: "image", x, y, w, h, rot, src })
        }
      } else if (["custom-shape", "rect", "ellipse", "circle", "polygon", "path"].includes(name)) {
        const rawType = name === "custom-shape" ? at(node.getElementsByTagNameNS(NS.draw, "enhanced-geometry")[0], "draw", "type") ?? "rect" : name
        if (rawType.startsWith("ooxml-")) {
          // shapes that came from PowerPoint keep their PowerPoint names
          shapes.push({ kind: "shape", x, y, w, h, rot, geom: rawType.slice(6), fill: fillOf(g), line, text: (() => { const ps = readParagraphs(node, base, textOpts); return ps.length ? box(ps) : null })() })
          continue
        }
        const type = rawType
        const geom = { ellipse: "ellipse", circle: "ellipse", "round-rectangle": "roundRect", rect: "rect", rectangle: "rect", "isosceles-triangle": "triangle", diamond: "diamond", "right-arrow": "rightArrow", "left-arrow": "leftArrow", star5: "star5", parallelogram: "parallelogram", hexagon: "hexagon", pentagon: "pentagon" }[type] ?? "rect"
        const paras = readParagraphs(node, base, textOpts)
        shapes.push({ kind: "shape", x, y, w, h, rot, geom, fill: fillOf(g), line, text: paras.length ? box(paras) : null })
      } else if (name === "line" || name === "connector") {
        const x1 = toPx(at(node, "svg", "x1")) ?? 0
        const y1 = toPx(at(node, "svg", "y1")) ?? 0
        const x2 = toPx(at(node, "svg", "x2")) ?? 0
        const y2 = toPx(at(node, "svg", "y2")) ?? 0
        shapes.push({ kind: "line", x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipV: (x2 < x1) !== (y2 < y1), line: line ?? { color: "000000", width: 1 } })
      }
    }
    return shapes
  }

  /* masters */
  const masters = new Map()
  for (const mp of stylesDoc?.getElementsByTagNameNS(NS.style, "master-page") ?? []) masters.set(at(mp, "style", "name"), mp)

  let width = 1024
  let height = 768
  const firstMaster = masters.values().next().value
  const pl = pageLayouts.get(at(firstMaster, "style", "page-layout-name"))
  const plp = pl?.getElementsByTagNameNS(NS.style, "page-layout-properties")[0]
  if (plp) {
    width = toPx(at(plp, "fo", "page-width")) ?? width
    height = toPx(at(plp, "fo", "page-height")) ?? height
  }

  const pageBg = async (styleName) => {
    const g = graphicProps(chain("drawing-page", styleName))
    if (g.fillMode === "solid" && g.fillColor) return g.fillColor
    if (g.fillMode === "gradient" && g.fillColor) return g.fillColor
    if (g.fillMode === "bitmap" && g.fillImage) {
      const fillImg = [...(stylesDoc?.getElementsByTagNameNS(NS.draw, "fill-image") ?? [])].find((f) => at(f, "draw", "name") === g.fillImage)
      const src = await imageSrc(at(fillImg, "xlink", "href"))
      if (src) return { image: src }
    }
    return g.fillMode === "none" ? null : undefined
  }

  const slides = []
  const pres = content.getElementsByTagNameNS(NS.office, "presentation")[0]
  if (!pres) throw new Error("This OpenDocument file has no slides in it (is it a text document? Try WordPad 93).")
  for (const page of pres.getElementsByTagNameNS(NS.draw, "page")) {
    const masterName = at(page, "draw", "master-page-name")
    const mp = masters.get(masterName)
    let bg = await pageBg(at(page, "draw", "style-name"))
    if (bg === undefined) bg = mp ? await pageBg(at(mp, "draw", "style-name")) : undefined
    const shapes = [...(mp ? await readShapes(mp, { master: masterName, isMaster: true }) : []), ...(await readShapes(page, { master: masterName }))]
    let notes = ""
    const notesEl = [...page.children].find((c) => c.localName === "notes")
    if (notesEl) {
      const frame = [...notesEl.getElementsByTagNameNS(NS.draw, "frame")].find((f) => at(f, "presentation", "class") === "notes")
      notes = [...(frame?.getElementsByTagNameNS(NS.text, "p") ?? [])].map((p) => p.textContent).join("\n").trim()
    }
    const visibility = chain("drawing-page", at(page, "draw", "style-name")).map((st) => [...st.children].find((c) => c.localName === "drawing-page-properties")).map((p) => at(p, "presentation", "visibility")).filter(Boolean).pop()
    slides.push({ bg: bg ?? "FFFFFF", shapes, notes, hidden: visibility === "hidden" })
  }
  return { width, height, slides }
}
