/*
  Word 97-2003 (.doc) reader for WordPad 93.

  Reads the OLE compound file directly, finds the WordDocument stream and
  its piece table, and pulls out the text, one paragraph per line. It also
  reads character formatting (bold, italic, underline, strike, size, color,
  font) and paragraph alignment from the formatting tables, so most simple
  documents keep their look. Anything fancier (tables, pictures, styles)
  comes through as plain text.
*/

/* ---------- OLE compound file ---------- */

const ENDOFCHAIN = 0xfffffffe
const FREESECT = 0xffffffff

export function readOLE(buffer) {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  const sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]
  if (!sig.every((b, i) => bytes[i] === b)) throw new Error("Not an OLE compound file")

  const u16 = (o) => view.getUint16(o, true)
  const u32 = (o) => view.getUint32(o, true)
  const sectorSize = 1 << u16(30)
  const miniSectorSize = 1 << u16(32)
  const numFatSectors = u32(44)
  const firstDirSector = u32(48)
  const miniCutoff = u32(56)
  const firstMiniFat = u32(60)
  let difatSector = u32(68)
  const sectorOffset = (s) => (s + 1) * sectorSize

  // the sectors that hold the FAT
  const fatSectors = []
  for (let i = 0; i < 109 && fatSectors.length < numFatSectors; i++) {
    const s = u32(76 + i * 4)
    if (s !== FREESECT) fatSectors.push(s)
  }
  const perSector = sectorSize / 4
  let guard = 0
  while (difatSector !== ENDOFCHAIN && difatSector !== FREESECT && fatSectors.length < numFatSectors && guard++ < 10000) {
    const base = sectorOffset(difatSector)
    for (let i = 0; i < perSector - 1 && fatSectors.length < numFatSectors; i++) {
      const s = u32(base + i * 4)
      if (s !== FREESECT) fatSectors.push(s)
    }
    difatSector = u32(base + (perSector - 1) * 4)
  }
  const fat = new Uint32Array(fatSectors.length * perSector)
  fatSectors.forEach((s, k) => {
    const base = sectorOffset(s)
    for (let i = 0; i < perSector; i++) fat[k * perSector + i] = u32(base + i * 4)
  })

  const chain = (start, table) => {
    const out = []
    for (let s = start; s !== ENDOFCHAIN && s < table.length && out.length <= table.length; s = table[s]) out.push(s)
    return out
  }
  const readChain = (start, size) => {
    const sectors = chain(start, fat)
    const out = new Uint8Array(sectors.length * sectorSize)
    sectors.forEach((s, i) => out.set(bytes.subarray(sectorOffset(s), sectorOffset(s) + sectorSize), i * sectorSize))
    return size === undefined ? out : out.subarray(0, size)
  }

  // directory entries
  const dirBytes = readChain(firstDirSector)
  const dv = new DataView(dirBytes.buffer)
  const entries = []
  for (let o = 0; o + 128 <= dirBytes.length; o += 128) {
    const nameLen = dv.getUint16(o + 64, true)
    let name = ""
    for (let i = 0; i < Math.max(0, nameLen - 2); i += 2) name += String.fromCharCode(dv.getUint16(o + i, true))
    entries.push({ name, type: dirBytes[o + 66], start: dv.getUint32(o + 116, true), size: dv.getUint32(o + 120, true) })
  }
  const root = entries[0]
  const miniStream = root ? readChain(root.start, root.size) : new Uint8Array()
  const miniFatBytes = firstMiniFat !== ENDOFCHAIN ? readChain(firstMiniFat) : new Uint8Array()
  const miniFat = new Uint32Array(miniFatBytes.buffer, miniFatBytes.byteOffset, miniFatBytes.byteLength / 4)

  return {
    names: entries.filter((e) => e.type === 2).map((e) => e.name),
    stream(name) {
      const e = entries.find((x) => x.type === 2 && x.name === name)
      if (!e) return null
      if (e.size < miniCutoff) {
        const sectors = chain(e.start, miniFat)
        const out = new Uint8Array(sectors.length * miniSectorSize)
        sectors.forEach((s, i) => out.set(miniStream.subarray(s * miniSectorSize, (s + 1) * miniSectorSize), i * miniSectorSize))
        return out.subarray(0, e.size)
      }
      return readChain(e.start, e.size)
    },
  }
}

/* ---------- Word binary format ---------- */

const CP1252 = {
  0x80: 0x20ac, 0x82: 0x201a, 0x83: 0x0192, 0x84: 0x201e, 0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021, 0x88: 0x02c6,
  0x89: 0x2030, 0x8a: 0x0160, 0x8b: 0x2039, 0x8c: 0x0152, 0x8e: 0x017d, 0x91: 0x2018, 0x92: 0x2019, 0x93: 0x201c,
  0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014, 0x98: 0x02dc, 0x99: 0x2122, 0x9a: 0x0161, 0x9b: 0x203a,
  0x9c: 0x0153, 0x9e: 0x017e, 0x9f: 0x0178,
}

