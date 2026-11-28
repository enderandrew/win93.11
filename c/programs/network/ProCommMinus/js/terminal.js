// An ANSI-BBS terminal: 80×25, CP437, the 16 VGA colors (plus 256-color and
// true color), drawn on a canvas. Block and box-drawing characters are drawn
// as shapes so ANSI art lines up without gaps, whatever font is available.

import { CP437 } from "./cp437.js"

export const VGA = [
  "#000000", "#AA0000", "#00AA00", "#AA5500", "#0000AA", "#AA00AA", "#00AAAA", "#AAAAAA",
  "#555555", "#FF5555", "#55FF55", "#FFFF55", "#5555FF", "#FF55FF", "#55FFFF", "#FFFFFF",
]

// xterm 256-color palette
const PALETTE = [...VGA]
{
  const steps = [0, 95, 135, 175, 215, 255]
  for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) PALETTE.push(`rgb(${steps[r]},${steps[g]},${steps[b]})`)
  for (let i = 0; i < 24; i++) {
    const v = 8 + i * 10
    PALETTE.push(`rgb(${v},${v},${v})`)
  }
}
const TRUE = 0x1000000 // flag for 24-bit colors
const css = (c) => (c & TRUE ? "#" + (c & 0xffffff).toString(16).padStart(6, "0") : PALETTE[c] ?? "#AAAAAA")

// Box drawing: [up, down, left, right], 0 none, 1 single, 2 double
const BOX = {
  "│": [1, 1, 0, 0], "┤": [1, 1, 1, 0], "╡": [1, 1, 2, 0], "╢": [2, 2, 1, 0], "╖": [0, 2, 1, 0], "╕": [0, 1, 2, 0],
  "╣": [2, 2, 2, 0], "║": [2, 2, 0, 0], "╗": [0, 2, 2, 0], "╝": [2, 0, 2, 0], "╜": [2, 0, 1, 0], "╛": [1, 0, 2, 0],
  "┐": [0, 1, 1, 0], "└": [1, 0, 0, 1], "┴": [1, 0, 1, 1], "┬": [0, 1, 1, 1], "├": [1, 1, 0, 1], "─": [0, 0, 1, 1],
  "┼": [1, 1, 1, 1], "╞": [1, 1, 0, 2], "╟": [2, 2, 0, 1], "╚": [2, 0, 0, 2], "╔": [0, 2, 0, 2], "╩": [2, 0, 2, 2],
  "╦": [0, 2, 2, 2], "╠": [2, 2, 0, 2], "═": [0, 0, 2, 2], "╬": [2, 2, 2, 2], "╧": [1, 0, 2, 2], "╨": [2, 0, 1, 1],
  "╤": [0, 1, 2, 2], "╥": [0, 2, 1, 1], "╙": [2, 0, 0, 1], "╘": [1, 0, 0, 2], "╒": [0, 1, 0, 2], "╓": [0, 2, 0, 1],
  "╫": [2, 2, 1, 1], "╪": [1, 1, 2, 2], "┘": [1, 0, 1, 0], "┌": [0, 1, 0, 1],
}
const SHADE = { "░": 0.25, "▒": 0.5, "▓": 0.75 }

const FONT = "'Px437 IBM VGA 8x16', 'Perfect DOS VGA 437', 'Lucida Console', Consolas, 'Courier New', monospace"

const blankRow = (cols) => ({ ch: Array(cols).fill(" "), fg: Array(cols).fill(7), bg: Array(cols).fill(0), blink: Array(cols).fill(false) })

export class Terminal {
  constructor(canvas, { cols = 80, rows = 25, scrollback = 1000 } = {}) {
    this.canvas = canvas
    this.ctx = canvas.getContext("2d", { alpha: false })
    this.cols = cols
    this.rows = rows
    this.maxScrollback = scrollback
    this.charset = "cp437"
    this.iceColors = false
    this.onReply = null // replies to the remote end (cursor position reports)
    this.onBell = null
    this.utf8 = new TextDecoder("utf-8")
    this.reset()
    this.blinkOn = true
    this.cursorOn = true
    this.resize()
    this.timer = setInterval(() => {
      this.blinkOn = !this.blinkOn
      this.cursorOn = !this.cursorOn
      this.blinkTick = true
      this.dirtyAll(true)
    }, 500)
  }

  destroy() {
    clearInterval(this.timer)
  }

