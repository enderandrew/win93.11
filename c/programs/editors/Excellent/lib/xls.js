/*
  Excel 97-2003 (.xls, BIFF8) reader. Excel 5/95 (BIFF5) files mostly work too.
  Reads cell values (text, numbers, booleans, errors, cached formula results),
  number formats, fonts (bold/italic/underline/strike/size/color), fill colors,
  alignment, column widths, row heights, hidden rows/columns and merged cells.
  Formulas are stored as compiled tokens; we show their last calculated value.
*/
import { readOLE } from "./ole.js"
import { newSheet, setCell, charsToPx } from "./model.js"
import { BUILTIN } from "./numfmt.js"
import { INDEXED } from "./xlsx.js"

const R = {
  BOF: 0x0809, EOF: 0x000a, BOUNDSHEET: 0x0085, SST: 0x00fc, CONTINUE: 0x003c, FORMAT: 0x041e, XF: 0x00e0, FONT: 0x0031,
  PALETTE: 0x0092, DATEMODE: 0x0022, FILEPASS: 0x002f, CODEPAGE: 0x0042,
  LABELSST: 0x00fd, LABEL: 0x0204, RSTRING: 0x00d6, NUMBER: 0x0203, RK: 0x027e, MULRK: 0x00bd, BOOLERR: 0x0205,
  FORMULA: 0x0006, STRING: 0x0207, BLANK: 0x0201, MULBLANK: 0x00be, COLINFO: 0x007d, ROW: 0x0208, MERGECELLS: 0x00e5,
  DEFCOLWIDTH: 0x0055, DEFAULTROWHEIGHT: 0x0225, STANDARDWIDTH: 0x0099,
}

const ERRORS = { 0x00: "#NULL!", 0x07: "#DIV/0!", 0x0f: "#VALUE!", 0x17: "#REF!", 0x1d: "#NAME?", 0x24: "#NUM!", 0x2a: "#N/A" }

function rk(v) {
  let n
  if (v & 0x02) n = v >> 2
  else {
    const buf = new DataView(new ArrayBuffer(8))
    buf.setUint32(4, v & 0xfffffffc, true)
    buf.setUint32(0, 0, true)
    n = buf.getFloat64(0, true)
  }
  return v & 0x01 ? n / 100 : n
}

