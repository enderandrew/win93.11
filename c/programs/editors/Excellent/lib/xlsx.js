/*
  Excel 2007+ (.xlsx) reader and a minimal writer, built on JSZip.
  Reads values, cached formula results (and the formula text), number formats,
  bold/italic/underline/strike, font size and color, fill color, alignment,
  wrap, column widths, row heights, hidden rows/columns and merged cells.
*/
import { newSheet, setCell, parseAddr, parseRange, charsToPx, pxToChars, colName, rowOf, colOf } from "./model.js"
import { BUILTIN } from "./numfmt.js"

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

const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

const kids = (el, name) => (el ? [...el.children].filter((c) => c.localName === name) : [])
const kid = (el, name) => kids(el, name)[0] ?? null
const all = (doc, name) => (doc ? [...doc.getElementsByTagNameNS("*", name)] : [])

// Office's default theme, used when the file doesn't include one
const DEFAULT_THEME = ["FFFFFF", "000000", "E7E6E6", "44546A", "4472C4", "ED7D31", "A5A5A5", "FFC000", "5B9BD5", "70AD47", "0563C1", "954F72"]

// The 64 legacy indexed colors
export const INDEXED = [
  "000000", "FFFFFF", "FF0000", "00FF00", "0000FF", "FFFF00", "FF00FF", "00FFFF", "000000", "FFFFFF", "FF0000", "00FF00",
  "0000FF", "FFFF00", "FF00FF", "00FFFF", "800000", "008000", "000080", "808000", "800080", "008080", "C0C0C0", "808080",
  "9999FF", "993366", "FFFFCC", "CCFFFF", "660066", "FF8080", "0066CC", "CCCCFF", "000080", "FF00FF", "FFFF00", "00FFFF",
  "800080", "800000", "008080", "0000FF", "00CCFF", "CCFFFF", "CCFFCC", "FFFF99", "99CCFF", "FF99CC", "CC99FF", "FFCC99",
  "3366FF", "33CCCC", "99CC00", "FFCC00", "FF9900", "FF6600", "666699", "969696", "003366", "339966", "003300", "333300",
  "993300", "993366", "333399", "333333",
]

function applyTint(hex, tint) {
  if (!tint) return hex
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const out = rgb.map((v) => Math.round(tint < 0 ? v * (1 + tint) : v + (255 - v) * tint))
  return out.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("").toUpperCase()
}

function readColor(el, theme) {
  if (!el) return null
  const rgb = el.getAttribute("rgb")
  const tint = Number(el.getAttribute("tint") || 0)
  if (rgb) return applyTint(rgb.slice(-6).toUpperCase(), tint)
  if (el.hasAttribute("theme")) {
    const hex = theme[Number(el.getAttribute("theme"))]
    return hex ? applyTint(hex, tint) : null
  }
  if (el.hasAttribute("indexed")) {
    const i = Number(el.getAttribute("indexed"))
    if (i === 64 || i === 65) return null // system foreground/background
    return INDEXED[i] ?? null
  }
  return null
}

