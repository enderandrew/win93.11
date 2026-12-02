/*
 * DEFRAG - a snake, by @jankenpopp
 * © 2014 WTFPL – Do What the Fuck You Want to Public License.
 *
 * v3: drives, system files, bad sectors, power-ups, restarts, high scores,
 * achievements, Defrag Pro and a menubar (Defrag.js).
 */

import { glitch } from "../../../../42/lib/graphic/glitch.js"

const $ = (s) => document.querySelector(s)
const canvas = $("#canvas")
const ctx = canvas.getContext("2d")
ctx.imageSmoothingEnabled = false
const W = canvas.width
const H = canvas.height
const bar = $("progress")

/* ---------------- settings and saved things ---------------- */

const load = (key, fallback) => {
  try {
    const v = localStorage.getItem("defrag/" + key)
    return v === null ? fallback : JSON.parse(v)
  } catch {
    return fallback
  }
}
const save = (key, value) => {
  try {
    localStorage.setItem("defrag/" + key, JSON.stringify(value))
  } catch {}
}

const settings = {
  sound: load("sound", true),
  wrap: load("wrap", false),
  speed: load("speed", "ide"), // floppy | ide | scsi
  rampUp: load("rampUp", true),
  restarts: load("restarts", true),
  pauseOnBlur: load("pauseOnBlur", true),
  details: load("details", true),
  nokia: load("nokia", false),
}
let pro = load("pro", false)
let achievements = load("achievements", {})
let lastName = load("lastName", "")

/* ---------------- drives ---------------- */

const DRIVES = {
  A: { label: "A:", name: "3½ Floppy", icon: "💾", cols: 20, rows: 10, size: "1.44 MB", systemFiles: 1 },
  C: { label: "C:", name: "Windows 93.11", icon: "🖥️", cols: 80, rows: 40, size: "2.1 GB", systemFiles: 6 },
  D: { label: "D:", name: "CD-ROM", icon: "💿", readOnly: true, size: "650 MB" },
  Z: { label: "Z:", name: "Network Drive \\\\OFFICE\\SHARED", icon: "🌐", cols: 80, rows: 40, size: "∞", systemFiles: 8, lag: 3 },
}
let drive = load("drive", "C")
if (!DRIVES[drive] || DRIVES[drive].readOnly) drive = "C"

const SPEEDS = { floppy: 110, ide: 70, scsi: 48 }

const FILES = [
  "C:\\WINDOWS\\SYSTEM\\KRNL386.EXE", "C:\\WINDOWS\\SYSTEM\\USER.EXE", "C:\\WINDOWS\\SYSTEM\\GDI.EXE", "C:\\WINDOWS\\WIN.INI",
  "C:\\WINDOWS\\SYSTEM.INI", "C:\\AUTOEXEC.BAT", "C:\\CONFIG.SYS", "C:\\WINDOWS\\EXPLORER.EXE", "C:\\WINDOWS\\SYSTEM\\VMM32.VXD",
  "C:\\PROGRA~1\\NETSCAPE\\NETSCAPE.EXE", "C:\\MYDOCU~1\\RESUME_FINAL_v7.DOC", "C:\\WINDOWS\\MEDIA\\TADA.WAV",
  "C:\\GAMES\\DOOM\\DOOM.WAD", "C:\\WINDOWS\\SYSTEM\\SNAKE.VXD", "C:\\WINDOWS\\CLIPPY.ACS", "C:\\WINDOWS\\TEMP\\~DF39A2.TMP",
  "C:\\MYDOCU~1\\DANCING_BABY.AVI", "C:\\WINDOWS\\FONTS\\COMIC.TTF", "C:\\PROGRA~1\\WINAMP\\WINAMP.EXE", "C:\\MYDOCU~1\\GEOCITIES\\INDEX.HTM",
  "C:\\WINDOWS\\SYSTEM32\\TROLLBOX.DLL", "C:\\WINDOWS\\SYSTEM\\HAMSTER.DLL", "C:\\WINDOWS\\Desktop\\Shortcut to Shortcut.lnk",
]
const SYSTEM_FILES = ["PAGEFILE.SYS", "HIBERFIL.SYS", "IO.SYS", "MSDOS.SYS", "WIN386.SWP", "BOOTLOG.TXT", "COMMAND.COM", "DRVSPACE.BIN"]

/* ---------------- sounds ---------------- */

const nokiaTune = new Audio("./3310.wav")
const pickup = new Audio("./pickup.wav")
const over = new Audio("./gameover.mp3")
nokiaTune.volume = 0.2
nokiaTune.loop = true
pickup.volume = 0.25
over.volume = 0.5
const play = (audio) => {
  if (!settings.sound) return
  audio.currentTime = 0
  audio.play().catch(() => {})
}
let audioCtx
function beep(freq = 440, ms = 80, type = "square", volume = 0.08) {
  if (!settings.sound) return
  try {
    audioCtx ??= new AudioContext()
    const t = audioCtx.currentTime
    const o = audioCtx.createOscillator()
    const g = audioCtx.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(volume, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000)
    o.connect(g).connect(audioCtx.destination)
    o.start(t)
    o.stop(t + ms / 1000 + 0.02)
  } catch {}
}

/* ---------------- sprites ---------------- */

const sprite = (src) => {
  const img = new Image()
  img.src = src
  return img
}
const imageSnake = sprite("./snake.gif")
const imageEmpty = sprite("./empty.gif")
const imageFull = sprite("./full.gif")

/* ---------------- game state ---------------- */

// grid cell kinds
const CLEAN = 0
const FRAG = 1
const SYSTEM = 2

