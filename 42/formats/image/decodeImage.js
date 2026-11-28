// Image formats the browser can't show by itself, turned into something it
// can (a PNG blob URL).
//
//   const url = await imageURL(blob, filename)   // native types pass through
//
// Built in (no download): TGA, PCX, PSD (the flattened image), QOI,
// PBM/PGM/PPM/PNM/PAM, XBM, XPM, Amiga IFF (ILBM/PBM, including HAM and EHB)
// and Mac ICNS.
// Loaded from /c/libs when first needed: TIFF (UTIF.js + pako), HEIC/HEIF
// (libheif) and JPEG XL (jSquash).

const LIBS = {
  utif: "/c/libs/utif/3.1.0/UTIF.js",
  pako: "/c/libs/pako/1.0.11/pako_inflate.min.js",
  libheif: "/c/libs/libheif/1.23.5/libheif-bundle.mjs",
  jxl: "/c/libs/jsquash-jxl/1.3.0/decode.js",
}

const NATIVE = new Set(["png", "apng", "jpg", "jpeg", "jpe", "jfif", "pjpeg", "pjp", "gif", "webp", "avif", "bmp", "dib", "ico", "cur", "svg", "svgz"])

/* ---------------- output ---------------- */

function toCanvas(width, height, rgba) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  const data = rgba instanceof ImageData ? rgba : new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, width * height * 4), width, height)
  ctx.putImageData(data, 0, 0)
  return canvas
}

const canvasURL = (canvas) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("Could not encode the image"))), "image/png"),
  )

class Bytes {
  constructor(buffer) {
    this.u8 = new Uint8Array(buffer)
    this.dv = new DataView(this.u8.buffer, this.u8.byteOffset, this.u8.byteLength)
    this.pos = 0
  }
  get length() {
    return this.u8.length
  }
  ascii(at, len) {
    let s = ""
    for (let i = 0; i < len; i++) s += String.fromCharCode(this.u8[at + i])
    return s
  }
}

const fail = (msg) => {
  throw new Error(msg)
}

/* ---------------- TGA ---------------- */

function decodeTGA(buf) {
  const b = new Bytes(buf)
  const u = b.u8
  const idLen = u[0]
  const cmapType = u[1]
  const type = u[2]
  const cmapStart = b.dv.getUint16(3, true)
  const cmapLen = b.dv.getUint16(5, true)
  const cmapDepth = u[7]
  const w = b.dv.getUint16(12, true)
  const h = b.dv.getUint16(14, true)
  const depth = u[16]
  const desc = u[17]
  if (![1, 2, 3, 9, 10, 11].includes(type) || !w || !h) fail("Not a TGA image")
  let p = 18 + idLen
  // palette
  const cmap = []
  if (cmapType) {
    const bpe = Math.ceil(cmapDepth / 8)
    for (let i = 0; i < cmapLen; i++) {
      cmap[cmapStart + i] = readPixel(u, p + i * bpe, cmapDepth)
    }
    p += cmapLen * bpe
  }
  const bpp = Math.ceil(depth / 8)
  const count = w * h
  // unpack RLE into raw pixels
  let raw
  if (type >= 9) {
    raw = new Uint8Array(count * bpp)
    let o = 0
    while (o < raw.length && p < u.length) {
      const c = u[p++]
      const n = (c & 0x7f) + 1
      if (c & 0x80) {
        for (let i = 0; i < n; i++) for (let k = 0; k < bpp; k++) raw[o + i * bpp + k] = u[p + k]
        p += bpp
      } else {
        raw.set(u.subarray(p, p + n * bpp), o)
        p += n * bpp
      }
      o += n * bpp
    }
  } else raw = u.subarray(p, p + count * bpp)

  const out = new Uint8Array(count * 4)
  const top = desc & 0x20
  const right = desc & 0x10
  let anyAlpha = false
  for (let i = 0; i < count; i++) {
    let px
    if (type === 1 || type === 9) px = cmap[raw[i * bpp] | (bpp > 1 ? raw[i * bpp + 1] << 8 : 0)] ?? [0, 0, 0, 255]
    else if (type === 3 || type === 11) px = [raw[i * bpp], raw[i * bpp], raw[i * bpp], bpp > 1 ? raw[i * bpp + 1] : 255]
    else px = readPixel(raw, i * bpp, depth)
    const x = i % w
    const y = Math.floor(i / w)
    const dx = right ? w - 1 - x : x
    const dy = top ? y : h - 1 - y
    const o = (dy * w + dx) * 4
    out[o] = px[0]
    out[o + 1] = px[1]
    out[o + 2] = px[2]
    out[o + 3] = px[3]
    if (px[3]) anyAlpha = true
  }
  // lots of 32-bit TGAs leave alpha at 0 everywhere: show them anyway
  if (!anyAlpha) for (let i = 3; i < out.length; i += 4) out[i] = 255
  return toCanvas(w, h, out)
}

