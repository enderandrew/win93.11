// Minesweeper for Windows 93.11.
//
// Based on the version written 1997-2014 by D. Shep Poor (the sprites, the
// look, the rules), rebuilt on engine.js so the board can be any shape and
// the game can reason about what you can and can't know.
//
// Modes (one at a time, Game → Mode):
//   Troll      the default, as in Windows 93: every choice is wrong
//   Normal     classic Minesweeper
//   Autopilot  flags the obvious mines and opens the obvious squares for you,
//              so you only do the real thinking (its boards always need some)
//   Mindless   boards that never need more than the obvious, start to finish
// Options: No-guess boards (always solvable by logic), Guess punishment (if
// a square you click *could* be a mine, it is), Marks (?).
// Also: the daily board (same for everyone on the same date), efficiency
// stats after a win, zoom and a board that scales with the window, the clock
// pausing while the window is minimized, and chording with both buttons.
//
// parody.js adds the explosions, roasts and the Konami code through the
// ms*() hooks (see fx()) and the MS object at the bottom.

/* MARK: settings
================= */

const E = window.MSEngine

const PLAY_MODES = ["troll", "normal", "autopilot", "mindless"]

function loadSetting(key, fallback) {
  try {
    const v = localStorage.getItem("minesweeper." + key)
    return v === null ? fallback : v
  } catch {
    return fallback
  }
}
function saveSetting(key, value) {
  try {
    localStorage.setItem("minesweeper." + key, String(value))
  } catch {}
}

// Troll is the default every time the game starts (MineSweeper.js can pass
// --gamemode=normal); the shape and the options are remembered.
let playMode = "troll"
let shape = E.SHAPES[loadSetting("shape")] ? loadSetting("shape") : "classic"
let noGuess = loadSetting("noGuess", "1") === "1"
let guessPunish = loadSetting("guessPunish", "0") === "1"
let useMarks = loadSetting("marks", "0") === "1"
// how big a new board's window is (1 = 16 px squares); resizing the window
// by hand changes it too
let zoomPref = Math.min(4, Math.max(0.5, Number(loadSetting("zoom", "1")) || 1))

// Old switch, still understood: troll = false means Normal
Object.defineProperty(window, "troll", {
  get: () => playMode === "troll",
  set: (on) => setPlayMode(on ? "troll" : playMode === "troll" ? "normal" : playMode),
})

/* MARK: look
=============== */

// Everything is drawn (skin.js): no images. View → Palette picks the colours.
const S = window.MSSkin
let paletteName = S.PALETTES[loadSetting("palette")] ? loadSetting("palette") : "w93"
let pal = S.paletteFor(paletteName)

// the face's moods (these used to be the face images)
const faceSmile = "smile"
const faceOoh = "ooh"
const faceDead = "dead"
const faceWin = "win"
const faceWait = "wait"
const facePirate = "pirate"

/* MARK: game state
=================== */

// what each cell looks like
const BLANK = -1
const FLAG = -2
const QUESTION = -3
const MINE = -4
const DEATH = -5
const MISFLAG = -6

let difficulty = "beginner" // or "custom"
let custom = { rows: 9, cols: 9, mines: 10 }

let topo // shape: cells, neighbours, polygons (engine.js)
let minesTotal = 10
let mines = null // Uint8Array, made on the first click
let counts = null
let open // Uint8Array: opened
let flagged // Uint8Array: 0, 1 flag, 2 question mark
let proven // Uint8Array: mines Autopilot proved (never wrong)
let look // Int8Array: what's drawn (a number when open, or one of the above)

let started = false
let generating = false
let dead = false
let win = false
let bombsFlagged = 0
let cellsOpen = 0
let numMoves = 0
let flagsPlaced = 0 // flags you put down yourself (for an achievement)
let autoMoves = 0
let hintsUsed = 0
let punished = false
let paused = false
let daily = null // { date, label, first } while playing the daily board
let pressed = new Set() // squares drawn pushed in while a button is held
let openRemainingUsed = false
let pointingAt = -1

// the clock: counts real time while the game is on screen
let clockCurrent = -1
let clockTimer = 0
let clockRunning = false
let clockElapsed = 0 // ms before the current stretch
let clockSince = 0 // when the current stretch started

let faceMood = faceSmile
let facePressed = false
let bombText = "000"
let bombReady = false // every mine flagged: the counter turns into a button
let timeText = "000"

function setFace(mood) {
  if (mood === faceMood) return
  faceMood = mood
  requestDraw()
}

/* MARK: layout
=============== */

// The window is one canvas. Sizes below are at 100%; the whole thing scales.
const OUT = 3 // outer raised edge
const PAD = 6 // space inside it
const PANEL_H = 33 // the counters-and-face strip
const GAP = 6
const EDGE = 3 // sunken edge around the squares

let L = {} // where everything goes, at 100%

function layout() {
  const inner = Math.max(topo.width + 2 * EDGE, 124)
  const x0 = OUT + PAD
  const panel = { x: x0, y: x0, w: inner, h: PANEL_H }
  const cy = panel.y + Math.round((PANEL_H - 25) / 2)
  const boardW = topo.width + 2 * EDGE
  const box = { x: x0 + Math.round((inner - boardW) / 2), y: panel.y + PANEL_H + GAP, w: boardW, h: topo.height + 2 * EDGE }
  L = {
    w: inner + 2 * x0,
    h: box.y + box.h + x0,
    panel,
    bombs: { x: panel.x + 6, y: cy, w: 41, h: 25 },
    time: { x: panel.x + panel.w - 6 - 41, y: cy, w: 41, h: 25 },
    face: { x: panel.x + Math.round((panel.w - 26) / 2), y: panel.y + Math.round((PANEL_H - 26) / 2), w: 26, h: 26 },
    box,
    board: { x: box.x + EDGE, y: box.y + EDGE },
  }
}