let cols = 80
let rows = 40
let cw = 8
let ch = 10
let grid = new Uint8Array(cols * rows)
let systemNames = new Map() // cell index → file name, for the game-over message
let bad = new Set()
let snake = []
let dir = "right"
let queue = [] // turns waiting to happen (with when they apply, for the network drive's lag)
let food = null
let power = null // { x, y, kind, ttl }
let fragTotal = 0
let fragLeft = 0
let score = 0
let lives = 0
let ticks = 0
let playing = false
let over_ = true // a game has ended (or none started)
let timer = null
let slowUntil = 0
let startedAt = 0
let elapsedBefore = 0
let restartsThisGame = 0
let lastRestartTick = 0
let eaten = 0
let busy = false // a banner (restart) is showing; the snake waits
let currentFile = FILES[0]
let etaText = ""
let etaTick = 0
let finishing = false

const idx = (x, y) => y * cols + x

/* ---------------- drawing ---------------- */

const NOKIA_BG = "#c7f0d8"
const NOKIA_FG = "#43523d"

function drawSprite(img, x, y) {
  ctx.drawImage(img, x * cw, y * ch, cw, ch)
}

function drawCell(x, y) {
  const i = idx(x, y)
  const px = x * cw
  const py = y * ch
  const kind = grid[i]
  const onSnake = snakeSet.has(i)
  const isFood = food && food.x === x && food.y === y
  const isPower = power && power.x === x && power.y === y
  const isBad = bad.has(i)

  if (settings.nokia) {
    ctx.fillStyle = NOKIA_BG
    ctx.fillRect(px, py, cw, ch)
    ctx.fillStyle = NOKIA_FG
    const inset = Math.max(1, Math.round(cw / 8))
    if (onSnake) ctx.fillRect(px + inset, py + inset, cw - inset * 2, ch - inset * 2)
    else if (isFood) {
      if (Math.floor(ticks / 3) % 2 === 0) ctx.strokeRect(px + inset + 0.5, py + inset + 0.5, cw - inset * 2 - 1, ch - inset * 2 - 1)
    } else if (isPower) {
      ctx.beginPath()
      ctx.moveTo(px + cw / 2, py + 1)
      ctx.lineTo(px + cw - 1, py + ch / 2)
      ctx.lineTo(px + cw / 2, py + ch - 1)
      ctx.lineTo(px + 1, py + ch / 2)
      ctx.fill()
    } else if (isBad) {
      for (let yy = 0; yy < ch; yy += 2) for (let xx = (yy / 2) % 2; xx < cw; xx += 2) ctx.fillRect(px + xx, py + yy, 1, 1)
    } else if (kind === SYSTEM) {
      ctx.fillRect(px, py, cw, ch)
      ctx.fillStyle = NOKIA_BG
      ctx.fillRect(px + cw / 2 - 0.5, py + 1, 1, ch - 2)
    } else if (kind === FRAG) {
      ctx.fillRect(px + cw / 2 - 1, py + ch / 2 - 1, 2, 2)
    }
    return
  }

  if (onSnake) {
    drawSprite(imageSnake, x, y)
    if (pro) {
      // Defrag Pro: a rainbow snake
      const n = snake.findIndex((s) => s.x === x && s.y === y)
      ctx.globalAlpha = 0.6
      ctx.fillStyle = `hsl(${(n * 18 + ticks * 6) % 360} 100% 50%)`
      ctx.fillRect(px, py, cw, ch)
      ctx.globalAlpha = 1
    }
    return
  }
  if (isFood) {
    // the fragment to collect: blinks so you can find it
    drawSprite(Math.floor(ticks / 3) % 2 ? imageFull : imageSnake, x, y)
    return
  }
  if (isPower) {
    const color = { scandisk: "#00a000", cleanup: "#c000c0", ram: "#00b0d0" }[power.kind]
    ctx.fillStyle = Math.floor(ticks / 4) % 2 ? color : "#fff"
    ctx.fillRect(px, py, cw, ch)
    ctx.strokeStyle = "#000"
    ctx.strokeRect(px + 0.5, py + 0.5, cw - 1, ch - 1)
    return
  }
  if (isBad) {
    ctx.fillStyle = "#c00000"
    ctx.fillRect(px, py, cw, ch)
    ctx.strokeStyle = "#000"
    ctx.beginPath()
    ctx.moveTo(px + 1, py + 1)
    ctx.lineTo(px + cw - 1, py + ch - 1)
    ctx.moveTo(px + cw - 1, py + 1)
    ctx.lineTo(px + 1, py + ch - 1)
    ctx.stroke()
    return
  }
  if (kind === SYSTEM) {
    ctx.fillStyle = "#000"
    ctx.fillRect(px, py, cw, ch)
    ctx.fillStyle = "#fff"
    for (let k = -ch; k < cw; k += 3) ctx.fillRect(px + Math.max(0, k), py + Math.max(0, -k), 1, 1)
    ctx.strokeStyle = "#808080"
    ctx.strokeRect(px + 0.5, py + 0.5, cw - 1, ch - 1)
    return
  }
  drawSprite(kind === FRAG ? imageFull : imageEmpty, x, y)
}

let snakeSet = new Set()
function rebuildSnakeSet() {
  snakeSet = new Set(snake.map((s) => idx(s.x, s.y)))
}

function drawAll() {
  ctx.clearRect(0, 0, W, H)
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) drawCell(x, y)
}

/* ---------------- text ---------------- */

const setInfo = (t) => ($("#infos").textContent = t)
function updateProgress() {
  const done = fragTotal ? (fragTotal - fragLeft) / fragTotal : 0
  bar.value = done
  $("#pourcentage").textContent = `${Math.floor(done * 100)}% Complete`
}

