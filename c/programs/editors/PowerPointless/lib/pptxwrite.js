/*
  PowerPoint 2007+ (.pptx) writer for PowerPointless 93.

  Writes the slide model (see render.js) as a small, plain presentation:
  one master, one blank layout, one theme. Every shape keeps its own
  position, fill, outline and text formatting, so it doesn't need the
  layout's placeholders. Pictures are embedded (SVG clip art becomes PNG),
  tables become real tables, and speaker notes are kept.
*/

import { loadJSZip } from "./pptx.js"
import { toPNG } from "./clipart.js"

const EMU = 9525 // per pixel at 96 dpi
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

const esc = (t) =>
  String(t ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
const emu = (px) => Math.round((Number(px) || 0) * EMU)
const hex = (c) => (/^[0-9a-f]{6}$/i.test(String(c ?? "")) ? String(c).toUpperCase() : null)
// the first #rrggbb in a CSS gradient, for formats that want one color
const firstColor = (css) => hex(/#([0-9a-f]{6})/i.exec(String(css ?? ""))?.[1]) ?? "FFFFFF"

const GEOMS = new Set([
  "rect", "roundRect", "ellipse", "triangle", "rtTriangle", "diamond", "parallelogram", "trapezoid", "hexagon", "pentagon",
  "homePlate", "chevron", "octagon", "star5", "rightArrow", "leftArrow", "upArrow", "downArrow", "plus", "wedgeRectCallout",
  "can", "cloud", "flowChartAlternateProcess",
])

/* ---------------- text ---------------- */

const ALIGN = { left: "l", center: "ctr", right: "r", justify: "just" }

function runXML(run, para) {
  if (run.br) return "<a:br/>"
  const size = run.size ?? para.size
  const attrs = [
    'lang="en-US"',
    size ? `sz="${Math.round(size * 100)}"` : "",
    run.b ? 'b="1"' : "",
    run.i ? 'i="1"' : "",
    run.u ? 'u="sng"' : "",
    run.s ? 'strike="sngStrike"' : "",
    run.vert === "super" ? 'baseline="30000"' : run.vert === "sub" ? 'baseline="-25000"' : "",
    'dirty="0"',
  ].filter(Boolean)
  const fill = hex(run.color) ? `<a:solidFill><a:srgbClr val="${hex(run.color)}"/></a:solidFill>` : ""
  const hl = hex(run.bg) ? `<a:highlight><a:srgbClr val="${hex(run.bg)}"/></a:highlight>` : ""
  const font = run.font ? `<a:latin typeface="${esc(run.font)}"/><a:cs typeface="${esc(run.font)}"/>` : ""
  return `<a:r><a:rPr ${attrs.join(" ")}>${fill}${hl}${font}</a:rPr><a:t>${esc(run.text)}</a:t></a:r>`
}

function paraXML(p) {
  const attrs = [
    p.marL ? `marL="${emu(p.marL)}"` : "",
    p.indent ? `indent="${emu(p.indent)}"` : "",
    p.level ? `lvl="${Math.min(8, p.level)}"` : "",
    `algn="${ALIGN[p.align] ?? "l"}"`,
  ].filter(Boolean)
  let inner = ""
  if (p.lineHeight && p.lineHeight !== 1) inner += `<a:lnSpc><a:spcPct val="${Math.round(p.lineHeight * 100000)}"/></a:lnSpc>`
  if (p.spaceBefore) inner += `<a:spcBef><a:spcPts val="${Math.round(p.spaceBefore * 100)}"/></a:spcBef>`
  if (p.bullet) {
    if (hex(p.buColor)) inner += `<a:buClr><a:srgbClr val="${hex(p.buColor)}"/></a:buClr>`
    inner += `<a:buFont typeface="Arial"/><a:buChar char="${esc(p.bullet)}"/>`
  } else inner += "<a:buNone/>"
  const runs = (p.runs ?? []).filter((r) => r.br || r.text)
  const end = p.size ? `<a:endParaRPr lang="en-US" sz="${Math.round(p.size * 100)}" dirty="0"/>` : '<a:endParaRPr lang="en-US" dirty="0"/>'
  return `<a:p><a:pPr ${attrs.join(" ")}>${inner}</a:pPr>${runs.map((r) => runXML(r, p)).join("")}${end}</a:p>`
}

function bodyXML(text, tag = "p:txBody") {
  const t = text ?? { paras: [] }
  const [l, top, r, b] = t.insets ?? [9.6, 4.8, 9.6, 4.8]
  const anchor = { top: "t", middle: "ctr", bottom: "b" }[t.anchor] ?? "t"
  const fit = t.scale && t.scale < 1 ? `<a:normAutofit fontScale="${Math.round(t.scale * 100000)}"/>` : ""
  const paras = t.paras?.length ? t.paras : [{ runs: [] }]
  return `<${tag}><a:bodyPr wrap="${t.wrap === false ? "none" : "square"}" lIns="${emu(l)}" tIns="${emu(top)}" rIns="${emu(r)}" bIns="${emu(b)}" anchor="${anchor}" rtlCol="0">${fit}</a:bodyPr><a:lstStyle/>${paras.map(paraXML).join("")}</${tag}>`
}

/* ---------------- shapes ---------------- */

function xfrmXML(s, tag = "a:xfrm") {
  const attrs = [s.rot ? `rot="${Math.round(s.rot * 60000)}"` : "", s.flipH ? 'flipH="1"' : "", s.flipV ? 'flipV="1"' : ""].filter(Boolean).join(" ")
  return `<${tag}${attrs ? " " + attrs : ""}><a:off x="${emu(s.x)}" y="${emu(s.y)}"/><a:ext cx="${emu(Math.max(1, s.w))}" cy="${emu(Math.max(1, s.h))}"/></${tag}>`
}

function fillXML(fill, rid) {
  if (!fill) return "<a:noFill/>"
  if (typeof fill === "string") return hex(fill) ? `<a:solidFill><a:srgbClr val="${hex(fill)}"/></a:solidFill>` : "<a:noFill/>"
  if (fill.image && rid) return `<a:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></a:blipFill>`
  if (fill.gradient) return `<a:solidFill><a:srgbClr val="${hex(fill.color) ?? firstColor(fill.gradient)}"/></a:solidFill>`
  return "<a:noFill/>"
}

function lineXML(line) {
  if (!line) return "<a:ln><a:noFill/></a:ln>"
  const dash = line.dash === "dashed" ? '<a:prstDash val="dash"/>' : ""
  return `<a:ln w="${emu(line.width ?? 1)}"><a:solidFill><a:srgbClr val="${hex(line.color) ?? "000000"}"/></a:solidFill>${dash}</a:ln>`
}

/* ---------------- pictures ---------------- */

async function imageBytes(src) {
  if (!src) return null
  let url = src
  let mime = /^data:([^;,]+)/.exec(src)?.[1] ?? ""
  // SVG (our clip art) is drawn to PNG: older PowerPoints can't show SVG
  if (mime === "image/svg+xml") {
    url = (await toPNG(src, 1024)).src
    mime = "image/png"
  }
  const res = await fetch(url)
  const blob = await res.blob()
  mime = mime || blob.type || "image/png"
  const ext = { "image/png": "png", "image/jpeg": "jpeg", "image/gif": "gif", "image/bmp": "bmp", "image/tiff": "tiff", "image/webp": "png" }[mime]
  if (!ext) return null
  if (mime === "image/webp") return imageBytes((await toPNG(url, 2048)).src)
  return { bytes: new Uint8Array(await blob.arrayBuffer()), ext }
}

/* ---------------- the parts ---------------- */

const THEME = `${XML}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="PowerPointless 93"><a:themeElements>
<a:clrScheme name="PowerPointless 93"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="000080"/></a:dk2><a:lt2><a:srgbClr val="C0C0C0"/></a:lt2><a:accent1><a:srgbClr val="1084D0"/></a:accent1><a:accent2><a:srgbClr val="C00000"/></a:accent2><a:accent3><a:srgbClr val="008000"/></a:accent3><a:accent4><a:srgbClr val="FFD200"/></a:accent4><a:accent5><a:srgbClr val="800080"/></a:accent5><a:accent6><a:srgbClr val="FF8000"/></a:accent6><a:hlink><a:srgbClr val="0000FF"/></a:hlink><a:folHlink><a:srgbClr val="800080"/></a:folHlink></a:clrScheme>
<a:fontScheme name="PowerPointless 93"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
<a:fmtScheme name="PowerPointless 93"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
<a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="25400"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="38100"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
</a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`

const CLRMAP = 'bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"'
const GRP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'

const MASTER = `${XML}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${GRP}</p:spTree></p:cSld><p:clrMap ${CLRMAP}/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="4400"/></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="2800"/></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>`
const LAYOUT = `${XML}<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${GRP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`
const NOTES_MASTER = `${XML}<p:notesMaster ${NS}><p:cSld><p:spTree>${GRP}</p:spTree></p:cSld><p:clrMap ${CLRMAP}/></p:notesMaster>`

const rels = (list) =>
  `${XML}<Relationships xmlns="${REL.replace("officeDocument/2006/relationships", "package/2006/relationships")}">${list
    .map(([id, type, target]) => `<Relationship Id="${id}" Type="${REL}/${type}" Target="${esc(target)}"/>`)
    .join("")}</Relationships>`

/**
 * @param {{width:number,height:number,slides:any[]}} pres
 * @param {{ title?: string }} [opts]
 * @returns {Promise<Blob>}
 */
export async function writePPTX(pres, { title = "Presentation" } = {}) {
  const JSZip = await loadJSZip()
  const zip = new JSZip()
  const media = new Map() // src -> { name, ext } (each picture stored once)
  let mediaCount = 0
  const exts = new Set()

  async function addMedia(src) {
    if (media.has(src)) return media.get(src)
    let entry = null
    try {
      const img = await imageBytes(src)
      if (img) {
        entry = { name: `image${++mediaCount}.${img.ext}`, ext: img.ext }
        zip.file(`ppt/media/${entry.name}`, img.bytes)
        exts.add(img.ext)
      }
    } catch {}
    media.set(src, entry)
    return entry
  }

  const slideCount = pres.slides.length
  for (let i = 0; i < slideCount; i++) {
    const slide = pres.slides[i]
    const slideRels = [["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"]]
    const rid = async (src) => {
      const m = await addMedia(src)
      if (!m) return null
      const id = `rId${slideRels.length + 1}`
      slideRels.push([id, "image", `../media/${m.name}`])
      return id
    }
    let id = 2
    const shapes = []
    for (const s of slide.shapes ?? []) {
      const n = id++
      const name = `${s.kind === "image" ? "Picture" : s.kind === "table" ? "Table" : "Shape"} ${n}`
      if (s.kind === "image") {
        const r = await rid(s.src)
        if (!r) continue
        shapes.push(
          `<p:pic><p:nvPicPr><p:cNvPr id="${n}" name="${name}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${r}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrmXML(s)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`,
        )
      } else if (s.kind === "line") {
        shapes.push(
          `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${n}" name="Line ${n}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr>${xfrmXML(s)}<a:prstGeom prst="line"><a:avLst/></a:prstGeom>${lineXML(s.line ?? { color: "000000", width: 1 })}</p:spPr></p:cxnSp>`,
        )
      } else if (s.kind === "table") {
        const total = s.cols.reduce((a, b) => a + b, 0) || s.w
        const grid = s.cols.map((c) => `<a:gridCol w="${emu((c / total) * s.w)}"/>`).join("")
        // cells covered by a cell above that spans rows are vertical merges; the rest are horizontal
        const below = new Set()
        s.rows.forEach((row, r) => {
          let col = 0
          for (const cell of row.cells) {
            if (cell?.rowSpan > 1) for (let k = 1; k < cell.rowSpan; k++) for (let c = 0; c < (cell.colSpan || 1); c++) below.add(`${r + k},${col + c}`)
            col++
          }
        })
        const rows = s.rows
          .map((row, r) => {
            const cells = row.cells
              .map((cell, c) => {
                if (!cell) return `<a:tc ${below.has(`${r},${c}`) ? 'vMerge="1"' : 'hMerge="1"'}><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></a:txBody><a:tcPr/></a:tc>`
                const span = `${cell.colSpan > 1 ? ` gridSpan="${cell.colSpan}"` : ""}${cell.rowSpan > 1 ? ` rowSpan="${cell.rowSpan}"` : ""}`
                const fill = cell.fill ? fillXML(typeof cell.fill === "string" ? cell.fill : { gradient: cell.fill.gradient, color: cell.fill.color }) : ""
                const border = ["lnL", "lnR", "lnT", "lnB"].map((k) => `<a:${k} w="9525"><a:solidFill><a:srgbClr val="999999"/></a:solidFill></a:${k}>`).join("")
                return `<a:tc${span}>${bodyXML(cell.text, "a:txBody").replace(/<a:bodyPr[^>]*>(.*?)<\/a:bodyPr>/, "<a:bodyPr/>")}<a:tcPr>${border}${fill}</a:tcPr></a:tc>`
              })
              .join("")
            return `<a:tr h="${emu(row.h || 20)}">${cells}</a:tr>`
          })
          .join("")
        shapes.push(
          `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${n}" name="${name}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>${xfrmXML(s, "p:xfrm")}<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${grid}</a:tblGrid>${rows}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`,
        )
      } else {
        // shapes, text boxes, and the pretend chart
        let text = s.text
        let fill = s.fill
        let line = s.line
        let geom = GEOMS.has(s.geom) ? s.geom : "rect"
        if (s.kind === "chart") {
          text = { anchor: "middle", paras: [{ align: "center", size: 20, runs: [{ text: "📊 A chart was here. It showed growth. Probably.", i: true, color: "666666" }] }] }
          fill = "FAFAFA"
          line = { color: "888888", width: 2, dash: "dashed" }
          geom = "rect"
        }
        const blip = fill && typeof fill === "object" && fill.image ? await rid(fill.image) : null
        const isText = !fill && !line
        shapes.push(
          `<p:sp><p:nvSpPr><p:cNvPr id="${n}" name="${isText ? "TextBox" : name} ${n}"/><p:cNvSpPr${isText ? ' txBox="1"' : ""}/><p:nvPr/></p:nvSpPr><p:spPr>${xfrmXML(s)}<a:prstGeom prst="${geom}"><a:avLst/></a:prstGeom>${fillXML(fill, blip)}${lineXML(line)}</p:spPr>${bodyXML(text)}</p:sp>`,
        )
      }
    }

    // background
    let bg = ""
    if (typeof slide.bg === "string" && hex(slide.bg)) bg = `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="${hex(slide.bg)}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>`
    else if (slide.bg?.image) {
      const r = await rid(slide.bg.image)
      if (r) bg = `<p:bg><p:bgPr><a:blipFill><a:blip r:embed="${r}"/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>`
    } else if (slide.bg?.gradient) bg = `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="${hex(slide.bg.color) ?? firstColor(slide.bg.gradient)}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>`

    // speaker notes
    if (slide.notes?.trim()) {
      slideRels.push([`rId${slideRels.length + 1}`, "notesSlide", `../notesSlides/notesSlide${i + 1}.xml`])
      const paras = slide.notes.split(/\r?\n/).map((line) => ({ size: 12, runs: line ? [{ text: line }] : [] }))
      zip.file(
        `ppt/notesSlides/notesSlide${i + 1}.xml`,
        `${XML}<p:notes ${NS}><p:cSld><p:spTree>${GRP}<p:sp><p:nvSpPr><p:cNvPr id="2" name="Notes Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="4400550"/><a:ext cx="5486400" cy="3600450"/></a:xfrm></p:spPr>${bodyXML({ paras })}</p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`,
      )
      zip.file(`ppt/notesSlides/_rels/notesSlide${i + 1}.xml.rels`, rels([["rId1", "notesMaster", "../notesMasters/notesMaster1.xml"], ["rId2", "slide", `../slides/slide${i + 1}.xml`]]))
    }

    zip.file(`ppt/slides/slide${i + 1}.xml`, `${XML}<p:sld ${NS}${slide.hidden ? ' show="0"' : ""}><p:cSld>${bg}<p:spTree>${GRP}${shapes.join("")}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`)
    zip.file(`ppt/slides/_rels/slide${i + 1}.xml.rels`, rels(slideRels))
  }

  const hasNotes = pres.slides.some((s) => s.notes?.trim())
  const W = emu(pres.width)
  const H = emu(pres.height)
  const presRels = [["rId1", "slideMaster", "slideMasters/slideMaster1.xml"]]
  pres.slides.forEach((_, i) => presRels.push([`rId${i + 2}`, "slide", `slides/slide${i + 1}.xml`]))
  const themeRid = `rId${slideCount + 2}`
  presRels.push([themeRid, "theme", "theme/theme1.xml"])
  const notesRid = `rId${slideCount + 3}`
  if (hasNotes) presRels.push([notesRid, "notesMaster", "notesMasters/notesMaster1.xml"])

  zip.file(
    "ppt/presentation.xml",
    `${XML}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>${hasNotes ? `<p:notesMasterIdLst><p:notesMasterId r:id="${notesRid}"/></p:notesMasterIdLst>` : ""}<p:sldIdLst>${pres.slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join("")}</p:sldIdLst><p:sldSz cx="${W}" cy="${H}"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:defaultTextStyle></p:presentation>`,
  )
  zip.file("ppt/_rels/presentation.xml.rels", rels(presRels))
  zip.file("ppt/slideMasters/slideMaster1.xml", MASTER)
  zip.file("ppt/slideMasters/_rels/slideMaster1.xml.rels", rels([["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"], ["rId2", "theme", "../theme/theme1.xml"]]))
  zip.file("ppt/slideLayouts/slideLayout1.xml", LAYOUT)
  zip.file("ppt/slideLayouts/_rels/slideLayout1.xml.rels", rels([["rId1", "slideMaster", "../slideMasters/slideMaster1.xml"]]))
  zip.file("ppt/theme/theme1.xml", THEME)
  if (hasNotes) {
    zip.file("ppt/notesMasters/notesMaster1.xml", NOTES_MASTER)
    zip.file("ppt/notesMasters/_rels/notesMaster1.xml.rels", rels([["rId1", "theme", "../theme/theme2.xml"]]))
    zip.file("ppt/theme/theme2.xml", THEME)
  }

  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z")
  zip.file(
    "docProps/core.xml",
    `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title)}</dc:title><dc:creator>PowerPointless 93</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`,
  )
  zip.file(
    "docProps/app.xml",
    `${XML}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>PowerPointless 93</Application><Slides>${slideCount}</Slides><Notes>${pres.slides.filter((s) => s.notes?.trim()).length}</Notes><HiddenSlides>${pres.slides.filter((s) => s.hidden).length}</HiddenSlides></Properties>`,
  )
  zip.file(
    "_rels/.rels",
    `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${REL}/extended-properties" Target="docProps/app.xml"/></Relationships>`,
  )

  const MIME = { png: "image/png", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", tiff: "image/tiff" }
  const ct = "application/vnd.openxmlformats-officedocument.presentationml"
  const overrides = [
    ["/ppt/presentation.xml", `${ct}.presentation.main+xml`],
    ["/ppt/slideMasters/slideMaster1.xml", `${ct}.slideMaster+xml`],
    ["/ppt/slideLayouts/slideLayout1.xml", `${ct}.slideLayout+xml`],
    ["/ppt/theme/theme1.xml", "application/vnd.openxmlformats-officedocument.theme+xml"],
    ["/docProps/core.xml", "application/vnd.openxmlformats-package.core-properties+xml"],
    ["/docProps/app.xml", "application/vnd.openxmlformats-officedocument.extended-properties+xml"],
    ...pres.slides.map((_, i) => [`/ppt/slides/slide${i + 1}.xml`, `${ct}.slide+xml`]),
  ]
  if (hasNotes) {
    overrides.push(["/ppt/notesMasters/notesMaster1.xml", `${ct}.notesMaster+xml`], ["/ppt/theme/theme2.xml", "application/vnd.openxmlformats-officedocument.theme+xml"])
    pres.slides.forEach((s, i) => s.notes?.trim() && overrides.push([`/ppt/notesSlides/notesSlide${i + 1}.xml`, `${ct}.notesSlide+xml`]))
  }
  zip.file(
    "[Content_Types].xml",
    `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[...exts].map((e) => `<Default Extension="${e}" ContentType="${MIME[e]}"/>`).join("")}${overrides.map(([p, t]) => `<Override PartName="${p}" ContentType="${t}"/>`).join("")}</Types>`,
  )

  return zip.generateAsync({ type: "blob", mimeType: `${ct}.presentation`, compression: "DEFLATE" })
}
