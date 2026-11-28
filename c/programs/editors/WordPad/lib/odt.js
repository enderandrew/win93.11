/*
  OpenDocument Text (.odt) for WordPad 93: a reader and a writer, built on
  the same JSZip as the .docx support.

  Reader keeps: paragraphs, headings, alignment, bullet/numbered lists,
  bold/italic/underline/strike, size, color, highlight, font, super/sub,
  links, line breaks, tabs, tables (as tab-separated rows) and pictures.
*/
import { loadJSZip } from "./docx.js"

const NS = {
  office: "urn:oasis:names:tc:opendocument:xmlns:office:1.0",
  style: "urn:oasis:names:tc:opendocument:xmlns:style:1.0",
  text: "urn:oasis:names:tc:opendocument:xmlns:text:1.0",
  table: "urn:oasis:names:tc:opendocument:xmlns:table:1.0",
  draw: "urn:oasis:names:tc:opendocument:xmlns:drawing:1.0",
  fo: "urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0",
  xlink: "http://www.w3.org/1999/xlink",
  svg: "urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0",
}
const attr = (el, ns, name) => el?.getAttributeNS(NS[ns], name) ?? null

const toPx = (len) => {
  const m = /^(-?[\d.]+)(in|cm|mm|pt|px|pc)$/.exec(len ?? "")
  if (!m) return null
  return Number(m[1]) * { in: 96, cm: 37.795, mm: 3.7795, pt: 4 / 3, px: 1, pc: 16 }[m[2]]
}

export function isODT(bytes) {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 100))
  return head.includes("mimetypeapplication/vnd.oasis.opendocument.text")
}