const boardEl = document.querySelector("#board")
let canvas
let ctx
let dpr = 1

const STYLE = document.createElement("style")
STYLE.textContent = `
  html, body { height: 100%; margin: 0; overflow: hidden; }
  #board { position: fixed; inset: 0; display: block !important; }
  #board canvas { display: block; width: 100%; height: 100%; touch-action: none; }
`
document.head.append(STYLE)

function buildBoard() {
  const preset = daily ? E.presetBoard(daily.shape, "intermediate") : difficulty === "custom" ? null : E.presetBoard(shape, difficulty)
  if (preset) {
    topo = preset.topo
    minesTotal = preset.mines
  } else {
    topo = E.buildTopology(shape, custom.rows, custom.cols)
    minesTotal = Math.min(custom.mines, E.maxMines(topo))
  }
  layout()
  if (!canvas) {
    canvas = document.createElement("canvas")
    canvas.setAttribute("aria-label", "Minesweeper")
    boardEl.replaceChildren(canvas)
    ctx = canvas.getContext("2d")
    addInput()
    addTouch()
  }
  frameSize = { w: L.w, h: L.h }
  resizeWindow()
  fit()
  newGame()
  showTitle()
}

/* MARK: zoom & window size
=========================== */

let frameSize = { w: 152, h: 191 } // the game at 100%
let viewScale = 1
let view = { ox: 0, oy: 0 } // where the game sits in the window
let ownResizeUntil = 0

// Ask Windows 93 for a window that fits this board at the chosen zoom
function resizeWindow() {
  ownResizeUntil = performance.now() + 800
  window.resizeTo(Math.round(frameSize.w * zoomPref), Math.round(frameSize.h * zoomPref))
}

function windowDialog() {
  try {
    return window.frameElement?.closest?.("ui-dialog") ?? null
  } catch {
    return null
  }
}

// Scale the game to the window. Nothing is a bitmap, so any size is sharp.
function fit() {
  if (!canvas) return
  const w = window.innerWidth || frameSize.w
  const h = window.innerHeight || frameSize.h
  let s = Math.min(w / frameSize.w, h / frameSize.h)
  if (!(s > 0)) s = 1
  viewScale = s
  view = { ox: (w - frameSize.w * s) / 2, oy: (h - frameSize.h * s) / 2 }
  dpr = window.devicePixelRatio || 1
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  draw()
}

window.addEventListener("resize", () => {
  fit()
  // resized by hand (not maximized): new boards keep this size
  if (performance.now() > ownResizeUntil && !windowDialog()?.maximized && canvas) {
    zoomPref = Math.round(viewScale * 100) / 100
    saveSetting("zoom", zoomPref)
  }
})

function setZoom(z) {
  zoomPref = z
  saveSetting("zoom", z)
  resizeWindow()
  setTimeout(fit, 50)
}

function setPalette(name) {
  if (!S.PALETTES[name]) return
  paletteName = name
  saveSetting("palette", name)
  pal = S.paletteFor(name)
  requestDraw()
  if (name === "hotdog") achieve("unlock", "minesweeper.hotdog")
}

// "Follow the Windows theme": pick up theme changes when the window is used
window.addEventListener("focus", () => {
  if (paletteName === "system") {
    pal = S.paletteFor("system")
    requestDraw()
  }
})

function showTitle() {
  const title = daily ? `Daily Board, ${daily.label} · ${E.SHAPES[daily.shape].label}` : null
  window.onGameTitle?.(title)
}

/* MARK: drawing
================ */

let drawQueued = false
function requestDraw() {
  if (drawQueued || !ctx) return
  drawQueued = true
  requestAnimationFrame(draw)
}

// animations: the reveal ripple and the hint glow (parody.js asks for them)
const anims = new Map() // cell → { kind, start }
const POP_MS = 190
const HINT_MS = 2400

function draw() {
  drawQueued = false
  // nothing to draw until newGame() has set up this board's squares
  if (!ctx || !look || look.length !== topo.cells.length) return
  const now = performance.now()

  // the window's background, then the game, scaled
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = pal.face
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const k = dpr * viewScale
  ctx.setTransform(k, 0, 0, k, view.ox * dpr, view.oy * dpr)
  ctx.lineCap = "butt"

  // frame, panel, counters, face
  S.bevel(ctx, 0, 0, L.w, L.h, OUT, true, pal)
  S.bevel(ctx, L.panel.x, L.panel.y, L.panel.w, L.panel.h, 2, false, pal)
  S.drawCounter(ctx, L.bombs.x, L.bombs.y, bombText, pal, bombReady)
  S.drawCounter(ctx, L.time.x, L.time.y, timeText, pal)
  S.drawFace(ctx, L.face.x, L.face.y, faceMood, facePressed, pal)
  S.bevel(ctx, L.box.x, L.box.y, L.box.w, L.box.h, EDGE, false, pal)

  // the squares
  ctx.save()
  ctx.beginPath()
  ctx.rect(L.board.x, L.board.y, topo.width, topo.height)
  ctx.clip()
  ctx.translate(L.board.x, L.board.y)
  ctx.fillStyle = pal.face
  ctx.fillRect(0, 0, topo.width, topo.height)
  if (paused && clockRunning) {
    drawPaused()
    ctx.restore()
    return
  }
  let animating = false
  const glows = []
  topo.cells.forEach((cell, i) => {
    const anim = anims.get(i)
    if (!anim) return drawCell(i)
    const t = now - anim.start
    if (anim.kind === "pop") {
      if (t >= POP_MS) {
        anims.delete(i)
        return drawCell(i)
      }
      animating = true
      const p = Math.max(0, t / POP_MS)
      // scale .25 → 1 with a little overshoot, bright and grey at first
      const sc = 0.25 + 0.75 * (1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2))
      ctx.save()
      ctx.translate(cell.cx, cell.cy)
      ctx.scale(sc, sc)
      ctx.translate(-cell.cx, -cell.cy)
      if (p < 1) ctx.filter = `brightness(${2.2 - 1.2 * p}) saturate(${p})`
      drawCell(i)
      ctx.restore()
    } else if (anim.kind === "hint") {
      if (t >= HINT_MS) {
        anims.delete(i)
        return drawCell(i)
      }
      animating = true
      glows.push([i, t])
      drawCell(i)
    }
  })
  // glowing cells on top, so their outline isn't covered by the neighbours
  for (const [i, t] of glows) {
    const cell = topo.cells[i]
    const pulse = Math.sin(((t % 600) / 600) * Math.PI)
    const sc = 1 + 0.25 * pulse
    ctx.save()
    ctx.translate(cell.cx, cell.cy)
    ctx.scale(sc, sc)
    ctx.translate(-cell.cx, -cell.cy)
    ctx.filter = `brightness(${1 + 0.8 * pulse}) drop-shadow(0 0 3px #ff0)`
    drawCell(i)
    ctx.filter = "none"
    path(cell.poly)
    ctx.strokeStyle = "#ff0"
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
  if (animating) requestDraw()
}