function readPixel(u, i, depth) {
  if (depth === 15 || depth === 16) {
    const v = u[i] | (u[i + 1] << 8)
    return [((v >> 10) & 31) * 8.226, ((v >> 5) & 31) * 8.226, (v & 31) * 8.226, depth === 16 && !(v & 0x8000) ? 255 : 255]
  }
  if (depth === 24) return [u[i + 2], u[i + 1], u[i], 255]
  if (depth === 32) return [u[i + 2], u[i + 1], u[i], u[i + 3]]
  return [u[i], u[i], u[i], 255]
}

/* ---------------- PCX ---------------- */

const EGA = [0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555, 0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff]

function decodePCX(buf) {
  const b = new Bytes(buf)
  const u = b.u8
  if (u[0] !== 10) fail("Not a PCX image")
  const bpp = u[3]
  const w = b.dv.getUint16(8, true) - b.dv.getUint16(4, true) + 1
  const h = b.dv.getUint16(10, true) - b.dv.getUint16(6, true) + 1
  const planes = u[65]
  const bpl = b.dv.getUint16(66, true)
  const rle = u[2] === 1
  const lineLen = planes * bpl
  const data = new Uint8Array(lineLen * h)
  let p = 128
  if (rle) {
    let o = 0
    while (o < data.length && p < u.length) {
      let c = u[p++]
      let n = 1
      if ((c & 0xc0) === 0xc0) {
        n = c & 0x3f
        c = u[p++]
      }
      data.fill(c, o, Math.min(data.length, o + n))
      o += n
    }
  } else data.set(u.subarray(p, p + data.length))

  let palette
  if (bpp === 8 && planes === 1 && u[u.length - 769] === 12) {
    const at = u.length - 768
    palette = Array.from({ length: 256 }, (_, i) => [u[at + i * 3], u[at + i * 3 + 1], u[at + i * 3 + 2]])
  } else {
    const header = Array.from({ length: 16 }, (_, i) => [u[16 + i * 3], u[17 + i * 3], u[18 + i * 3]])
    const blank = header.every(([r, g, bl]) => !r && !g && !bl)
    palette = blank ? EGA.map((c) => [c >> 16, (c >> 8) & 255, c & 255]) : header
  }
  if (bpp === 1 && planes === 1) palette = [[0, 0, 0], [255, 255, 255]]

  const out = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    const line = y * lineLen
    for (let x = 0; x < w; x++) {
      let rgb
      if (bpp === 8 && planes >= 3) rgb = [data[line + x], data[line + bpl + x], data[line + 2 * bpl + x]]
      else if (bpp === 8) rgb = palette[data[line + x]]
      else if (bpp === 4 && planes === 1) rgb = palette[(data[line + (x >> 1)] >> (x & 1 ? 0 : 4)) & 15]
      else if (bpp === 2 && planes === 1) rgb = palette[(data[line + (x >> 2)] >> (6 - (x & 3) * 2)) & 3]
      else {
        // planar, 1 bit per plane (EGA 16 colors, or mono)
        let idx = 0
        for (let pl = 0; pl < planes; pl++) idx |= ((data[line + pl * bpl + (x >> 3)] >> (7 - (x & 7))) & 1) << pl
        rgb = palette[idx] ?? [0, 0, 0]
      }
      const o = (y * w + x) * 4
      out[o] = rgb[0]
      out[o + 1] = rgb[1]
      out[o + 2] = rgb[2]
      out[o + 3] = 255
    }
  }
  return toCanvas(w, h, out)
}