export function parseXLS(buffer) {
  const ole = readOLE(buffer)
  const stream = ole.stream("Workbook") ?? ole.stream("Book")
  if (!stream) throw new Error("This file has no Workbook stream (is it really an Excel file?)")
  const view = new DataView(stream.buffer, stream.byteOffset, stream.byteLength)
  let biff = 8
  const latin1 = new TextDecoder("windows-1252")

  // read all records once
  const records = []
  for (let p = 0; p + 4 <= stream.length; ) {
    const id = view.getUint16(p, true)
    const len = view.getUint16(p + 2, true)
    records.push({ id, pos: p, data: stream.subarray(p + 4, p + 4 + len) })
    p += 4 + len
  }
  const dv = (data) => new DataView(data.buffer, data.byteOffset, data.byteLength)

  // An XLUnicodeString: [cch: 1 or 2 bytes][flags][chars]
  function readString(data, at, lenBytes = 2) {
    const d = dv(data)
    const cch = lenBytes === 2 ? d.getUint16(at, true) : data[at]
    at += lenBytes
    if (biff < 8) return { text: latin1.decode(data.subarray(at, at + cch)), end: at + cch }
    const flags = data[at++]
    let rich = 0
    let ext = 0
    if (flags & 0x08) (rich = d.getUint16(at, true)), (at += 2)
    if (flags & 0x04) (ext = d.getUint32(at, true)), (at += 4)
    let text
    if (flags & 0x01) {
      text = ""
      for (let k = 0; k < cch; k++) text += String.fromCharCode(d.getUint16(at + k * 2, true))
      at += cch * 2
    } else {
      text = latin1.decode(data.subarray(at, at + cch))
      at += cch
    }
    return { text, end: at + rich * 4 + ext }
  }

  /* globals */
  const sheetsInfo = []
  const strings = []
  const formats = { ...BUILTIN }
  const fonts = []
  const xfs = []
  const palette = [...INDEXED]
  let date1904 = false

  // SST: strings may continue across CONTINUE records, re-stating the
  // high-byte flag at every boundary
  function readSST(index) {
    const parts = [records[index].data]
    for (let k = index + 1; k < records.length && records[k].id === R.CONTINUE; k++) parts.push(records[k].data)
    let part = 0
    let at = 8
    const total = dv(parts[0]).getUint32(4, true)
    const ensure = () => {
      while (part < parts.length && at >= parts[part].length) {
        part++
        at = 0
      }
    }
    const u8 = () => (ensure(), parts[part][at++])
    const u16 = () => u8() | (u8() << 8)
    const u32 = () => (u16() | (u16() << 16)) >>> 0
    for (let s = 0; s < total; s++) {
      ensure()
      if (part >= parts.length) break
      const cch = u16()
      let flags = u8()
      const rich = flags & 0x08 ? u16() : 0
      const ext = flags & 0x04 ? u32() : 0
      let text = ""
      let left = cch
      while (left > 0) {
        if (at >= parts[part].length) {
          part++
          at = 0
          if (part >= parts.length) break
          flags = parts[part][at++] // new high-byte flag at a CONTINUE
        }
        const wide = flags & 0x01
        const avail = Math.floor((parts[part].length - at) / (wide ? 2 : 1))
        const n = Math.min(left, avail)
        const d = parts[part]
        if (wide) for (let k = 0; k < n; k++) text += String.fromCharCode(d[at + k * 2] | (d[at + k * 2 + 1] << 8))
        else text += latin1.decode(d.subarray(at, at + n))
        at += n * (wide ? 2 : 1)
        left -= n
        if (n === 0 && left > 0) {
          part++
          at = 0
          if (part >= parts.length) break
          flags = parts[part][at++]
        }
      }
      // skip rich-text runs and extended data (may also cross boundaries)
      let skip = rich * 4 + ext
      while (skip > 0 && part < parts.length) {
        const n = Math.min(skip, parts[part].length - at)
        at += n
        skip -= n
        if (skip > 0) (part++, (at = 0))
      }
      strings.push(text)
    }
  }

  let firstBOF = true
  for (let k = 0; k < records.length; k++) {
    const { id, data } = records[k]
    const d = dv(data)
    if (id === R.BOF || id === 0x0409 || id === 0x0209 || id === 0x0009) {
      if (firstBOF) {
        const vers = d.getUint16(0, true)
        biff = vers === 0x0600 ? 8 : 5
        firstBOF = false
        continue
      }
      break // start of the first sheet substream
    }
    switch (id) {
      case R.FILEPASS:
        throw new Error("This workbook is password protected. Excellent 93 cannot read it. (It also cannot remember your password.)")
      case R.DATEMODE:
        date1904 = d.getUint16(0, true) === 1
        break
      case R.BOUNDSHEET: {
        const pos = d.getUint32(0, true)
        const type = data[5]
        const hidden = (data[4] & 0x03) !== 0
        const name = readString(data, 6, 1).text
        sheetsInfo.push({ pos, type, name, hidden })
        break
      }
      case R.SST:
        readSST(k)
        break
      case R.FORMAT: {
        const ifmt = d.getUint16(0, true)
        formats[ifmt] = biff >= 8 ? readString(data, 2, 2).text : readString(data, 2, 1).text
        break
      }
      case R.FONT: {
        const name = biff >= 8 ? readString(data, 14, 1).text : latin1.decode(data.subarray(15, 15 + data[14]))
        const grbit = d.getUint16(2, true)
        fonts.push({
          size: d.getUint16(0, true) / 20,
          i: !!(grbit & 0x02),
          s: !!(grbit & 0x08),
          color: d.getUint16(4, true),
          b: d.getUint16(6, true) >= 700,
          u: data[10] !== 0,
          font: name,
        })
        if (fonts.length === 4) fonts.push(null) // font index 4 doesn't exist
        break
      }
      case R.XF: {
        const ifnt = d.getUint16(0, true)
        const ifmt = d.getUint16(2, true)
        const type = d.getUint16(4, true)
        const alc = data[6] & 0x07
        const valign = (data[6] >> 4) & 0x07
        const wrap = !!(data[6] & 0x08)
        let fls = 0
        let icvFore = 64
        if (biff >= 8) {
          fls = (d.getUint32(14, true) >>> 26) & 0x3f
          icvFore = d.getUint16(18, true) & 0x7f
        }
        xfs.push({ ifnt, ifmt, isStyle: !!(type & 0x04), alc, valign, wrap, fls, icvFore })
        break
      }
      case R.PALETTE: {
        const n = d.getUint16(0, true)
        for (let i = 0; i < n; i++) {
          palette[8 + i] = [data[2 + i * 4], data[3 + i * 4], data[4 + i * 4]].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()
        }
        break
      }
    }
  }

  const color = (icv) => (icv >= 8 && icv < 64 ? palette[icv] : icv < 8 ? INDEXED[icv] : null)
  const defaultFont = fonts[0] ?? {}
  const xfCache = new Map()
  function styleFor(ixfe) {
    if (xfCache.has(ixfe)) return xfCache.get(ixfe)
    const xf = xfs[ixfe]
    const out = { fmt: "General", style: null }
    if (xf) {
      out.fmt = formats[xf.ifmt] ?? "General"
      const font = fonts[xf.ifnt] ?? {}
      const st = {}
      if (font.b) st.b = true
      if (font.i) st.i = true
      if (font.u) st.u = true
      if (font.s) st.s = true
      if (font.size && font.size !== defaultFont.size) st.size = font.size
      const fc = color(font.color)
      if (fc && fc !== "000000" && font.color !== 0x7fff) st.color = fc
      if (font.font && font.font !== defaultFont.font) st.font = font.font
      if (xf.fls === 1) {
        const bg = color(xf.icvFore)
        if (bg) st.bg = bg
      }
      if (xf.alc === 1) st.align = "left"
      else if (xf.alc === 2 || xf.alc === 6) st.align = "center"
      else if (xf.alc === 3) st.align = "right"
      if (xf.valign === 0) st.valign = "top"
      else if (xf.valign === 1) st.valign = "middle"
      if (xf.wrap) st.wrap = true
      if (Object.keys(st).length) out.style = st
    }
    xfCache.set(ixfe, out)
    return out
  }

  /* sheets */
  const byPos = new Map(records.map((r, i) => [r.pos, i]))
  const sheets = []
  for (const info of sheetsInfo) {
    const sheet = newSheet(info.name)
    sheet.hidden = info.hidden
    if (info.type !== 0) {
      sheet.note = "This sheet is a chart or macro sheet. Excellent 93 only does numbers. And barely."
      sheets.push(sheet)
      continue
    }
    let k = byPos.get(info.pos)
    if (k === undefined) {
      sheets.push(sheet)
      continue
    }
    const put = (r, c, cell, ixfe) => {
      const { fmt, style } = styleFor(ixfe)
      if (fmt && fmt !== "General") cell.fmt = fmt
      if (style) cell.style = style
      setCell(sheet, r, c, cell)
    }
    let pendingFormula = null
    for (k++; k < records.length; k++) {
      const { id, data } = records[k]
      if (id === R.EOF) break
      const d = dv(data)
      switch (id) {
        case R.LABELSST:
          put(d.getUint16(0, true), d.getUint16(2, true), { t: "s", v: strings[d.getUint32(6, true)] ?? "" }, d.getUint16(4, true))
          break
        case R.LABEL:
        case R.RSTRING:
          put(d.getUint16(0, true), d.getUint16(2, true), { t: "s", v: readString(data, 6, 2).text }, d.getUint16(4, true))
          break
        case R.NUMBER:
          put(d.getUint16(0, true), d.getUint16(2, true), { t: "n", v: d.getFloat64(6, true) }, d.getUint16(4, true))
          break
        case R.RK:
          put(d.getUint16(0, true), d.getUint16(2, true), { t: "n", v: rk(d.getUint32(6, true)) }, d.getUint16(4, true))
          break
        case R.MULRK: {
          const r = d.getUint16(0, true)
          const c0 = d.getUint16(2, true)
          const n = (data.length - 6) / 6
          for (let i = 0; i < n; i++) put(r, c0 + i, { t: "n", v: rk(d.getUint32(4 + i * 6 + 2, true)) }, d.getUint16(4 + i * 6, true))
          break
        }
        case R.BOOLERR: {
          const isErr = data[7] === 1
          put(d.getUint16(0, true), d.getUint16(2, true), isErr ? { t: "e", v: ERRORS[data[6]] ?? "#ERR" } : { t: "b", v: data[6] === 1 }, d.getUint16(4, true))
          break
        }
        case R.FORMULA: {
          const r = d.getUint16(0, true)
          const c = d.getUint16(2, true)
          const ixfe = d.getUint16(4, true)
          const cell = { f: "(formula)" }
          if (d.getUint16(12, true) === 0xffff) {
            const type = data[6]
            if (type === 0) {
              cell.t = "s"
              cell.v = ""
              pendingFormula = cell // the text arrives in the next STRING record
            } else if (type === 1) Object.assign(cell, { t: "b", v: data[8] === 1 })
            else if (type === 2) Object.assign(cell, { t: "e", v: ERRORS[data[8]] ?? "#ERR" })
            else Object.assign(cell, { t: "s", v: "" })
          } else Object.assign(cell, { t: "n", v: d.getFloat64(6, true) })
          put(r, c, cell, ixfe)
          break
        }
        case R.STRING:
          if (pendingFormula) pendingFormula.v = readString(data, 0, 2).text
          pendingFormula = null
          break
        case R.BLANK: {
          const ixfe = d.getUint16(4, true)
          if (styleFor(ixfe).style?.bg) put(d.getUint16(0, true), d.getUint16(2, true), { t: "z", v: null }, ixfe)
          break
        }
        case R.MULBLANK: {
          const r = d.getUint16(0, true)
          const c0 = d.getUint16(2, true)
          const n = (data.length - 6) / 2
          for (let i = 0; i < n; i++) {
            const ixfe = d.getUint16(4 + i * 2, true)
            if (styleFor(ixfe).style?.bg) put(r, c0 + i, { t: "z", v: null }, ixfe)
          }
          break
        }
        case R.COLINFO: {
          const first = d.getUint16(0, true)
          const last = Math.min(d.getUint16(2, true), first + 1024)
          const width = charsToPx(d.getUint16(4, true) / 256)
          const hidden = !!(d.getUint16(8, true) & 0x01)
          for (let c = first; c <= last; c++) {
            sheet.colWidths.set(c, width)
            if (hidden) sheet.hiddenCols.add(c)
          }
          break
        }
        case R.DEFCOLWIDTH:
          sheet.defaultColWidth = charsToPx(d.getUint16(0, true) + 0.71)
          break
        case R.ROW: {
          const r = d.getUint16(0, true)
          const miy = d.getUint16(6, true)
          const flags = d.getUint32(12, true)
          if (!(miy & 0x8000) && flags & 0x40) sheet.rowHeights.set(r, Math.round((miy / 20) * (4 / 3)))
          if (flags & 0x20) sheet.hiddenRows.add(r)
          break
        }
        case R.MERGECELLS: {
          const n = d.getUint16(0, true)
          for (let i = 0; i < n; i++) {
            const o = 2 + i * 8
            sheet.merges.push({ r1: d.getUint16(o, true), r2: d.getUint16(o + 2, true), c1: d.getUint16(o + 4, true), c2: d.getUint16(o + 6, true) })
          }
          break
        }
      }
    }
    sheets.push(sheet)
  }
  return { sheets, date1904 }
}
