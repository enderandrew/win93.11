/*
  Word (.docx) for WordPad 93: a reader and a writer, built on JSZip.

  Reader keeps: paragraphs, headings, alignment, bullet/numbered lists,
  bold/italic/underline/strike, size, color, highlight, font, super/sub,
  links, line breaks, tabs, tables (as tab-separated rows) and pictures.
  Writer produces a minimal, valid document that Word and LibreOffice open.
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

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
const A = "http://schemas.openxmlformats.org/drawingml/2006/main"

const HIGHLIGHT = {
  yellow: "FFFF00", green: "00FF00", cyan: "00FFFF", magenta: "FF00FF", blue: "0000FF", red: "FF0000",
  darkBlue: "000080", darkCyan: "008080", darkGreen: "008000", darkMagenta: "800080", darkRed: "800000",
  darkYellow: "808000", darkGray: "808080", lightGray: "C0C0C0", black: "000000", white: "FFFFFF",
}

const kids = (el, name) => (el ? [...el.children].filter((c) => c.localName === name) : [])
const kid = (el, name) => kids(el, name)[0] ?? null
const wattr = (el, name) => el?.getAttributeNS(W, name) ?? el?.getAttribute(`w:${name}`) ?? null
const isOn = (el) => !!el && !["0", "false", "none"].includes(wattr(el, "val") ?? "true")

export async function parseDOCX(buffer) {
  const JSZip = await loadJSZip()
  const zip = await JSZip.loadAsync(buffer)
  const xml = async (path) => {
    const f = zip.file(path)
    return f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null
  }
  const doc = await xml("word/document.xml")
  if (!doc) throw new Error("This zip file has no word/document.xml (is it really a .docx?)")

  // relationships: links and images
  const rels = {}
  const relDoc = await xml("word/_rels/document.xml.rels")
  for (const r of relDoc?.getElementsByTagName("Relationship") ?? []) {
    rels[r.getAttribute("Id")] = { target: r.getAttribute("Target"), external: r.getAttribute("TargetMode") === "External" }
  }

  // list formats: numId → abstractNum → level → bullet or number
  const numbering = await xml("word/numbering.xml")
  const abstractFmt = {}
  const numToAbstract = {}
  if (numbering) {
    for (const an of numbering.getElementsByTagNameNS(W, "abstractNum")) {
      const id = wattr(an, "abstractNumId")
      abstractFmt[id] = {}
      for (const lvl of kids(an, "lvl")) abstractFmt[id][wattr(lvl, "ilvl")] = wattr(kid(lvl, "numFmt"), "val")
    }
    for (const num of numbering.getElementsByTagNameNS(W, "num")) {
      numToAbstract[wattr(num, "numId")] = wattr(kid(num, "abstractNumId"), "val")
    }
  }

  // styles: headings, and the default run look (from docDefaults + Normal)
  const styles = await xml("word/styles.xml")
  const styleInfo = {}
  const runDefaults = {}
  if (styles) {
    const dflt = styles.getElementsByTagNameNS(W, "rPrDefault")[0]
    if (dflt) Object.assign(runDefaults, readRPr(kid(dflt, "rPr")))
    for (const st of styles.getElementsByTagNameNS(W, "style")) {
      const id = wattr(st, "styleId")
      const name = wattr(kid(st, "name"), "val") ?? ""
      const heading = /^heading\s*(\d)$/i.exec(name) || /^Heading(\d)$/.exec(id ?? "")
      styleInfo[id] = {
        heading: heading ? Number(heading[1]) : 0,
        title: /^title$/i.test(name),
        rpr: readRPr(kid(st, "rPr")),
        jc: wattr(kid(kid(st, "pPr"), "jc"), "val"),
        basedOn: wattr(kid(st, "basedOn"), "val"),
      }
    }
  }
  const styleRPr = (id, depth = 0) => {
    const s = styleInfo[id]
    if (!s || depth > 10) return {}
    return { ...styleRPr(s.basedOn, depth + 1), ...s.rpr }
  }
  const normal = Object.entries(styleInfo).find(([id]) => id === "Normal")
  if (normal) Object.assign(runDefaults, styleRPr("Normal"))

  function readRPr(rPr) {
    const out = {}
    if (!rPr) return out
    for (const c of rPr.children) {
      switch (c.localName) {
        case "b": out.b = isOn(c); break
        case "i": out.i = isOn(c); break
        case "u": out.u = isOn(c); break
        case "strike": case "dstrike": out.s = isOn(c); break
        case "sz": out.size = Number(wattr(c, "val")) / 2; break
        case "color": {
          const v = wattr(c, "val")
          out.color = v && v !== "auto" ? v.toUpperCase() : null
          break
        }
        case "highlight": out.bg = HIGHLIGHT[wattr(c, "val")] ?? null; break
        case "shd": {
          const fill = c.getAttributeNS(W, "fill") ?? c.getAttribute("w:fill")
          if (fill && fill !== "auto") out.bg = fill.toUpperCase()
          break
        }
        case "rFonts": {
          const f = wattr(c, "ascii") ?? wattr(c, "hAnsi")
          if (f) out.font = f
          break
        }
        case "vertAlign": {
          const v = wattr(c, "val")
          out.vert = v === "superscript" ? "super" : v === "subscript" ? "sub" : null
          break
        }
      }
    }
    return out
  }

  const images = {}
  async function imageSrc(rid) {
    const rel = rels[rid]
    if (!rel || rel.external) return null
    if (images[rid]) return images[rid]
    const path = rel.target.startsWith("/") ? rel.target.slice(1) : `word/${rel.target}`
    const f = zip.file(path)
    if (!f) return null
    const ext = path.split(".").pop().toLowerCase()
    const mime = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", svg: "image/svg+xml", webp: "image/webp" }[ext]
    if (!mime) return null
    images[rid] = `data:${mime};base64,${await f.async("base64")}`
    return images[rid]
  }

  const paragraphs = []

  async function readRuns(container, base, out, href = null) {
    for (const node of container.children) {
      const name = node.localName
      if (name === "r") {
        const fmt = { ...base, ...styleRPr(wattr(kid(kid(node, "rPr"), "rStyle"), "val")), ...readRPr(kid(node, "rPr")) }
        for (const c of node.children) {
          switch (c.localName) {
            case "t": push(out, c.textContent, fmt, href); break
            case "tab": push(out, "\t", fmt, href); break
            case "br": case "cr":
              if ((wattr(c, "type") ?? "textWrapping") === "page") out.pageBreak = true
              else out.push({ br: true })
              break
            case "noBreakHyphen": push(out, "‑", fmt, href); break
            case "sym": {
              const ch = parseInt(wattr(c, "char") ?? "", 16)
              if (ch) push(out, String.fromCharCode(ch >= 0xf000 ? ch - 0xf000 : ch), fmt, href)
              break
            }
            case "drawing": case "pict": {
              const blip = c.getElementsByTagNameNS(A, "blip")[0]
              const rid = blip?.getAttributeNS(R, "embed") ?? c.getElementsByTagName("v:imagedata")[0]?.getAttributeNS(R, "id")
              const src = rid ? await imageSrc(rid) : null
              if (src) {
                const ext = c.getElementsByTagNameNS("http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing", "extent")[0]
                const emu = (v) => (v ? Number(v) / 9525 : null)
                out.push({ img: { src, width: emu(ext?.getAttribute("cx")) ?? 200, height: emu(ext?.getAttribute("cy")) ?? 150 } })
              }
              break
            }
          }
        }
      } else if (name === "hyperlink") {
        const rid = node.getAttributeNS(R, "id")
        const link = rid && rels[rid] ? rels[rid].target : node.getAttributeNS(W, "anchor") ? `#${node.getAttributeNS(W, "anchor")}` : null
        await readRuns(node, base, out, link)
      } else if (["ins", "smartTag", "sdt", "sdtContent", "fldSimple", "customXml"].includes(name)) {
        await readRuns(node, base, out, href)
      }
      // w:del (deleted text), w:proofErr, w:bookmarkStart etc. are skipped
    }
  }
  function push(out, text, fmt, href) {
    if (!text) return
    const run = { text, b: !!fmt.b, i: !!fmt.i, u: !!fmt.u, s: !!fmt.s, size: fmt.size ?? null, color: fmt.color ?? null, bg: fmt.bg ?? null, font: fmt.font ?? null, vert: fmt.vert ?? null, href }
    const last = out[out.length - 1]
    if (last && !last.br && !last.img && ["b", "i", "u", "s", "size", "color", "bg", "font", "vert", "href"].every((k) => last[k] === run[k])) last.text += text
    else out.push(run)
  }

  async function readParagraph(p) {
    const pPr = kid(p, "pPr")
    const styleId = wattr(kid(pPr, "pStyle"), "val")
    const style = styleInfo[styleId] ?? {}
    const jc = wattr(kid(pPr, "jc"), "val") ?? style.jc
    const align = jc === "center" ? "center" : jc === "right" || jc === "end" ? "right" : jc === "both" || jc === "distribute" ? "justify" : "left"
    let list = null
    const numPr = kid(pPr, "numPr")
    if (numPr) {
      const numId = wattr(kid(numPr, "numId"), "val")
      const ilvl = wattr(kid(numPr, "ilvl"), "val") ?? "0"
      if (numId && numId !== "0") {
        const fmt = abstractFmt[numToAbstract[numId]]?.[ilvl] ?? "bullet"
        list = { kind: fmt === "bullet" || fmt === "none" ? "ul" : "ol" }
      }
    } else if (/^List(Bullet|Number)/.test(styleId ?? "")) list = { kind: styleId.startsWith("ListNumber") ? "ol" : "ul" }
    const base = { ...runDefaults, ...styleRPr(styleId) }
    const runs = []
    await readRuns(p, base, runs)
    paragraphs.push({ align, list, heading: style.title ? 1 : style.heading || 0, runs })
  }

  async function readBody(body) {
    for (const node of body.children) {
      if (node.localName === "p") await readParagraph(node)
      else if (node.localName === "tbl") {
        for (const tr of kids(node, "tr")) {
          const runs = []
          const cells = kids(tr, "tc")
          for (const [k, tc] of cells.entries()) {
            if (k) runs.push({ text: "\t", b: false, i: false, u: false, s: false, size: null, color: null, bg: null, font: null, vert: null, href: null })
            for (const [j, p] of kids(tc, "p").entries()) {
              if (j) runs.push({ text: " ", b: false, i: false, u: false, s: false, size: null, color: null, bg: null, font: null, vert: null, href: null })
              await readRuns(p, runDefaults, runs)
            }
          }
          paragraphs.push({ align: "left", list: null, runs })
        }
      } else if (node.localName === "sdt") {
        const content = kid(node, "sdtContent")
        if (content) await readBody(content)
      }
    }
  }
  await readBody(kid(doc.documentElement, "body"))
  // headings get their size from the editor's h1/h2 styles unless set directly
  for (const p of paragraphs) if (p.heading) for (const r of p.runs) if (r.size === runDefaults.size) r.size = null
  // let the editor's default font and size stand in for the document's defaults
  for (const p of paragraphs)
    for (const r of p.runs) {
      if (r.font && r.font === runDefaults.font) r.font = null
      if (r.size && r.size === runDefaults.size && r.size <= 12) r.size = null
    }
  return paragraphs
}

/* ---------------- writer ---------------- */

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const NEAREST_HIGHLIGHT = Object.entries(HIGHLIGHT)