/* ---------------- PSD (the flattened, composite image) ---------------- */

function decodePSD(buf) {
  const b = new Bytes(buf)
  const dv = b.dv
  if (b.ascii(0, 4) !== "8BPS") fail("Not a Photoshop image")
  const psb = dv.getUint16(4) === 2
  const channels = dv.getUint16(12)
  const h = dv.getUint32(14)
  const w = dv.getUint32(18)
  const depth = dv.getUint16(22)
  const mode = dv.getUint16(24)
  let p = 26
  const cmLen = dv.getUint32(p)
  const palette = b.u8.subarray(p + 4, p + 4 + cmLen)
  p += 4 + cmLen
  p += 4 + dv.getUint32(p) // image resources
  p += psb ? 8 + Number(dv.getBigUint64(p)) : 4 + dv.getUint32(p) // layers: not needed
  const compression = dv.getUint16(p)
  p += 2
  const bytesPerSample = depth === 1 ? 1 : depth / 8
  const rowBytes = depth === 1 ? Math.ceil(w / 8) : w * bytesPerSample
  const plane = rowBytes * h
  const planes = Math.min(channels, mode === 4 ? 5 : 4)
  const data = new Uint8Array(plane * planes)
  if (compression === 0) data.set(b.u8.subarray(p, p + data.length))
  else if (compression === 1) {
    const counts = []
    const step = psb ? 4 : 2
    for (let i = 0; i < channels * h; i++) counts.push(psb ? dv.getUint32(p + i * step) : dv.getUint16(p + i * step))
    p += channels * h * step
    for (let row = 0; row < planes * h; row++) {
      const end = p + counts[row]
      let o = row * rowBytes
      const stop = o + rowBytes
      while (p < end && o < stop) {
        const n = (b.u8[p] << 24) >> 24
        p++
        if (n >= 0) {
          data.set(b.u8.subarray(p, p + n + 1), o)
          p += n + 1
          o += n + 1
        } else if (n !== -128) {
          data.fill(b.u8[p++], o, o + 1 - n)
          o += 1 - n
        }
      }
      p = end
    }
    // skip the rows of channels we didn't read
  } else fail("This Photoshop file is saved with ZIP compression, which isn't supported yet")

  const sample = (ch, i) => {
    const at = ch * plane + i * bytesPerSample
    if (depth === 16) return data[at]
    if (depth === 32) return Math.max(0, Math.min(255, new DataView(data.buffer).getFloat32(at) * 255))
    return data[at]
  }
  const out = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    let r
    let g
    let bl
    let a = 255
    if (mode === 3) {
      ;[r, g, bl] = [sample(0, i), sample(1, i), sample(2, i)]
      if (channels > 3) a = sample(3, i)
    } else if (mode === 1 || mode === 8) {
      r = g = bl = sample(0, i)
      if (channels > 1) a = sample(1, i)
    } else if (mode === 0) {
      const y = Math.floor(i / w)
      const x = i % w
      r = g = bl = (data[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1 ? 0 : 255
    } else if (mode === 2) {
      const idx = data[i]
      ;[r, g, bl] = [palette[idx], palette[idx + 256], palette[idx + 512]]
    } else if (mode === 4) {
      const [c, m, y, k] = [0, 1, 2, 3].map((ch) => 255 - sample(ch, i))
      r = 255 - Math.min(255, c + k)
      g = 255 - Math.min(255, m + k)
      bl = 255 - Math.min(255, y + k)
      if (channels > 4) a = sample(4, i)
    } else if (mode === 9) {
      // Lab, roughly
      const L = (sample(0, i) / 255) * 100
      const A = sample(1, i) - 128
      const B = sample(2, i) - 128
      ;[r, g, bl] = labToRgb(L, A, B)
    } else fail("Unsupported Photoshop color mode")
    const o = i * 4
    out[o] = r
    out[o + 1] = g
    out[o + 2] = bl
    out[o + 3] = a
  }
  return toCanvas(w, h, out)
}

function labToRgb(L, A, B) {
  let y = (L + 16) / 116
  let x = A / 500 + y
  let z = y - B / 200
  ;[x, y, z] = [x, y, z].map((v) => (v ** 3 > 0.008856 ? v ** 3 : (v - 16 / 116) / 7.787))
  x *= 0.95047
  z *= 1.08883
  const lin = [x * 3.2406 + y * -1.5372 + z * -0.4986, x * -0.9689 + y * 1.8758 + z * 0.0415, x * 0.0557 + y * -0.204 + z * 1.057]
  return lin.map((v) => Math.max(0, Math.min(255, (v > 0.0031308 ? 1.055 * v ** (1 / 2.4) - 0.055 : 12.92 * v) * 255)))
}

/* ---------------- QOI ---------------- */

function decodeQOI(buf) {
  const b = new Bytes(buf)
  if (b.ascii(0, 4) !== "qoif") fail("Not a QOI image")
  const w = b.dv.getUint32(4)
  const h = b.dv.getUint32(8)
  const u = b.u8
  const out = new Uint8Array(w * h * 4)
  const index = new Uint8Array(64 * 4)
  let [r, g, bl, a] = [0, 0, 0, 255]
  let p = 14
  let run = 0
  for (let o = 0; o < out.length; o += 4) {
    if (run > 0) run--
    else {
      const c = u[p++]
      if (c === 0xfe) [r, g, bl] = [u[p++], u[p++], u[p++]]
      else if (c === 0xff) [r, g, bl, a] = [u[p++], u[p++], u[p++], u[p++]]
      else if ((c & 0xc0) === 0x00) [r, g, bl, a] = index.subarray(c * 4, c * 4 + 4)
      else if ((c & 0xc0) === 0x40) {
        r = (r + ((c >> 4) & 3) - 2) & 255
        g = (g + ((c >> 2) & 3) - 2) & 255
        bl = (bl + (c & 3) - 2) & 255
      } else if ((c & 0xc0) === 0x80) {
        const c2 = u[p++]
        const dg = (c & 0x3f) - 32
        r = (r + dg - 8 + ((c2 >> 4) & 15)) & 255
        g = (g + dg) & 255
        bl = (bl + dg - 8 + (c2 & 15)) & 255
      } else run = c & 0x3f
      const hash = ((r * 3 + g * 5 + bl * 7 + a * 11) % 64) * 4
      index[hash] = r
      index[hash + 1] = g
      index[hash + 2] = bl
      index[hash + 3] = a
    }
    out[o] = r
    out[o + 1] = g
    out[o + 2] = bl
    out[o + 3] = a
  }
  return toCanvas(w, h, out)
}

/* ---------------- Netpbm: PBM, PGM, PPM, PAM ---------------- */

function decodePNM(buf) {
  const u = new Uint8Array(buf)
  const magic = String.fromCharCode(u[0], u[1])
  if (!/^P[1-7]$/.test(magic)) fail("Not a Netpbm image")
  let p = 2
  const isSpace = (c) => c === 32 || c === 9 || c === 10 || c === 13
  const token = () => {
    for (;;) {
      while (p < u.length && isSpace(u[p])) p++
      if (u[p] === 35) while (p < u.length && u[p] !== 10) p++
      else break
    }
    let s = ""
    while (p < u.length && !isSpace(u[p])) s += String.fromCharCode(u[p++])
    return s
  }
  let w
  let h
  let max = 1
  let depth = 1
  if (magic === "P7") {
    const header = {}
    for (let line = ""; ; ) {
      const t = token()
      if (t === "ENDHDR" || !t) break
      header[t] = token()
      line = t
    }
    w = +header.WIDTH
    h = +header.HEIGHT
    depth = +header.DEPTH
    max = +header.MAXVAL
  } else {
    w = +token()
    h = +token()
    if (magic !== "P1" && magic !== "P4") max = +token()
    depth = magic === "P3" || magic === "P6" ? 3 : 1
  }
  p++ // the single whitespace before binary data
  const out = new Uint8Array(w * h * 4)
  const scale = 255 / max
  const wide = max > 255
  const ascii = ["P1", "P2", "P3"].includes(magic)
  let at = p
  const next = () => {
    if (ascii) {
      p = at
      const t = token()
      at = p
      return +t
    }
    if (wide) {
      const v = (u[at] << 8) | u[at + 1]
      at += 2
      return v
    }
    return u[at++]
  }
  for (let i = 0; i < w * h; i++) {
    const o = i * 4
    if (magic === "P4") {
      const y = Math.floor(i / w)
      const x = i % w
      const bit = (u[p + y * Math.ceil(w / 8) + (x >> 3)] >> (7 - (x & 7))) & 1
      out[o] = out[o + 1] = out[o + 2] = bit ? 0 : 255
      out[o + 3] = 255
      continue
    }
    if (magic === "P1") {
      // ASCII bits can be written without spaces
      while (at < u.length && u[at] !== 48 && u[at] !== 49) at++
      const v = u[at++] === 49
      out[o] = out[o + 1] = out[o + 2] = v ? 0 : 255
      out[o + 3] = 255
      continue
    }
    const vals = Array.from({ length: depth }, next).map((v) => v * scale)
    if (depth >= 3) [out[o], out[o + 1], out[o + 2]] = vals
    else out[o] = out[o + 1] = out[o + 2] = vals[0]
    out[o + 3] = depth === 4 ? vals[3] : depth === 2 ? vals[1] : 255
  }
  return toCanvas(w, h, out)
}

/* ---------------- XBM / XPM ---------------- */

function decodeXBM(text) {
  const w = +(/_width\s+(\d+)/.exec(text)?.[1] ?? fail("Not an XBM image"))
  const h = +/_height\s+(\d+)/.exec(text)?.[1]
  const bytes = [...text.slice(text.indexOf("{")).matchAll(/0x([0-9a-f]+)/gi)].map((m) => Number.parseInt(m[1], 16))
  const row = Math.ceil(w / 8)
  const out = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const on = (bytes[y * row + (x >> 3)] >> (x & 7)) & 1
      const o = (y * w + x) * 4
      out[o] = out[o + 1] = out[o + 2] = on ? 0 : 255
      out[o + 3] = 255
    }
  return toCanvas(w, h, out)
}

