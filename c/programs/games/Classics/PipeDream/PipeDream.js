/*
  Pipe Dream 93: a Windows 93.11 take on Pipe Dream (Microsoft Entertainment
  Pack 2, 1990; Pipe Mania, 1989). Based on the clone by tassaron, modified
  by enderandrew, rewritten for Windows 93.11.

  Lay pipes from the dispenser before the flooz starts flowing. Reach the
  required distance before it leaks. New here:
  - Bonus items on the board: a W93 logo (+1000) or a floppy disk (+500, and
    the flooz slows down a bit). Pipe over them and let the flooz through.
  - Crazy Error obstacles: nothing can be placed there. Click one three
    times to close it (-150 each click, as is tradition).
  - Flooz flavors, Leak Insurance, a plumber who charges $93/hour, and a
    Konami code.
*/

import { alert } from "../../../../42/ui/layout/dialog.js"

const COLS = 10
const ROWS = 7
const TILE = 48
const QUEUE = 5
const SIDE = 96 // the dispenser column
const TOP = 34 // the status strip
const W = SIDE + COLS * TILE
const H = TOP + ROWS * TILE

const N = 1
const E = 2
const S = 4
const Wd = 8
const OPP = { [N]: S, [S]: N, [E]: Wd, [Wd]: E }
const STEP = { [N]: [0, -1], [S]: [0, 1], [E]: [1, 0], [Wd]: [-1, 0] }

// the pieces, by the sides they open to
const PIECES = {
  h: E | Wd,
  v: N | S,
  x: N | E | S | Wd,
  ne: N | E,
  nw: N | Wd,
  se: S | E,
  sw: S | Wd,
}
const KINDS = Object.keys(PIECES)
const WEIGHTS = { h: 3, v: 3, x: 1, ne: 2, nw: 2, se: 2, sw: 2 }

const FLAVORS = {
  water: { label: "Water (classic flooz)", fill: "#3a8cff", light: "#9cc8ff" },
  coffee: { label: "Coffee (developer edition)", fill: "#6b3e1e", light: "#b07a4c" },
  slime: { label: "Radioactive Slime", fill: "#6bff2b", light: "#c9ff9e" },
  lava: { label: "Lava (do not drink)", fill: "#ff4a00", light: "#ffc23d" },
  grape: { label: "Grape Soda", fill: "#8b2fd1", light: "#d6a6ff" },
}

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

const rand = (n) => Math.floor(Math.random() * n)
const pick = (list) => list[rand(list.length)]

function randomPiece() {
  const total = Object.values(WEIGHTS).reduce((a, b) => a + b, 0)
  let r = Math.random() * total
  for (const k of KINDS) if ((r -= WEIGHTS[k]) < 0) return k
  return "h"
}

/* ---------------- sound: a few bleeps, no files ---------------- */

let audio
function tone(freq, dur = 0.1, type = "square", vol = 0.06, slide = 0) {
  try {
    audio ??= new AudioContext()
    const t = audio.currentTime
    const o = new OscillatorNode(audio, { type, frequency: freq })
    const g = new GainNode(audio, { gain: vol })
    if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t + dur)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(audio.destination)
    o.start(t)
    o.stop(t + dur + 0.02)
  } catch {}
}
const SFX = {
  place: () => tone(220, 0.06, "square", 0.05),
  boom: () => tone(120, 0.35, "sawtooth", 0.08, -90),
  fill: () => tone(660, 0.04, "sine", 0.03),
  bonus: () => [880, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.09, "square", 0.05), i * 80)),
  cross: () => [523, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.1, "triangle", 0.06), i * 70)),
  error: () => tone(180, 0.18, "square", 0.06, -40),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.12, "triangle", 0.06), i * 110)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.16, "sawtooth", 0.05), i * 150)),
}

/* ---------------- drawing ---------------- */