// While paused the board is hidden, so the clock can't be cheated
function drawPaused() {
  ctx.fillStyle = pal.shadow
  ctx.fillRect(0, 0, topo.width, topo.height)
  ctx.fillStyle = pal.light
  ctx.font = "bold 12px Tahoma, Verdana, sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText("Paused", topo.width / 2, topo.height / 2)
}

function path(poly) {
  ctx.beginPath()
  poly.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
}

function drawCell(i) {
  const cell = topo.cells[i]
  // a covered square under a held button looks pushed in (an open 0)
  const v = pressed.has(i) && look[i] === BLANK ? 0 : look[i]
  if (topo.tiling === "square") drawSquare(cell, v)
  else drawShape(cell, v)
}

// A classic 16 × 16 square
function drawSquare(cell, v) {
  const [x, y] = cell.poly[0]
  const raised = v === BLANK || v === FLAG || v === QUESTION
  if (raised) {
    ctx.fillStyle = pal.face
    ctx.fillRect(x, y, 16, 16)
    S.bevel(ctx, x, y, 16, 16, 2, true, pal)
  } else {
    ctx.fillStyle = v === DEATH ? pal.death : pal.open
    ctx.fillRect(x, y, 16, 16)
    ctx.fillStyle = pal.grid
    ctx.fillRect(x, y, 16, 1)
    ctx.fillRect(x, y, 1, 16)
  }
  drawGlyph(cell, v, 1, 13)
}

// What goes on a square: number, flag, mark, mine
function drawGlyph(cell, v, scale, font) {
  const x = cell.cx + (topo.tiling === "square" ? 0.5 : 0)
  const y = cell.cy + (topo.tiling === "square" ? 0.5 : 0)
  if (v > 0) S.drawNumber(ctx, x, y, v, font, pal)
  else if (v === FLAG) S.drawFlag(ctx, x, y, scale, pal)
  else if (v === QUESTION) S.drawMark(ctx, x, y, font, pal)
  else if (v === MINE || v === DEATH || v === MISFLAG) {
    S.drawMine(ctx, x, y, scale, pal)
    if (v === MISFLAG) S.drawCross(ctx, x, y, 5 * scale, pal)
  }
}

// Hexagons and triangles, in the same style
function drawShape(cell, v) {
  const poly = cell.poly
  const raised = v === BLANK || v === FLAG || v === QUESTION
  ctx.save()
  path(poly)
  ctx.fillStyle = v === DEATH ? pal.death : raised ? pal.face : pal.open
  ctx.fill()
  if (raised) {
    // light edges face up and left, dark ones down and right
    ctx.clip()
    for (let k = 0; k < poly.length; k++) {
      const [x1, y1] = poly[k]
      const [x2, y2] = poly[(k + 1) % poly.length]
      let nx = y2 - y1
      let ny = x1 - x2
      // make the normal point outwards
      const mx = (x1 + x2) / 2 - cell.cx
      const my = (y1 + y2) / 2 - cell.cy
      if (nx * mx + ny * my < 0) {
        nx = -nx
        ny = -ny
      }
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.strokeStyle = nx + ny < 0 ? pal.light : pal.shadow
      ctx.lineWidth = 4
      ctx.stroke()
    }
    ctx.restore()
    ctx.save()
    path(poly)
  }
  ctx.strokeStyle = pal.grid
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()
  const tri = topo.tiling === "tri"
  drawGlyph(cell, v, tri ? 0.72 : 0.95, tri ? (v > 9 ? 8 : 10) : 12)
}

/* MARK: input
============== */

// Window coordinates → the game's own (100%) coordinates
function toGame(clientX, clientY) {
  const r = canvas.getBoundingClientRect()
  const sx = r.width / (canvas.width / dpr) || 1 // CSS zoom, if any
  return {
    x: ((clientX - r.left) / sx - view.ox) / viewScale,
    y: ((clientY - r.top) / sx - view.oy) / viewScale,
  }
}

const inside = (p, b) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h

function cellAt(clientX, clientY) {
  const p = toGame(clientX, clientY)
  const x = p.x - L.board.x
  const y = p.y - L.board.y
  if (x < 0 || y < 0 || x >= topo.width || y >= topo.height) return -1
  for (let i = 0; i < topo.cells.length; i++) {
    const { poly } = topo.cells[i]
    let hit = false
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const [xa, ya] = poly[a]
      const [xb, yb] = poly[b]
      if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) hit = !hit
    }
    if (hit) return i
  }
  return -1
}