function elapsed() {
  return elapsedBefore + (playing && startedAt ? (performance.now() - startedAt) / 1000 : 0)
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

function updateDetails() {
  const el = $("#details")
  el.hidden = !settings.details
  if (!settings.details) return
  if (ticks - etaTick > 30 || !etaText) {
    etaTick = ticks
    // Windows time estimates, faithfully reproduced
    const done = fragTotal ? (fragTotal - fragLeft) / fragTotal : 0
    const real = done > 0.02 ? (elapsed() / done) * (1 - done) : 600
    const wild = real * [0.2, 0.5, 1, 1, 3, 12, 60, 240][Math.floor(Math.random() * 8)]
    etaText = wild > 3600 ? `${Math.round(wild / 3600)} hours` : wild > 90 ? `${Math.round(wild / 60)} minutes` : `${Math.max(1, Math.round(wild))} seconds`
  }
  const hearts = pro ? " · Lives: " + "♥".repeat(lives) + "♡".repeat(Math.max(0, 3 - lives)) : ""
  el.textContent = `${DRIVES[drive].label} ${currentFile} · Clusters: ${fragTotal - fragLeft}/${fragTotal} · Score: ${score} · Elapsed ${fmtTime(elapsed())} · Time remaining: ${etaText}${restartsThisGame ? ` · Restarts: ${restartsThisGame}` : ""}${hearts}`
}

function setButtons() {
  $("#start").style.display = playing ? "none" : ""
  $("#pause").style.display = playing ? "inline-block" : "none"
  $("#start").textContent = over_ ? "Start" : "Resume"
  $("#stop").disabled = over_
  $("#detailsBtn").textContent = settings.details ? "Hide Details" : "Show Details"
}

let toastTimer
function toast(html, ms = 3500) {
  $("#toast")?.remove()
  const t = document.createElement("div")
  t.id = "toast"
  t.innerHTML = html
  $("main").append(t)
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => t.remove(), ms)
}

/* ---------------- achievements ---------------- */

const ACHIEVEMENTS = {
  floppy: ["💾", "Floppy Disk Jockey", "Defragmented A: completely."],
  c: ["🖥️", "Defragmented C:", "All 3,200 clusters. Every single one."],
  network: ["🌐", "Network Administrator", "Defragmented Z: through the lag."],
  readonly: ["💿", "Read-Only Memory", "Tried to defragment a CD-ROM."],
  unmovable: ["🧱", "Unmovable Object", "Ran into a system file."],
  badsector: ["❌", "Bad Sector", "Found a bad sector. The hard way."],
  restarts: ["🔁", "Have You Tried Turning It Off and On Again?", "Restarted 5 times in one game."],
  cleanup: ["🧹", "Clean Freak", "Used Disk Cleanup."],
  bsod: ["🟦", "Blue Screen of Death", "Saw a fatal exception."],
  konami: ["🎮", "↑↑↓↓←→←→BA", "Unlocked Defrag Pro."],
  snake50: ["🐍", "Snake Charmer", "Collected 50 fragments in one game."],
  half: ["🌓", "Halfway There", "Reached 50% on C:."],
}
// Windows 93.11 achievements: each of the above is passed on as
// "defrag.<id>" (see 42/api/os/achievements/catalog.js). Windows 93.11 then
// shows its own toast, so ours steps aside. Ones from before count quietly.
let w93 = null
import("../../../../42/api/os/achievements.js")
  .then(({ achievements: a }) => {
    w93 = a
    for (const id of Object.keys(achievements)) a.unlock("defrag." + id, { quiet: true })
  })
  .catch(() => {})
const achieve = (id) => {
  try {
    w93?.unlock("defrag." + id)
  } catch {}
}

function unlock(id) {
  if (achievements[id] || !ACHIEVEMENTS[id]) return
  achievements[id] = Date.now()
  save("achievements", achievements)
  if (w93) return achieve(id)
  const [icon, name] = ACHIEVEMENTS[id]
  toast(`<b>Achievement unlocked!</b><br>${icon} ${name}`)
  beep(988, 90, "square", 0.06)
  setTimeout(() => beep(1319, 160, "square", 0.06), 100)
}

/* ---------------- a new disk ---------------- */

function newDisk() {
  const d = DRIVES[drive]
  cols = d.cols
  rows = d.rows
  cw = W / cols
  ch = H / rows
  grid = new Uint8Array(cols * rows).fill(FRAG)
  systemNames = new Map()
  bad = new Set()
  power = null
  // unmovable system files: short runs, away from the start corner
  for (let n = 0; n < d.systemFiles; n++) {
    const len = 2 + Math.floor(Math.random() * Math.min(5, cols / 6))
    const name = SYSTEM_FILES[n % SYSTEM_FILES.length]
    for (let tries = 0; tries < 50; tries++) {
      const x = Math.floor(Math.random() * (cols - len))
      const y = 2 + Math.floor(Math.random() * (rows - 3))
      let ok = true
      for (let k = -1; k <= len && ok; k++) for (let dy = -1; dy <= 1; dy++) if (grid[idx(Math.max(0, Math.min(cols - 1, x + k)), Math.max(0, Math.min(rows - 1, y + dy)))] === SYSTEM) ok = false
      if (!ok) continue
      for (let k = 0; k < len; k++) {
        grid[idx(x + k, y)] = SYSTEM
        systemNames.set(idx(x + k, y), name)
      }
      break
    }
  }
  fragTotal = grid.reduce((n, v) => n + (v === FRAG ? 1 : 0), 0)
  fragLeft = fragTotal
  // the snake starts in the top-left corner, already defragmenting
  const length = Math.min(5, cols - 2)
  snake = []
  for (let i = length - 1; i >= 0; i--) snake.push({ x: i, y: 0 })
  for (const s of snake) clean(s.x, s.y)
  rebuildSnakeSet()
  dir = "right"
  queue = []
  score = 0
  eaten = 0
  ticks = 0
  slowUntil = 0
  elapsedBefore = 0
  startedAt = 0
  restartsThisGame = 0
  lastRestartTick = 0
  lives = pro ? 3 : 0
  finishing = false
  canvas.style.filter = ""
  $("#bsod")?.remove()
  placeFood()
  drawAll()
  updateProgress()
  updateDetails()
}

