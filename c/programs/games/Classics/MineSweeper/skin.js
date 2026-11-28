// Minesweeper's look, drawn instead of loaded: the frame, the LED counters,
// the smiley, the squares, flags and mines. No images, so it stays sharp at
// any size and can be recoloured: View → Palette.
//
// A palette is just colours. "system" follows the Windows 93.11 theme.

/* MARK: palettes
================= */

const CLASSIC_NUMBERS = [null, "#0000ff", "#008000", "#ff0000", "#000080", "#800000", "#008080", "#000000", "#808080", "#ff00ff", "#d06000", "#6000c0", "#008f8f"]

const PALETTES = {
  classic: {
    label: "Classic (Windows 95)",
    face: "#c0c0c0", light: "#ffffff", shadow: "#808080", dark: "#000000",
    open: "#c0c0c0", grid: "#808080", death: "#ff0000",
    ledBg: "#000000", ledOn: "#ff0000", ledOff: "#3a0000", ledReady: "#00a8ff",
    smiley: "#ffff00", line: "#000000", mine: "#000000", flag: "#ff0000", text: "#000000",
    numbers: CLASSIC_NUMBERS,
  },
  w93: {
    label: "Windows 93",
    face: "#bdbdbd", light: "#ffffff", shadow: "#7b7b7b", dark: "#000000",
    open: "#bdbdbd", grid: "#7b7b7b", death: "#ff0000",
    ledBg: "#000000", ledOn: "#ff00ff", ledOff: "#3d003d", ledReady: "#00e1ff",
    smiley: "#ffff00", line: "#000000", mine: "#000000", flag: "#ff00ff", text: "#000000",
    numbers: [null, "#0000ff", "#008080", "#ff00ff", "#000080", "#800080", "#008080", "#000000", "#7b7b7b", "#ff00ff", "#d06000", "#6000c0", "#008f8f"],
  },
  system: {
    label: "Follow the Windows theme",
    // filled in from the desktop's theme colours (see systemPalette)
  },
  dark: {
    label: "Dark",
    face: "#2d2d33", light: "#4b4b55", shadow: "#141418", dark: "#000000",
    open: "#202024", grid: "#36363d", death: "#a3171b",
    ledBg: "#0a0a0c", ledOn: "#ff4040", ledOff: "#2a0c0c", ledReady: "#40c4ff",
    smiley: "#ffd23f", line: "#111111", mine: "#e8e8e8", flag: "#ff5252", text: "#e8e8e8",
    numbers: [null, "#6cb6ff", "#57d36a", "#ff6b6b", "#b694ff", "#ff9f43", "#3dd6d0", "#e8e8e8", "#9a9a9a", "#ff7bd5", "#ffb347", "#c39bff", "#5ee0e0"],
  },
  hotdog: {
    label: "Hot Dog Stand",
    face: "#ffff00", light: "#ffffff", shadow: "#c00000", dark: "#000000",
    open: "#ffd700", grid: "#c00000", death: "#ff0000",
    ledBg: "#000000", ledOn: "#ffff00", ledOff: "#333300", ledReady: "#ffffff",
    smiley: "#ff0000", line: "#000000", mine: "#000000", flag: "#ff0000", text: "#000000",
    numbers: [null, "#0000ff", "#008000", "#ff0000", "#000080", "#800000", "#008080", "#000000", "#808080", "#ff00ff", "#d06000", "#6000c0", "#008f8f"],
  },
  gameboy: {
    label: "Game Boy",
    face: "#8bac0f", light: "#9bbc0f", shadow: "#306230", dark: "#0f380f",
    open: "#9bbc0f", grid: "#306230", death: "#306230",
    ledBg: "#0f380f", ledOn: "#9bbc0f", ledOff: "#306230", ledReady: "#8bac0f",
    smiley: "#9bbc0f", line: "#0f380f", mine: "#0f380f", flag: "#306230", text: "#0f380f",
    numbers: [null, "#0f380f", "#0f380f", "#0f380f", "#0f380f", "#0f380f", "#0f380f", "#0f380f", "#0f380f", "#0f380f", "#0f380f", "#0f380f", "#0f380f"],
  },
  vaporwave: {
    label: "Vaporwave",
    face: "#ff9de2", light: "#fff0fb", shadow: "#a8489a", dark: "#2b0040",
    open: "#ffd1f1", grid: "#d684c6", death: "#ff2a6d",
    ledBg: "#1a0033", ledOn: "#05ffa1", ledOff: "#103a2c", ledReady: "#fffb96",
    smiley: "#fffb96", line: "#2b0040", mine: "#2b0040", flag: "#01cdfe", text: "#2b0040",
    numbers: [null, "#01a4d4", "#7a3cff", "#ff2a6d", "#2b0040", "#b5179e", "#00a383", "#2b0040", "#8c6a8a", "#ff2a6d", "#d06000", "#7a3cff", "#00a383"],
  },
  contrast: {
    label: "High Contrast",
    face: "#000000", light: "#ffffff", shadow: "#ffffff", dark: "#ffffff",
    open: "#000000", grid: "#808080", death: "#ff0000",
    ledBg: "#000000", ledOn: "#00ff00", ledOff: "#002000", ledReady: "#00ffff",
    smiley: "#ffff00", line: "#000000", mine: "#ffffff", flag: "#ff00ff", text: "#ffffff",
    numbers: [null, "#00ffff", "#00ff00", "#ffff00", "#ff00ff", "#ff8000", "#ffffff", "#ff0000", "#c0c0c0", "#ff80ff", "#80ff80", "#8080ff", "#ffff80"],
  },
}