/* The mouse, as in Windows: left opens, right flags, and both together (or
   the middle button) chord: open around a number whose mines are flagged.
   Squares sink while a button is held over them. The face starts a new game;
   the mine counter opens the rest once every mine is flagged. */

let chording = false // both buttons (or the middle one) are involved
let chordDone = false
let leftDown = false
let downOn = null // "face", "bombs" or "board": where the left button went down

function setPressed(i) {
  const next = new Set()
  if (i !== -1 && !dead && !win && !paused) {
    if (chording) for (const j of [i, ...topo.neighbors[i]]) next.add(j)
    else if (leftDown && downOn === "board") next.add(i)
  }
  if (next.size === pressed.size && [...next].every((j) => pressed.has(j))) return
  pressed = next
  requestDraw()
}

let longPress = 0
let longPressed = false

function addInput() {
  canvas.addEventListener("contextmenu", (e) => e.preventDefault())

  canvas.addEventListener("mousedown", (e) => {
    e.preventDefault()
    const p = toGame(e.clientX, e.clientY)
    if (e.button === 0 && inside(p, L.face)) {
      downOn = "face"
      leftDown = true
      facePressed = true
      return requestDraw()
    }
    if (e.button === 0 && inside(p, L.bombs)) {
      downOn = "bombs"
      leftDown = true
      return
    }
    if (dead || win || paused) return
    downOn = "board"
    if (e.button === 1 || (e.buttons & 3) === 3) chording = true
    if (e.button === 0) leftDown = true
    if (leftDown || chording) setFace(faceOoh)
    setPressed(cellAt(e.clientX, e.clientY))
  })

  canvas.addEventListener("mousemove", (e) => {
    pointingAt = cellAt(e.clientX, e.clientY)
    if (downOn === "face") {
      const on = inside(toGame(e.clientX, e.clientY), L.face)
      if (on !== facePressed) {
        facePressed = on
        requestDraw()
      }
    } else if (e.buttons) setPressed(pointingAt)
  })

  canvas.addEventListener("mouseleave", () => {
    pointingAt = -1
    setPressed(-1)
  })

  // on the window, so letting go outside the board still ends the press
  window.addEventListener("mouseup", onMouseUp)
}

function onMouseUp(e) {
  const onCanvas = e.target === canvas
  const p = onCanvas ? toGame(e.clientX, e.clientY) : { x: -1, y: -1 }

  if (downOn === "face" || downOn === "bombs") {
    const was = downOn
    downOn = null
    leftDown = false
    if (facePressed) {
      facePressed = false
      requestDraw()
    }
    if (was === "face" && inside(p, L.face)) newGame()
    if (was === "bombs" && inside(p, L.bombs)) bombCountClick()
    return
  }

  const i = onCanvas ? cellAt(e.clientX, e.clientY) : -1
  if (chording) {
    // the first button let go does the chord; the other one does nothing
    if (!chordDone) {
      chordDone = true
      if (i !== -1) chordClick(i)
    }
    if (!(e.buttons & 7)) {
      chording = false
      chordDone = false
      leftDown = false
      downOn = null
    }
    setPressed(-1)
    if (!dead && !win) setFace(faceSmile)
    return
  }
  if (e.button === 0) {
    leftDown = false
    downOn = null
  }
  setPressed(-1)
  if (i === -1) {
    if (!dead && !win && e.button === 0) setFace(faceSmile)
    return
  }
  if (e.button === 0 || e.button === 2) cellClick(i, e.button)
}

function addTouch() {
  // touch: tap opens, hold flags; tap the face for a new game
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return
    const p = toGame(e.clientX, e.clientY)
    if (inside(p, L.face) || inside(p, L.bombs) || dead || win || paused) return
    setFace(faceOoh)
    longPressed = false
    const at = cellAt(e.clientX, e.clientY)
    longPress = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        longPressed = true
        if (at !== -1) cellClick(at, 2)
        navigator.vibrate?.(20)
      }, 450),
    }
  })
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" || !longPress) return
    // a finger that slides isn't a long press
    if (Math.hypot(e.clientX - longPress.x, e.clientY - longPress.y) > 8) cancelLongPress()
  })
  canvas.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse") return
    const p = toGame(e.clientX, e.clientY)
    if (inside(p, L.face)) return newGame()
    if (inside(p, L.bombs)) return bombCountClick()
    const wasLong = longPressed
    cancelLongPress()
    if (wasLong) return
    const i = cellAt(e.clientX, e.clientY)
    if (i === -1) {
      if (!dead && !win) setFace(faceSmile)
      return
    }
    cellClick(i, 0)
  })
  canvas.addEventListener("pointercancel", cancelLongPress)
}

function cancelLongPress() {
  if (longPress) clearTimeout(longPress.timer)
  longPress = 0
}

// both buttons / middle button on a square
function chordClick(i) {
  if (dead || win || generating || paused || !started) return
  numMoves++
  if (daily && !clockRunning) clockStart()
  if (open[i]) chord(i)
}

document.oncontextmenu = () => false

document.addEventListener("keydown", (e) => {
  if (e.key === "F2") {
    e.preventDefault()
    newGame()
  } else if ((e.key === "h" || e.key === "H") && !e.ctrlKey && !e.metaKey && !e.altKey) {
    hint()
  } else if (e.key === " " && pointingAt !== -1) {
    // Space flags the square under the mouse
    e.preventDefault()
    cellClick(pointingAt, 2)
  }
})

/* MARK: playing
================ */

// parody.js's hooks (explosions, roasts, the ripple), if it's loaded
function fx(name, ...args) {
  if (typeof window[name] === "function") {
    try {
      return window[name](...args)
    } catch (e) {
      console.error(e)
    }
  }
}