function clean(x, y) {
  const i = idx(x, y)
  if (grid[i] === FRAG) {
    grid[i] = CLEAN
    fragLeft--
    return true
  }
  return false
}

function freeCell(minDistance = 0) {
  const head = snake[0]
  for (let tries = 0; tries < 2000; tries++) {
    const x = Math.floor(Math.random() * cols)
    const y = Math.floor(Math.random() * rows)
    const i = idx(x, y)
    if (grid[i] === SYSTEM || snakeSet.has(i) || bad.has(i)) continue
    if (food && food.x === x && food.y === y) continue
    if (power && power.x === x && power.y === y) continue
    if (head && Math.abs(head.x - x) + Math.abs(head.y - y) < minDistance) continue
    return { x, y }
  }
  return null
}

function placeFood() {
  const prev = food
  food = null
  food = freeCell(3) ?? freeCell(0)
  if (prev) drawCell(prev.x, prev.y)
  currentFile = FILES[Math.floor(Math.random() * FILES.length)]
}

/* ---------------- the game loop ---------------- */

function interval() {
  let ms = SPEEDS[settings.speed] ?? 70
  if (settings.rampUp && fragTotal) ms *= 1 - 0.4 * ((fragTotal - fragLeft) / fragTotal)
  if (ticks < slowUntil) ms *= 2
  return Math.max(28, ms)
}

function schedule() {
  clearTimeout(timer)
  if (playing) timer = setTimeout(tick, interval())
}

function tick() {
  if (!playing) return
  if (busy) return schedule()
  ticks++

  // turns: one per tick, so quick key presses can't fold the snake into itself
  while (queue.length && queue[0].at <= ticks) {
    const next = queue.shift().dir
    if (!isOpposite(next, dir) && next !== dir) {
      dir = next
      break
    }
  }

  const head = snake[0]
  let nx = head.x + (dir === "right") - (dir === "left")
  let ny = head.y + (dir === "down") - (dir === "up")
  if (settings.wrap) {
    nx = (nx + cols) % cols
    ny = (ny + rows) % rows
  }

  const crash = crashAt(nx, ny)
  if (crash) {
    if (lives > 0) {
      // Defrag Pro: an extra life swerves you out of trouble
      const turn = ["up", "down", "left", "right"].filter((d) => !isOpposite(d, dir) && d !== dir).find((d) => !crashAt(head.x + (d === "right") - (d === "left"), head.y + (d === "down") - (d === "up")))
      if (turn) {
        lives--
        dir = turn
        queue = []
        toast(`<b>Defrag Pro</b>: recovered from a ${crash.what}. ${lives} ${lives === 1 ? "life" : "lives"} left.`)
        beep(220, 200, "sawtooth", 0.08)
        updateDetails()
        return schedule()
      }
    }
    return gameOver(crash)
  }

  const tail = snake[snake.length - 1]
  const grows = food && nx === food.x && ny === food.y
  snake.unshift({ x: nx, y: ny })
  if (!grows) snake.pop()
  rebuildSnakeSet()
  const cleaned = clean(nx, ny)
  if (!grows) drawCell(tail.x, tail.y)

  if (grows) {
    score++
    eaten++
    play(pickup)
    if (score >= 50) unlock("snake50")
    placeFood()
    // the longer you go, the more the disk wears out
    if (eaten % 5 === 0 && bad.size < Math.max(2, (cols * rows) / 80)) {
      const c = freeCell(6)
      if (c) bad.add(idx(c.x, c.y)), drawCell(c.x, c.y)
    }
    if (!power && Math.random() < 0.22) {
      const c = freeCell(4)
      if (c) power = { ...c, kind: ["scandisk", "cleanup", "ram"][Math.floor(Math.random() * 3)], ttl: 160 }
    }
  }

  if (power && nx === power.x && ny === power.y) usePower()
  if (power && --power.ttl <= 0) {
    const p = power
    power = null
    drawCell(p.x, p.y)
  }

  // draw what changed: the snake (and its rainbow), the blinking food and power-up
  for (const s of snake) drawCell(s.x, s.y)
  if (food) drawCell(food.x, food.y)
  if (power) drawCell(power.x, power.y)

  if (cleaned) updateProgress()
  if (drive === "C" && fragLeft <= fragTotal / 2) unlock("half")
  updateDetails()

  if (fragLeft <= 0) return win()

  // the classic: something else wrote to the disk
  if (settings.restarts && ticks - lastRestartTick > 350 && ticks > 250 && Math.random() < 1 / 450) driveChanged()

  schedule()
}

const isOpposite = (a, b) => (a === "left" && b === "right") || (a === "right" && b === "left") || (a === "up" && b === "down") || (a === "down" && b === "up")

function crashAt(x, y) {
  if (x < 0 || y < 0 || x >= cols || y >= rows) return { what: "wall", text: "Defrag reached the end of the disk. There is no more disk." }
  const i = idx(x, y)
  if (grid[i] === SYSTEM) return { what: "system file", text: `Cannot move ${systemNames.get(i) ?? "PAGEFILE.SYS"}: the file is in use. (So were you.)`, achievement: "unmovable" }
  if (bad.has(i)) return { what: "bad sector", text: Math.random() < 0.2 ? "ScanDisk found a bad sector at cluster 0042. Residue: coffee, 1993. The snake was in it." : `ScanDisk found a bad sector at cluster ${i}. The snake was in it.`, achievement: "badsector" }
  // moving into the tail is fine: it moves out of the way this tick
  const tail = snake[snake.length - 1]
  if (snakeSet.has(i) && !(tail.x === x && tail.y === y && !(food && food.x === x && food.y === y))) return { what: "self", text: "Defrag tried to move a cluster onto itself. Recursion is not supported." }
  return null
}