function drawPipe(ctx, kind, x, y, { start = 0, dim = false } = {}) {
  const open = start || PIECES[kind]
  const c = TILE / 2
  const r = 11 // tube half width
  ctx.save()
  ctx.translate(x, y)
  ctx.lineCap = "butt"
  const tube = (path, width, style) => {
    ctx.strokeStyle = style
    ctx.lineWidth = width
    ctx.beginPath()
    path()
    ctx.stroke()
  }
  const paths = []
  // an elbow is a quarter circle around the corner it turns past
  if (kind === "ne" || kind === "nw" || kind === "se" || kind === "sw") {
    const corner = { ne: [TILE, 0, 0.5, 1], nw: [0, 0, 0, 0.5], se: [TILE, TILE, 1, 1.5], sw: [0, TILE, 1.5, 2] }[kind]
    paths.push(() => ctx.arc(corner[0], corner[1], c, corner[2] * Math.PI, corner[3] * Math.PI))
  } else {
    if (open & (E | Wd)) paths.push(() => (ctx.moveTo(open & Wd ? 0 : c, c), ctx.lineTo(open & E ? TILE : c, c)))
    if (open & (N | S)) paths.push(() => (ctx.moveTo(c, open & N ? 0 : c), ctx.lineTo(c, open & S ? TILE : c)))
  }
  const shade = dim ? 0.55 : 1
  for (const p of paths) tube(p, r * 2 + 4, `rgb(${30 * shade} ${70 * shade} ${30 * shade})`)
  for (const p of paths) tube(p, r * 2, `rgb(${70 * shade} ${150 * shade} ${55 * shade})`)
  for (const p of paths) tube(p, r * 0.8, `rgb(${130 * shade} ${210 * shade} ${100 * shade} / 0.8)`)
  // flanges at the openings
  ctx.fillStyle = `rgb(${45 * shade} ${105 * shade} ${40 * shade})`
  for (const d of [N, E, S, Wd]) {
    if (!(open & d)) continue
    if (d === N) ctx.fillRect(c - r - 3, 0, r * 2 + 6, 5)
    if (d === S) ctx.fillRect(c - r - 3, TILE - 5, r * 2 + 6, 5)
    if (d === Wd) ctx.fillRect(0, c - r - 3, 5, r * 2 + 6)
    if (d === E) ctx.fillRect(TILE - 5, c - r - 3, 5, r * 2 + 6)
  }
  if (start) {
    // the flooz tank
    ctx.fillStyle = "#555"
    ctx.fillRect(8, 8, TILE - 16, TILE - 16)
    ctx.fillStyle = "#999"
    ctx.fillRect(11, 11, TILE - 22, TILE - 22)
    ctx.fillStyle = "#222"
    ctx.font = "bold 10px Tahoma, sans-serif"
    ctx.textAlign = "center"
    ctx.fillText("START", c, c + 4)
  }
  ctx.restore()
}

// flooz inside a pipe, from the entry side, `t` of the way (0..1)
function drawFlooz(ctx, x, y, kind, entry, exit, t, flavor) {
  if (t <= 0) return
  const c = TILE / 2
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = flavor.fill
  ctx.lineWidth = 14
  ctx.lineCap = "butt"
  ctx.beginPath()
  const point = (d) => ({ [N]: [c, 0], [S]: [c, TILE], [E]: [TILE, c], [Wd]: [0, c], 0: [c, c] })[d]
  if (["ne", "nw", "se", "sw"].includes(kind)) {
    const corner = { ne: [TILE, 0], nw: [0, 0], se: [TILE, TILE], sw: [0, TILE] }[kind]
    const ang = (d) => Math.atan2(point(d)[1] - corner[1], point(d)[0] - corner[0])
    let a0 = ang(entry)
    let a1 = ang(exit)
    let delta = a1 - a0
    if (delta > Math.PI) delta -= Math.PI * 2
    if (delta < -Math.PI) delta += Math.PI * 2
    ctx.arc(corner[0], corner[1], c, a0, a0 + delta * t, delta < 0)
  } else {
    const [x0, y0] = point(entry)
    const [x1, y1] = point(exit)
    ctx.moveTo(x0, y0)
    ctx.lineTo(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)
  }
  ctx.stroke()
  ctx.strokeStyle = flavor.light
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.restore()
}

function drawFloppy(ctx, x, y) {
  ctx.save()
  ctx.translate(x + 12, y + 12)
  ctx.fillStyle = "#1f3f9f"
  ctx.fillRect(0, 0, 24, 24)
  ctx.fillStyle = "#cfd3da"
  ctx.fillRect(5, 0, 13, 8)
  ctx.fillStyle = "#1f3f9f"
  ctx.fillRect(13, 1, 3, 6)
  ctx.fillStyle = "#fff"
  ctx.fillRect(4, 12, 16, 12)
  ctx.fillStyle = "#c22"
  ctx.fillRect(4, 13, 16, 2)
  ctx.strokeStyle = "#000"
  ctx.strokeRect(0.5, 0.5, 23, 23)
  ctx.restore()
}