/* Windows 93.11's achievements (42/api/os/achievements.js), handed over
   by MineSweeper.js; nothing happens when the game runs on its own. */
function achieve(method, ...args) {
  try {
    window.achievements?.[method]?.(...args)?.catch?.(() => {})
  } catch {}
}

function achieveWin() {
  const seconds = clockElapsedMs() / 1000
  // hints, the Konami code and Autopilot (which plays for you) don't count for the skill ones
  const helped = hintsUsed > 0 || window.konamiUsed || (playMode === "autopilot" && !daily)
  const size = daily ? "intermediate" : difficulty
  achieve("unlock", "minesweeper.win")
  if (!daily && difficulty !== "custom") achieve("unlock", `minesweeper.${difficulty}`)
  if (daily) achieve("collect", "minesweeper.dailies", daily.date)
  const playedShape = daily ? daily.shape : shape
  achieve("collect", "minesweeper.shapes", playedShape)
  if (playedShape === "hexagons") achieve("unlock", "minesweeper.hexagons")
  if (playMode === "mindless" && !daily) achieve("unlock", "minesweeper.mindless")
  if (playMode === "autopilot" && !daily) achieve("unlock", "minesweeper.autopilot")
  if (guessPunish) achieve("unlock", "minesweeper.punish")
  if (!helped && !daily && shape === "classic") {
    if (difficulty === "beginner" && seconds < 10) achieve("unlock", "minesweeper.speed")
    if (difficulty === "expert" && seconds < 120) achieve("unlock", "minesweeper.expertSpeed")
  }
  if (!helped && (size === "intermediate" || size === "expert") && flagsPlaced === 0) achieve("unlock", "minesweeper.flagless")
  const eff = efficiency()
  if (!helped && eff.percent >= 100 && eff.needed >= 10) achieve("unlock", "minesweeper.efficient")
}

function newGame() {
  if (!topo) return
  fx("msNewGame")
  flagsPlaced = 0
  const n = topo.cells.length
  mines = null
  counts = null
  open = new Uint8Array(n)
  flagged = new Uint8Array(n)
  proven = new Uint8Array(n)
  look = new Int8Array(n).fill(BLANK)
  anims.clear()
  started = false
  generating = false
  dead = false
  win = false
  punished = false
  bombsFlagged = 0
  cellsOpen = 0
  numMoves = 0
  autoMoves = 0
  hintsUsed = 0
  openRemainingUsed = false
  pressed = new Set()
  clockStop()
  clockCurrent = -1
  clockElapsed = 0
  updateClock()
  if (daily) startDaily()
  updateNumBombs()
  setFace(faceSmile)
  requestDraw()
}

/* MARK: daily board
==================== */

function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// The same board for everyone on the same date: the shape changes day to day,
// it's always Intermediate-sized and no-guess, and it starts already opened
// at the same square. The clock starts with your first click.
function dailyFor(date) {
  const [y, m, d] = date.split("-").map(Number)
  const dayNumber = Math.floor(Date.UTC(y, m - 1, d) / 86400000)
  const order = Object.keys(E.SHAPES)
  const label = new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
  return { date, label, shape: order[dayNumber % order.length], seed: E.hashSeed("Windows 93.11 Minesweeper " + date) }
}

function startDaily() {
  // the square nearest the middle of the board
  const mid = { cx: topo.width / 2, cy: topo.height / 2 }
  let first = 0
  topo.cells.forEach((c, i) => {
    if (dist(c, mid) < dist(topo.cells[first], mid)) first = i
  })
  daily.first = first
  const made = E.generate(topo, minesTotal, first, { guarantee: "full", seed: daily.seed, maxTries: 4000 })
  mines = made.mines
  counts = E.countsFor(topo, mines)
  started = true
  openFrom(first)
}

function playDaily() {
  daily = dailyFor(todayKey())
  buildBoard()
}

function leaveDaily() {
  if (!daily) return false
  daily = null
  showTitle()
  return true
}

function cellClick(i, button) {
  if (dead || win || generating || paused) return
  setFace(faceSmile)
  numMoves++
  if (daily && !clockRunning) clockStart() // the daily board is open before you click
  if (button === 2) return toggleFlag(i)
  fx("msClickStarted")
  if (!started) return firstClick(i)
  if (open[i]) chord(i)
  else if (!flagged[i]) reveal([i])
}

function toggleFlag(i) {
  if (open[i]) return
  if (flagged[i] === 1) {
    flagged[i] = useMarks ? 2 : 0
    bombsFlagged--
  } else if (flagged[i] === 2) {
    flagged[i] = 0
  } else {
    flagged[i] = 1
    bombsFlagged++
    flagsPlaced++
  }
  look[i] = flagged[i] === 1 ? FLAG : flagged[i] === 2 ? QUESTION : BLANK
  updateNumBombs()
  requestDraw()
}

// The board is made on the first click, so that click can be safe (except in
// Troll mode) and, for no-guess boards, so the solver starts from it.
function firstClick(i) {
  generating = true
  setFace(faceWait)
  setTimeout(() => {
    if (playMode === "troll" && !daily) {
      // every choice is wrong, starting with this one
      mines = new Uint8Array(topo.cells.length)
      mines[i] = 1
      const rest = []
      for (let k = 0; k < topo.cells.length; k++) if (k !== i) rest.push(k)
      for (let m = 1; m < minesTotal; m++) {
        const pick = Math.floor(Math.random() * rest.length)
        mines[rest[pick]] = 1
        rest.splice(pick, 1)
      }
    } else {
      const guarantee = playMode === "mindless" ? "trivial" : playMode === "autopilot" || noGuess ? "full" : false
      const made = E.generate(topo, minesTotal, i, {
        guarantee,
        requireHard: playMode === "autopilot",
        timeLimit: 2500,
      })
      mines = made.mines
      if (guarantee && !made.solvable) console.warn("Minesweeper: couldn't make a no-guess board this time")
    }
    counts = E.countsFor(topo, mines)
    generating = false
    started = true
    setFace(faceSmile)
    clockStart()
    reveal([i], { first: true })
    if (konamiPending) {
      konamiPending = false
      fx("onKonamiReady")
    }
  }, 30)
}