function usePower() {
  const p = power
  power = null
  beep(660, 60)
  setTimeout(() => beep(880, 90), 70)
  if (p.kind === "scandisk") {
    const n = bad.size
    const cells = [...bad]
    bad.clear()
    for (const i of cells) drawCell(i % cols, Math.floor(i / cols))
    toast(`<b>ScanDisk</b> repaired ${n} bad sector${n === 1 ? "" : "s"}. Cluster 0042 skipped: sticky residue (coffee, 1993).`)
  } else if (p.kind === "cleanup") {
    const removed = Math.max(0, snake.length - 5)
    const gone = snake.splice(5)
    rebuildSnakeSet()
    for (const s of gone) drawCell(s.x, s.y)
    unlock("cleanup")
    toast(`<b>Disk Cleanup</b> freed ${removed * 32} KB of snake.`)
  } else {
    slowUntil = ticks + 90
    toast("<b>More RAM</b> installed: 4 MB → 8 MB. Everything is slower now, somehow.")
  }
}

/* "Drive contents have changed. Restarting…" */
function driveChanged() {
  lastRestartTick = ticks
  restartsThisGame++
  if (restartsThisGame >= 5) unlock("restarts")
  busy = true
  const banner = document.createElement("div")
  banner.id = "banner"
  banner.className = "flash"
  banner.textContent = "Drive contents have changed. Restarting…"
  $("#screen").append(banner)
  beep(140, 400, "sawtooth", 0.06)
  setTimeout(() => {
    // some of your work gets fragmented again, away from the snake
    const head = snake[0]
    const clusters = 3 + Math.floor(Math.random() * 4)
    for (let n = 0; n < clusters; n++) {
      const w = Math.max(2, Math.round(cols / 12))
      const h = Math.max(1, Math.round(rows / 12))
      const x0 = Math.floor(Math.random() * (cols - w))
      const y0 = Math.floor(Math.random() * (rows - h))
      if (Math.abs(head.x - x0) < 6 && Math.abs(head.y - y0) < 6) continue
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
          const i = idx(x, y)
          if (grid[i] === CLEAN && !snakeSet.has(i) && Math.random() < 0.7) {
            grid[i] = FRAG
            fragLeft++
            drawCell(x, y)
          }
        }
      }
    }
    updateProgress()
    banner.remove()
    busy = false
  }, 1300)
}

/* ---------------- start, pause, stop ---------------- */

function startGame() {
  if (finishing) return
  if (over_) {
    newDisk()
    over_ = false
  }
  playing = true
  startedAt = performance.now()
  setInfo(DRIVES[drive].lag ? "Defragmenting network drive… (please wait for the network)" : "Defragmenting file system...")
  setButtons()
  if (settings.sound) {
    nokiaTune.play().catch(() => {})
  }
  canvas.focus?.()
  schedule()
}

function pauseGame() {
  if (!playing) return
  elapsedBefore = elapsed()
  startedAt = 0
  playing = false
  clearTimeout(timer)
  nokiaTune.pause()
  setInfo("Defragmention paused... click 'Resume' to continue the process.")
  setButtons()
}

const toggle = () => (playing ? pauseGame() : startGame())

function stopGame() {
  if (over_) return
  const wasPlaying = playing
  elapsedBefore = elapsed()
  startedAt = 0
  playing = false
  clearTimeout(timer)
  nokiaTune.pause()
  over_ = true
  setInfo("Defragmentation stopped. Your files are exactly as messy as you left them.")
  setButtons()
  if (wasPlaying || fragLeft < fragTotal) recordScore(false)
}

function endRound() {
  elapsedBefore = elapsed()
  startedAt = 0
  playing = false
  clearTimeout(timer)
  nokiaTune.pause()
  over_ = true
  setButtons()
}

async function gameOver(crash) {
  endRound()
  play(over)
  if (crash.achievement) unlock(crash.achievement)
  setInfo(crash.text + " Click 'Start' to retry.")
  updateDetails()
  if (Math.random() < 0.25) {
    // the Hall of Fame waits until you've dismissed the blue screen
    await bsod()
    recordScore(false)
  } else {
    glitch(canvas, { iterations: 10, quality: 0.5 })
    setTimeout(() => recordScore(false), 900)
  }
}

async function win() {
  endRound()
  updateProgress()
  const d = DRIVES[drive]
  unlock({ A: "floppy", C: "c", Z: "network" }[drive])
  setInfo("Done. Click 'Start' to defragment again. (It's already defragmented.)")
  beep(523, 120)
  setTimeout(() => beep(659, 120), 130)
  setTimeout(() => beep(784, 220), 260)
  const message = `Congratulations !  \nDrive ${d.label} is 100% defragmented.\nYour score is ${score}.  \nPassword is FUTUR1993`
  await alertBox(message, { label: "King of the day", icon: "/c/users/windows93/interface/icons/32x32/misc/trophy.png" })
  recordScore(true)
}

function bsod() {
  let resolve
  const closed = new Promise((r) => (resolve = r))
  unlock("bsod")
  const el = document.createElement("div")
  el.id = "bsod"
  el.className = "overlay"
  el.innerHTML =
    '<span class="title">Windows</span>' +
    "A fatal exception 0E has occurred at 0028:C0011E36 in VxD SNAKE(01) +\n" +
    "00010E36. The current defragmentation will be terminated.\n\n" +
    "*  Press any key to terminate the current application.\n" +
    "*  Press CTRL+ALT+DEL again to restart your computer. You will\n" +
    "   lose any unsaved clusters in all applications.\n\n" +
    '<span style="justify-self:center">Press any key to continue <span class="blink">_</span></span>'
  $("#screen").append(el)
  const close = (e) => {
    e?.stopPropagation?.()
    e?.preventDefault?.()
    el.remove()
    removeEventListener("keydown", close, true)
    resolve()
  }
  el.addEventListener("click", close)
  setTimeout(() => addEventListener("keydown", close, true), 300)
  return closed
}