function nearestHighlight(hex) {
  const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [r, g, b] = rgb(hex)
  let best = "yellow"
  let bestD = Infinity
  for (const [name, h] of NEAREST_HIGHLIGHT) {
    const [r2, g2, b2] = rgb(h)
    const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2
    if (d < bestD) (bestD = d), (best = name)
  }
  return best
}

/** blocks from extractBlocks() → .docx as a Blob */
export async function blocksToDOCX(blocks, { defaultFont = "Times New Roman", defaultSize = 12, title = "Document" } = {}) {
  const JSZip = await loadJSZip()
  const rels = []
  const media = []
  const relId = (type, target, external = false) => {
    const id = `rId${rels.length + 10}`
    rels.push({ id, type, target, external })
    return id
  }
  let listInstances = 0
  const groupToNum = new Map()
  const numDefs = []

  let body = ""
  let imageCount = 0
  for (const block of blocks) {
    if (block.type === "hr") {
      body += `<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="auto"/></w:pBdr></w:pPr></w:p>`
      continue
    }
    let pPr = ""
    if (block.list) {
      let numId = groupToNum.get(block.list.group)
      if (!numId) {
        numId = ++listInstances
        groupToNum.set(block.list.group, numId)
        numDefs.push({ numId, kind: block.list.kind })
      }
      pPr += `<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${numId}"/></w:numPr>`
    }
    if (block.heading && !block.list) pPr += `<w:pStyle w:val="Heading${Math.min(block.heading, 3)}"/>`
    if (block.align && block.align !== "left") pPr += `<w:jc w:val="${block.align === "justify" ? "both" : block.align}"/>`
    let runs = ""
    for (const r of block.runs) {
      if (r.br) {
        runs += "<w:r><w:br/></w:r>"
        continue
      }
      if (r.img) {
        const m = /^data:image\/(png|jpe?g|gif);base64,(.*)$/i.exec(r.img.src)
        if (!m) continue
        const ext = m[1].toLowerCase() === "jpeg" ? "jpg" : m[1].toLowerCase()
        const name = `image${++imageCount}.${ext}`
        media.push({ name, data: m[2] })
        const rid = relId("http://schemas.openxmlformats.org/officeDocument/2006/relationships/image", `media/${name}`)
        const cx = Math.round(r.img.width * 9525)
        const cy = Math.round(r.img.height * 9525)
        runs += `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${imageCount}" name="Picture ${imageCount}"/><a:graphic xmlns:a="${A}"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${imageCount}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
        continue
      }
      let rPr = ""
      if (r.font && r.font !== defaultFont) rPr += `<w:rFonts w:ascii="${esc(r.font)}" w:hAnsi="${esc(r.font)}" w:cs="${esc(r.font)}"/>`
      if (r.b) rPr += "<w:b/>"
      if (r.i) rPr += "<w:i/>"
      if (r.s) rPr += "<w:strike/>"
      if (r.color) rPr += `<w:color w:val="${r.color}"/>`
      else if (r.href) rPr += `<w:color w:val="0000FF"/>`
      if (r.size && r.size !== defaultSize) rPr += `<w:sz w:val="${Math.round(r.size * 2)}"/><w:szCs w:val="${Math.round(r.size * 2)}"/>`
      if (r.bg) rPr += `<w:highlight w:val="${nearestHighlight(r.bg)}"/>`
      if (r.u || r.href) rPr += `<w:u w:val="single"/>`
      if (r.vert) rPr += `<w:vertAlign w:val="${r.vert === "super" ? "superscript" : "subscript"}"/>`
      const parts = r.text.split("\t")
      const content = parts.map((t, k) => (k ? "<w:tab/>" : "") + (t ? `<w:t xml:space="preserve">${esc(t)}</w:t>` : "")).join("")
      const run = `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}${content}</w:r>`
      if (r.href && !r.href.startsWith("#")) {
        const rid = relId("http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", r.href, true)
        runs += `<w:hyperlink r:id="${rid}">${run}</w:hyperlink>`
      } else runs += run
    }
    body += `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ""}${runs}</w:p>`
  }

  const document =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:document xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="${A}">` +
    `<w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1800" w:bottom="1440" w:left="1800" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`

  const stylesXML =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${esc(defaultFont)}" w:hAnsi="${esc(defaultFont)}" w:cs="${esc(defaultFont)}"/><w:sz w:val="${defaultSize * 2}"/><w:szCs w:val="${defaultSize * 2}"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>` +
    [1, 2, 3].map((n) => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="60"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${[40, 32, 26][n - 1]}"/></w:rPr></w:style>`).join("") +
    `<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720"/></w:pPr></w:style>` +
    `</w:styles>`

  const numberingXML =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:numbering xmlns:w="${W}">` +
    numDefs
      .map(
        ({ numId, kind }) =>
          `<w:abstractNum w:abstractNumId="${numId}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/>` +
          (kind === "ol"
            ? `<w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/>`
            : `<w:numFmt w:val="bullet"/><w:lvlText w:val="•"/>`) +
          `<w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>`,
      )
      .join("") +
    numDefs.map(({ numId }) => `<w:num w:numId="${numId}"><w:abstractNumId w:val="${numId}"/></w:num>`).join("") +
    `</w:numbering>`

  const docRels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>` +
    rels.map((r) => `<Relationship Id="${r.id}" Type="${r.type}" Target="${esc(r.target)}"${r.external ? ' TargetMode="External"' : ""}/>`).join("") +
    `</Relationships>`

  const contentTypes =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/>` +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>` +
    `<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>` +
    `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>` +
    `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>` +
    `</Types>`

  const rootRels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>` +
    `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>` +
    `</Relationships>`

  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z")
  const core =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
    `<dc:title>${esc(title)}</dc:title><dc:creator>WordPad 93</dc:creator>` +
    `<dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`
  const app =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>WordPad 93</Application></Properties>`

  const zip = new JSZip()
  zip.file("[Content_Types].xml", contentTypes)
  zip.file("_rels/.rels", rootRels)
  zip.file("docProps/core.xml", core)
  zip.file("docProps/app.xml", app)
  zip.file("word/document.xml", document)
  zip.file("word/styles.xml", stylesXML)
  zip.file("word/numbering.xml", numberingXML)
  zip.file("word/_rels/document.xml.rels", docRels)
  for (const m of media) zip.file(`word/media/${m.name}`, m.data, { base64: true })
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", compression: "DEFLATE" })
}