function cssColor(name) {
  const ctx = document.createElement("canvas").getContext("2d")
  ctx.fillStyle = "#000"
  ctx.fillStyle = name
  ctx.fillRect(0, 0, 1, 1)
  return ctx.getImageData(0, 0, 1, 1).data
}

function decodeXPM(text) {
  const strings = [...text.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1])
  if (!strings.length) fail("Not an XPM image")
  const [w, h, ncolors, cpp] = strings[0].trim().split(/\s+/).map(Number)
  const colors = {}
  for (let i = 1; i <= ncolors; i++) {
    const line = strings[i]
    const key = line.slice(0, cpp)
    const m = /(?:^|\s)c\s+(.+?)(?:\s+(?:m|s|g4|g)\s|$)/.exec(line.slice(cpp)) ?? /(?:^|\s)(?:m|g4|g)\s+(\S+)/.exec(line.slice(cpp))
    const value = m?.[1]?.trim() ?? "black"
    colors[key] = /^none$/i.test(value) ? [0, 0, 0, 0] : value.startsWith("#") && value.length === 13 ? [1, 5, 9].map((s) => Number.parseInt(value.slice(s, s + 2), 16)).concat(255) : [...cssColor(value)]
  }
  const out = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    const row = strings[1 + ncolors + y] ?? ""
    for (let x = 0; x < w; x++) {
      const c = colors[row.slice(x * cpp, x * cpp + cpp)] ?? [0, 0, 0, 0]
      out.set(c, (y * w + x) * 4)
    }
  }
  return toCanvas(w, h, out)
}

