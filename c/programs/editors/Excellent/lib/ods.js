/*
  OpenDocument spreadsheet (.ods) reader. ODS files store the formatted text of
  every cell, so we show that and keep the raw value for the formula bar.
*/
import { loadJSZip } from "./xlsx.js"
import { newSheet, setCell } from "./model.js"

const TABLE = "urn:oasis:names:tc:opendocument:xmlns:table:1.0"
const OFFICE = "urn:oasis:names:tc:opendocument:xmlns:office:1.0"
const STYLE = "urn:oasis:names:tc:opendocument:xmlns:style:1.0"
const FO = "urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"

export async function parseODS(buffer) {
  const JSZip = await loadJSZip()
  const zip = await JSZip.loadAsync(buffer)
  const file = zip.file("content.xml")
  if (!file) throw new Error("This zip file has no content.xml (is it really an .ods?)")
  const doc = new DOMParser().parseFromString(await file.async("string"), "application/xml")
  const t = (el, name) => el.getAttributeNS(TABLE, name)
  const o = (el, name) => el.getAttributeNS(OFFICE, name)

  // automatic styles: column widths, row heights, cell look
  const colStyles = {}
  const rowStyles = {}
  const cellStyles = {}
  for (const st of doc.getElementsByTagNameNS(STYLE, "style")) {
    const name = st.getAttributeNS(STYLE, "name")
    const family = st.getAttributeNS(STYLE, "family")
    const toPx = (len) => {
      const m = /^([\d.]+)(in|cm|mm|pt|px)$/.exec(len ?? "")
      if (!m) return null
      return Math.round(Number(m[1]) * { in: 96, cm: 37.795, mm: 3.7795, pt: 4 / 3, px: 1 }[m[2]])
    }
    if (family === "table-column") {
      const p = st.getElementsByTagNameNS(STYLE, "table-column-properties")[0]
      colStyles[name] = toPx(p?.getAttributeNS(STYLE, "column-width"))
    } else if (family === "table-row") {
      const p = st.getElementsByTagNameNS(STYLE, "table-row-properties")[0]
      rowStyles[name] = p?.getAttributeNS(STYLE, "use-optimal-row-height") === "true" ? null : toPx(p?.getAttributeNS(STYLE, "row-height"))
    } else if (family === "table-cell") {
      const style = {}
      const text = st.getElementsByTagNameNS(STYLE, "text-properties")[0]
      const cell = st.getElementsByTagNameNS(STYLE, "table-cell-properties")[0]
      const para = st.getElementsByTagNameNS(STYLE, "paragraph-properties")[0]
      if (text?.getAttributeNS(FO, "font-weight") === "bold") style.b = true
      if (text?.getAttributeNS(FO, "font-style") === "italic") style.i = true
      if ((text?.getAttributeNS(STYLE, "text-underline-style") ?? "none") !== "none") style.u = true
      const color = text?.getAttributeNS(FO, "color")
      if (color && color !== "#000000") style.color = color.slice(1).toUpperCase()
      const bg = cell?.getAttributeNS(FO, "background-color")
      if (bg && bg !== "transparent") style.bg = bg.slice(1).toUpperCase()
      const size = text?.getAttributeNS(FO, "font-size")
      if (size && /pt$/.test(size) && parseFloat(size) !== 10) style.size = parseFloat(size)
      const align = para?.getAttributeNS(FO, "text-align")
      if (align) style.align = align === "center" ? "center" : align === "end" || align === "right" ? "right" : "left"
      if (cell?.getAttributeNS(FO, "wrap-option") === "wrap") style.wrap = true
      cellStyles[name] = Object.keys(style).length ? style : null
    }
  }

  const sheets = []
  for (const table of doc.getElementsByTagNameNS(TABLE, "table")) {
    if (table.parentElement?.localName !== "spreadsheet") continue
    const sheet = newSheet(t(table, "name") || `Sheet${sheets.length + 1}`)
    let c = 0
    for (const col of table.getElementsByTagNameNS(TABLE, "table-column")) {
      const n = Math.min(Number(t(col, "number-columns-repeated") || 1), 1024)
      const w = colStyles[t(col, "style-name")]
      for (let k = 0; k < n; k++, c++) {
        if (w) sheet.colWidths.set(c, w)
        if (t(col, "visibility") === "collapse") sheet.hiddenCols.add(c)
      }
    }
    let r = 0
    for (const row of table.getElementsByTagNameNS(TABLE, "table-row")) {
      const repeatRows = Number(t(row, "number-rows-repeated") || 1)
      const cells = [...row.children].filter((x) => x.localName === "table-cell" || x.localName === "covered-table-cell")
      const hasContent = cells.some((x) => x.localName === "table-cell" && (o(x, "value-type") || x.textContent))
      const reps = hasContent ? Math.min(repeatRows, 1000) : 1
      for (let rep = 0; rep < reps; rep++) {
        const ht = rowStyles[t(row, "style-name")]
        if (ht && hasContent) sheet.rowHeights.set(r, ht)
        if (t(row, "visibility") === "collapse") sheet.hiddenRows.add(r)
        let col = 0
        for (const cellEl of cells) {
          const repeatCols = Number(t(cellEl, "number-columns-repeated") || 1)
          const type = o(cellEl, "value-type")
          const text = [...cellEl.getElementsByTagNameNS("urn:oasis:names:tc:opendocument:xmlns:text:1.0", "p")].map((p) => p.textContent).join("\n")
          const style = cellStyles[t(cellEl, "style-name")] ?? null
          if (cellEl.localName === "table-cell" && (type || text || style?.bg)) {
            for (let k = 0; k < Math.min(repeatCols, 256); k++) {
              const cell = {}
              if (type === "float" || type === "percentage" || type === "currency") Object.assign(cell, { t: "n", v: Number(o(cellEl, "value")), text })
              else if (type === "date") {
                const d = new Date(o(cellEl, "date-value") + (o(cellEl, "date-value").length <= 10 ? "T00:00:00Z" : "Z"))
                Object.assign(cell, { t: "n", v: (d - Date.UTC(1899, 11, 30)) / 864e5, text })
              } else if (type === "time") Object.assign(cell, { t: "s", v: text, text })
              else if (type === "boolean") Object.assign(cell, { t: "b", v: o(cellEl, "boolean-value") === "true" })
              else if (text) Object.assign(cell, { t: text.startsWith("#") && text.endsWith("!") ? "e" : "s", v: text })
              else Object.assign(cell, { t: "z", v: null })
              const formula = t(cellEl, "formula")
              if (formula) cell.f = formula.replace(/^of:=/, "").replace(/\[\.([A-Z]+\d+)(?::\.([A-Z]+\d+))?\]/g, (m, a, b) => (b ? `${a}:${b}` : a))
              if (style) cell.style = style
              setCell(sheet, r, col + k, cell)
            }
            const rs = Number(t(cellEl, "number-rows-spanned") || 1)
            const cs = Number(t(cellEl, "number-columns-spanned") || 1)
            if (rs > 1 || cs > 1) sheet.merges.push({ r1: r, c1: col, r2: r + rs - 1, c2: col + cs - 1 })
          }
          col += repeatCols
        }
        r++
      }
      if (!hasContent) r += repeatRows - 1
    }
    sheets.push(sheet)
  }
  return { sheets, date1904: false }
}