/* Defrag Pro: finish the rest for me */
function finishForMe() {
  if (!pro) {
    achieve("upsell")
    return alertBox("Finish For Me requires Defrag Pro.\n\nUpgrade today for only $49.95!\n\n(Or maybe there's a code…)", { label: "Defrag Pro", icon: "info" })
  }
  if (over_) newDisk(), (over_ = false)
  pauseGame()
  finishing = true
  setInfo("Defrag Pro is optimizing everything at once… (trust the progress bar)")
  const rest = []
  for (let i = 0; i < grid.length; i++) if (grid[i] === FRAG) rest.push(i)
  let k = 0
  const step = Math.max(1, Math.ceil(rest.length / 40))
  const sweep = () => {
    for (let n = 0; n < step && k < rest.length; n++, k++) {
      const i = rest[k]
      grid[i] = CLEAN
      fragLeft--
      drawCell(i % cols, Math.floor(i / cols))
    }
    updateProgress()
    if (k < rest.length) return requestAnimationFrame(sweep)
    finishing = false
    bar.value = 1
    endRound()
    setInfo("Defrag Pro finished. It did not check anything, but it's very confident.")
    toast("<b>Defrag Pro</b>: 100% complete. Score not counted (you didn't do it).")
    achieve("finishforme")
  }
  // the progress bar first jumps straight to 100%, like any honest progress bar
  bar.value = 1
  $("#pourcentage").textContent = "100% Complete"
  setTimeout(sweep, 600)
}

/* ---------------- dialogs ---------------- */

let dialogLib
async function alertBox(message, { label = "Defrag", icon = "info" } = {}) {
  try {
    dialogLib ??= await import("../../../../42/ui/layout/dialog.js")
    await dialogLib.alert({ tag: "div", style: "white-space: pre-wrap", content: message }, { label, icon, picto: new URL("./icon-16.png", location.href).href })
    return
  } catch {}
  try {
    if (window.top.sys42?.alert) return await window.top.sys42.alert(message, { label, icon })
  } catch {}
  await dialog(label, message)
}

function dialog(title, content, buttons = [{ label: "OK", value: true }]) {
  return new Promise((resolve) => {
    $(".modal")?.done?.(false)
    const wasPlaying = playing
    if (wasPlaying) pauseGame()
    const modal = document.createElement("div")
    modal.className = "modal"
    const box = document.createElement("div")
    box.className = "dialog"
    box.setAttribute("role", "dialog")
    box.setAttribute("aria-label", title)
    const header = document.createElement("header")
    const x = Object.assign(document.createElement("span"), { className: "x", textContent: "✕" })
    header.append(title, x)
    const body = document.createElement("div")
    body.className = "body"
    if (typeof content === "string") (body.style.whiteSpace = "pre-wrap"), (body.textContent = content)
    else body.append(content)
    const footer = document.createElement("footer")
    const done = (v) => {
      modal.remove()
      resolve(v)
    }
    for (const b of buttons) {
      const btn = Object.assign(document.createElement("button"), { type: "button", textContent: b.label })
      btn.onclick = () => done(typeof b.value === "function" ? b.value() : b.value)
      footer.append(btn)
    }
    x.onclick = () => done(false)
    modal.addEventListener("keydown", (e) => {
      e.stopPropagation()
      if (e.key === "Escape") done(false)
    })
    box.append(header, body, footer)
    modal.append(box)
    modal.done = done
    document.body.append(modal)
    ;(box.querySelector("[autofocus]") ?? footer.querySelector("button"))?.focus()
  })
}

async function selectDrive() {
  const list = document.createElement("div")
  list.className = "drives"
  list.tabIndex = 0
  list.setAttribute("autofocus", "")
  let chosen = drive
  const note = document.createElement("div")
  note.style.minBlockSize = "2.6em"
  const keys = Object.keys(DRIVES)
  const mark = (k) => {
    chosen = k
    list.querySelectorAll("div").forEach((d) => d.classList.toggle("sel", d.dataset.k === k))
    const d = DRIVES[k]
    note.textContent = d.readOnly
      ? "Windows cannot defragment this drive. It is read-only.\n(It's a CD. Please stop.)"
      : k === "A"
        ? "A tiny disk. Over before you know it."
        : k === "Z"
          ? "Huge, and it's on the network. Everything you do happens a moment later."
          : "The main event: 3,200 clusters of pure fragmentation."
    note.style.whiteSpace = "pre-wrap"
  }
  for (const k of keys) {
    const d = DRIVES[k]
    const row = document.createElement("div")
    row.dataset.k = k
    row.innerHTML = `<span>${d.icon}</span><span>${d.label} ${d.name}</span><small>${d.size}</small>`
    row.onclick = () => mark(k)
    row.ondblclick = () => list.closest(".modal")?.done(k)
    list.append(row)
  }
  list.addEventListener("keydown", (e) => {
    const i = keys.indexOf(chosen)
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      mark(keys[(i + (e.key === "ArrowDown" ? 1 : -1) + keys.length) % keys.length])
    } else if (e.key === "Enter") list.closest(".modal")?.done(chosen)
  })
  const wrap = document.createElement("div")
  wrap.style.cssText = "display:flex;flex-direction:column;gap:8px"
  wrap.append("Which drive do you want to defragment?", list, note)
  mark(chosen)
  for (;;) {
    const picked = await dialog("Select Drive", wrap, [{ label: "OK", value: () => chosen }, { label: "Exit", value: false }])
    if (!picked) return false
    if (DRIVES[picked].readOnly) {
      unlock("readonly")
      await alertBox("Windows cannot defragment drive D:.\n\nThe disk is read-only, it's a CD, and it's currently playing Weird Al.", { label: "Defrag", icon: "error" })
      continue
    }
    const changed = picked !== drive
    drive = picked
    save("drive", drive)
    if (changed || over_) {
      stopIfRunning()
      newDisk()
      over_ = true
      setButtons()
    }
    setInfo(`Drive ${DRIVES[drive].label} selected. Click 'Start' to defragment.`)
    return picked
  }
}
function stopIfRunning() {
  playing = false
  clearTimeout(timer)
  nokiaTune.pause()
}