/* ---------------- Amiga IFF: ILBM and PBM ---------------- */

function decodeILBM(buf) {
  const b = new Bytes(buf)
  const dv = b.dv
  if (b.ascii(0, 4) !== "FORM") fail("Not an IFF file")
  const kind = b.ascii(8, 4)
  if (kind !== "ILBM" && kind !== "PBM ") fail(`This IFF file is ${kind.trim()}, not a picture`)
  let p = 12
  let bmhd
  let cmap = []
  let camg = 0
  let body
  while (p + 8 <= b.length) {
    const id = b.ascii(p, 4)
    const len = dv.getUint32(p + 4)
    const at = p + 8
    if (id === "BMHD") {
      bmhd = { w: dv.getUint16(at), h: dv.getUint16(at + 2), planes: b.u8[at + 8], masking: b.u8[at + 9], compression: b.u8[at + 10], transparent: dv.getUint16(at + 12) }
    } else if (id === "CMAP") {
      for (let i = 0; i + 2 < len; i += 3) cmap.push([b.u8[at + i], b.u8[at + i + 1], b.u8[at + i + 2]])
    } else if (id === "CAMG") camg = dv.getUint32(at)
    else if (id === "BODY") body = b.u8.subarray(at, at + len)
    p = at + len + (len & 1)
  }
  if (!bmhd || !body) fail("This IFF picture is missing its header or body")
  const { w, h, planes, masking, compression } = bmhd
  const ham = (camg & 0x800) !== 0
  const ehb = (camg & 0x80) !== 0
  if (ehb && cmap.length <= 32) cmap = cmap.concat(cmap.map(([r, g, bl]) => [r >> 1, g >> 1, bl >> 1]))
  // 4-bit palettes stored as 0x?0: stretch to the full range
  if (cmap.length && cmap.every((c) => c.every((v) => (v & 15) === 0))) cmap = cmap.map((c) => c.map((v) => v | (v >> 4)))

  const chunky = kind === "PBM "
  const rowBytes = chunky ? w + (w & 1) : ((w + 15) >> 4) * 2
  const rowPlanes = chunky ? 1 : planes + (masking === 1 ? 1 : 0)
  const need = rowBytes * rowPlanes * h
  let data = body
  if (compression === 1) {
    data = new Uint8Array(need)
    let i = 0
    let o = 0
    while (o < need && i < body.length) {
      const n = (body[i++] << 24) >> 24
      if (n >= 0) {
        data.set(body.subarray(i, i + n + 1), o)
        i += n + 1
        o += n + 1
      } else if (n !== -128) {
        data.fill(body[i++], o, o + 1 - n)
        o += 1 - n
      }
    }
  }
  const out = new Uint8Array(w * h * 4)
  const hamBits = planes - 2
  for (let y = 0; y < h; y++) {
    let [r, g, bl] = cmap[0] ?? [0, 0, 0]
    for (let x = 0; x < w; x++) {
      let idx
      if (chunky) idx = data[y * rowBytes + x]
      else {
        idx = 0
        const base = y * rowBytes * rowPlanes
        for (let pl = 0; pl < planes; pl++) idx |= ((data[base + pl * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1) << pl
      }
      let rgb
      if (planes === 24) rgb = [idx & 255, (idx >> 8) & 255, (idx >> 16) & 255]
      else if (ham) {
        const ctl = idx >> hamBits
        const v = idx & ((1 << hamBits) - 1)
        const full = (v << (8 - hamBits)) | (v >> (2 * hamBits - 8))
        if (ctl === 0) [r, g, bl] = cmap[v] ?? [0, 0, 0]
        else if (ctl === 1) bl = full
        else if (ctl === 2) r = full
        else g = full
        rgb = [r, g, bl]
      } else rgb = cmap.length ? cmap[idx] ?? [0, 0, 0] : [idx, idx, idx]
      const o = (y * w + x) * 4
      out[o] = rgb[0]
      out[o + 1] = rgb[1]
      out[o + 2] = rgb[2]
      out[o + 3] = masking === 2 && idx === bmhd.transparent ? 0 : 255
    }
  }
  return toCanvas(w, h, out)
}

/* ---------------- Mac ICNS ---------------- */

async function decodeICNS(buf) {
  const b = new Bytes(buf)
  if (b.ascii(0, 4) !== "icns") fail("Not an ICNS icon")
  let best
  for (let p = 8; p + 8 <= b.length; ) {
    const len = b.dv.getUint32(p + 4)
    if (len < 8) break
    const data = b.u8.subarray(p + 8, p + len)
    const png = data[0] === 0x89 && data[1] === 0x50
    if (png && (!best || data.length > best.length)) best = data
    p += len
  }
  if (!best) fail("This icon only has old-style (pre-10.7) images, which aren't supported yet")
  return URL.createObjectURL(new Blob([best], { type: "image/png" }))
}

/* ---------------- loaded from /c/libs ---------------- */

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script")
    s.src = src
    s.onload = resolve
    s.onerror = () => reject(new Error(`Couldn't load ${src}`))
    document.head.append(s)
  })
}