export async function parseXLSX(buffer) {
  const JSZip = await loadJSZip()
  const zip = await JSZip.loadAsync(buffer)
  const parse = async (path) => {
    const f = zip.file(path)
    return f ? new DOMParser().parseFromString(await f.async("string"), "application/xml") : null
  }
  const wb = await parse("xl/workbook.xml")
  if (!wb) throw new Error("This zip file has no xl/workbook.xml (is it really an .xlsx?)")
  const date1904 = ["1", "true"].includes(all(wb, "workbookPr")[0]?.getAttribute("date1904") ?? "")

  const rels = {}
  for (const r of all(await parse("xl/_rels/workbook.xml.rels"), "Relationship")) rels[r.getAttribute("Id")] = r.getAttribute("Target")
  const resolve = (target) => (target.startsWith("/") ? target.slice(1) : `xl/${target}`.replace(/\/\.\//g, "/"))

  /* theme colors */
  const theme = [...DEFAULT_THEME]
  const themeDoc = await parse("xl/theme/theme1.xml")
  const scheme = all(themeDoc, "clrScheme")[0]
  if (scheme) {
    const order = ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"]
    const raw = order.map((n) => {
      const el = kid(scheme, n)
      const c = el?.firstElementChild
      return c?.getAttribute("lastClr") || c?.getAttribute("val") || null
    })
    // the theme index swaps dark/light pairs
    const mapped = [raw[1], raw[0], raw[3], raw[2], ...raw.slice(4)]
    mapped.forEach((v, i) => v && (theme[i] = v.toUpperCase()))
  }

  /* shared strings */
  const strings = []
  for (const si of all(await parse("xl/sharedStrings.xml"), "si")) {
    // rich text runs are <r><t>; skip phonetic <rPh>
    let text = ""
    for (const t of si.getElementsByTagNameNS("*", "t")) if (t.parentElement.localName !== "rPh") text += t.textContent
    strings.push(text)
  }

  /* styles */
  const styles = await parse("xl/styles.xml")
  const numFmts = { ...BUILTIN }
  for (const nf of all(styles, "numFmt")) numFmts[nf.getAttribute("numFmtId")] = nf.getAttribute("formatCode")
  const fontsEl = all(styles, "fonts")[0]
  const fonts = kids(fontsEl, "font").map((f) => {
    const val = (n) => kid(f, n)
    const on = (n) => val(n) && !["0", "false"].includes(val(n).getAttribute("val") ?? "1")
    return {
      b: on("b"),
      i: on("i"),
      u: !!val("u") && val("u").getAttribute("val") !== "none",
      s: on("strike"),
      size: Number(val("sz")?.getAttribute("val")) || null,
      color: readColor(val("color"), theme),
      font: val("name")?.getAttribute("val") ?? null,
    }
  })
  const defaultFont = fonts[0] ?? {}
  const fillsEl = all(styles, "fills")[0]
  const fills = kids(fillsEl, "fill").map((f) => {
    const pf = kid(f, "patternFill")
    if (pf && pf.getAttribute("patternType") && pf.getAttribute("patternType") !== "none") {
      return readColor(kid(pf, "fgColor"), theme) ?? readColor(kid(pf, "bgColor"), theme)
    }
    const stop = f.getElementsByTagNameNS("*", "stop")[0]
    return stop ? readColor(kid(stop, "color"), theme) : null
  })
  const xfs = kids(all(styles, "cellXfs")[0], "xf").map((xf) => {
    const font = fonts[Number(xf.getAttribute("fontId") || 0)] ?? {}
    const align = kid(xf, "alignment")
    const style = {}
    if (font.b) style.b = true
    if (font.i) style.i = true
    if (font.u) style.u = true
    if (font.s) style.s = true
    if (font.size && font.size !== defaultFont.size) style.size = font.size
    if (font.color && font.color !== "000000" && font.color !== defaultFont.color) style.color = font.color
    if (font.font && font.font !== defaultFont.font) style.font = font.font
    const bg = fills[Number(xf.getAttribute("fillId") || 0)]
    if (bg) style.bg = bg
    if (align) {
      const h = align.getAttribute("horizontal")
      if (["left", "center", "right", "centerContinuous", "justify", "fill"].includes(h)) style.align = h === "centerContinuous" ? "center" : h === "justify" || h === "fill" ? "left" : h
      const v = align.getAttribute("vertical")
      if (v && v !== "bottom") style.valign = v === "center" ? "middle" : v
      if (["1", "true"].includes(align.getAttribute("wrapText"))) style.wrap = true
    }
    const fmt = numFmts[xf.getAttribute("numFmtId") || "0"] ?? "General"
    return { style: Object.keys(style).length ? style : null, fmt }
  })

  /* sheets */
  const sheets = []
  for (const s of all(wb, "sheet")) {
    const name = s.getAttribute("name")
    const rid = s.getAttributeNS(REL, "id") ?? s.getAttribute("r:id")
    const path = rels[rid] ? resolve(rels[rid]) : null
    const sheet = newSheet(name)
    sheet.hidden = ["hidden", "veryHidden"].includes(s.getAttribute("state"))
    const doc = path ? await parse(path) : null
    if (!doc) {
      sheet.note = "This sheet is a chart or macro sheet. Excellent 93 only does numbers. And barely."
      sheets.push(sheet)
      continue
    }
    const fmtDefaults = all(doc, "sheetFormatPr")[0]
    if (fmtDefaults?.getAttribute("defaultColWidth")) sheet.defaultColWidth = charsToPx(Number(fmtDefaults.getAttribute("defaultColWidth")))
    else if (fmtDefaults?.getAttribute("baseColWidth")) sheet.defaultColWidth = charsToPx(Number(fmtDefaults.getAttribute("baseColWidth")) + 0.71)
    if (fmtDefaults?.getAttribute("defaultRowHeight")) sheet.defaultRowHeight = Math.round((Number(fmtDefaults.getAttribute("defaultRowHeight")) * 4) / 3)

    for (const col of all(doc, "col")) {
      const min = Number(col.getAttribute("min")) - 1
      const max = Math.min(Number(col.getAttribute("max")) - 1, min + 1024)
      const width = col.getAttribute("width") ? charsToPx(Number(col.getAttribute("width"))) : null
      const hidden = ["1", "true"].includes(col.getAttribute("hidden"))
      for (let c = min; c <= max; c++) {
        if (width !== null) sheet.colWidths.set(c, width)
        if (hidden) sheet.hiddenCols.add(c)
      }
    }
    let rowIndex = -1
    for (const row of all(doc, "row")) {
      rowIndex = row.getAttribute("r") ? Number(row.getAttribute("r")) - 1 : rowIndex + 1
      if (row.getAttribute("ht") && ["1", "true"].includes(row.getAttribute("customHeight") ?? "1")) {
        sheet.rowHeights.set(rowIndex, Math.round((Number(row.getAttribute("ht")) * 4) / 3))
      }
      if (["1", "true"].includes(row.getAttribute("hidden"))) sheet.hiddenRows.add(rowIndex)
      let colIndex = -1
      for (const c of kids(row, "c")) {
        const ref = c.getAttribute("r")
        const at = ref ? parseAddr(ref) : { r: rowIndex, c: colIndex + 1 }
        colIndex = at.c
        const t = c.getAttribute("t") ?? "n"
        const xf = xfs[Number(c.getAttribute("s") || 0)] ?? { style: null, fmt: "General" }
        const vEl = kid(c, "v")
        const fEl = kid(c, "f")
        const raw = vEl?.textContent
        const cell = {}
        if (fEl && fEl.textContent) cell.f = fEl.textContent
        if (t === "s") Object.assign(cell, { t: "s", v: strings[Number(raw)] ?? "" })
        else if (t === "inlineStr") Object.assign(cell, { t: "s", v: [...c.getElementsByTagNameNS("*", "t")].map((x) => x.textContent).join("") })
        else if (t === "str") Object.assign(cell, { t: "s", v: raw ?? "" })
        else if (t === "b") Object.assign(cell, { t: "b", v: raw === "1" })
        else if (t === "e") Object.assign(cell, { t: "e", v: raw ?? "#ERROR" })
        else if (t === "d") {
          const d = new Date(raw)
          Object.assign(cell, { t: "n", v: (d - Date.UTC(1899, 11, 30)) / 864e5 })
        } else if (raw !== undefined && raw !== "") Object.assign(cell, { t: "n", v: Number(raw) })
        else if (xf.style) Object.assign(cell, { t: "z", v: null })
        else if (cell.f) Object.assign(cell, { t: "s", v: "" })
        else continue
        if (xf.fmt && xf.fmt !== "General") cell.fmt = xf.fmt
        if (xf.style) cell.style = xf.style
        setCell(sheet, at.r, at.c, cell)
      }
    }
    for (const mc of all(doc, "mergeCell")) {
      const r = parseRange(mc.getAttribute("ref"))
      if (r) sheet.merges.push(r)
    }
    sheets.push(sheet)
  }
  return { sheets, date1904 }
}

/* ---------------- writer ---------------- */

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** workbook → .xlsx Blob (values, formula text with cached values, basic styles, widths, merges) */
export async function writeXLSX(workbook) {
  const JSZip = await loadJSZip()
  const fonts = ['<font><sz val="11"/><name val="Arial"/></font>']
  const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']
  const numFmts = []
  const xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']
  const xfIndex = new Map([["", 0]])
  const fmtIds = new Map(Object.entries(BUILTIN).map(([id, code]) => [code, Number(id)]))

  function styleId(cell) {
    const st = cell.style ?? {}
    const sig = JSON.stringify([st, cell.fmt ?? ""])
    if (sig === JSON.stringify([{}, ""])) return 0
    if (xfIndex.has(sig)) return xfIndex.get(sig)
    let font = `<font>${st.b ? "<b/>" : ""}${st.i ? "<i/>" : ""}${st.s ? "<strike/>" : ""}${st.u ? "<u/>" : ""}<sz val="${st.size ?? 11}"/>${st.color ? `<color rgb="FF${st.color}"/>` : ""}<name val="${esc(st.font ?? "Arial")}"/></font>`
    let fontId = fonts.indexOf(font)
    if (fontId < 0) fontId = fonts.push(font) - 1
    let fillId = 0
    if (st.bg) {
      const fill = `<fill><patternFill patternType="solid"><fgColor rgb="FF${st.bg}"/><bgColor indexed="64"/></patternFill></fill>`
      fillId = fills.indexOf(fill)
      if (fillId < 0) fillId = fills.push(fill) - 1
    }
    let numFmtId = 0
    if (cell.fmt) {
      if (!fmtIds.has(cell.fmt)) {
        const id = 164 + numFmts.length
        numFmts.push(`<numFmt numFmtId="${id}" formatCode="${esc(cell.fmt)}"/>`)
        fmtIds.set(cell.fmt, id)
      }
      numFmtId = fmtIds.get(cell.fmt)
    }
    const align = st.align || st.valign || st.wrap
      ? `<alignment${st.align ? ` horizontal="${st.align}"` : ""}${st.valign ? ` vertical="${st.valign === "middle" ? "center" : st.valign}"` : ""}${st.wrap ? ' wrapText="1"' : ""}/>`
      : ""
    const xf = `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="0" xfId="0"${numFmtId ? ' applyNumberFormat="1"' : ""}${fontId ? ' applyFont="1"' : ""}${fillId ? ' applyFill="1"' : ""}${align ? ' applyAlignment="1">' + align + "</xf>" : "/>"}`
    const id = xfs.push(xf) - 1
    xfIndex.set(sig, id)
    return id
  }

  const sheetXML = workbook.sheets.map((sheet) => {
    const rows = new Map()
    for (const [k, cell] of sheet.cells) {
      const r = rowOf(k)
      if (!rows.has(r)) rows.set(r, [])
      rows.get(r).push([colOf(k), cell])
    }
    for (const r of sheet.rowHeights.keys()) if (!rows.has(r)) rows.set(r, [])
    const rowXML = [...rows.keys()]
      .sort((a, b) => a - b)
      .map((r) => {
        const cells = rows
          .get(r)
          .sort((a, b) => a[0] - b[0])
          .map(([c, cell]) => {
            const s = styleId(cell)
            const ref = `${colName(c)}${r + 1}`
            const sAttr = s ? ` s="${s}"` : ""
            const f = cell.f ? `<f>${esc(cell.f)}</f>` : ""
            if (cell.t === "n" && Number.isFinite(cell.v)) return `<c r="${ref}"${sAttr}>${f}<v>${cell.v}</v></c>`
            if (cell.t === "b") return `<c r="${ref}"${sAttr} t="b">${f}<v>${cell.v ? 1 : 0}</v></c>`
            if (cell.t === "e") return `<c r="${ref}"${sAttr} t="e">${f}<v>${esc(cell.v)}</v></c>`
            if (cell.t === "z" || cell.v === null || cell.v === undefined) return `<c r="${ref}"${sAttr}/>`
            if (cell.f) return `<c r="${ref}"${sAttr} t="str">${f}<v>${esc(cell.v)}</v></c>`
            return `<c r="${ref}"${sAttr} t="inlineStr"><is><t xml:space="preserve">${esc(cell.v)}</t></is></c>`
          })
          .join("")
        const ht = sheet.rowHeights.get(r)
        return `<row r="${r + 1}"${ht ? ` ht="${(ht * 3) / 4}" customHeight="1"` : ""}${sheet.hiddenRows.has(r) ? ' hidden="1"' : ""}>${cells}</row>`
      })
      .join("")
    const cols = [...new Set([...sheet.colWidths.keys(), ...sheet.hiddenCols])]
      .sort((a, b) => a - b)
      .map((c) => `<col min="${c + 1}" max="${c + 1}" width="${pxToChars(sheet.colWidths.get(c) ?? sheet.defaultColWidth)}" customWidth="1"${sheet.hiddenCols.has(c) ? ' hidden="1"' : ""}/>`)
      .join("")
    const merges = sheet.merges.length
      ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map((m) => `<mergeCell ref="${colName(m.c1)}${m.r1 + 1}:${colName(m.c2)}${m.r2 + 1}"/>`).join("")}</mergeCells>`
      : ""
    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="${NS}" xmlns:r="${REL}">` +
      `<sheetFormatPr defaultRowHeight="15"/>${cols ? `<cols>${cols}</cols>` : ""}<sheetData>${rowXML}</sheetData>${merges}</worksheet>`
    )
  })

  const zip = new JSZip()
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${workbook.sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`,
  )
  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`)
  zip.file("docProps/app.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Excellent 93</Application></Properties>`)
  const usedNames = new Set()
  const safeName = (n, i) => {
    let name = String(n || `Sheet${i + 1}`).replace(/[\\/?*[\]:]/g, "_").slice(0, 31)
    while (usedNames.has(name.toLowerCase())) name = `${name.slice(0, 28)}_${i}`
    usedNames.add(name.toLowerCase())
    return name
  }
  zip.file(
    "xl/workbook.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="${NS}" xmlns:r="${REL}">${workbook.date1904 ? '<workbookPr date1904="1"/>' : ""}<sheets>${workbook.sheets.map((s, i) => `<sheet name="${esc(safeName(s.name, i))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
  )
  zip.file(
    "xl/_rels/workbook.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${workbook.sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${workbook.sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
  )
  sheetXML.forEach((xml, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, xml))
  // styles must be written after the sheets, which register them
  zip.file(
    "xl/styles.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="${NS}">${numFmts.length ? `<numFmts count="${numFmts.length}">${numFmts.join("")}</numFmts>` : ""}<fonts count="${fonts.length}">${fonts.join("")}</fonts><fills count="${fills.length}">${fills.join("")}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  )
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", compression: "DEFLATE" })
}
