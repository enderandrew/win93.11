/*
  RTF for WordPad 93: a reader (RTF → paragraphs of runs → HTML) and a
  writer (editor blocks → RTF). Covers what WordPad itself handles: fonts,
  sizes, bold/italic/underline/strike, colors, highlight, super/subscript,
  alignment, bullets/numbering, line breaks, tabs, links, unicode, and
  embedded PNG/JPEG pictures.
*/
import { runsToHTML } from "./content.js"

const CP1252 = {
  0x80: "€", 0x82: "‚", 0x83: "ƒ", 0x84: "„", 0x85: "…", 0x86: "†", 0x87: "‡", 0x88: "ˆ", 0x89: "‰", 0x8a: "Š",
  0x8b: "‹", 0x8c: "Œ", 0x8e: "Ž", 0x91: "‘", 0x92: "’", 0x93: "“", 0x94: "”", 0x95: "•", 0x96: "–", 0x97: "—",
  0x98: "˜", 0x99: "™", 0x9a: "š", 0x9b: "›", 0x9c: "œ", 0x9e: "ž", 0x9f: "Ÿ",
}
const fromCP1252 = (byte) => CP1252[byte] ?? String.fromCharCode(byte)
const toCP1252 = Object.fromEntries(Object.entries(CP1252).map(([k, v]) => [v, Number(k)]))

// Destinations whose contents are never shown as text
const SKIP = new Set([
  "fonttbl", "colortbl", "stylesheet", "info", "header", "footer", "headerl", "headerr", "headerf", "footerl", "footerr",
  "footerf", "listtable", "listoverridetable", "rsidtbl", "generator", "xmlnstbl", "themedata", "colorschememapping",
  "latentstyles", "datastore", "pgdsctbl", "filetbl", "revtbl", "mmathPr", "fldinst", "object", "objdata", "bkmkstart",
  "bkmkend", "pntext", "pntxta", "pntxtb", "listtext", "footnote", "annotation", "atnid", "atnauthor", "xe", "tc",
  "nonshppict", "shpinst", "sp", "wgrffmtfilter", "panose", "falt", "pgptbl", "author", "operator", "title", "fchars", "lchars",
  "stylesheet", "protusertbl", "userprops", "docvar", "template", "listpicture", "ftnsep", "ftnsepc", "aftnsep", "aftnsepc",
])

function tokenize(src) {
  const tokens = []
  let i = 0
  const n = src.length
  while (i < n) {
    const c = src[i]
    if (c === "{") tokens.push({ t: "{" }), i++
    else if (c === "}") tokens.push({ t: "}" }), i++
    else if (c === "\\") {
      const d = src[i + 1]
      if (/[a-zA-Z]/.test(d)) {
        let j = i + 1
        while (j < n && /[a-zA-Z]/.test(src[j])) j++
        const word = src.slice(i + 1, j)
        let param = null
        const m = /^-?\d+/.exec(src.slice(j, j + 12))
        if (m) param = Number(m[0]), (j += m[0].length)
        if (src[j] === " ") j++
        tokens.push({ t: "cw", word, param })
        i = j
      } else if (d === "'") {
        tokens.push({ t: "hex", value: parseInt(src.substr(i + 2, 2), 16) })
        i += 4
      } else if (d === "*") tokens.push({ t: "star" }), (i += 2)
      else if (d === "\n" || d === "\r") tokens.push({ t: "cw", word: "par", param: null }), (i += 2)
      else {
        // escaped symbol: \\ \{ \} \~ \- \_
        const map = { "~": "\u00a0", "-": "", _: "\u2011" }
        tokens.push({ t: "text", value: map[d] ?? d })
        i += 2
      }
    } else if (c === "\r" || c === "\n") i++
    else {
      let j = i
      while (j < n && !"\\{}\r\n".includes(src[j])) j++
      tokens.push({ t: "text", value: src.slice(i, j) })
      i = j
    }
  }
  return tokens
}

const STAR_OK = new Set(["shppict", "pict", "fldinst", "pn"])

const freshChar = () => ({ b: false, i: false, u: false, s: false, size: 12, color: null, bg: null, font: null, vert: null })
const freshPara = () => ({ align: "left", list: null })