let utifReady
async function decodeTIFF(buf) {
  utifReady ??= (async () => {
    if (!globalThis.pako) await loadScript(LIBS.pako)
    if (!globalThis.UTIF) await loadScript(LIBS.utif)
  })()
  await utifReady
  const UTIF = globalThis.UTIF
  const ifds = UTIF.decode(buf)
  if (!ifds.length) fail("No pages in this TIFF")
  // the biggest page (skip thumbnails and masks)
  const area = (ifd) => (ifd.t256?.[0] ?? 0) * (ifd.t257?.[0] ?? 0)
  const page = ifds.reduce((best, ifd) => (area(ifd) > area(best) ? ifd : best), ifds[0])
  // JPEG inside TIFF: the browser's own JPEG decoder does it best
  if (page.t259?.[0] === 7) return jpegTIFF(buf, page)
  UTIF.decodeImage(buf, page)
  const rgba = UTIF.toRGBA8(page)
  return toCanvas(page.width, page.height, rgba)
}

// Each strip (or tile) of a JPEG-compressed TIFF is a JPEG once the shared
// tables (tag 347) are put in front of it.
async function jpegTIFF(buf, ifd) {
  const u = new Uint8Array(buf)
  const w = ifd.t256[0]
  const h = ifd.t257[0]
  const tiled = Boolean(ifd.t324)
  const offsets = tiled ? ifd.t324 : ifd.t273
  const counts = tiled ? ifd.t325 : ifd.t279
  const tw = tiled ? ifd.t322[0] : w
  const th = tiled ? ifd.t323[0] : (ifd.t278?.[0] ?? h)
  const across = Math.ceil(w / tw)
  const tables = ifd.t347 ? Uint8Array.from(ifd.t347) : undefined
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  for (let i = 0; i < offsets.length; i++) {
    let part = u.subarray(offsets[i], offsets[i] + counts[i])
    if (tables?.length > 4) {
      const joined = new Uint8Array(tables.length - 2 + part.length - 2)
      joined.set(tables.subarray(0, tables.length - 2)) // without its end marker
      joined.set(part.subarray(2), tables.length - 2) // without its start marker
      part = joined
    }
    const bitmap = await createImageBitmap(new Blob([part], { type: "image/jpeg" }))
    ctx.drawImage(bitmap, (i % across) * tw, Math.floor(i / across) * th)
    bitmap.close?.()
  }
  return canvas
}