// Windows 93.11's own logo and error emblem; drawn by hand if they can't load
const LOGO = loadImage("/c/users/windows93/pictures/logo/windows93.svg")
const ERROR_EMBLEM = loadImage("/42/assets/icons/32x32/emblems/error.png")
function loadImage(src) {
  const img = new Image()
  if (src.endsWith(".svg")) {
    // labeled as SVG here, in case the server sends it as something else
    fetch(src)
      .then((res) => (res.ok ? res.blob() : Promise.reject()))
      .then((blob) => (img.src = URL.createObjectURL(new Blob([blob], { type: "image/svg+xml" }))))
      .catch(() => {})
  } else img.src = src
  return img
}
const ready = (img) => img.complete && img.naturalWidth > 0

function drawW93(ctx, x, y, t) {
  ctx.save()
  ctx.translate(x + TILE / 2, y + TILE / 2)
  ctx.rotate(Math.sin(t * 2) * 0.12)
  if (ready(LOGO)) {
    const w = TILE - 8
    const h = (w * 170) / 208
    ctx.shadowColor = "rgb(255 255 255 / 0.9)"
    ctx.shadowBlur = 6 + Math.sin(t * 4) * 3
    ctx.drawImage(LOGO, -w / 2, -h / 2, w, h)
    ctx.restore()
    return
  }
  // a little window with the logo
  ctx.fillStyle = "#c0c0c0"
  ctx.fillRect(-14, -12, 28, 24)
  ctx.fillStyle = "#000080"
  ctx.fillRect(-14, -12, 28, 6)
  ctx.strokeStyle = "#000"
  ctx.strokeRect(-14.5, -12.5, 29, 25)
  ctx.fillStyle = `hsl(${(t * 120) % 360} 90% 45%)`
  ctx.font = "bold 13px 'Arial Black', Arial, sans-serif"
  ctx.textAlign = "center"
  ctx.fillText("93", 0, 10)
  ctx.restore()
}