/* ---------------- writer ---------------- */

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

// Excel format code → an OpenDocument number/date/percentage/currency style body
function dataStyle(fmt, name) {
  const first = fmt.split(";")[0]
  const body = first.replace(/\[(red|black|blue|green|color\s*\d+)\]/gi, "").replace(/_.|\*./g, "")
  if (/[ymdhs]/i.test(body.replace(/"[^"]*"/g, "").replace(/\[\$[^\]]*\]/g, ""))) {
    // a date/time: walk the tokens
    let out = ""
    const re = /"([^"]*)"|\\(.)|(yyyy|yy|mmmmm|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s|AM\/PM|am\/pm|A\/P)|(.)/g
    const toks = [...body.matchAll(re)]
    let lastHour = false
    toks.forEach((m, i) => {
      const [, quoted, escaped, code, other] = m
      if (quoted !== undefined || escaped !== undefined || other !== undefined) {
        out += `<number:text>${esc(quoted ?? escaped ?? other)}</number:text>`
        return
      }
      const lower = code.toLowerCase()
      const long = ' number:style="long"'
      if (lower === "yyyy") out += `<number:year${long}/>`
      else if (lower === "yy") out += "<number:year/>"
      else if (lower === "mmmm" || lower === "mmmmm") out += `<number:month number:textual="true"${long}/>`
      else if (lower === "mmm") out += '<number:month number:textual="true"/>'
      else if (lower === "mm" || lower === "m") {
        const next = toks.slice(i + 1).find((t) => t[3])?.[3]?.toLowerCase() ?? ""
        if (lastHour || next.startsWith("s")) out += lower === "mm" ? `<number:minutes${long}/>` : "<number:minutes/>"
        else out += lower === "mm" ? `<number:month${long}/>` : "<number:month/>"
      } else if (lower === "dddd") out += `<number:day-of-week${long}/>`
      else if (lower === "ddd") out += "<number:day-of-week/>"
      else if (lower === "dd") out += `<number:day${long}/>`
      else if (lower === "d") out += "<number:day/>"
      else if (lower === "hh") out += `<number:hours${long}/>`
      else if (lower === "h") out += "<number:hours/>"
      else if (lower === "ss") out += `<number:seconds${long}/>`
      else if (lower === "s") out += "<number:seconds/>"
      else out += "<number:am-pm/>"
      lastHour = lower === "h" || lower === "hh"
    })
    const timeOnly = !/[yd]/i.test(body.replace(/"[^"]*"/g, "")) && !/m{3,}/i.test(body)
    const tag = timeOnly ? "number:time-style" : "number:date-style"
    return { type: timeOnly ? "time" : "date", xml: `<${tag} style:name="${name}">${out}</${tag}>` }
  }
  const dot = body.indexOf(".")
  const decimals = dot >= 0 ? (body.slice(dot + 1).match(/^[0#?]*/)[0].match(/0/g) || []).length : 0
  const grouping = /[0#],[0#]/.test(body) ? ' number:grouping="true"' : ""
  const minInt = Math.max(1, ((dot >= 0 ? body.slice(0, dot) : body).match(/0/g) || []).length)
  const number = `<number:number number:decimal-places="${decimals}" number:min-decimal-places="${decimals}" number:min-integer-digits="${minInt}"${grouping}/>`
  const literal = (t) => t.replace(/"([^"]*)"/g, "$1").replace(/\\(.)/g, "$1").replace(/\[\$([^\]-]*)[^\]]*\]/g, "$1")
  const firstPh = body.search(/[0#?]/)
  if (firstPh < 0) return { type: "float", xml: `<number:number-style style:name="${name}"><number:text>${esc(literal(body))}</number:text></number:number-style>` }
  const lastPh = body.search(/[0#?][^0#?]*$/)
  const prefix = literal(body.slice(0, firstPh))
  const suffix = literal(body.slice(lastPh + 1).replace(/^[0#?.,]*/, "")).replace(/%/g, "")
  const currency = /[$€£¥]/.test(prefix + suffix)
  const lit = (t) =>
    t
      .split(/([$€£¥])/)
      .filter(Boolean)
      .map((part) => (currency && /^[$€£¥]$/.test(part) ? `<number:currency-symbol>${part}</number:currency-symbol>` : `<number:text>${esc(part)}</number:text>`))
      .join("")
  if (/E[+-]/i.test(body)) {
    return { type: "float", xml: `<number:number-style style:name="${name}"><number:scientific-number number:decimal-places="${decimals}" number:min-integer-digits="1" number:min-exponent-digits="2"/></number:number-style>` }
  }
  const percent = body.includes("%")
  const tag = currency ? "number:currency-style" : percent ? "number:percentage-style" : "number:number-style"
  return {
    type: currency ? "currency" : percent ? "percentage" : "float",
    xml: `<${tag} style:name="${name}">${lit(prefix)}${number}${lit(suffix)}${percent ? "<number:text>%</number:text>" : ""}</${tag}>`,
  }
}

// a format with a negative section: the main style shows negatives, a map points positives elsewhere
function fullDataStyle(fmt, name) {
  const sections = fmt.split(";")
  const pos = dataStyle(sections[0], sections.length > 1 ? `${name}P` : name)
  if (sections.length < 2 || pos.type === "date" || pos.type === "time") return { ...dataStyle(sections[0], name) }
  const negBody = sections[1]
  const red = /\[red\]/i.test(negBody)
  const neg = dataStyle(negBody, name)
  const tag = neg.xml.match(/^<([\w:-]+)/)[1]
  const open = `<${tag} style:name="${name}">`
  let xml = neg.xml.replace(open, open + (red ? '<style:text-properties fo:color="#ff0000"/>' : ""))
  xml = xml.replace(new RegExp(`</${tag}>$`), `<style:map style:condition="value()&gt;=0" style:apply-style-name="${name}P"/></${tag}>`)
  return { type: pos.type, xml: pos.xml + xml }
}

/** workbook → .ods Blob. display(cell) gives the text shown for a cell. */
export async function writeODS(workbook, display) {
  const JSZip = await loadJSZip()
  const NSDECL =
    'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" ' +
    'xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" ' +
    'xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:number="urn:oasis:names:tc:opendocument:xmlns:datastyle:1.0" ' +
    'xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:of="urn:oasis:names:tc:opendocument:xmlns:of:1.2"'

  const dataStyles = new Map() // fmt → {name, type, xml}
  const cellStyles = new Map() // signature → name
  const colStyles = new Map()
  const rowStyles = new Map()
  let autoXML = ""

  function dataStyleFor(fmt) {
    if (!fmt || /^general$/i.test(fmt) || fmt === "@") return null
    if (!dataStyles.has(fmt)) {
      const name = `N${dataStyles.size + 1}`
      try {
        const ds = fullDataStyle(fmt, name)
        dataStyles.set(fmt, { name, ...ds })
      } catch {
        dataStyles.set(fmt, null)
      }
    }
    return dataStyles.get(fmt)
  }

  function cellStyleFor(cell) {
    const st = cell.style ?? {}
    const ds = dataStyleFor(cell.fmt)
    const sig = JSON.stringify([st, ds?.name ?? null])
    if (sig === "[{},null]") return null
    if (cellStyles.has(sig)) return cellStyles.get(sig)
    const name = `ce${cellStyles.size + 1}`
    cellStyles.set(sig, name)
    let cellProps = ""
    if (st.bg) cellProps += ` fo:background-color="#${st.bg}"`
    if (st.wrap) cellProps += ' fo:wrap-option="wrap"'
    if (st.valign) cellProps += ` style:vertical-align="${st.valign === "middle" ? "middle" : st.valign}"`
    let textProps = ""
    if (st.b) textProps += ' fo:font-weight="bold"'
    if (st.i) textProps += ' fo:font-style="italic"'
    if (st.u) textProps += ' style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"'
    if (st.s) textProps += ' style:text-line-through-style="solid"'
    if (st.color) textProps += ` fo:color="#${st.color}"`
    if (st.size) textProps += ` fo:font-size="${st.size}pt"`
    if (st.font) textProps += ` style:font-name="${esc(st.font)}" fo:font-family="'${esc(st.font)}'"`
    const para = st.align ? `<style:paragraph-properties fo:text-align="${st.align === "left" ? "start" : st.align === "right" ? "end" : "center"}"/>` : ""
    autoXML +=
      `<style:style style:name="${name}" style:family="table-cell" style:parent-style-name="Default"${ds ? ` style:data-style-name="${ds.name}"` : ""}>` +
      `${cellProps || st.align ? `<style:table-cell-properties${cellProps}${st.align ? ' style:text-align-source="fix"' : ""}/>` : ""}${para}${textProps ? `<style:text-properties${textProps}/>` : ""}</style:style>`
    return name
  }
  const sizeStyle = (map, family, prefix, px, prop) => {
    const inches = `${(px / 96).toFixed(4)}in`
    if (!map.has(inches)) {
      const name = `${prefix}${map.size + 1}`
      map.set(inches, name)
      autoXML += `<style:style style:name="${name}" style:family="${family}"><style:${family}-properties ${prop}="${inches}"${family === "table-row" ? ' style:use-optimal-row-height="false"' : ""}/></style:style>`
    }
    return map.get(inches)
  }

  const iso = (serial) => {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 864e5))
    return d.toISOString().replace(/\.\d+Z$/, "").replace(/T00:00:00$/, "")
  }
  const duration = (serial) => {
    const total = Math.round(serial * 86400)
    return `PT${Math.floor(total / 3600)}H${Math.floor((total % 3600) / 60)}M${total % 60}S`
  }

  const tables = workbook.sheets.map((sheet) => {
    const maxCol = sheet.maxCol
    const merged = new Map()
    const covered = new Set()
    for (const m of sheet.merges) {
      merged.set(m.r1 * 16384 + m.c1, m)
      for (let r = m.r1; r <= m.r2; r++) for (let c = m.c1; c <= m.c2; c++) if (r !== m.r1 || c !== m.c1) covered.add(r * 16384 + c)
    }
    let cols = ""
    for (let c = 0; c <= Math.max(0, maxCol); c++) {
      const w = sheet.colWidths.get(c) ?? sheet.defaultColWidth
      cols += `<table:table-column table:style-name="${sizeStyle(colStyles, "table-column", "co", w, "style:column-width")}"${sheet.hiddenCols.has(c) ? ' table:visibility="collapse"' : ""} table:default-cell-style-name="Default"/>`
    }
    let rows = ""
    for (let r = 0; r <= sheet.maxRow; r++) {
      const h = sheet.rowHeights.get(r)
      let row = `<table:table-row${h ? ` table:style-name="${sizeStyle(rowStyles, "table-row", "ro", h, "style:row-height")}"` : ""}${sheet.hiddenRows.has(r) ? ' table:visibility="collapse"' : ""}>`
      let blanks = 0
      const flush = () => {
        if (blanks) row += `<table:table-cell${blanks > 1 ? ` table:number-columns-repeated="${blanks}"` : ""}/>`
        blanks = 0
      }
      for (let c = 0; c <= maxCol; c++) {
        const k = r * 16384 + c
        if (covered.has(k)) {
          flush()
          row += "<table:covered-table-cell/>"
          continue
        }
        const cell = sheet.cells.get(k)
        if (!cell) {
          blanks++
          continue
        }
        flush()
        const styleName = cellStyleFor(cell)
        const m = merged.get(k)
        let attrs = styleName ? ` table:style-name="${styleName}"` : ""
        if (m) attrs += ` table:number-columns-spanned="${m.c2 - m.c1 + 1}" table:number-rows-spanned="${m.r2 - m.r1 + 1}"`
        if (cell.f) attrs += ` table:formula="of:=${esc(cell.f.replace(/^=/, ""))}"`
        const ds = dataStyleFor(cell.fmt)
        const text = cell.t === "z" ? "" : display(cell)
        if (cell.t === "n" && Number.isFinite(cell.v)) {
          if (ds?.type === "date") attrs += ` office:value-type="date" office:date-value="${iso(cell.v)}"`
          else if (ds?.type === "time") attrs += ` office:value-type="time" office:time-value="${duration(cell.v)}"`
          else if (ds?.type === "percentage") attrs += ` office:value-type="percentage" office:value="${cell.v}"`
          else if (ds?.type === "currency") attrs += ` office:value-type="currency" office:currency="USD" office:value="${cell.v}"`
          else attrs += ` office:value-type="float" office:value="${cell.v}"`
        } else if (cell.t === "b") attrs += ` office:value-type="boolean" office:boolean-value="${cell.v ? "true" : "false"}"`
        else if (cell.t !== "z") attrs += ' office:value-type="string"'
        row += `<table:table-cell${attrs}>${text ? `<text:p>${esc(text)}</text:p>` : ""}</table:table-cell>`
      }
      flush()
      rows += row + "</table:table-row>"
    }
    if (!rows) rows = "<table:table-row><table:table-cell/></table:table-row>"
    return `<table:table table:name="${esc(sheet.name)}">${cols}${rows}</table:table>`
  })

  const content =
    `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-content ${NSDECL} office:version="1.3"><office:automatic-styles>` +
    [...dataStyles.values()].filter(Boolean).map((d) => d.xml).join("") +
    autoXML +
    `</office:automatic-styles><office:body><office:spreadsheet>${tables.join("")}</office:spreadsheet></office:body></office:document-content>`
  const styles = `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-styles ${NSDECL} office:version="1.3"><office:styles><style:style style:name="Default" style:family="table-cell"><style:text-properties style:font-name="Arial" fo:font-family="Arial" fo:font-size="10pt"/></style:style></office:styles></office:document-styles>`
  const manifest =
    `<?xml version="1.0" encoding="UTF-8"?>\n<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">` +
    `<manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="application/vnd.oasis.opendocument.spreadsheet"/>` +
    `<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/></manifest:manifest>`
  const meta = `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" office:version="1.3"><office:meta><meta:generator>Excellent 93</meta:generator></office:meta></office:document-meta>`

  const zip = new JSZip()
  zip.file("mimetype", "application/vnd.oasis.opendocument.spreadsheet", { compression: "STORE" })
  zip.file("content.xml", content)
  zip.file("styles.xml", styles)
  zip.file("meta.xml", meta)
  zip.file("META-INF/manifest.xml", manifest)
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.oasis.opendocument.spreadsheet", compression: "DEFLATE" })
}