let heif
async function decodeHEIF(buf) {
  heif ??= import(LIBS.libheif).then(async (m) => {
    const lib = m.default()
    await lib.ready
    return lib
  })
  const lib = await heif
  const decoder = new lib.HeifDecoder()
  const images = decoder.decode(new Uint8Array(buf))
  const image = images?.[0] ?? fail("No image in this HEIF file")
  const w = image.get_width()
  const h = image.get_height()
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  const data = ctx.createImageData(w, h)
  await new Promise((resolve, reject) => image.display(data, (d) => (d ? resolve() : reject(new Error("HEIF decoding failed")))))
  ctx.putImageData(data, 0, 0)
  for (const img of images) img.free?.()
  return canvas
}

let jxl
async function decodeJXL(buf) {
  jxl ??= import(LIBS.jxl).then((m) => m.default)
  const decode = await jxl
  const data = await decode(buf)
  return toCanvas(data.width, data.height, data)
}

/* ---------------- dispatch ---------------- */

const DECODERS = {
  tga: decodeTGA,
  icb: decodeTGA,
  vda: decodeTGA,
  vst: decodeTGA,
  pcx: decodePCX,
  psd: decodePSD,
  psb: decodePSD,
  qoi: decodeQOI,
  pbm: decodePNM,
  pgm: decodePNM,
  ppm: decodePNM,
  pnm: decodePNM,
  pam: decodePNM,
  xbm: (buf) => decodeXBM(new TextDecoder().decode(buf)),
  xpm: (buf) => decodeXPM(new TextDecoder().decode(buf)),
  iff: decodeILBM,
  ilbm: decodeILBM,
  lbm: decodeILBM,
  ham: decodeILBM,
  icns: decodeICNS,
  tif: decodeTIFF,
  tiff: decodeTIFF,
  heic: decodeHEIF,
  heif: decodeHEIF,
  hif: decodeHEIF,
  avci: decodeHEIF,
  jxl: decodeJXL,
}