function legend() {
  const items = [
    ["frag", "Fragmented clusters (eat these)"],
    ["clean", "Defragmented clusters"],
    ["snake", "Defrag at work (reading & writing)"],
    ["food", "Fragment to collect (blinks)"],
    ["system", "System files that can't be moved"],
    ["bad", "Bad sectors (don't)"],
    ["scandisk", "ScanDisk: repairs bad sectors"],
    ["cleanup", "Disk Cleanup: shrinks the snake"],
    ["ram", "More RAM: slow motion for a while"],
  ]
  const grid_ = document.createElement("div")
  grid_.className = "legend"
  for (const [kind, label] of items) {
    const c = document.createElement("canvas")
    c.width = 16
    c.height = 20
    const g = c.getContext("2d")
    g.imageSmoothingEnabled = false
    const img = { frag: imageFull, clean: imageEmpty, snake: imageSnake, food: imageSnake }[kind]
    if (settings.nokia) {
      g.fillStyle = NOKIA_BG
      g.fillRect(0, 0, 16, 20)
      g.fillStyle = NOKIA_FG
      if (kind === "snake") g.fillRect(2, 2, 12, 16)
      else if (kind === "frag") g.fillRect(6, 8, 4, 4)
      else if (kind === "food") g.strokeRect(2.5, 2.5, 11, 15)
      else if (kind === "system") g.fillRect(0, 0, 16, 20)
      else if (kind === "bad") for (let y = 0; y < 20; y += 2) for (let x = (y / 2) % 2; x < 16; x += 2) g.fillRect(x, y, 1, 1)
      else if (["scandisk", "cleanup", "ram"].includes(kind)) g.fillRect(4, 6, 8, 8)
    } else if (img) g.drawImage(img, 0, 0, 16, 20)
    else if (kind === "system") {
      g.fillStyle = "#000"
      g.fillRect(0, 0, 16, 20)
      g.fillStyle = "#fff"
      for (let k = -20; k < 16; k += 3) for (let t = 0; t < 20; t++) if (k + t >= 0 && k + t < 16 && t % 3 === 0) g.fillRect(k + t, t, 1, 1)
    } else if (kind === "bad") {
      g.fillStyle = "#c00000"
      g.fillRect(0, 0, 16, 20)
      g.strokeStyle = "#000"
      g.beginPath()
      g.moveTo(2, 2)
      g.lineTo(14, 18)
      g.moveTo(14, 2)
      g.lineTo(2, 18)
      g.stroke()
    } else {
      g.fillStyle = { scandisk: "#00a000", cleanup: "#c000c0", ram: "#00b0d0" }[kind]
      g.fillRect(0, 0, 16, 20)
    }
    const span = document.createElement("span")
    span.textContent = label
    grid_.append(c, span)
  }
  return dialog("Legend", grid_)
}

/* high scores */
function scores() {
  return load("scores", [])
}
async function recordScore(won) {
  const done = fragTotal ? (fragTotal - fragLeft) / fragTotal : 0
  if (done <= 0.01 && !won) return
  const pct = Math.floor(done * 100)
  const list = scores()
  const entry = { score, pct, time: Math.round(elapsed()), drive: DRIVES[drive].label, date: new Date().toISOString().slice(0, 10), pro: pro || undefined }
  const rank = (a, b) => b.pct - a.pct || b.score - a.score || a.time - b.time
  const sorted = [...list, entry].sort(rank)
  if (sorted.indexOf(entry) >= 10) return
  const input = Object.assign(document.createElement("input"), { type: "text", value: lastName, maxLength: 20, placeholder: "Your name" })
  input.setAttribute("autofocus", "")
  input.addEventListener("keydown", (e) => e.key === "Enter" && input.closest(".modal")?.done(input.value))
  const wrap = document.createElement("label")
  wrap.style.cssText = "display:flex;flex-direction:column;gap:6px"
  const line = (t) => Object.assign(document.createElement("div"), { textContent: t })
  wrap.append(line(`You made the Hall of Fame! ${pct}% of ${entry.drive} with ${score} fragment${score === 1 ? "" : "s"} in ${fmtTime(entry.time)}.`), line("Enter your name:"), input)
  queueMicrotask(() => input.select())
  const name = await dialog("Hall of Fame", wrap, [{ label: "OK", value: () => input.value }, { label: "Cancel", value: false }])
  if (name === false) return
  entry.name = (name || "ANONYMOUS").slice(0, 20)
  lastName = entry.name
  save("lastName", lastName)
  save("scores", sorted.slice(0, 10).map((e) => (e === entry ? entry : e)))
  achieve("halloffame")
  showScores()
}
function showScores() {
  const list = scores()
  const table = document.createElement("table")
  table.className = "scores"
  table.innerHTML = "<tr><th>#</th><th>Name</th><th>Drive</th><th>Done</th><th>Fragments</th><th>Time</th><th>Date</th></tr>"
  if (!list.length) table.insertAdjacentHTML("beforeend", '<tr><td colspan="7">No scores yet. Your disk is waiting.</td></tr>')
  list.forEach((e, i) => {
    const tr = document.createElement("tr")
    for (const v of [i + 1, (e.name ?? "?") + (e.pro ? " ★" : ""), e.drive, `${e.pct}%`, e.score, fmtTime(e.time), e.date]) {
      const td = document.createElement("td")
      td.textContent = v
      tr.append(td)
    }
    table.append(tr)
  })
  return dialog("Hall of Fame", table)
}
async function clearScores() {
  const ok = await dialog("Clear High Scores", "Erase the Hall of Fame?\n\nThis cannot be undone, not even with Defrag.", [{ label: "Erase", value: true }, { label: "Cancel", value: false }])
  if (ok) save("scores", [])
}