// Word's 16 standard colors (ico)
const ICO = [null, "000000", "0000FF", "00FFFF", "00FF00", "FF00FF", "FF0000", "FFFF00", "FFFFFF", "000080", "008080", "008000", "800080", "800000", "808000", "808080", "C0C0C0"]

// Size of a sprm's operand, from its spra bits
function sprmOperandSize(sprm, bytes, at) {
  switch (sprm >> 13) {
    case 0: case 1: return 1
    case 2: case 4: case 5: return 2
    case 3: return 4
    case 7: return 3
    case 6:
      if (sprm === 0xd608 || sprm === 0xd606) {
        // sprmTDefTable / sprmTDefTable10: 2-byte length
        return (bytes[at] | (bytes[at + 1] << 8)) + 1
      }
      return bytes[at] + 1
  }
  return 1
}

function* sprms(bytes, start, end) {
  let at = start
  while (at + 2 <= end) {
    const sprm = bytes[at] | (bytes[at + 1] << 8)
    at += 2
    const size = sprmOperandSize(sprm, bytes, at)
    yield { sprm, at, size }
    at += size
  }
}

export function parseDOC(buffer) {
  const ole = readOLE(buffer)
  const word = ole.stream("WordDocument")
  if (!word) throw new Error("This compound file has no WordDocument stream (is it really a Word file?)")
  const wv = new DataView(word.buffer, word.byteOffset, word.byteLength)
  const wIdent = wv.getUint16(0, true)
  if (wIdent !== 0xa5ec) throw new Error("Unsupported Word document (too old, or not Word 97 or later)")
  const flags = wv.getUint16(0x0a, true)
  if (flags & 0x0100) throw new Error("This document is password protected. WordPad 93 respects your privacy (and cannot read it).")
  const table = ole.stream(flags & 0x0200 ? "1Table" : "0Table")
  if (!table) throw new Error("Missing table stream")
  const tv = new DataView(table.buffer, table.byteOffset, table.byteLength)

  // FibRgFcLcb97: starts after FibBase(32) + csw/rgW + cslw/rgLw + cbRgFcLcb
  let o = 32
  const csw = wv.getUint16(o, true)
  o += 2 + csw * 2
  const cslw = wv.getUint16(o, true)
  const rgLw = o + 2
  o += 2 + cslw * 4
  o += 2 // cbRgFcLcb
  const fcLcb = (index) => [wv.getUint32(o + index * 8, true), wv.getUint32(o + index * 8 + 4, true)]
  const ccpText = wv.getInt32(rgLw + 3 * 4, true)

  const [fcStshf, lcbStshf] = fcLcb(1)
  const [fcPlcfBteChpx, lcbPlcfBteChpx] = fcLcb(12)
  const [fcPlcfBtePapx, lcbPlcfBtePapx] = fcLcb(13)
  const [fcSttbfFfn, lcbSttbfFfn] = fcLcb(15)
  const [fcClx, lcbClx] = fcLcb(33)
  const [fcPlfLst, lcbPlfLst] = fcLcb(73)
  const [fcPlfLfo, lcbPlfLfo] = fcLcb(74)

  /* lists: which are bulleted and which are numbered */
  const lsidNfc = {}
  try {
    if (lcbPlfLst) {
      const cLst = tv.getInt16(fcPlfLst, true)
      let q = fcPlfLst + 2 + cLst * 28 // LVLs follow the LSTFs
      for (let k = 0; k < cLst; k++) {
        const lstf = fcPlfLst + 2 + k * 28
        const lsid = tv.getInt32(lstf, true)
        const simple = table[lstf + 26] & 0x01
        const levels = simple ? 1 : 9
        for (let l = 0; l < levels; l++) {
          const nfc = table[q + 4]
          if (l === 0) lsidNfc[lsid] = nfc
          const cbChpx = table[q + 24]
          const cbPapx = table[q + 25]
          q += 28 + cbPapx + cbChpx
          const cch = tv.getUint16(q, true)
          q += 2 + cch * 2
        }
      }
    }
  } catch {}
  const lfoLsid = []
  if (lcbPlfLfo) {
    const lfoMac = tv.getInt32(fcPlfLfo, true)
    for (let k = 0; k < lfoMac && fcPlfLfo + 4 + k * 16 + 4 <= table.length; k++) lfoLsid.push(tv.getInt32(fcPlfLfo + 4 + k * 16, true))
  }

  /* fonts */
  const fonts = []
  if (lcbSttbfFfn) {
    let p = fcSttbfFfn
    const count = tv.getUint16(p, true)
    p += 4
    for (let k = 0; k < count && p < fcSttbfFfn + lcbSttbfFfn; k++) {
      const cb = table[p]
      const nameStart = p + 1 + 39
      let name = ""
      for (let q = nameStart; q + 1 < p + 1 + cb; q += 2) {
        const c = tv.getUint16(q, true)
        if (!c) break
        name += String.fromCharCode(c)
      }
      fonts.push(name)
      p += 1 + cb
    }
  }

  /* default character size from the stylesheet's Normal style is complicated; assume 10pt like Word 97 */
  void fcStshf
  void lcbStshf

  /* piece table */
  let p = fcClx
  const end = fcClx + lcbClx
  while (p < end && table[p] === 0x01) {
    const cb = tv.getUint16(p + 1, true)
    p += 3 + cb
  }
  if (table[p] !== 0x02) throw new Error("Could not find the piece table")
  const lcb = tv.getUint32(p + 1, true)
  const plc = p + 5
  const n = (lcb - 4) / 12
  const pieces = []
  for (let k = 0; k < n; k++) {
    const cpStart = tv.getUint32(plc + k * 4, true)
    const cpEnd = tv.getUint32(plc + (k + 1) * 4, true)
    const pcd = plc + (n + 1) * 4 + k * 8
    const fcRaw = tv.getUint32(pcd + 2, true)
    const compressed = (fcRaw & 0x40000000) !== 0
    const fc = compressed ? (fcRaw & 0x3fffffff) / 2 : fcRaw
    pieces.push({ cpStart, cpEnd, fc, compressed })
  }

  // character at a cp, with its file offset (fc) so formatting can be looked up
  const chars = []
  for (const piece of pieces) {
    for (let cp = piece.cpStart; cp < piece.cpEnd && cp < ccpText; cp++) {
      const k = cp - piece.cpStart
      let code, fc
      if (piece.compressed) {
        fc = piece.fc + k
        const b = word[fc]
        code = CP1252[b] ?? b
        fc = fc // byte offset
      } else {
        fc = piece.fc + k * 2
        code = wv.getUint16(fc, true)
      }
      chars.push({ code, fc })
    }
  }

  /* formatting: bin tables → FKPs → runs of fc with a grpprl */
  function readFKPs(fcPlcf, lcbPlcf, kind) {
    const ranges = []
    if (!lcbPlcf) return ranges
    const count = (lcbPlcf - 4) / 8
    for (let k = 0; k < count; k++) {
      const pn = tv.getUint32(fcPlcf + (count + 1) * 4 + k * 4, true) & 0x3fffff
      const base = pn * 512
      if (base + 512 > word.length) continue
      const crun = word[base + 511]
      for (let r = 0; r < crun; r++) {
        const fcStart = wv.getUint32(base + r * 4, true)
        const fcEnd = wv.getUint32(base + (r + 1) * 4, true)
        let grpprl = null
        if (kind === "chp") {
          const off = word[base + (crun + 1) * 4 + r] * 2
          if (off) {
            const cb = word[base + off]
            grpprl = [base + off + 1, base + off + 1 + cb]
          }
        } else {
          const off = word[base + (crun + 1) * 4 + r * 13] * 2
          if (off) {
            let cb = word[base + off]
            let start = base + off + 1
            if (cb === 0) {
              cb = word[start] * 2
              start++
            } else {
              cb = cb * 2 - 1
            }
            // istd (2 bytes), then the sprms
            grpprl = [start + 2, start + cb]
            grpprl.istd = word[start] | (word[start + 1] << 8)
          }
        }
        ranges.push({ fcStart, fcEnd, grpprl })
      }
    }
    ranges.sort((a, b) => a.fcStart - b.fcStart)
    return ranges
  }
  const chpRanges = readFKPs(fcPlcfBteChpx, lcbPlcfBteChpx, "chp")
  const papRanges = readFKPs(fcPlcfBtePapx, lcbPlcfBtePapx, "pap")

  const find = (ranges, fc) => {
    let lo = 0
    let hi = ranges.length - 1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      if (ranges[mid].fcEnd <= fc) lo = mid + 1
      else if (ranges[mid].fcStart > fc) hi = mid - 1
      else return ranges[mid]
    }
    return null
  }

  const chpCache = new Map()
  function charProps(range) {
    if (!range || !range.grpprl) return {}
    if (chpCache.has(range)) return chpCache.get(range)
    const props = {}
    const toggle = (byte) => byte === 1 || byte === 0x81
    for (const { sprm, at } of sprms(word, ...range.grpprl)) {
      switch (sprm) {
        case 0x0835: props.b = toggle(word[at]); break
        case 0x0836: props.i = toggle(word[at]); break
        case 0x0837: props.s = toggle(word[at]); break
        case 0x2a3e: props.u = word[at] !== 0; break
        case 0x4a43: props.size = wv.getUint16(at, true) / 2; break
        case 0x2a42: props.color = ICO[word[at]] ?? null; break
        case 0x6870: {
          // sprmCCv: COLORREF (r, g, b, flag)
          if (word[at + 3] === 0xff) props.color = null
          else props.color = [word[at], word[at + 1], word[at + 2]].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()
          break
        }
        case 0x2a0c: props.bg = ICO[word[at]] ?? null; break // highlight
        case 0x4a4f: case 0x4a5e: props.font = fonts[wv.getUint16(at, true)] ?? props.font; break
        case 0x2a48: props.vert = word[at] === 1 ? "super" : word[at] === 2 ? "sub" : null; break
        case 0x083c: props.hidden = toggle(word[at]); break // hidden text
        case 0x0800: props.hidden = word[at] !== 0; break // deleted with Track Changes
      }
    }
    chpCache.set(range, props)
    return props
  }
  function paraProps(range) {
    if (!range || !range.grpprl) return {}
    const props = {}
    // built-in styles 1-9 are Heading 1-9
    if (range.grpprl.istd >= 1 && range.grpprl.istd <= 9) props.heading = range.grpprl.istd
    for (const { sprm, at } of sprms(word, ...range.grpprl)) {
      if (sprm === 0x2417 || sprm === 0x244c) props.rowEnd = word[at] !== 0
      if (sprm === 0x2403 || sprm === 0x2461) {
        const jc = word[at]
        props.align = jc === 1 ? "center" : jc === 2 ? "right" : jc === 3 || jc === 4 ? "justify" : "left"
      }
      if (sprm === 0x460b) {
        // sprmPIlfo: part of a list (1-based index into the list formats)
        const ilfo = wv.getInt16(at, true)
        if (ilfo > 0) {
          const nfc = lsidNfc[lfoLsid[ilfo - 1]]
          props.list = { kind: nfc === undefined || nfc === 23 || nfc === 255 ? "ul" : "ol" }
        } else props.list = null
      }
    }
    return props
  }

  /* build paragraphs */
  const paragraphs = []
  let runs = []
  let fieldDepth = 0
  const fieldShowing = [] // per field: are we in the result part?
  const pushText = (text, props) => {
    const last = runs[runs.length - 1]
    const run = { text, b: !!props.b, i: !!props.i, u: !!props.u, s: !!props.s, size: props.size ?? null, color: props.color ?? null, bg: props.bg ?? null, font: props.font ?? null, vert: props.vert ?? null }
    if (last && !last.br && ["b", "i", "u", "s", "size", "color", "bg", "font", "vert"].every((k) => last[k] === run[k])) last.text += text
    else runs.push(run)
  }
  for (const { code, fc } of chars) {
    if (code === 0x13) {
      fieldDepth++
      fieldShowing.push(false)
      continue
    }
    if (code === 0x14) {
      if (fieldShowing.length) fieldShowing[fieldShowing.length - 1] = true
      continue
    }
    if (code === 0x15) {
      fieldDepth = Math.max(0, fieldDepth - 1)
      fieldShowing.pop()
      continue
    }
    if (fieldShowing.length && !fieldShowing[fieldShowing.length - 1]) continue // field code, not result
    if (code === 0x0d || code === 0x07) {
      const pap = paraProps(find(papRanges, fc))
      if (code === 0x07 && !pap.rowEnd) {
        // table cell: keep the row on one line, separated by tabs
        pushText("\t", {})
        continue
      }
      paragraphs.push({ align: pap.align ?? "left", list: pap.list ?? null, heading: pap.heading ?? 0, runs })
      runs = []
      continue
    }
    const props = charProps(find(chpRanges, fc))
    if (props.hidden) continue
    if (code === 0x0b) runs.push({ br: true })
    else if (code === 0x0c) {
      paragraphs.push({ align: "left", list: null, runs })
      runs = []
    } else if (code === 0x09) pushText("\t", props)
    else if (code === 0x1e) pushText("‑", props)
    else if (code === 0x1f) continue // optional hyphen
    else if (code === 0x01 || code === 0x08 || code === 0x05 || code < 0x09) continue // pictures, drawn objects, annotations
    else if (code === 0xa0) pushText(" ", props)
    else pushText(String.fromCharCode(code), props)
  }
  if (runs.length) paragraphs.push({ align: "left", list: null, runs })
  // tidy up: trailing tabs from table rows
  for (const para of paragraphs) {
    const last = para.runs[para.runs.length - 1]
    if (last?.text) last.text = last.text.replace(/\t+$/, "")
  }
  return paragraphs
}