// the file's own bytes win over its name (.pbm is both Netpbm and DPaint)
function sniff(u, ext) {
  const s = String.fromCharCode(...u.subarray(0, 12))
  if (s.startsWith("FORM")) return "iff"
  if (s.startsWith("8BPS")) return "psd"
  if (s.startsWith("qoif")) return "qoi"
  if (s.startsWith("icns")) return "icns"
  if (s.startsWith("II*\0") || s.startsWith("MM\0*")) return "tif"
  if (/^....ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1|avci)/.test(s)) return "heic"
  if ((u[0] === 0xff && u[1] === 0x0a) || s.startsWith("\0\0\0\fJXL ")) return "jxl"
  if (/^P[1-7]\s/.test(s)) return "pnm"
  if (u[0] === 10 && u[2] <= 1 && [1, 2, 4, 8].includes(u[3]) && ext === "pcx") return "pcx"
  return ext
}

export const SUPPORTED = Object.keys(DECODERS)

/** Does this file need decoding by us (true), or can an <img> show it? */
export function needsDecoder(filename) {
  const ext = String(filename).split(".").pop().toLowerCase()
  return !NATIVE.has(ext) && ext in DECODERS
}

/**
 * A URL an <img> can show, for any supported image.
 * @param {Blob|ArrayBuffer} source
 * @param {string} filename used for the extension
 * @returns {Promise<string>} a blob: URL (revoke it when done)
 */
export async function imageURL(source, filename = "") {
  const buf = source instanceof ArrayBuffer ? source : await source.arrayBuffer()
  const ext = String(filename).split(".").pop().toLowerCase()
  const kind = sniff(new Uint8Array(buf, 0, Math.min(64, buf.byteLength)), ext)
  const decoder = DECODERS[kind] ?? fail(`Windows 93.11 doesn't know how to show .${ext} images yet`)
  const result = await decoder(buf)
  return typeof result === "string" ? result : canvasURL(result)
}