export async function parseODT(buffer) {
  const JSZip = await loadJSZip()
  const zip = await JSZip.loadAsync(buffer)
  const read = async (path) => {
    const f = zip.file(path)
    return f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null
  }
  const content = await read("content.xml")
  if (!content) throw new Error("This file has no content.xml (is it really an .odt?)")
  const stylesDoc = await read("styles.xml")

  /* styles from both files, by family and name */
  const styles = {}
  const listStyles = {}
  for (const doc of [stylesDoc, content]) {
    if (!doc) continue
    for (const st of doc.getElementsByTagNameNS(NS.style, "style")) {
      const name = attr(st, "style", "name")
      const tp = st.getElementsByTagNameNS(NS.style, "text-properties")[0]
      const pp = st.getElementsByTagNameNS(NS.style, "paragraph-properties")[0]
      const run = {}
      if (tp) {
        const weight = attr(tp, "fo", "font-weight")
        if (weight) run.b = weight === "bold" || Number(weight) >= 600
        const fstyle = attr(tp, "fo", "font-style")
        if (fstyle) run.i = fstyle === "italic" || fstyle === "oblique"
        const ul = attr(tp, "style", "text-underline-style")
        if (ul) run.u = ul !== "none"
        const strike = attr(tp, "style", "text-line-through-style")
        if (strike) run.s = strike !== "none"
        const size = attr(tp, "fo", "font-size")
        if (size && /pt$/.test(size)) run.size = parseFloat(size)
        const color = attr(tp, "fo", "color")
        if (color && /^#/.test(color)) run.color = color.slice(1).toUpperCase()
        const bg = attr(tp, "fo", "background-color")
        if (bg && /^#/.test(bg)) run.bg = bg.slice(1).toUpperCase()
        else if (bg === "transparent") run.bg = null
        const font = attr(tp, "style", "font-name") ?? attr(tp, "fo", "font-family")
        if (font) run.font = font.replace(/['"]/g, "")
        const pos = attr(tp, "style", "text-position")
        if (pos) run.vert = /^(super|\d)/.test(pos) && !/^-/.test(pos) && !/^0%?(\s|$)/.test(pos) ? "super" : /^(sub|-)/.test(pos) ? "sub" : null
      }
      const align = attr(pp, "fo", "text-align")
      styles[name] = {
        family: attr(st, "style", "family"),
        parent: attr(st, "style", "parent-style-name"),
        listStyle: attr(st, "style", "list-style-name"),
        heading: Number(attr(st, "style", "default-outline-level")) || 0,
        align: align === "center" ? "center" : align === "end" || align === "right" ? "right" : align === "justify" ? "justify" : align ? "left" : null,
        run,
      }
    }
    for (const ls of doc.getElementsByTagNameNS(NS.text, "list-style")) {
      const first = [...ls.children].find((c) => attr(c, "text", "level") === "1") ?? ls.firstElementChild
      listStyles[attr(ls, "style", "name")] = first?.localName === "list-level-style-number" ? "ol" : "ul"
    }
  }
  // font-name refers to a declared font face; map it to the family
  const faces = {}
  for (const doc of [stylesDoc, content]) {
    for (const ff of doc?.getElementsByTagNameNS(NS.style, "font-face") ?? []) {
      faces[attr(ff, "style", "name")] = (attr(ff, "svg", "font-family") ?? attr(ff, "style", "name")).replace(/['"]/g, "")
    }
  }
  const resolve = (name, depth = 0) => {
    const st = styles[name]
    if (!st || depth > 10) return { run: {}, align: null, heading: 0, listStyle: null }
    const parent = resolve(st.parent, depth + 1)
    return {
      run: { ...parent.run, ...st.run },
      align: st.align ?? parent.align,
      heading: st.heading || parent.heading,
      listStyle: st.listStyle ?? parent.listStyle,
    }
  }
  const defaults = resolve("Standard").run
  const cleanRun = (run) => {
    const out = { ...run }
    if (out.font) out.font = faces[out.font] ?? out.font
    // leave the editor's defaults alone
    if (out.font && out.font === (faces[defaults.font] ?? defaults.font)) out.font = null
    if (out.size && out.size === defaults.size && out.size <= 12) out.size = null
    return out
  }

  const images = {}
  async function imageSrc(href) {
    if (!href || /^https?:/.test(href)) return null
    if (images[href]) return images[href]
    const f = zip.file(href.replace(/^\.\//, ""))
    if (!f) return null
    const ext = href.split(".").pop().toLowerCase()
    const mime = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", svg: "image/svg+xml", bmp: "image/bmp", webp: "image/webp" }[ext]
    if (!mime) return null
    return (images[href] = `data:${mime};base64,${await f.async("base64")}`)
  }

  const paragraphs = []
  function push(runs, text, fmt, href) {
    if (!text) return
    const run = { text, b: !!fmt.b, i: !!fmt.i, u: !!fmt.u, s: !!fmt.s, size: fmt.size ?? null, color: fmt.color ?? null, bg: fmt.bg ?? null, font: fmt.font ?? null, vert: fmt.vert ?? null, href }
    const last = runs[runs.length - 1]
    if (last && !last.br && !last.img && ["b", "i", "u", "s", "size", "color", "bg", "font", "vert", "href"].every((k) => last[k] === run[k])) last.text += text
    else runs.push(run)
  }

  async function readInline(el, fmt, runs, href = null) {
    for (const node of el.childNodes) {
      if (node.nodeType === 3) {
        push(runs, node.nodeValue.replace(/\s+/g, " "), fmt, href)
        continue
      }
      if (node.nodeType !== 1) continue
      const name = node.localName
      if (node.namespaceURI === NS.text) {
        if (name === "span") await readInline(node, { ...fmt, ...cleanRun(resolve(attr(node, "text", "style-name")).run) }, runs, href)
        else if (name === "a") await readInline(node, fmt, runs, attr(node, "xlink", "href"))
        else if (name === "s") push(runs, " ".repeat(Number(attr(node, "text", "c") || 1)), fmt, href)
        else if (name === "tab") push(runs, "\t", fmt, href)
        else if (name === "line-break") runs.push({ br: true })
        else if (["note", "bookmark", "bookmark-start", "bookmark-end", "soft-page-break", "sequence-decls", "tracked-changes"].includes(name)) continue
        else if (name === "deletion") continue
        else await readInline(node, fmt, runs, href) // fields, meta, etc.: keep their text
      } else if (node.namespaceURI === NS.draw && name === "frame") {
        const img = node.getElementsByTagNameNS(NS.draw, "image")[0]
        const src = await imageSrc(attr(img, "xlink", "href"))
        if (src) runs.push({ img: { src, width: toPx(attr(node, "svg", "width")) ?? 200, height: toPx(attr(node, "svg", "height")) ?? 150 } })
      }
    }
  }

  async function readBlock(el, list = null) {
    const name = el.localName
    if (name === "p" || name === "h") {
      const st = resolve(attr(el, "text", "style-name"))
      const runs = []
      await readInline(el, cleanRun(st.run), runs)
      const heading = name === "h" ? Number(attr(el, "text", "outline-level")) || st.heading || 1 : 0
      paragraphs.push({ align: st.align ?? "left", list, heading, runs })
    } else if (name === "list") {
      const kind = listStyles[attr(el, "text", "style-name")] ?? (list?.kind || "ul")
      for (const item of el.children) {
        if (item.localName !== "list-item" && item.localName !== "list-header") continue
        for (const child of item.children) await readBlock(child, child.localName === "list" ? list : { kind })
      }
    } else if (name === "table") {
      for (const row of el.getElementsByTagNameNS(NS.table, "table-row")) {
        const runs = []
        let first = true
        for (const cell of row.children) {
          if (cell.localName !== "table-cell") continue
          if (!first) push(runs, "\t", {}, null)
          first = false
          let firstPara = true
          for (const p of cell.getElementsByTagNameNS(NS.text, "p")) {
            if (!firstPara) push(runs, " ", {}, null)
            firstPara = false
            await readInline(p, cleanRun(resolve(attr(p, "text", "style-name")).run), runs)
          }
        }
        paragraphs.push({ align: "left", list: null, heading: 0, runs })
      }
    } else if (["section", "index-body", "table-of-content", "alphabetical-index"].includes(name)) {
      for (const child of el.children) await readBlock(child, list)
    }
  }

  const textBody = content.getElementsByTagNameNS(NS.office, "text")[0]
  if (!textBody) throw new Error("This OpenDocument file has no text in it (is it a spreadsheet? Try Excellent 93).")
  for (const child of textBody.children) await readBlock(child)
  return paragraphs
}

/* ---------------- writer ---------------- */

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** blocks from extractBlocks() → .odt as a Blob */
export async function blocksToODT(blocks, { defaultFont = "Times New Roman", defaultSize = 12, title = "Document" } = {}) {
  const JSZip = await loadJSZip()
  const textStyles = new Map()
  const paraStyles = new Map()
  const fonts = new Set([defaultFont])
  const media = []

  const textStyle = (r) => {
    let props = ""
    if (r.b) props += ' fo:font-weight="bold"'
    if (r.i) props += ' fo:font-style="italic"'
    if (r.u) props += ' style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"'
    if (r.s) props += ' style:text-line-through-style="solid"'
    if (r.size && r.size !== defaultSize) props += ` fo:font-size="${r.size}pt"`
    if (r.color) props += ` fo:color="#${r.color}"`
    if (r.bg) props += ` fo:background-color="#${r.bg}"`
    if (r.font && r.font !== defaultFont) {
      fonts.add(r.font)
      props += ` style:font-name="${esc(r.font)}"`
    }
    if (r.vert) props += ` style:text-position="${r.vert === "super" ? "super" : "sub"} 58%"`
    if (!props) return null
    if (!textStyles.has(props)) textStyles.set(props, `T${textStyles.size + 1}`)
    return textStyles.get(props)
  }
  const paraStyle = (align, heading) => {
    const base = heading ? `Heading_20_${Math.min(heading, 3)}` : "Standard"
    if (!align || align === "left") return base
    const props = `${base}|${align}`
    if (!paraStyles.has(props)) paraStyles.set(props, { name: `P${paraStyles.size + 1}`, base, align })
    return paraStyles.get(props).name
  }

  const inline = (runs) =>
    runs
      .map((r) => {
        if (r.br) return "<text:line-break/>"
        if (r.img) {
          const m = /^data:image\/(png|jpe?g|gif);base64,(.*)$/i.exec(r.img.src)
          if (!m) return ""
          const name = `Pictures/image${media.length + 1}.${m[1].toLowerCase() === "jpeg" ? "jpg" : m[1].toLowerCase()}`
          media.push({ name, data: m[2], type: `image/${m[1].toLowerCase() === "jpg" ? "jpeg" : m[1].toLowerCase()}` })
          return `<draw:frame draw:name="Image${media.length}" text:anchor-type="as-char" svg:width="${(r.img.width / 96).toFixed(3)}in" svg:height="${(r.img.height / 96).toFixed(3)}in"><draw:image xlink:href="${name}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/></draw:frame>`
        }
        let text = esc(r.text)
          .replace(/\t/g, "<text:tab/>")
          .replace(/ {2,}/g, (sp) => ` <text:s text:c="${sp.length - 1}"/>`)
        const st = textStyle(r)
        if (st) text = `<text:span text:style-name="${st}">${text}</text:span>`
        if (r.href) text = `<text:a xlink:type="simple" xlink:href="${esc(r.href)}">${text}</text:a>`
        return text
      })
      .join("")

  let body = ""
  let openList = null
  for (const block of blocks) {
    const kind = block.type === "p" ? block.list?.kind ?? null : null
    const group = block.list?.group
    if (openList && (openList.kind !== kind || openList.group !== group)) {
      body += "</text:list>"
      openList = null
    }
    if (block.type === "hr") {
      body += `<text:p text:style-name="HR"/>`
      continue
    }
    if (kind && !openList) {
      body += `<text:list text:style-name="${kind === "ol" ? "LNumber" : "LBullet"}">`
      openList = { kind, group }
    }
    const content = inline(block.runs)
    if (kind) body += `<text:list-item><text:p text:style-name="${paraStyle(block.align, 0)}">${content}</text:p></text:list-item>`
    else if (block.heading) body += `<text:h text:style-name="${paraStyle(block.align, block.heading)}" text:outline-level="${Math.min(block.heading, 3)}">${content}</text:h>`
    else body += `<text:p text:style-name="${paraStyle(block.align, 0)}">${content}</text:p>`
  }
  if (openList) body += "</text:list>"

  const ns = Object.entries({ ...NS, fo: NS.fo }).map(([k, v]) => `xmlns:${k}="${v}"`).join(" ")
  const fontDecls = `<office:font-face-decls>${[...fonts].map((f) => `<style:font-face style:name="${esc(f)}" svg:font-family="'${esc(f)}'"/>`).join("")}</office:font-face-decls>`
  const automatic =
    [...paraStyles.values()].map((p) => `<style:style style:name="${p.name}" style:family="paragraph" style:parent-style-name="${p.base}"><style:paragraph-properties fo:text-align="${p.align === "right" ? "end" : p.align}"/></style:style>`).join("") +
    [...textStyles].map(([props, name]) => `<style:style style:name="${name}" style:family="text"><style:text-properties${props}/></style:style>`).join("") +
    `<style:style style:name="HR" style:family="paragraph" style:parent-style-name="Standard"><style:paragraph-properties fo:border-bottom="0.5pt solid #000000" fo:padding="0in"/></style:style>` +
    `<text:list-style style:name="LBullet"><text:list-level-style-bullet text:level="1" text:bullet-char="•"><style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="0.5in" fo:text-indent="-0.25in" fo:margin-left="0.5in"/></style:list-level-properties></text:list-level-style-bullet></text:list-style>` +
    `<text:list-style style:name="LNumber"><text:list-level-style-number text:level="1" style:num-suffix="." style:num-format="1"><style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="0.5in" fo:text-indent="-0.25in" fo:margin-left="0.5in"/></style:list-level-properties></text:list-level-style-number></text:list-style>`

  const contentXML = `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-content ${ns} office:version="1.3">${fontDecls}<office:automatic-styles>${automatic}</office:automatic-styles><office:body><office:text>${body}</office:text></office:body></office:document-content>`

  const stylesXML =
    `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-styles ${ns} office:version="1.3">${fontDecls}<office:styles>` +
    `<style:default-style style:family="paragraph"><style:text-properties style:font-name="${esc(defaultFont)}" fo:font-size="${defaultSize}pt"/></style:default-style>` +
    `<style:style style:name="Standard" style:family="paragraph" style:class="text"/>` +
    [1, 2, 3].map((n) => `<style:style style:name="Heading_20_${n}" style:display-name="Heading ${n}" style:family="paragraph" style:parent-style-name="Standard" style:next-style-name="Standard" style:default-outline-level="${n}" style:class="text"><style:paragraph-properties fo:margin-top="0.08in" fo:margin-bottom="0.04in" fo:keep-with-next="always"/><style:text-properties fo:font-size="${[20, 16, 13][n - 1]}pt" fo:font-weight="bold"/></style:style>`).join("") +
    `</office:styles><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="8.5in" fo:page-height="11in" fo:margin-top="1in" fo:margin-bottom="1in" fo:margin-left="1.25in" fo:margin-right="1.25in"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles></office:document-styles>`

  const meta = `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-meta xmlns:office="${NS.office}" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.3"><office:meta><meta:generator>WordPad 93</meta:generator><dc:title>${esc(title)}</dc:title></office:meta></office:document-meta>`

  const manifest =
    `<?xml version="1.0" encoding="UTF-8"?>\n<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">` +
    `<manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="application/vnd.oasis.opendocument.text"/>` +
    ["content.xml", "styles.xml", "meta.xml"].map((p) => `<manifest:file-entry manifest:full-path="${p}" manifest:media-type="text/xml"/>`).join("") +
    media.map((m) => `<manifest:file-entry manifest:full-path="${m.name}" manifest:media-type="${m.type}"/>`).join("") +
    `</manifest:manifest>`

  const zip = new JSZip()
  // the mimetype must be first and uncompressed
  zip.file("mimetype", "application/vnd.oasis.opendocument.text", { compression: "STORE" })
  zip.file("content.xml", contentXML)
  zip.file("styles.xml", stylesXML)
  zip.file("meta.xml", meta)
  zip.file("META-INF/manifest.xml", manifest)
  for (const m of media) zip.file(m.name, m.data, { base64: true })
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.oasis.opendocument.text", compression: "DEFLATE" })
}