/** Parse RTF text into [{align, list, runs}] */
export function parseRTF(src) {
  const tokens = tokenize(src)
  const fonts = {}
  const colors = []
  const paragraphs = []
  let runs = []

  let state = { chr: freshChar(), par: freshPara(), skip: false, dest: null, uc: 1, href: null }
  const stack = []
  let skipChars = 0 // ANSI fallback characters to drop after \uN

  // font/color table parsing state
  let fontNum = null
  let fontName = ""
  let rgb = { r: 0, g: 0, b: 0 }
  let rgbSet = false

  // pictures
  let pict = null

  // fields (links)
  let fieldInst = ""

  const pushText = (text) => {
    if (!text) return
    const c = state.chr
    const last = runs[runs.length - 1]
    const run = { text, b: c.b, i: c.i, u: c.u, s: c.s, size: c.size, color: c.color, bg: c.bg, font: c.font, vert: c.vert, href: state.href }
    if (last && !last.br && !last.img && ["b", "i", "u", "s", "size", "color", "bg", "font", "vert", "href"].every((k) => last[k] === run[k])) {
      last.text += text
    } else runs.push(run)
  }
  const endParagraph = () => {
    paragraphs.push({ align: state.par.align, list: state.par.list, runs })
    runs = []
  }

  let afterStar = false
  for (let k = 0; k < tokens.length; k++) {
    const tok = tokens[k]
    if (tok.t === "{") {
      stack.push(state)
      state = { ...state, chr: { ...state.chr }, par: { ...state.par }, owner: null }
      afterStar = false
      continue
    }
    if (tok.t === "}") {
      // closing a destination
      if (state.dest === "fonttbl-entry" || (state.dest === "fonttbl" && fontNum !== null)) {
        if (fontNum !== null) fonts[fontNum] = fontName.replace(/;$/, "").trim()
        fontNum = null
        fontName = ""
      }
      if (state.owner === "pict" && pict) {
        const hex = pict.hex.replace(/[^0-9a-fA-F]/g, "")
        if (pict.type && hex.length) {
          const bytes = new Uint8Array(hex.length / 2)
          for (let p = 0; p < bytes.length; p++) bytes[p] = parseInt(hex.substr(p * 2, 2), 16)
          let bin = ""
          for (let p = 0; p < bytes.length; p += 0x8000) bin += String.fromCharCode(...bytes.subarray(p, p + 0x8000))
          const tw = (v) => (v ? v / 15 : null) // twips → px
          runs.push({
            img: {
              src: `data:image/${pict.type};base64,${btoa(bin)}`,
              width: tw(pict.goalw) && pict.scalex ? (tw(pict.goalw) * pict.scalex) / 100 : tw(pict.goalw) || pict.w,
              height: tw(pict.goalh) && pict.scaley ? (tw(pict.goalh) * pict.scaley) / 100 : tw(pict.goalh) || pict.h,
            },
          })
        }
        pict = null
      }
      if (state.owner === "fldinst") {
        const m = /HYPERLINK\s+"([^"]+)"/i.exec(fieldInst)
        // applies to the fldrslt sibling that follows
        const parent = stack[stack.length - 1]
        if (parent) parent.pendingHref = m ? m[1] : null
        fieldInst = ""
      }
      state = stack.pop() ?? state
      continue
    }
    if (tok.t === "star") {
      afterStar = true
      continue
    }
    if (state.skip) {
      afterStar = false
      continue
    }
    if (afterStar) {
      afterStar = false
      if (!(tok.t === "cw" && STAR_OK.has(tok.word))) {
        state.skip = true // an optional destination we don't know: ignore it
        continue
      }
    }

    // Inside the font table
    if (state.dest === "fonttbl") {
      if (tok.t === "cw" && tok.word === "f") {
        if (fontNum !== null) fonts[fontNum] = fontName.replace(/;$/, "").trim()
        fontNum = tok.param
        fontName = ""
      } else if (tok.t === "text") {
        fontName += tok.value
        if (fontName.includes(";")) {
          if (fontNum !== null) fonts[fontNum] = fontName.split(";")[0].trim()
          fontNum = null
          fontName = ""
        }
      }
      if (tok.t === "cw" && SKIP.has(tok.word) && tok.word !== "fonttbl") state.skip = true
      continue
    }
    // Inside the color table
    if (state.dest === "colortbl") {
      if (tok.t === "cw") {
        if (tok.word === "red") (rgb.r = tok.param), (rgbSet = true)
        if (tok.word === "green") (rgb.g = tok.param), (rgbSet = true)
        if (tok.word === "blue") (rgb.b = tok.param), (rgbSet = true)
      } else if (tok.t === "text") {
        for (const ch of tok.value) {
          if (ch === ";") {
            colors.push(rgbSet ? [rgb.r, rgb.g, rgb.b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase() : null)
            rgb = { r: 0, g: 0, b: 0 }
            rgbSet = false
          }
        }
      }
      continue
    }
    if (state.dest === "pict") {
      if (tok.t === "cw") {
        const w = tok.word
        if (w === "pngblip") pict.type = "png"
        else if (w === "jpegblip") pict.type = "jpeg"
        else if (w === "picwgoal") pict.goalw = tok.param
        else if (w === "pichgoal") pict.goalh = tok.param
        else if (w === "picw") pict.w = tok.param
        else if (w === "pich") pict.h = tok.param
        else if (w === "picscalex") pict.scalex = tok.param
        else if (w === "picscaley") pict.scaley = tok.param
        else if (w === "bin") {
          // raw binary isn't supported; skip the picture
          pict.type = null
        }
      } else if (tok.t === "text") pict.hex += tok.value
      continue
    }
    if (state.dest === "fldinst") {
      if (tok.t === "text") fieldInst += tok.value
      continue
    }
    if (tok.t === "cw") {
      const { word, param } = tok
      const on = param === null || param !== 0
      switch (word) {
        case "fonttbl":
          state.dest = "fonttbl"
          break
        case "colortbl":
          state.dest = "colortbl"
          break
        case "pict":
          state.dest = state.owner = "pict"
          pict = { hex: "", type: null }
          break
        case "shppict":
          break
        case "fldinst":
          state.dest = state.owner = "fldinst"
          fieldInst = ""
          break
        case "fldrslt":
          state.href = stack[stack.length - 1]?.pendingHref ?? null
          break
        case "par":
          endParagraph()
          break
        case "sect":
        case "page":
          endParagraph()
          break
        case "line":
          runs.push({ br: true })
          break
        case "tab":
          pushText("\t")
          break
        case "cell":
          pushText("\t")
          break
        case "row":
          endParagraph()
          break
        case "emdash": pushText("—"); break
        case "endash": pushText("–"); break
        case "bullet": pushText("•"); break
        case "lquote": pushText("‘"); break
        case "rquote": pushText("’"); break
        case "ldblquote": pushText("“"); break
        case "rdblquote": pushText("”"); break
        case "emspace": case "enspace": case "qmspace": pushText(" "); break
        case "pard":
          state.par = freshPara()
          break
        case "plain":
          state.chr = freshChar()
          break
        case "ql": state.par.align = "left"; break
        case "qc": state.par.align = "center"; break
        case "qr": state.par.align = "right"; break
        case "qj": state.par.align = "justify"; break
        case "b": state.chr.b = on; break
        case "i": state.chr.i = on; break
        case "ul": case "uld": case "uldb": case "ulw": case "ulth": case "uldash": case "ulwave":
          state.chr.u = on
          break
        case "ulnone": state.chr.u = false; break
        case "strike": case "striked": state.chr.s = on; break
        case "super": state.chr.vert = "super"; break
        case "sub": state.chr.vert = "sub"; break
        case "nosupersub": state.chr.vert = null; break
        case "fs": state.chr.size = param / 2; break
        case "f": state.chr.font = fonts[param] ?? null; break
        case "cf": state.chr.color = colors[param] ?? null; break
        case "highlight": case "cb": case "chcbpat":
          state.chr.bg = param ? colors[param] ?? null : null
          break
        case "uc": state.uc = param; break
        case "u": {
          let code = param < 0 ? param + 65536 : param
          pushText(String.fromCharCode(code))
          skipChars = state.uc
          break
        }
        // WordPad / Word list markers
        case "pnlvlblt":
          state.par.list = { kind: "ul" }
          break
        case "pnlvlbody": case "pndec":
          state.par.list = { kind: "ol" }
          break
        case "ls":
          state.par.list = { kind: "ul", ls: param } // refined after parsing, from the list table
          break
        default:
          if (SKIP.has(word)) state.skip = true
      }
      continue
    }
    if (tok.t === "hex") {
      if (skipChars > 0) {
        skipChars--
        continue
      }
      pushText(fromCP1252(tok.value))
      continue
    }
    if (tok.t === "text") {
      let text = tok.value
      if (skipChars > 0) {
        const drop = Math.min(skipChars, text.length)
        text = text.slice(drop)
        skipChars -= drop
      }
      pushText(text)
    }
  }
  if (runs.length) endParagraph()

  // Turn the font and color of the default run into "no override"
  return paragraphs
}