// Click on an open number with all its mines flagged: open the rest around it
function chord(i) {
  const v = look[i]
  if (v <= 0) return
  let flags = 0
  const around = []
  for (const j of topo.neighbors[i]) {
    if (flagged[j] === 1) flags++
    else if (!open[j]) around.push(j)
  }
  if (flags === counts[i] && around.length) {
    achieve("increment", "minesweeper.chords")
    reveal(around)
  }
}

function reveal(cells, { first = false } = {}) {
  // Guess punishment: a square that could be a mine (judging only from the
  // numbers on screen) becomes one
  if (guessPunish && !first && (playMode !== "troll" || daily)) {
    for (const c of cells) {
      if (open[c] || flagged[c] === 1) continue
      const verdict = judgeGuess(c)
      if (verdict === "mine") {
        punished = true
        return explode(c)
      }
    }
  }

  for (const c of cells) {
    if (open[c] || flagged[c] === 1) continue
    if (mines[c]) return explode(c)
    openFrom(c)
  }
  afterOpening()
}

// Opens a cell, and the area around it when it's a 0 (flags stay closed)
function openFrom(start) {
  const stack = [start]
  while (stack.length) {
    const i = stack.pop()
    if (open[i] || flagged[i] === 1 || mines[i]) continue
    open[i] = 1
    if (flagged[i] === 2) flagged[i] = 0
    look[i] = counts[i]
    cellsOpen++
    fx("msRevealed", i)
    if (counts[i] === 0) for (const j of topo.neighbors[i]) if (!open[j]) stack.push(j)
  }
}

function afterOpening() {
  requestDraw()
  if (checkWin()) return
  autopilot()
}

function checkWin() {
  if (dead || win) return win
  if (cellsOpen + minesTotal < topo.cells.length) return false
  clockStop()
  // flag whatever is left
  for (let i = 0; i < topo.cells.length; i++) {
    if (!open[i] && flagged[i] !== 1) {
      flagged[i] = 1
      look[i] = FLAG
    }
  }
  win = true
  bombsFlagged = minesTotal
  updateNumBombs()
  setFace(faceWin)
  requestDraw()
  const record = recordTime()
  achieveWin()
  fx("msWon", { record, efficiency: efficiency() })
  return true
}

function explode(c) {
  clockStop()
  dead = true
  look[c] = DEATH
  // show the other mines, and the flags that were wrong
  for (let i = 0; i < topo.cells.length; i++) {
    if (open[i] || i === c) continue
    if (mines[i] && flagged[i] !== 1) look[i] = MINE
    else if (!mines[i] && flagged[i] === 1) look[i] = MISFLAG
  }
  updateNumBombs()
  const trolled = playMode === "troll" && !daily
  setFace(trolled ? facePirate : faceDead)
  requestDraw()
  if (trolled) achieve("increment", "minesweeper.trolls")
  fx("msExplode", c)
  fx("msLost", c, { punished, troll: trolled })
}

// The fewest clicks this board needed, against the clicks you made
function efficiency() {
  let needed = E.minimumClicks(topo, mines, counts)
  if (daily) needed-- // the daily board's opening came free
  const clicks = Math.max(1, numMoves)
  const seconds = clockElapsedMs() / 1000
  return {
    needed,
    clicks,
    percent: Math.round((needed / clicks) * 100),
    perSecond: seconds >= 1 ? Math.round((needed / seconds) * 100) / 100 : null,
    autoMoves,
  }
}

/* MARK: guess punishment
========================= */

function judgeGuess(c) {
  // Is there any layout that fits the numbers where this is a mine?
  const asMine = E.findLayout(topo, open, counts, minesTotal, c, true)
  if (asMine === undefined) return "unsure" // too many possibilities: benefit of the doubt
  if (asMine === null) return "safe" // provably safe: well reasoned

  // It could be a mine. Was there a provably safe move anywhere? If not (a
  // board that needs a guess), the guess is forgiven: it lands safe if it can.
  const known = E.provablySafe(topo, open, counts, minesTotal)
  if (!known.safe.length) {
    if (mines[c]) {
      const asSafe = E.findLayout(topo, open, counts, minesTotal, c, false)
      if (asSafe) useLayout(asSafe)
    }
    return "forgiven"
  }
  if (!mines[c]) useLayout(asMine)
  return "mine"
}

// Swap in another layout that matches everything on screen
function useLayout(layout) {
  mines = layout
  counts = E.countsFor(topo, mines)
}

/* MARK: autopilot
================== */

// After each move: flag every mine a single number proves, open every square
// a single number proves safe, repeat. The harder deductions are yours.
function autopilot() {
  if (playMode !== "autopilot" || daily || dead || win || !started) return
  for (let round = 0; round < 1000; round++) {
    const found = E.deduce(topo, open, counts, proven, minesTotal, "trivial")
    let acted = false
    for (const j of found.mine) {
      if (proven[j]) continue
      proven[j] = 1
      acted = true
      if (flagged[j] !== 1) {
        if (flagged[j] === 0 || flagged[j] === 2) bombsFlagged++
        flagged[j] = 1
        look[j] = FLAG
        autoMoves++
      }
    }
    for (const j of found.safe) {
      if (open[j] || flagged[j] === 1) continue // your flag: your call
      openFrom(j)
      autoMoves++
      acted = true
    }
    if (!acted) break
  }
  updateNumBombs()
  requestDraw()
  checkWin()
}