// The desktop's own colours, so Minesweeper matches whatever theme is on
function systemPalette() {
  let css = null
  try {
    css = getComputedStyle(window.top.document.documentElement)
  } catch {}
  const v = (name, fallback) => (css?.getPropertyValue(name).trim() || fallback)
  const face = v("--ButtonFace", "#c0c0c0")
  return {
    ...PALETTES.classic,
    label: PALETTES.system.label,
    face,
    open: face,
    light: v("--ButtonHilight", "#ffffff"),
    shadow: v("--ButtonShadow", "#808080"),
    dark: v("--ButtonDkShadow", "#000000"),
    grid: v("--ButtonShadow", "#808080"),
    ledOn: v("--Hilight", "#ff0000"),
    ledOff: "#202020",
    text: v("--ButtonText", "#000000"),
    flag: v("--Hilight", "#ff0000"),
  }
}

function paletteFor(name) {
  if (name === "system") return systemPalette()
  return PALETTES[name] ?? PALETTES.w93
}

/* MARK: shapes
=============== */

// A 3-D edge: light on top and left, shadow on the bottom and right (or the
// other way round when sunken), `t` pixels thick, with mitred corners.
function bevel(ctx, x, y, w, h, t, raised, pal) {
  const tl = raised ? pal.light : pal.shadow
  const br = raised ? pal.shadow : pal.light
  ctx.fillStyle = tl
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x + w - t, y + t)
  ctx.lineTo(x + t, y + t)
  ctx.lineTo(x + t, y + h - t)
  ctx.lineTo(x, y + h)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = br
  ctx.beginPath()
  ctx.moveTo(x + w, y + h)
  ctx.lineTo(x, y + h)
  ctx.lineTo(x + t, y + h - t)
  ctx.lineTo(x + w - t, y + h - t)
  ctx.lineTo(x + w - t, y + t)
  ctx.lineTo(x + w, y)
  ctx.closePath()
  ctx.fill()
}

/* MARK: LED counters
===================== */

// segments: a top, b top-right, c bottom-right, d bottom, e bottom-left,
// f top-left, g middle
const SEGMENTS = {
  0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg",
  6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", " ": "",
}