function drawError(ctx, x, y, hits) {
  ctx.save()
  ctx.translate(x + 4, y + 7)
  ctx.fillStyle = "#c0c0c0"
  ctx.fillRect(0, 0, 40, 34)
  ctx.fillStyle = "#800000"
  ctx.fillRect(0, 0, 40, 8)
  ctx.fillStyle = "#fff"
  ctx.font = "bold 6px Tahoma, sans-serif"
  ctx.fillText("Error", 2, 6)
  ctx.strokeStyle = "#000"
  ctx.strokeRect(0.5, 0.5, 39, 33)
  // the error emblem (or a red circle with a white X)
  if (ready(ERROR_EMBLEM)) {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(ERROR_EMBLEM, 4, 12, 16, 16)
    ctx.imageSmoothingEnabled = true
  } else {
    ctx.fillStyle = "#e00"
    ctx.beginPath()
    ctx.arc(12, 20, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = "#fff"
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(9, 17)
    ctx.lineTo(15, 23)
    ctx.moveTo(15, 17)
    ctx.lineTo(9, 23)
    ctx.stroke()
  }
  ctx.fillStyle = "#000"
  ctx.fillRect(22, 15, 14, 2)
  ctx.fillRect(22, 19, 11, 2)
  // an OK button, pressed down a little more each click
  ctx.fillStyle = hits ? "#a0a0a0" : "#d8d8d8"
  ctx.fillRect(22, 25, 14, 6)
  ctx.strokeStyle = "#000"
  ctx.lineWidth = 1
  ctx.strokeRect(22.5, 25.5, 13, 5)
  if (hits) {
    ctx.fillStyle = "#000"
    ctx.font = "bold 7px Tahoma, sans-serif"
    ctx.fillText(`${3 - hits}`, 3, 32)
  }
  ctx.restore()
}

/* ---------------- the app ---------------- */

/** @param {import("../../../../42/api/os/App.js").App} app */
export async function renderApp(app) {
  const state = await app.initState({
    flavor: "water",
    insurance: false,
    sound: true,
    lowFlow: false,
    hiscores: [],
  })

  let canvas
  let ctx
  let overlay
  let explosionImg
  const game = {}
  let raf
  let last = 0
  let paused = false

  const say = (msg, label = "Pipe Dream 93") => alert(msg, { label })
  const sfx = (name) => state.sound && SFX[name]?.()

  /* ---------------- levels ---------------- */

  function newGame() {
    game.level = 0
    game.score = 0
    game.insuranceUsed = false
    nextLevel()
  }

  function nextLevel() {
    game.level++
    const L = game.level
    game.grid = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null))
    game.queue = Array.from({ length: QUEUE }, randomPiece)
    game.required = Math.min(30, 10 + L * 2)
    game.filled = 0
    game.countdown = Math.max(6, 22 - L * 1.5) // seconds before the flooz
    game.tileTime = Math.max(0.55, 2.2 - L * 0.13) * (state.lowFlow ? 1.6 : 1) // seconds per pipe
    game.fast = false
    game.flow = null
    game.over = false
    game.cleared = false
    game.booms = []
    game.floaters = []
    game.slowdown = 1
    game.trail = []
    game.leakAt = null
    // the start
    const sx = 1 + rand(COLS - 2)
    const sy = 1 + rand(ROWS - 2)
    const dirs = [N, E, S, Wd].filter((d) => {
      const [dx, dy] = STEP[d]
      return sx + dx > 0 && sx + dx < COLS - 1 && sy + dy > 0 && sy + dy < ROWS - 1
    })
    const sd = pick(dirs.length ? dirs : [E])
    game.start = { x: sx, y: sy, dir: sd }
    game.grid[sy][sx] = { kind: "start", open: sd, fixed: true }
    // bonus items and errors on free cells
    const free = () => {
      for (let i = 0; i < 200; i++) {
        const x = rand(COLS)
        const y = rand(ROWS)
        const [dx, dy] = STEP[sd]
        if (game.grid[y][x] || (x === sx + dx && y === sy + dy)) continue
        return [x, y]
      }
    }
    const place = (n, cell) => {
      for (let i = 0; i < n; i++) {
        const at = free()
        if (at) game.grid[at[1]][at[0]] = cell()
      }
    }
    place(Math.min(8, L - 1), () => ({ kind: "error", hits: 0 }))
    place(1 + (L % 2), () => ({ kind: "empty", item: "w93" }))
    place(1 + (L > 2 ? 1 : 0), () => ({ kind: "empty", item: "floppy" }))
    showMessage(`Level ${L}`, `Distance: ${game.required} pipes. The flooz flows in ${Math.round(game.countdown)} seconds.`, [["Go!", () => hideMessage()]])
    paused = true
  }

  /* ---------------- playing ---------------- */

  function cellAt(ev) {
    const r = canvas.getBoundingClientRect()
    const px = ((ev.clientX - r.left) / r.width) * W
    const py = ((ev.clientY - r.top) / r.height) * H
    const x = Math.floor((px - SIDE) / TILE)
    const y = Math.floor((py - TOP) / TILE)
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null
    return [x, y]
  }

  function click(ev) {
    if (paused || game.over || game.cleared) return
    const at = cellAt(ev)
    if (!at) return
    const [x, y] = at
    const cell = game.grid[y][x]
    if (cell?.kind === "start") return
    if (cell?.kind === "error") {
      cell.hits++
      game.score -= 150
      floater(x, y, "-150", "#f44")
      sfx("error")
      if (cell.hits >= 3) {
        game.grid[y][x] = null
        boom(x, y)
        floater(x, y, "Error closed", "#fff")
      }
      return
    }
    if (cell?.flooded) {
      sfx("error")
      floater(x, y, "Full of flooz!", "#9cf")
      return
    }
    const kind = game.queue.shift()
    game.queue.push(randomPiece())
    if (cell && PIECES[cell.kind]) {
      // replacing a pipe: it blows up, costs 50
      game.score -= 50
      floater(x, y, "-50", "#f44")
      boom(x, y)
      sfx("boom")
    } else sfx("place")
    game.grid[y][x] = { kind, item: cell?.item, placedAt: performance.now() }
  }

  function boom(x, y) {
    game.booms.push({ x, y, t: 0 })
  }
  function floater(x, y, text, color) {
    game.floaters.push({ x: SIDE + x * TILE + TILE / 2, y: TOP + y * TILE + TILE / 2, text, color, t: 0 })
  }

  function startFlow() {
    const { x, y, dir } = game.start
    game.flow = { x, y, entry: 0, exit: dir, kind: "start", t: 0 }
    game.trail.push(game.flow)
  }

  function advance(dt) {
    if (!game.flow) {
      game.countdown -= dt * (game.fast ? 8 : 1)
      if (game.countdown <= 0) startFlow()
      return
    }
    const f = game.flow
    const speed = (game.fast ? 6 : 1) / (game.tileTime * game.slowdown)
    f.t += dt * speed
    if (f.t < 1) return
    // this pipe is full: score it, move on
    if (f.kind !== "start") {
      const cell = game.grid[f.y][f.x]
      cell.flooded = true
      const axis = f.entry & (E | Wd) ? "h" : "v"
      cell.fills = (cell.fills ?? 0) + 1
      cell.axes = (cell.axes ?? "") + axis
      game.filled++
      const pts = (game.fast ? 100 : 50) * (state.lowFlow ? 0.5 : 1)
      game.score += pts
      sfx("fill")
      if (cell.kind === "x" && cell.fills === 2) {
        game.score += 500
        floater(f.x, f.y, "CROSS-OVER +500", "#ff0")
        sfx("cross")
      }
      if (cell.item && !cell.collected) {
        cell.collected = true
        if (cell.item === "w93") {
          game.score += 1000
          floater(f.x, f.y, "WINDOWS 93.11! +1000", "#ff0")
        } else {
          game.score += 500
          game.slowdown *= 1.25
          floater(f.x, f.y, "SAVED! +500, flooz slower", "#9cf")
        }
        sfx("bonus")
      }
    }
    const [dx, dy] = STEP[f.exit]
    const nx = f.x + dx
    const ny = f.y + dy
    const next = game.grid[ny]?.[nx]
    const entry = OPP[f.exit]
    const open = next && PIECES[next.kind]
    if (!open || !(open & entry) || (next.kind !== "x" && next.flooded)) return leak(nx, ny)
    let exit
    if (next.kind === "x") exit = f.exit
    else exit = open & ~entry
    game.flow = { x: nx, y: ny, entry, exit, kind: next.kind, t: 0 }
    game.trail.push(game.flow)
  }

  function leak(x, y) {
    game.leakAt = [x, y]
    game.flow = null
    if (game.filled >= game.required) return clearLevel()
    if (state.insurance && !game.insuranceUsed) {
      game.insuranceUsed = true
      if (Math.random() < 0.3) {
        sfx("lose")
        return lose("Your Leak Insurance claim was denied.\n\nReason: \"Pre-existing plumbing condition.\"")
      }
      sfx("bonus")
      game.filled = game.required
      showMessage("Leak Insurance paid out!", "Your claim was approved. The distance counts as met. Your premium goes up next level.", [["Phew", () => (hideMessage(), clearLevel())]])
      paused = true
      return
    }
    sfx("lose")
    lose()
  }

  function clearLevel() {
    game.cleared = true
    // unused pipes cost 100 each
    let unused = 0
    for (const row of game.grid) for (const c of row) if (c && PIECES[c.kind] && !c.flooded) unused++
    const penalty = unused * 100
    const bonus = (game.filled - game.required) * 100
    game.score += bonus - penalty
    if (state.insurance) game.score -= 250 // the premium
    sfx("win")
    const lines = [`Pipes filled: ${game.filled} of ${game.required} needed.`, `Extra distance bonus: +${bonus}`, `Unused pipes: ${unused} (-${penalty})`]
    if (state.insurance) lines.push("Leak Insurance premium: -250")
    showMessage(`Level ${game.level} complete!`, lines.join("\n"), [["Next level", () => (hideMessage(), nextLevel())]])
  }

  function lose(reason) {
    game.over = true
    const scores = [...(state.hiscores ?? []), { score: game.score, level: game.level, date: Date.now() }].sort((a, b) => b.score - a.score).slice(0, 10)
    state.hiscores = scores
    const rank = scores.findIndex((s) => s.score === game.score && s.level === game.level) + 1
    const quip = pick([
      "The flooz has escaped. It's in the walls now.",
      "Your basement is now an indoor pool.",
      "A plumber has been notified. He'll be there between 8 a.m. and never.",
      "Leak detected. Windows 93.11 is checking for a solution to the problem…\nNo solution found.",
    ])
    showMessage(
      "Game Over",
      `${reason ? `${reason}\n\n` : ""}${quip}\n\nScore: ${game.score.toLocaleString()} · Level ${game.level}${rank ? `\nHigh score #${rank}!` : ""}`,
      [
        ["New Game", () => (hideMessage(), newGame())],
        ["High Scores", () => showScores()],
      ],
    )
  }

  /* ---------------- messages ---------------- */

  function showMessage(title, text, buttons) {
    paused = true
    overlay.replaceChildren()
    const box = document.createElement("div")
    box.className = "pd-box"
    const h = document.createElement("b")
    h.textContent = title
    const p = document.createElement("p")
    p.textContent = text
    const row = document.createElement("div")
    row.className = "pd-buttons"
    for (const [label, fn] of buttons) {
      const b = document.createElement("button")
      b.textContent = label
      b.addEventListener("click", fn)
      row.append(b)
    }
    box.append(h, p, row)
    overlay.append(box)
    overlay.hidden = false
    row.querySelector("button")?.focus()
  }
  function hideMessage() {
    overlay.hidden = true
    paused = false
  }

  function showScores() {
    const list = (state.hiscores ?? []).map((s, i) => `${String(i + 1).padStart(2)}. ${String(s.score).padStart(7)}  level ${s.level}  ${new Date(s.date).toLocaleDateString()}`)
    say(list.length ? list.join("\n") : "No high scores yet. The flooz is undefeated.", "High Scores")
  }

  /* ---------------- render loop ---------------- */

  function render(now) {
    const t = now / 1000
    ctx.fillStyle = "#3b2a4a"
    ctx.fillRect(0, 0, W, H)
    // board
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const px = SIDE + x * TILE
        const py = TOP + y * TILE
        ctx.fillStyle = (x + y) % 2 ? "#8d8d8d" : "#9a9a9a"
        ctx.fillRect(px, py, TILE, TILE)
        ctx.strokeStyle = "#6d6d6d"
        ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1)
        const cell = game.grid?.[y][x]
        if (!cell) continue
        if (cell.item && !cell.collected) {
          if (cell.item === "w93") drawW93(ctx, px, py, t)
          else drawFloppy(ctx, px, py)
        }
        if (cell.kind === "error") drawError(ctx, px, py, cell.hits)
        else if (cell.kind === "start") {
          drawPipe(ctx, "start", px, py, { start: cell.open })
          if (game.trail?.[0] && game.trail[0] !== game.flow) drawFlooz(ctx, px, py, "start", 0, cell.open, 1, FLAVORS[state.flavor])
        }
        else if (PIECES[cell.kind]) {
          ctx.globalAlpha = cell.item && !cell.collected ? 0.8 : 1
          drawPipe(ctx, cell.kind, px, py)
          ctx.globalAlpha = 1
          // full pipes stay full
          if (cell.flooded) for (const tr of game.trail ?? []) if (tr.x === x && tr.y === y && tr !== game.flow) drawFlooz(ctx, px, py, cell.kind, tr.entry, tr.exit, 1, FLAVORS[state.flavor])
        }
      }
    // start tank and the flowing pipe
    const f = game.flow
    if (f) {
      const px = SIDE + f.x * TILE
      const py = TOP + f.y * TILE
      drawFlooz(ctx, px, py, f.kind === "start" ? "start" : f.kind, f.entry, f.exit, Math.min(1, f.t), FLAVORS[state.flavor])
    }
    // leak puddle
    if (game.over && game.leakAt) {
      const [lx, ly] = game.leakAt
      ctx.fillStyle = FLAVORS[state.flavor].fill
      ctx.globalAlpha = 0.7
      ctx.beginPath()
      ctx.ellipse(SIDE + lx * TILE + TILE / 2, TOP + ly * TILE + TILE / 2, 26, 18, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
    // explosions (from the original game's explosion strip)
    for (const b of game.booms ?? []) {
      const frame = Math.min(5, Math.floor(b.t * 14))
      if (explosionImg?.complete) ctx.drawImage(explosionImg, frame * 32, 0, 32, 32, SIDE + b.x * TILE, TOP + b.y * TILE, TILE, TILE)
    }
    // dispenser
    ctx.fillStyle = "#2a1e35"
    ctx.fillRect(0, 0, SIDE, H)
    ctx.fillStyle = "#fff"
    ctx.font = "bold 11px Tahoma, sans-serif"
    ctx.textAlign = "center"
    ctx.fillText("NEXT", SIDE / 2, TOP - 8)
    ;(game.queue ?? []).forEach((k, i) => {
      const qy = TOP + 12 + (QUEUE - 1 - i) * (TILE + 6)
      ctx.fillStyle = i === 0 ? "#ffd84a" : "#5a4a68"
      ctx.fillRect(SIDE / 2 - TILE / 2 - 3, qy - 3, TILE + 6, TILE + 6)
      ctx.fillStyle = "#9a9a9a"
      ctx.fillRect(SIDE / 2 - TILE / 2, qy, TILE, TILE)
      drawPipe(ctx, k, SIDE / 2 - TILE / 2, qy, { dim: i > 0 })
    })
    // status strip
    ctx.fillStyle = "#c0c0c0"
    ctx.fillRect(SIDE, 0, W - SIDE, TOP)
    ctx.fillStyle = "#000"
    ctx.textAlign = "left"
    ctx.font = "bold 13px Tahoma, sans-serif"
    const left = Math.max(0, game.required - game.filled)
    ctx.fillText(`Level ${game.level ?? 1}`, SIDE + 8, 22)
    ctx.fillText(`Score ${Math.round(game.score ?? 0).toLocaleString()}`, SIDE + 80, 22)
    ctx.fillText(`Distance ${left > 0 ? left : "✓"}`, SIDE + 210, 22)
    // flooz timer bar
    const total = Math.max(6, 22 - (game.level ?? 1) * 1.5)
    const frac = game.flow || game.over || game.cleared ? 0 : Math.max(0, game.countdown / total)
    ctx.fillStyle = "#555"
    ctx.fillRect(SIDE + 320, 10, 150, 14)
    ctx.fillStyle = frac < 0.25 ? "#e33" : FLAVORS[state.flavor].fill
    ctx.fillRect(SIDE + 320, 10, 150 * frac, 14)
    ctx.strokeStyle = "#000"
    ctx.strokeRect(SIDE + 320.5, 10.5, 150, 14)
    ctx.fillStyle = "#fff"
    ctx.font = "bold 10px Tahoma, sans-serif"
    ctx.fillText(game.flow ? (game.fast ? "FAST FLOOZ!" : "FLOWING") : "FLOOZ", SIDE + 326, 21)
    // floating texts
    for (const fl of game.floaters ?? []) {
      ctx.globalAlpha = Math.max(0, 1 - fl.t)
      ctx.fillStyle = "#000"
      ctx.font = "bold 12px Tahoma, sans-serif"
      ctx.textAlign = "center"
      ctx.fillText(fl.text, fl.x + 1, fl.y - fl.t * 30 + 1)
      ctx.fillStyle = fl.color
      ctx.fillText(fl.text, fl.x, fl.y - fl.t * 30)
      ctx.globalAlpha = 1
    }
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0)
    last = now
    if (!paused && !game.over && !game.cleared) advance(dt)
    for (const b of game.booms ?? []) b.t += dt
    game.booms = (game.booms ?? []).filter((b) => b.t < 0.45)
    for (const fl of game.floaters ?? []) fl.t += dt * 0.8
    game.floaters = (game.floaters ?? []).filter((fl) => fl.t < 1)
    render(now)
    raf = requestAnimationFrame(frame)
  }

  /* ---------------- actions ---------------- */

  function fastFlooz() {
    if (paused || game.over || game.cleared) return
    game.fast = true
    if (!game.flow) game.countdown = Math.min(game.countdown, 0.5)
  }

  function togglePause() {
    if (game.over || game.cleared) return
    if (!overlay.hidden) {
      if (paused && overlay.dataset.pause) {
        delete overlay.dataset.pause
        hideMessage()
      }
      return
    }
    showMessage("Paused", "The flooz is waiting. It's patient. It has all day.", [["Resume", () => (delete overlay.dataset.pause, hideMessage())]])
    overlay.dataset.pause = "1"
  }

  function callPlumber() {
    if (game.over || game.cleared) return
    // closes every Crazy Error on the board, for a fee
    let fixed = 0
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const c = game.grid[y][x]
        if (c?.kind === "error") {
          game.grid[y][x] = null
          fixed++
          boom(x, y)
        }
      }
    game.score -= 93 * Math.max(1, fixed) + 93
    sfx("boom")
    say(
      fixed
        ? `The plumber closed ${fixed} error${fixed === 1 ? "" : "s"}.\n\nInvoice: $93 call-out fee + $93 per error = ${(93 * fixed + 93).toLocaleString()} points.\n\nHe also left a muddy footprint on your desktop.`
        : "The plumber came, looked around, said \"Yep, those are pipes,\" and charged you 186 points.",
      "Mario-Free Plumbing Co.",
    )
  }

  let seq = 0
  function konami(e) {
    const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
    seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
    if (seq < KONAMI.length) return false
    seq = 0
    new Audio(KONAMI_SOUND).play().catch(() => {})
    // 30 more seconds before the flooz, and a dispenser full of cross pipes
    if (!game.flow) game.countdown += 30
    else game.slowdown *= 2
    game.queue = Array.from({ length: QUEUE }, () => "x")
    game.score += 30
    floater(COLS / 2 - 0.5, ROWS / 2 - 0.5, "KONAMI! +30 (seconds, pipes, vibes)", "#ff0")
    sfx("bonus")
    return true
  }

  /* ---------------- menus ---------------- */

  app.menubar = [
    {
      label: "Game",
      content: [
        { label: "New Game", action: () => (hideMessage(), newGame()) },
        { label: "Pause", action: () => togglePause() },
        { label: "Fast Flooz", action: () => fastFlooz() },
        "---",
        { label: "High Scores…", action: () => showScores() },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Options",
      content: [
        {
          label: "Flooz Flavor",
          content: Object.entries(FLAVORS).map(([id, f]) => ({
            tag: "radio",
            name: "pd-flavor",
            label: f.label,
            checked: () => state.flavor === id,
            action: () => (state.flavor = id),
          })),
        },
        {
          tag: "checkbox",
          label: "Leak Insurance ($250/level)",
          value: () => Boolean(state.insurance),
          action: (e, target) => {
            state.insurance = target.checked
            if (state.insurance) say("Pioneer Plumbing Mutual welcomes you!\n\nIf you leak before reaching the distance, we'll cover it. Once per game. Probably. 30% of claims are denied for 'pre-existing plumbing conditions'.\n\nPremium: 250 points per level.", "Leak Insurance")
          },
        },
        {
          tag: "checkbox",
          label: "Low-Flow Mode (eco, half points)",
          value: () => Boolean(state.lowFlow),
          action: (e, target) => (state.lowFlow = target.checked),
        },
        {
          tag: "checkbox",
          label: "Sound",
          value: () => Boolean(state.sound),
          action: (e, target) => (state.sound = target.checked),
        },
        "---",
        { label: "Call a Plumber ($93/hour)…", action: () => callPlumber() },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "How to Play",
          action: () =>
            say(
              "Click the board to lay the next pipe from the dispenser (bottom of the left column).\n\n" +
                "When the bar runs out, the flooz starts flowing from START. Each pipe it fills scores 50. Fill the Distance before it leaks to clear the level.\n\n" +
                "• Click a pipe to replace it (it explodes, -50). Pipes with flooz in them can't be replaced.\n" +
                "• Fill a cross pipe both ways: +500.\n" +
                "• W93 logo under a pipe: +1000 when the flooz flows through.\n" +
                "• Floppy disk: +500, and the flooz slows down.\n" +
                "• Crazy Errors block the board. Click one 3 times to close it (-150 a click).\n" +
                "• Unused pipes cost 100 each at the end of a level.\n\n" +
                "Space: Fast Flooz (double points)   P: Pause   F2: New Game",
              "How to Play",
            ),
        },
        "---",
        app.menus.about(),
      ],
    },
  ]

  /* ---------------- the window ---------------- */

  return {
    tag: "div",
    class: "pd-root",
    style: "position:relative;width:100%;height:100%;display:grid;place-items:center;background:#3b2a4a;overflow:hidden",
    created(root) {
      const style = document.createElement("style")
      style.textContent = `
        .pd-root canvas { max-width: 100%; max-height: 100%; aspect-ratio: ${W} / ${H}; image-rendering: auto; cursor: crosshair; outline: none; }
        .pd-overlay { position: absolute; inset: 0; display: grid; place-items: center; background: rgb(0 0 0 / 0.45); }
        .pd-overlay[hidden] { display: none; }
        .pd-box { min-width: 240px; max-width: 360px; padding: 12px 14px; background: var(--ButtonFace, #c0c0c0); color: #000; border: 2px outset #fff; font: 12px/1.4 Tahoma, sans-serif; box-shadow: 4px 4px 0 rgb(0 0 0 / 0.4); }
        .pd-box b { display: block; font-size: 15px; margin-bottom: 6px; }
        .pd-box p { margin: 0 0 10px; white-space: pre-line; }
        .pd-buttons { display: flex; gap: 6px; justify-content: flex-end; }
        .pd-buttons button { font: inherit; padding: 2px 12px; }`
      root.append(style)
      canvas = document.createElement("canvas")
      canvas.width = W * 2
      canvas.height = H * 2
      canvas.tabIndex = 0
      ctx = canvas.getContext("2d")
      ctx.scale(2, 2)
      overlay = document.createElement("div")
      overlay.className = "pd-overlay"
      overlay.hidden = true
      root.append(canvas, overlay)
      explosionImg = new Image()
      explosionImg.src = new URL("./assets/explosion.png", import.meta.url).href

      canvas.addEventListener("pointerdown", (e) => {
        canvas.focus()
        if (e.button === 0) click(e)
      })
      canvas.addEventListener("contextmenu", (e) => e.preventDefault())
      root.addEventListener("keydown", (e) => {
        if (konami(e)) return
        if (e.key === " ") {
          e.preventDefault()
          fastFlooz()
        } else if (e.key === "p" || e.key === "P") togglePause()
        else if (e.key === "F2") {
          e.preventDefault()
          hideMessage()
          newGame()
        }
      })
      app.signal?.addEventListener("abort", () => cancelAnimationFrame(raf))
      root.pipeDream = game // for debugging from the console
      newGame()
      raf = requestAnimationFrame(frame)
      setTimeout(() => canvas.focus(), 100)
    },
  }
}