/* MARK: counter & clock
======================== */

// With every mine flagged, clicking the counter opens everything else
function bombCountClick() {
  if (dead || win || !started || minesTotal - bombsFlagged !== 0) return false
  clockStop()
  numMoves++
  openRemainingUsed = true
  for (let i = 0; i < topo.cells.length; i++) {
    if (open[i] || flagged[i] === 1) continue
    if (mines[i]) return explode(i), false
    openFrom(i)
  }
  afterOpening()
  return false
}

function updateNumBombs() {
  // every mine flagged: the counter shows 000 in the "click me" colour
  bombReady = !dead && !win && started && minesTotal - bombsFlagged === 0
  const left = minesTotal - bombsFlagged
  const digits = String(Math.min(999, Math.abs(left))).padStart(3, "0")
  bombText = left < 0 ? "-" + digits.slice(1) : digits
  requestDraw()
}

function updateClock() {
  const t = Math.min(999, Math.max(0, clockCurrent))
  timeText = String(t).padStart(3, "0")
  requestDraw()
}

function clockElapsedMs() {
  return clockElapsed + (clockRunning && !paused ? performance.now() - clockSince : 0)
}

function clockStart() {
  clockStop()
  clockElapsed = 0
  clockRunning = true
  clockSince = performance.now()
  clockCurrent = 0
  updateClock()
  clockTimer = setInterval(tick, 200)
}

function tick() {
  const t = Math.floor(clockElapsedMs() / 1000)
  if (t !== clockCurrent) {
    clockCurrent = t
    updateClock()
  }
}

function clockStop() {
  if (clockRunning && !paused) clockElapsed += performance.now() - clockSince
  clockRunning = false
  clearInterval(clockTimer)
  clockTimer = 0
}

/* MARK: pause
============== */

// The clock stops (and the board hides) while the window is minimized, on
// another virtual desktop, or in a background browser tab.
function setPaused(on) {
  if (on === paused) return
  if (on && clockRunning) clockElapsed += performance.now() - clockSince
  if (!on && clockRunning) clockSince = performance.now()
  paused = on
  if (!on) tick()
  requestDraw()
}

function outOfSight() {
  if (document.hidden) return true
  const d = windowDialog()
  if (!d) return false
  if (d.minimized) return true
  return typeof d.checkVisibility === "function" ? !d.checkVisibility() : false
}

setInterval(() => setPaused(outOfSight()), 400)
document.addEventListener("visibilitychange", () => setPaused(outOfSight()))

/* MARK: hint & best times
========================== */

function hint() {
  if (dead || win) return say("The game is over. Press F2 for a new one.")
  if (playMode === "troll" && !daily) return say("Hint: in Troll mode, every square is the wrong square.\n\n(Game → Mode → Normal, if you'd like a fair fight.)")
  if (!started) return say("Click anywhere. The first click is always safe.")
  const known = E.provablySafe(topo, open, counts, minesTotal)
  const safe = known.safe.filter((i) => flagged[i] !== 1)
  hintsUsed++
  achieve("unlock", "minesweeper.hint")
  if (safe.length) {
    // the safe square closest to where you are
    const from = pointingAt !== -1 ? topo.cells[pointingAt] : topo.cells[safe[0]]
    safe.sort((a, b) => dist(topo.cells[a], from) - dist(topo.cells[b], from))
    return glow(safe[0])
  }
  const mine = known.mine.find((i) => flagged[i] !== 1)
  if (mine !== undefined) return glow(mine), say("That glowing square is a mine. Flag it, and look around it.")
  hintsUsed--
  say("There's no safe move left: this one needs a guess.\n\nGame → Options → No-guess boards, and you'll never see this again.")
}

const dist = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy)

function glow(i) {
  anims.set(i, { kind: "hint", start: performance.now() })
  requestDraw()
}

function say(text) {
  try {
    if (window.top !== window.self && top.os?.alert) return void top.os.alert(text, { label: "Minesweeper", icon: "info" })
  } catch {}
  alert(text)
}

function bestKey() {
  if (daily) return "daily/" + daily.date
  if (difficulty === "custom") return null
  return [shape, difficulty, playMode, guessPunish ? "punish" : "", noGuess || playMode === "mindless" || playMode === "autopilot" ? "" : "guessy"].filter(Boolean).join("/")
}

function readBest() {
  try {
    return JSON.parse(localStorage.getItem("minesweeper.best") ?? "{}") ?? {}
  } catch {
    return {}
  }
}

// a new best time? (not with hints or the Konami code)
function recordTime() {
  const key = bestKey()
  if (!key || (playMode === "troll" && !daily) || hintsUsed || window.konamiUsed) return null
  const best = readBest()
  const previous = best[key]?.time
  if (previous !== undefined && previous <= clockCurrent) return { time: clockCurrent, best: previous, isNew: false }
  const eff = efficiency()
  best[key] = { time: clockCurrent, date: todayKey(), efficiency: eff.percent }
  try {
    localStorage.setItem("minesweeper.best", JSON.stringify(best))
  } catch {}
  return { time: clockCurrent, best: previous, isNew: true }
}