function segment(ctx, name, x, y) {
  // one digit is 13 × 23; segments are 2.6 thick with pointed ends
  const t = 2.6
  const h = t / 2
  const L = x + 2
  const R = x + 11
  const T = y + 2
  const M = y + 11.5
  const B = y + 21
  const horizontal = (yy) => [[L + h, yy], [L + t, yy - h], [R - t, yy - h], [R - h, yy], [R - t, yy + h], [L + t, yy + h]]
  const vertical = (xx, y1, y2) => [[xx, y1 + h], [xx + h, y1 + t], [xx + h, y2 - t], [xx, y2 - h], [xx - h, y2 - t], [xx - h, y1 + t]]
  const shapes = {
    a: horizontal(T), g: horizontal(M), d: horizontal(B),
    f: vertical(L, T, M), b: vertical(R, T, M),
    e: vertical(L, M, B), c: vertical(R, M, B),
  }
  ctx.beginPath()
  shapes[name].forEach(([px, py], k) => (k ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
  ctx.closePath()
  ctx.fill()
}

/** Three LED digits in a 41 × 25 box. */
function drawCounter(ctx, x, y, text, pal, ready = false) {
  bevel(ctx, x, y, 41, 25, 1, false, pal)
  ctx.fillStyle = pal.ledBg
  ctx.fillRect(x + 1, y + 1, 39, 23)
  for (let k = 0; k < 3; k++) {
    const lit = SEGMENTS[text[k]] ?? ""
    for (const s of "abcdefg") {
      ctx.fillStyle = lit.includes(s) ? (ready ? pal.ledReady : pal.ledOn) : pal.ledOff
      segment(ctx, s, x + 1 + k * 13, y + 1)
    }
  }
}

/* MARK: the face
================= */

// moods: smile, ooh, dead, win, wait, pirate
function drawFace(ctx, x, y, mood, pressed, pal) {
  ctx.fillStyle = pal.face
  ctx.fillRect(x, y, 26, 26)
  ctx.strokeStyle = pal.shadow
  ctx.lineWidth = 1
  ctx.strokeRect(x + 0.5, y + 0.5, 25, 25)
  bevel(ctx, x + 1, y + 1, 24, 24, 2, !pressed, pal)
  const cx = x + 13 + (pressed ? 1 : 0)
  const cy = y + 13 + (pressed ? 1 : 0)
  ctx.lineCap = "round"
  ctx.lineJoin = "round"

  ctx.fillStyle = pal.smiley
  ctx.strokeStyle = pal.line
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(cx, cy, 8.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = pal.line
  const eye = (ex, ey, r = 1.25) => {
    ctx.beginPath()
    ctx.arc(ex, ey, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const smile = (r = 4.2, from = 0.2, to = 0.8) => {
    ctx.beginPath()
    ctx.arc(cx, cy + 0.5, r, Math.PI * from, Math.PI * to)
    ctx.stroke()
  }

  if (mood === "dead") {
    for (const ex of [cx - 3, cx + 3]) {
      ctx.beginPath()
      ctx.moveTo(ex - 1.5, cy - 4)
      ctx.lineTo(ex + 1.5, cy - 1)
      ctx.moveTo(ex + 1.5, cy - 4)
      ctx.lineTo(ex - 1.5, cy - 1)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(cx, cy + 6.5, 3.5, Math.PI * 1.15, Math.PI * 1.85)
    ctx.stroke()
  } else if (mood === "win") {
    // sunglasses
    ctx.fillRect(cx - 7, cy - 3.5, 14, 1.2)
    ctx.beginPath()
    ctx.moveTo(cx - 6.5, cy - 3)
    ctx.lineTo(cx - 1, cy - 3)
    ctx.lineTo(cx - 1.8, cy)
    ctx.lineTo(cx - 5.5, cy)
    ctx.closePath()
    ctx.moveTo(cx + 6.5, cy - 3)
    ctx.lineTo(cx + 1, cy - 3)
    ctx.lineTo(cx + 1.8, cy)
    ctx.lineTo(cx + 5.5, cy)
    ctx.closePath()
    ctx.fill()
    smile()
  } else if (mood === "ooh") {
    eye(cx - 3, cy - 2.5, 1.5)
    eye(cx + 3, cy - 2.5, 1.5)
    ctx.beginPath()
    ctx.arc(cx, cy + 3.5, 1.9, 0, Math.PI * 2)
    ctx.stroke()
  } else if (mood === "wait") {
    // eyes up, thinking
    eye(cx - 3, cy - 4)
    eye(cx + 3, cy - 4)
    ctx.beginPath()
    ctx.moveTo(cx - 2.5, cy + 3.5)
    ctx.lineTo(cx + 2.5, cy + 3.5)
    ctx.stroke()
  } else if (mood === "pirate") {
    eye(cx - 3, cy - 2.5)
    // eye patch and its strap
    ctx.beginPath()
    ctx.ellipse(cx + 3, cy - 2.5, 2.3, 2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(cx - 6.8, cy - 5.5)
    ctx.lineTo(cx + 7.5, cy - 1)
    ctx.stroke()
    smile(4.2, 0.1, 0.6)
  } else {
    eye(cx - 3, cy - 2.5)
    eye(cx + 3, cy - 2.5)
    smile()
  }
}

/* MARK: squares
================ */

function drawMine(ctx, x, y, s, pal) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.fillStyle = pal.mine
  ctx.beginPath()
  ctx.arc(0, 0, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(-6, -0.6, 12, 1.2)
  ctx.fillRect(-0.6, -6, 1.2, 12)
  ctx.rotate(Math.PI / 4)
  ctx.fillRect(-5, -0.6, 10, 1.2)
  ctx.fillRect(-0.6, -5, 1.2, 10)
  ctx.rotate(-Math.PI / 4)
  ctx.fillStyle = pal.mine === "#ffffff" || pal.mine === "#e8e8e8" ? "#000" : "#fff"
  ctx.fillRect(-2, -2, 1.6, 1.6)
  ctx.restore()
}

function drawFlag(ctx, x, y, s, pal) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.fillStyle = pal.mine
  ctx.fillRect(-4, 3, 9, 2) // base
  ctx.fillRect(-2, 2, 5, 1)
  ctx.fillRect(0, -5, 1, 8) // pole
  ctx.fillStyle = pal.flag
  ctx.beginPath()
  ctx.moveTo(1, -6)
  ctx.lineTo(-5, -3)
  ctx.lineTo(1, 0)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawNumber(ctx, x, y, n, size, pal) {
  ctx.fillStyle = pal.numbers[n] ?? pal.text
  ctx.font = `bold ${size}px Tahoma, Verdana, "DejaVu Sans", sans-serif`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(String(n), x, y + 0.5)
}

function drawMark(ctx, x, y, size, pal) {
  ctx.fillStyle = pal.text
  ctx.font = `bold ${size}px Tahoma, Verdana, "DejaVu Sans", sans-serif`
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText("?", x, y + 0.5)
}

function drawCross(ctx, x, y, r, pal) {
  ctx.strokeStyle = pal.death
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x - r, y - r)
  ctx.lineTo(x + r, y + r)
  ctx.moveTo(x + r, y - r)
  ctx.lineTo(x - r, y + r)
  ctx.stroke()
}

window.MSSkin = { PALETTES, paletteFor, bevel, drawCounter, drawFace, drawMine, drawFlag, drawNumber, drawMark, drawCross }