function showAchievements() {
  const wrap = document.createElement("div")
  wrap.className = "achievements"
  const ids = Object.keys(ACHIEVEMENTS)
  const got = ids.filter((id) => achievements[id]).length
  wrap.append(`${got} of ${ids.length} unlocked`)
  for (const id of ids) {
    const [icon, name, desc] = ACHIEVEMENTS[id]
    const row = document.createElement("div")
    if (!achievements[id]) row.className = "locked"
    row.innerHTML = `<span style="font-size:18px">${achievements[id] ? icon : "🔒"}</span><span><b></b><small></small></span>`
    row.querySelector("b").textContent = name
    row.querySelector("small").textContent = achievements[id] ? desc : "???"
    wrap.append(row)
  }
  return dialog("Achievements", wrap)
}

function howToPlay() {
  return dialog(
    "How to Play",
    "Defrag your disk by driving the snake over fragmented clusters.\n\n" +
      "• Arrows or WASD steer. P or Space pauses. Swipe on touch screens.\n" +
      "• Eat the blinking fragments to grow and score.\n" +
      "• Don't hit the edge of the disk, yourself, system files (black) or bad sectors (red ✕).\n" +
      "• Power-ups: ScanDisk (green) fixes bad sectors, Disk Cleanup (purple) shrinks you, More RAM (cyan) slows time.\n" +
      "• Sometimes the drive contents change and Defrag restarts. Some of your work gets messy again. That's just how Defrag is.\n" +
      "• Clean every cluster to win.\n\n" +
      "Settings has easier options: slower speed, walls that wrap around, no restarts.",
  )
}

/* ---------------- input ---------------- */

function steer(d) {
  if (!playing) return
  const lag = DRIVES[drive].lag ?? 0
  const last = queue.length ? queue[queue.length - 1].dir : dir
  if (d === last || isOpposite(d, last)) return
  if (queue.length < 3) queue.push({ dir: d, at: ticks + 1 + lag })
}

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
let konamiAt = 0
function konamiKey(key) {
  const k = key.length === 1 ? key.toLowerCase() : key
  konamiAt = k === KONAMI[konamiAt] ? konamiAt + 1 : k === KONAMI[0] ? 1 : 0
  if (konamiAt === KONAMI.length) {
    konamiAt = 0
    activatePro()
  }
}
function activatePro() {
  new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg").play().catch(() => {})
  pro = !pro
  save("pro", pro)
  if (pro) {
    unlock("konami")
    lives = Math.max(lives, 3)
    toast("<b>Defrag Pro unlocked!</b><br>Rainbow snake, 3 lives per game, and Defrag → Finish For Me.", 5000)
  } else {
    lives = 0
    toast("Defrag Pro deactivated. Back to the free version.")
  }
  drawAll()
  updateDetails()
}

document.addEventListener("keydown", (e) => {
  if (e.target.closest?.(".modal")) return
  if (document.getElementById("bsod")) return
  konamiKey(e.key)
  const key = e.key
  if (key === "p" || key === "P" || key === " ") {
    e.preventDefault()
    return toggle()
  }
  const d = { ArrowLeft: "left", ArrowUp: "up", ArrowRight: "right", ArrowDown: "down" }[key] ?? { KeyA: "left", KeyW: "up", KeyD: "right", KeyS: "down" }[e.code]
  if (d) {
    e.preventDefault()
    steer(d)
  }
})

// swipes
let touchStart = null
canvas.addEventListener("pointerdown", (e) => {
  touchStart = { x: e.clientX, y: e.clientY }
  if (!playing && e.pointerType !== "mouse") startGame()
})
canvas.addEventListener("pointerup", (e) => {
  if (!touchStart) return
  const dx = e.clientX - touchStart.x
  const dy = e.clientY - touchStart.y
  touchStart = null
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return
  steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up")
})
document.querySelectorAll("#pad button").forEach((b) => b.addEventListener("pointerdown", (e) => {
  e.preventDefault()
  if (!playing) startGame()
  steer(b.dataset.dir)
}))

window.addEventListener("blur", () => {
  if (settings.pauseOnBlur && playing) pauseGame()
})

$("#start").onclick = () => startGame()
$("#pause").onclick = () => pauseGame()
$("#stop").onclick = () => stopGame()
$("#detailsBtn").onclick = () => setSetting("details", !settings.details)

/* ---------------- settings ---------------- */

function setSetting(name, value) {
  settings[name] = value
  save(name, value)
  if (name === "sound") {
    if (!value) nokiaTune.pause()
    else if (playing) nokiaTune.play().catch(() => {})
  }
  if (name === "nokia") drawAll()
  if (name === "nokia" && value) achieve("nokia")
  if (name === "details") updateDetails()
  setButtons()
}

/* ---------------- for the menubar (Defrag.js) ---------------- */

window.defrag = {
  toggle,
  start: startGame,
  pause: pauseGame,
  stop: stopGame,
  selectDrive,
  finishForMe,
  legend,
  highScores: showScores,
  clearScores,
  achievements: showAchievements,
  howToPlay,
  get: (name) => (name === "pro" ? pro : settings[name]),
  set: setSetting,
  isPlaying: () => playing,
  // for testing from the console
  _debug: { state: () => ({ food, snake, dir, score, fragLeft, power, bad: [...bad], cols, rows }), driveChanged, bsod, steer },
}

/* ---------------- go ---------------- */

Promise.all([imageSnake.decode(), imageEmpty.decode(), imageFull.decode()])
  .catch(() => {})
  .then(() => {
    newDisk()
    setButtons()
    window.dispatchEvent(new Event("defrag-ready"))
    // the classic first screen
    if (!sessionStorage.getItem("defrag/askedDrive")) {
      try {
        sessionStorage.setItem("defrag/askedDrive", "1")
      } catch {}
      selectDrive()
    }
  })