/* Word and LibreOffice describe lists in a \listtable, and paragraphs point
   at them with \lsN. Find whether each list's first level is numbered. */
function refineLists(src, paragraphs) {
  const listNfc = {}
  const starts = [...src.matchAll(/\{\\list\\/g)].map((m) => m.index)
  starts.forEach((start, k) => {
    const chunk = src.slice(start, starts[k + 1] ?? start + 20000)
    const id = /\\listid(-?\d+)/.exec(chunk)
    const nfc = /\\levelnfc(\d+)/.exec(chunk)
    if (id && nfc) listNfc[id[1]] = Number(nfc[1])
  })
  const lsToList = {}
  for (const m of src.matchAll(/\\listoverride\\listid(-?\d+)[^{}]*?\\ls(\d+)/g)) lsToList[m[2]] = m[1]
  for (const p of paragraphs) {
    if (p.list?.ls === undefined) continue
    const nfc = listNfc[lsToList[p.list.ls]]
    p.list = { kind: nfc === undefined || nfc === 23 || nfc === 255 ? "ul" : "ol" }
  }
  return paragraphs
}

export function rtfToHTML(src) {
  const paragraphs = refineLists(src, parseRTF(src))
  // Drop an empty last paragraph that's just the trailing \par
  while (paragraphs.length > 1 && paragraphs[paragraphs.length - 1].runs.length === 0) paragraphs.pop()
  for (const p of paragraphs) {
    // table rows end with a tab from their last \cell
    const last = p.runs[p.runs.length - 1]
    if (last?.text) last.text = last.text.replace(/\t+$/, "")
  }
  return runsToHTML(paragraphs)
}

/* ---------------- writer ---------------- */

function escapeRTF(text) {
  let out = ""
  for (const ch of text) {
    const code = ch.codePointAt(0)
    if (ch === "\\" || ch === "{" || ch === "}") out += "\\" + ch
    else if (ch === "\t") out += "\\tab "
    else if (ch === "\u00a0") out += "\\~"
    else if (code < 0x80) out += ch
    else if (toCP1252[ch] !== undefined) out += "\\'" + toCP1252[ch].toString(16)
    else if (code <= 0xff && code >= 0xa0) out += "\\'" + code.toString(16)
    else if (code > 0xffff) {
      // surrogate pair: write both halves
      const hi = Math.floor((code - 0x10000) / 0x400) + 0xd800
      const lo = ((code - 0x10000) % 0x400) + 0xdc00
      out += `\\u${hi - 65536}?\\u${lo - 65536}?`
    } else out += `\\u${code > 32767 ? code - 65536 : code}?`
  }
  return out
}

function dataURLToHex(src) {
  const m = /^data:image\/(png|jpe?g);base64,(.*)$/i.exec(src)
  if (!m) return null
  const bin = atob(m[2])
  let hex = ""
  for (let i = 0; i < bin.length; i++) {
    hex += bin.charCodeAt(i).toString(16).padStart(2, "0")
    if (i % 64 === 63) hex += "\n"
  }
  return { type: m[1].toLowerCase().startsWith("jp") ? "jpegblip" : "pngblip", hex }
}

/** blocks from extractBlocks() → RTF text */
export function blocksToRTF(blocks, { defaultFont = "Times New Roman" } = {}) {
  const fonts = [defaultFont]
  const colors = [] // index 1..n in RTF (0 is "auto")
  const fontIndex = (name) => {
    const f = name || defaultFont
    let i = fonts.indexOf(f)
    if (i < 0) i = fonts.push(f) - 1
    return i
  }
  const colorIndex = (hex) => {
    if (!hex) return 0
    let i = colors.indexOf(hex)
    if (i < 0) i = colors.push(hex) - 1
    return i + 1
  }

  let body = ""
  const hasBullets = blocks.some((b) => b.list)
  for (const block of blocks) {
    if (block.type === "hr") {
      body += "\\pard\\brdrb\\brdrs\\brdrw10\\brsp20 \\par\n"
      continue
    }
    let para = "\\pard"
    if (block.align === "center") para += "\\qc"
    else if (block.align === "right") para += "\\qr"
    else if (block.align === "justify") para += "\\qj"
    if (block.list) {
      if (block.list.kind === "ul") {
        para += "\\fi-360\\li720{\\pntext\\f" + fontIndex("Symbol") + "\\'B7\\tab}{\\*\\pn\\pnlvlblt\\pnf" + fontIndex("Symbol") + "\\pnindent360{\\pntxtb\\'B7}}"
      } else {
        para += `\\fi-360\\li720{\\pntext ${block.list.n}.\\tab}{\\*\\pn\\pnlvlbody\\pndec\\pnstart1\\pnindent360{\\pntxta .}}`
      }
    }
    para += " "
    for (const r of block.runs) {
      if (r.br) {
        para += "\\line "
        continue
      }
      if (r.img) {
        const pic = dataURLToHex(r.img.src)
        if (pic) {
          const w = Math.round(r.img.width * 15)
          const h = Math.round(r.img.height * 15)
          para += `{\\pict\\${pic.type}\\picw${Math.round(r.img.width)}\\pich${Math.round(r.img.height)}\\picwgoal${w}\\pichgoal${h}\n${pic.hex}}`
        } else para += escapeRTF("[picture]")
        continue
      }
      let fmt = `\\f${fontIndex(r.font)}\\fs${Math.round((r.size || 12) * 2)}`
      if (r.b) fmt += "\\b"
      if (r.i) fmt += "\\i"
      if (r.u) fmt += "\\ul"
      if (r.s) fmt += "\\strike"
      if (r.vert === "super") fmt += "\\super"
      if (r.vert === "sub") fmt += "\\sub"
      const cf = colorIndex(r.color)
      if (cf) fmt += `\\cf${cf}`
      if (r.bg) fmt += `\\highlight${colorIndex(r.bg)}`
      const text = `{${fmt} ${escapeRTF(r.text)}}`
      if (r.href) {
        const link = r.href.replace(/[\\{}"]/g, "")
        para += `{\\field{\\*\\fldinst{HYPERLINK "${link}"}}{\\fldrslt{\\ul\\cf${colorIndex("0000FF")} ${text}}}}`
      } else para += text
    }
    body += para + "\\par\n"
  }
  void hasBullets

  const fonttbl = fonts
    .map((f, i) => {
      const family = f === "Symbol" || f === "Wingdings" ? "tech" : /mono|courier|consol/i.test(f) ? "modern" : /sans|arial|verdana|tahoma|helvetica|comic|impact|trebuchet/i.test(f) ? "swiss" : "roman"
      return `{\\f${i}\\f${family}\\fcharset${family === "tech" ? 2 : 0} ${f};}`
    })
    .join("")
  const colortbl = ";" + colors.map((h) => `\\red${parseInt(h.slice(0, 2), 16)}\\green${parseInt(h.slice(2, 4), 16)}\\blue${parseInt(h.slice(4, 6), 16)};`).join("")

  return (
    `{\\rtf1\\ansi\\ansicpg1252\\deff0\\uc1{\\fonttbl${fonttbl}}\n{\\colortbl${colortbl}}\n` +
    `{\\*\\generator WordPad 93 (now with 93% more pad);}\\viewkind4\\pard\n` +
    body +
    "}\n"
  )
}