  reset() {
    this.screen = Array.from({ length: this.rows }, () => blankRow(this.cols))
    this.history = []
    this.view = 0 // rows scrolled back
    this.x = 0
    this.y = 0
    this.wrapPending = false
    this.saved = { x: 0, y: 0 }
    this.top = 0
    this.bottom = this.rows - 1
    this.cursorVisible = true
    this.autowrap = true
    this.resetAttrs()
    this.state = 0
    this.params = ""
    this.dirty = new Set(this.screen.keys())
  }

  resetAttrs() {
    this.fg = 7
    this.bg = 0
    this.bold = false
    this.blink = false
    this.reverse = false
    this.conceal = false
  }

  dirtyAll(blinkOnly = false) {
    if (blinkOnly) {
      for (let r = 0; r < this.rows; r++) if (this.screen[r].blink.some(Boolean) || r === this.y) this.dirty.add(r)
    } else for (let r = 0; r < this.rows; r++) this.dirty.add(r)
    this.schedule()
  }

  schedule() {
    if (this.raf) return
    this.raf = requestAnimationFrame(() => {
      this.raf = 0
      this.draw()
    })
  }

  /* ---------------- input from the remote end ---------------- */

  // bytes: Uint8Array or array of numbers
  writeBytes(bytes) {
    let text
    if (this.charset === "utf-8") text = this.utf8.decode(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), { stream: true })
    else {
      text = ""
      for (const b of bytes) text += b < 0x80 ? String.fromCharCode(b) : CP437[b]
    }
    this.write(text)
  }

  write(text) {
    for (const ch of text) this.feed(ch)
    if (this.view && text.length) this.view = 0 // new output jumps back to the live screen
    this.schedule()
  }

  feed(ch) {
    const c = ch.codePointAt(0)
    switch (this.state) {
      case 0:
        if (c === 0x1b) return void (this.state = 1)
        return this.control(c, ch)
      case 1: // after ESC
        this.state = 0
        if (ch === "[") {
          this.state = 2
          this.params = ""
        } else if (ch === "7") this.saved = { x: this.x, y: this.y }
        else if (ch === "8") this.moveTo(this.saved.x, this.saved.y)
        else if (ch === "c") {
          this.reset()
          this.dirtyAll()
        } else if (ch === "D") this.lineFeed()
        else if (ch === "E") (this.x = 0), this.lineFeed()
        else if (ch === "M") this.reverseIndex()
        else if (ch === "]" || ch === "P" || ch === "_" || ch === "^") this.state = 3
        else if (ch === "(" || ch === ")" || ch === "#") this.state = 4
        return
      case 2: // CSI
        if (c >= 0x20 && c <= 0x3f) {
          this.params += ch
          if (this.params.length > 64) this.state = 0
          return
        }
        this.state = 0
        if (c >= 0x40 && c <= 0x7e) this.csi(ch, this.params)
        return
      case 3: // OSC / DCS: skip to BEL or ESC \
        if (c === 7) this.state = 0
        else if (c === 0x1b) this.state = 5
        return
      case 4: // one character after ESC ( etc.
        this.state = 0
        return
      case 5:
        this.state = ch === "\\" ? 0 : 3
        return
    }
  }

  control(c, ch) {
    switch (c) {
      case 0:
        return
      case 7:
        return this.onBell?.()
      case 8:
        this.wrapPending = false
        if (this.x > 0) this.x--
        return this.touch()
      case 9:
        this.wrapPending = false
        this.x = Math.min(this.cols - 1, (Math.floor(this.x / 8) + 1) * 8)
        return this.touch()
      case 10:
      case 11:
        this.wrapPending = false
        return this.lineFeed()
      case 12: // form feed clears the screen, like ANSI.SYS
        this.eraseDisplay(2)
        return this.moveTo(0, 0)
      case 13:
        this.wrapPending = false
        this.x = 0
        return this.touch()
      case 0x7f:
        return
      default:
        // other control codes show their CP437 picture
        return this.put(c < 32 ? CP437[c] : ch)
    }
  }

  touch() {
    this.dirty.add(this.y)
  }

  put(ch) {
    if (this.wrapPending) {
      this.wrapPending = false
      this.x = 0
      this.lineFeed()
    }
    const row = this.screen[this.y]
    let fg = this.fg
    let bg = this.bg
    if (this.bold && fg < 8) fg += 8
    let blink = this.blink
    if (blink && this.iceColors) {
      if (bg < 8) bg += 8
      blink = false
    }
    if (this.reverse) [fg, bg] = [bg, fg]
    row.ch[this.x] = this.conceal ? " " : ch
    row.fg[this.x] = fg
    row.bg[this.x] = bg
    row.blink[this.x] = blink
    this.dirty.add(this.y)
    if (this.x >= this.cols - 1) {
      if (this.autowrap) this.wrapPending = true
    } else this.x++
  }

  lineFeed() {
    if (this.y === this.bottom) this.scrollUp(1)
    else if (this.y < this.rows - 1) this.y++
    this.dirty.add(this.y)
  }

  reverseIndex() {
    if (this.y === this.top) this.scrollDown(1)
    else if (this.y > 0) this.y--
  }

  blank() {
    const row = blankRow(this.cols)
    row.bg.fill(this.reverse ? this.fg : this.bg)
    return row
  }

  scrollUp(n) {
    for (let i = 0; i < n; i++) {
      const [gone] = this.screen.splice(this.top, 1)
      if (this.top === 0) {
        this.history.push(gone)
        if (this.history.length > this.maxScrollback) this.history.shift()
      }
      this.screen.splice(this.bottom, 0, this.blank())
    }
    for (let r = this.top; r <= this.bottom; r++) this.dirty.add(r)
  }

  scrollDown(n) {
    for (let i = 0; i < n; i++) {
      this.screen.splice(this.bottom, 1)
      this.screen.splice(this.top, 0, this.blank())
    }
    for (let r = this.top; r <= this.bottom; r++) this.dirty.add(r)
  }

  moveTo(x, y) {
    this.dirty.add(this.y)
    this.x = Math.max(0, Math.min(this.cols - 1, x))
    this.y = Math.max(0, Math.min(this.rows - 1, y))
    this.wrapPending = false
    this.dirty.add(this.y)
  }

  eraseCells(row, from, to) {
    const r = this.screen[row]
    for (let x = Math.max(0, from); x <= Math.min(this.cols - 1, to); x++) {
      r.ch[x] = " "
      r.fg[x] = 7
      r.bg[x] = this.bg
      r.blink[x] = false
    }
    this.dirty.add(row)
  }

  eraseDisplay(mode) {
    if (mode === 0) {
      this.eraseCells(this.y, this.x, this.cols - 1)
      for (let r = this.y + 1; r < this.rows; r++) this.eraseCells(r, 0, this.cols - 1)
    } else if (mode === 1) {
      this.eraseCells(this.y, 0, this.x)
      for (let r = 0; r < this.y; r++) this.eraseCells(r, 0, this.cols - 1)
    } else {
      // keep what scrolled off, like a real scrollback buffer
      if (this.screen.some((r) => r.ch.some((c) => c !== " "))) {
        this.history.push(...this.screen.map((r) => ({ ch: [...r.ch], fg: [...r.fg], bg: [...r.bg], blink: [...r.blink] })))
        while (this.history.length > this.maxScrollback) this.history.shift()
      }
      for (let r = 0; r < this.rows; r++) this.eraseCells(r, 0, this.cols - 1)
    }
  }

  csi(final, raw) {
    const priv = /^[?=<>]/.test(raw) ? raw[0] : ""
    const nums = (priv ? raw.slice(1) : raw).split(";").map((p) => (p === "" ? NaN : parseInt(p, 10)))
    const n = (i, def = 1) => (Number.isNaN(nums[i]) || nums[i] === undefined || nums[i] === 0 ? def : nums[i])
    const n0 = (i) => (Number.isNaN(nums[i]) || nums[i] === undefined ? 0 : nums[i])
    switch (final) {
      case "A":
        return this.moveTo(this.x, Math.max(this.y < this.top ? 0 : this.top, this.y - n(0)))
      case "B":
        return this.moveTo(this.x, Math.min(this.y > this.bottom ? this.rows - 1 : this.bottom, this.y + n(0)))
      case "C":
        return this.moveTo(this.x + n(0), this.y)
      case "D":
        return this.moveTo(this.x - n(0), this.y)
      case "E":
        return this.moveTo(0, this.y + n(0))
      case "F":
        return this.moveTo(0, this.y - n(0))
      case "G":
      case "`":
        return this.moveTo(n(0) - 1, this.y)
      case "d":
        return this.moveTo(this.x, n(0) - 1)
      case "H":
      case "f":
        return this.moveTo(n(1) - 1, n(0) - 1)
      case "J":
        this.eraseDisplay(n0(0))
        if (n0(0) === 2) this.moveTo(0, 0) // ANSI.SYS homes the cursor too
        return
      case "K": {
        const m = n0(0)
        if (m === 0) this.eraseCells(this.y, this.x, this.cols - 1)
        else if (m === 1) this.eraseCells(this.y, 0, this.x)
        else this.eraseCells(this.y, 0, this.cols - 1)
        return
      }
      case "X":
        return this.eraseCells(this.y, this.x, this.x + n(0) - 1)
      case "P": {
        const r = this.screen[this.y]
        for (const k of ["ch", "fg", "bg", "blink"]) {
          r[k].splice(this.x, n(0))
          while (r[k].length < this.cols) r[k].push(k === "ch" ? " " : k === "fg" ? 7 : k === "bg" ? this.bg : false)
        }
        return this.touch()
      }
      case "@": {
        const r = this.screen[this.y]
        for (const k of ["ch", "fg", "bg", "blink"]) {
          r[k].splice(this.x, 0, ...Array(n(0)).fill(k === "ch" ? " " : k === "fg" ? 7 : k === "bg" ? this.bg : false))
          r[k].length = this.cols
        }
        return this.touch()
      }
      case "L":
        if (this.y < this.top || this.y > this.bottom) return
        for (let i = 0; i < n(0); i++) {
          this.screen.splice(this.bottom, 1)
          this.screen.splice(this.y, 0, this.blank())
        }
        return this.dirtyAll()
      case "M":
        if (this.y < this.top || this.y > this.bottom) return
        for (let i = 0; i < n(0); i++) {
          this.screen.splice(this.y, 1)
          this.screen.splice(this.bottom, 0, this.blank())
        }
        return this.dirtyAll()
      case "S":
        return this.scrollUp(n(0))
      case "T":
        return this.scrollDown(n(0))
      case "r":
        this.top = Math.max(0, n(0) - 1)
        this.bottom = Math.min(this.rows - 1, n(1, this.rows) - 1)
        if (this.top >= this.bottom) (this.top = 0), (this.bottom = this.rows - 1)
        return this.moveTo(0, 0)
      case "s":
        this.saved = { x: this.x, y: this.y }
        return
      case "u":
        return this.moveTo(this.saved.x, this.saved.y)
      case "m":
        return this.sgr(raw === "" ? [0] : nums.map((v) => (Number.isNaN(v) ? 0 : v)))
      case "n":
        if (n0(0) === 6) this.onReply?.(`\x1b[${this.y + 1};${this.x + 1}R`)
        else if (n0(0) === 5) this.onReply?.("\x1b[0n")
        return
      case "c":
        if (!priv) this.onReply?.("\x1b[?1;0c")
        return
      case "h":
      case "l": {
        const on = final === "h"
        if (priv === "?") {
          for (const v of nums) {
            if (v === 25) this.cursorVisible = on
            if (v === 7) this.autowrap = on
            if (v === 33) this.iceColors = on // SyncTERM: high-intensity backgrounds
          }
          this.touch()
        }
        return
      }
      case "t": // SyncTERM true color: ESC [ 0|1 ; r ; g ; b t
        if (nums.length >= 4) {
          const color = TRUE | (n0(1) << 16) | (n0(2) << 8) | n0(3)
          if (n0(0) === 0) this.bg = color
          else if (n0(0) === 1) this.fg = color
        }
        return
      default:
        return // anything else (ANSI music, fonts, …) is politely ignored
    }
  }

  sgr(list) {
    for (let i = 0; i < list.length; i++) {
      const v = list[i]
      if (v === 0) this.resetAttrs()
      else if (v === 1) this.bold = true
      else if (v === 5 || v === 6) this.blink = true
      else if (v === 7) this.reverse = true
      else if (v === 8) this.conceal = true
      else if (v === 22) this.bold = false
      else if (v === 25) this.blink = false
      else if (v === 27) this.reverse = false
      else if (v === 28) this.conceal = false
      else if (v >= 30 && v <= 37) this.fg = v - 30
      else if (v === 39) this.fg = 7
      else if (v >= 40 && v <= 47) this.bg = v - 40
      else if (v === 49) this.bg = 0
      else if (v >= 90 && v <= 97) this.fg = v - 90 + 8
      else if (v >= 100 && v <= 107) this.bg = v - 100 + 8
      else if (v === 38 || v === 48) {
        let color
        if (list[i + 1] === 5) {
          color = list[i + 2] & 255
          i += 2
        } else if (list[i + 1] === 2) {
          color = TRUE | ((list[i + 2] & 255) << 16) | ((list[i + 3] & 255) << 8) | (list[i + 4] & 255)
          i += 4
        } else continue
        if (v === 38) this.fg = color
        else this.bg = color
      }
    }
  }

  /* ---------------- text out ---------------- */

  rowText(row) {
    return row.ch.join("").trimEnd()
  }

  screenText() {
    return this.screen.map((r) => this.rowText(r)).join("\n").replace(/\n+$/, "")
  }

  // the screen as an .ans file (CP437 bytes)
  screenANSI() {
    let out = "\x1b[0m\x1b[2J\x1b[H"
    let last = ""
    for (const row of this.screen) {
      let end = this.cols
      while (end > 0 && row.ch[end - 1] === " " && row.bg[end - 1] === 0) end--
      for (let x = 0; x < end; x++) {
        const fg = row.fg[x]
        const bg = row.bg[x]
        const sgr = `\x1b[0;${fg & 8 && fg < 16 ? "1;" : ""}${row.blink[x] ? "5;" : ""}${30 + ((fg < 16 ? fg : 7) & 7)};${40 + ((bg < 16 ? bg : 0) & 7)}m`
        if (sgr !== last) (out += sgr), (last = sgr)
        out += row.ch[x]
      }
      out += "\x1b[0m\r\n"
      last = ""
    }
    return out
  }

  /* ---------------- scrollback view ---------------- */

  scrollView(delta) {
    const v = Math.max(0, Math.min(this.history.length, this.view + delta))
    if (v === this.view) return
    this.view = v
    this.dirtyAll()
  }

  /* ---------------- drawing ---------------- */

  resize() {
    const box = this.canvas.parentElement?.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    // keep the VGA shape: 9×16 cells
    let w = box?.width || 720
    let h = box?.height || 400
    const aspect = (this.cols * 9) / (this.rows * 16)
    if (w / h > aspect) w = h * aspect
    else h = w / aspect
    w = Math.max(160, Math.floor(w))
    h = Math.max(80, Math.floor(h))
    this.canvas.style.width = w + "px"
    this.canvas.style.height = h + "px"
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.cw = this.canvas.width / this.cols
    this.ch = this.canvas.height / this.rows
    const ctx = this.ctx
    let size = Math.floor(this.ch * 0.92)
    ctx.font = `${size}px ${FONT}`
    const m = ctx.measureText("M").width
    if (m > this.cw) size = Math.floor((size * this.cw) / m)
    this.fontSize = size
    this.font = `${size}px ${FONT}`
    this.dirtyAll()
  }

  draw() {
    const ctx = this.ctx
    ctx.font = this.font
    ctx.textBaseline = "middle"
    ctx.textAlign = "center"
    const lines = this.view ? [...this.history.slice(this.history.length - this.view), ...this.screen].slice(0, this.rows) : this.screen
    // wipe the cursor from the row it was on last time
    if (this.drawnCursor !== undefined && this.drawnCursor !== this.y) this.dirty.add(this.drawnCursor)
    this.drawnCursor = this.y
    for (const r of this.dirty) {
      const row = lines[r]
      if (!row) continue
      const y0 = Math.round(r * this.ch)
      const y1 = Math.round((r + 1) * this.ch)
      for (let c = 0; c < this.cols; c++) {
        const x0 = Math.round(c * this.cw)
        const x1 = Math.round((c + 1) * this.cw)
        const hidden = row.blink[c] && !this.blinkOn
        this.cell(ctx, row.ch[c], css(row.fg[c]), css(row.bg[c]), x0, y0, x1 - x0, y1 - y0, hidden)
      }
      // the cursor: a blinking underline
      if (!this.view && r === this.y && this.cursorVisible && this.cursorOn) {
        const x0 = Math.round(this.x * this.cw)
        const x1 = Math.round((this.x + 1) * this.cw)
        const t = Math.max(2, Math.round(this.ch / 8))
        ctx.fillStyle = css(row.fg[this.x] === row.bg[this.x] ? 7 : row.fg[this.x])
        ctx.fillRect(x0, y1 - t - 1, x1 - x0, t)
      }
    }
    if (this.view) {
      const label = ` SCROLLBACK ${this.view}/${this.history.length} `
      ctx.fillStyle = "#FFFF55"
      ctx.fillRect(this.canvas.width - label.length * this.cw, 0, label.length * this.cw, this.ch)
      ctx.fillStyle = "#0000AA"
      ctx.textAlign = "left"
      ctx.fillText(label, this.canvas.width - label.length * this.cw, this.ch / 2)
    }
    this.dirty.clear()
  }

  cell(ctx, ch, fg, bg, x, y, w, h, hidden) {
    ctx.fillStyle = bg
    ctx.fillRect(x, y, w, h)
    if (hidden || ch === " " || ch === " ") return
    ctx.fillStyle = fg
    switch (ch) {
      case "█":
        return ctx.fillRect(x, y, w, h)
      case "▀":
        return ctx.fillRect(x, y, w, Math.round(h / 2))
      case "▄":
        return ctx.fillRect(x, y + Math.round(h / 2), w, h - Math.round(h / 2))
      case "▌":
        return ctx.fillRect(x, y, Math.round(w / 2), h)
      case "▐":
        return ctx.fillRect(x + Math.round(w / 2), y, w - Math.round(w / 2), h)
      case "■": {
        const s = Math.round(w * 0.6)
        return ctx.fillRect(x + Math.round((w - s) / 2), y + Math.round((h - s) / 2), s, s)
      }
    }
    if (ch in SHADE) {
      // a dithered pattern, like the real thing
      const a = SHADE[ch]
      const px = Math.max(1, Math.round(this.cw / 8))
      for (let yy = 0, j = 0; yy < h; yy += px, j++) {
        for (let xx = 0, i = 0; xx < w; xx += px, i++) {
          const quarter = i % 2 === 0 && j % 2 === 0
          const on = a === 0.5 ? (i + j) % 2 === 0 : a === 0.25 ? quarter : !quarter
          if (on) ctx.fillRect(x + xx, y + yy, Math.min(px, w - xx), Math.min(px, h - yy))
        }
      }
      return
    }
    const box = BOX[ch]
    if (box) return this.boxLines(ctx, box, x, y, w, h)
    ctx.fillText(ch, x + w / 2, y + h / 2 + 1)
  }

  boxLines(ctx, [up, down, left, right], x, y, w, h) {
    // same thickness in every cell, even when cells differ by a pixel
    const t = Math.max(1, Math.round(this.cw / 8))
    const g = Math.max(t + 1, Math.round(this.cw / 4)) // half the gap of a double line
    const cx = x + Math.floor(w / 2)
    const cy = y + Math.floor(h / 2)
    const hline = (x0, x1, yy) => ctx.fillRect(Math.min(x0, x1), yy - Math.floor(t / 2), Math.abs(x1 - x0) + t, t)
    const vline = (y0, y1, xx) => ctx.fillRect(xx - Math.floor(t / 2), Math.min(y0, y1), t, Math.abs(y1 - y0) + t)
    const r = x + w - t
    const b = y + h - t
    const off = (s) => (s === 2 ? g : 0)

    // horizontal arms
    for (const [arm, edge, sign] of [[left, x, -1], [right, r, 1]]) {
      if (!arm) continue
      if (arm === 1) {
        hline(up === 2 || down === 2 ? cx + sign * g : cx, edge, cy)
      } else {
        const upper = up ? cx + sign * off(up) : down ? cx - sign * off(down) : cx
        const lower = down ? cx + sign * off(down) : up ? cx - sign * off(up) : cx
        hline(upper, edge, cy - g)
        hline(lower, edge, cy + g)
      }
    }
    // vertical arms
    for (const [arm, edge, sign] of [[up, y, -1], [down, b, 1]]) {
      if (!arm) continue
      if (arm === 1) {
        vline(left === 2 || right === 2 ? cy + sign * g : cy, edge, cx)
      } else {
        const leftLine = left ? cy + sign * off(left) : right ? cy - sign * off(right) : cy
        const rightLine = right ? cy + sign * off(right) : left ? cy - sign * off(left) : cy
        vline(leftLine, edge, cx - g)
        vline(rightLine, edge, cx + g)
      }
    }
  }
}