function bestTimesText() {
  const best = readBest()
  const keys = Object.keys(best).sort()
  if (!keys.length) return "No best times yet. Win a Beginner, Intermediate or Expert game (no hints, no cheats)."
  return keys
    .map((key) => {
      const eff = best[key].efficiency ? `, ${best[key].efficiency}% efficient` : ""
      if (key.startsWith("daily/")) {
        const day = dailyFor(key.slice(6))
        return `Daily board ${day.label} (${E.SHAPES[day.shape].label}): ${best[key].time} s${eff}`
      }
      const [sh, diff, mode, ...flags] = key.split("/")
      const label = `${E.SHAPES[sh]?.label ?? sh}, ${diff[0].toUpperCase() + diff.slice(1)}, ${mode[0].toUpperCase() + mode.slice(1)}${flags.includes("punish") ? ", Guess punishment" : ""}${flags.includes("guessy") ? ", guessing allowed" : ""}`
      return `${label}: ${best[key].time} s${eff} (${best[key].date})`
    })
    .join("\n")
}

/* MARK: settings from the menu
=============================== */

function init(gameFormat, x, y, b) {
  leaveDaily()
  const format = String(gameFormat ?? "beginner").toLowerCase()
  if (format === "custom") {
    custom = { rows: Number(x), cols: Number(y), mines: Number(b) }
    if (!(custom.rows >= 8 && custom.rows <= 24 && custom.cols >= 8 && custom.cols <= 32 && custom.mines >= 1)) {
      say("Minesweeper dimensions invalid:\nRows: from 8 to 24\nCols: from 8 to 32\nMines: 1 to 1/3 of squares")
      difficulty = "beginner"
    } else difficulty = "custom"
  } else {
    difficulty = E.DIFFICULTIES[format] ? format : "beginner"
  }
  buildBoard()
}

function setPlayMode(mode) {
  if (!PLAY_MODES.includes(mode)) return
  if (mode === playMode && !daily) return
  playMode = mode
  if (leaveDaily()) return buildBoard()
  if (topo) newGame()
}

function setShape(name) {
  if (!E.SHAPES[name]) return
  leaveDaily()
  shape = name
  saveSetting("shape", name)
  if (topo) buildBoard()
}

function setOption(name, on) {
  on = Boolean(on)
  if (name === "noGuess") noGuess = on
  else if (name === "guessPunish") guessPunish = on
  else if (name === "marks") useMarks = on
  else return
  saveSetting(name === "marks" ? "marks" : name, on ? "1" : "0")
  if (name === "marks" && !on) {
    for (let i = 0; i < flagged?.length; i++) if (flagged[i] === 2) {
      flagged[i] = 0
      look[i] = BLANK
    }
    requestDraw()
  }
}

/* MARK: for parody.js and MineSweeper.js
========================================= */

window.MS = {
  get state() {
    return { started, dead, win, paused, playMode: daily ? "daily" : playMode, shape: daily?.shape ?? shape, difficulty, noGuess, guessPunish, useMarks, daily: daily?.date ?? null, zoom: zoomPref, scale: viewScale }
  },
  cellCenter(i) {
    const r = canvas.getBoundingClientRect()
    const c = topo.cells[i]
    return {
      x: r.left + view.ox + (L.board.x + c.cx) * viewScale,
      y: r.top + view.oy + (L.board.y + c.cy) * viewScale,
    }
  },
  // the other mines, nearest first (for the chain reaction)
  otherMines(hit) {
    const list = []
    for (let i = 0; i < topo.cells.length; i++) {
      if (i !== hit && mines?.[i] && flagged[i] !== 1) list.push({ i, d: dist(topo.cells[i], topo.cells[hit]) })
    }
    return list.sort((a, b) => a.d - b.d).map((m) => m.i)
  },
  pop(i, delay) {
    anims.set(i, { kind: "pop", start: performance.now() + delay })
    requestDraw()
  },
  glow,
  // Flags one hidden mine (the Konami code). null if there's no board yet.
  flagRandomMine() {
    if (dead || win || !started) return null
    const hidden = []
    for (let i = 0; i < topo.cells.length; i++) if (mines[i] && flagged[i] !== 1 && !open[i]) hidden.push(i)
    if (!hidden.length) return null
    const i = hidden[Math.floor(Math.random() * hidden.length)]
    if (flagged[i] !== 1) bombsFlagged++
    flagged[i] = 1
    look[i] = FLAG
    updateNumBombs()
    glow(i)
    return i
  },
  stats() {
    const safe = topo.cells.length - minesTotal
    let left = 0
    for (let i = 0; i < topo.cells.length; i++) if (mines?.[i] && !open[i] && look[i] !== DEATH) left++
    return {
      time: Math.max(0, clockCurrent),
      moves: numMoves,
      pct: Math.round((cellsOpen / safe) * 100),
      left,
      mode: daily ? "the daily board" : difficulty === "custom" ? "Custom" : difficulty[0].toUpperCase() + difficulty.slice(1),
      shape: E.SHAPES[daily?.shape ?? shape].label,
      daily: daily ? daily.label : null,
      tiling: topo.tiling,
      playMode: daily ? "daily" : playMode,
      autoMoves,
      hints: hintsUsed,
      guessPunish,
    }
  },
}

let konamiPending = false
function konamiBeforeStart() {
  konamiPending = true
}

Object.assign(window, {
  init,
  newGame,
  faceClick: newGame,
  hint,
  bestTimesText,
  setPlayMode,
  getPlayMode: () => (daily ? null : playMode),
  setShape,
  getShape: () => (daily ? null : shape),
  playDaily,
  isDaily: () => Boolean(daily),
  setZoom,
  getZoom: () => zoomPref,
  setPalette,
  getPalette: () => paletteName,
  PALETTES: Object.fromEntries(Object.entries(S.PALETTES).map(([k, v]) => [k, v.label])),
  setOption,
  getOption: (name) => (name === "noGuess" ? noGuess : name === "guessPunish" ? guessPunish : name === "marks" ? useMarks : undefined),
  konamiBeforeStart,
})

// opened on its own (not in a Windows 93 window)
if (window.top === window.self) init("Beginner")
