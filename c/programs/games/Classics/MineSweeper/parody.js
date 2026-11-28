// Minesweeper, enhanced: explosions with particles and a screen shake, a chain reaction through the other mines,
// a dialog roasting you for losing (and a backhanded one for winning), cells that pop open in a ripple, and the
// Konami code (up up down down left right left right B A), which marks one mine for you and plays the Konami sound.
// script.js calls the hooks at the bottom (msExplode, msLost, msWon, msRevealed, msNewGame) and lends it the
// board through window.MS (cell positions, the mines, the stats).
// Settings the Game menu can change (MineSweeper.js): particles, roasts.

var particles = true // explosion effects and the reveal ripple
var roasts = true // the dialog when you lose (or win)

var KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

// ---------------------------------------------------------------- styles

;(function addStyles() {
  var style = document.createElement("style")
  style.textContent = `
    #board.ms-shake { animation: ms-shake 420ms linear; }
    @keyframes ms-shake {
      0%, 100% { transform: none; }
      10% { transform: translate(-4px, 2px) rotate(-.6deg); }
      20% { transform: translate(5px, -3px) rotate(.6deg); }
      30% { transform: translate(-5px, -2px); }
      40% { transform: translate(4px, 3px) rotate(.4deg); }
      55% { transform: translate(-3px, 1px); }
      70% { transform: translate(2px, -2px); }
      85% { transform: translate(-1px, 1px); }
    }
    #ms-particles { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 10; }
    #ms-flash { position: fixed; inset: 0; background: #fff; pointer-events: none; z-index: 11; opacity: 0; }
    #ms-flash.on { animation: ms-flash 260ms ease-out; }
    @keyframes ms-flash { from { opacity: .85; } to { opacity: 0; } }
    #ms-dialog {
      position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
      background: rgba(0, 0, 0, .25); z-index: 20; line-height: normal;
    }
    #ms-dialog * { line-height: normal; }
    #ms-dialog .box {
      background: #c0c0c0; border: 2px outset #fff; box-shadow: 1px 1px 0 #000; max-width: 90%;
      font: 11px/1.35 Tahoma, "MS Sans Serif", sans-serif; color: #000;
    }
    #ms-dialog .title { background: linear-gradient(90deg, #000080, #1084d0); color: #fff; font-weight: bold; padding: 2px 4px; }
    #ms-dialog .body { padding: 10px 12px; white-space: pre-line; }
    #ms-dialog .buttons { text-align: center; padding: 0 8px 8px; }
    #ms-dialog button { font: inherit; min-width: 70px; padding: 3px 8px; }
  `
  document.head.appendChild(style)
})()

// ---------------------------------------------------------------- particles

var particleCanvas = null
var particleList = []
var particleFrame = 0

function particleContext() {
  if (!particleCanvas) {
    particleCanvas = document.createElement("canvas")
    particleCanvas.id = "ms-particles"
    document.body.appendChild(particleCanvas)
  }
  var w = window.innerWidth
  var h = window.innerHeight
  if (particleCanvas.width !== w || particleCanvas.height !== h) {
    particleCanvas.width = w
    particleCanvas.height = h
  }
  return particleCanvas.getContext("2d")
}

function cellCenter(cell) {
  return MS.cellCenter(cell)
}

// size: 1 for the mine you hit, smaller for the chain reaction
function burst(px, py, size) {
  if (!particles) return
  var count = Math.round(70 * size)
  var colors = ["#fff7a8", "#ffd23f", "#ff9f1c", "#ff5400", "#d62828", "#6b6b6b", "#3a3a3a"]
  for (var n = 0; n < count; n++) {
    var angle = Math.random() * Math.PI * 2
    var speed = (0.6 + Math.random() * 3.2) * (0.6 + size * 0.6)
    var smoke = Math.random() < 0.25
    particleList.push({
      x: px,
      y: py,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (smoke ? 0.6 : 1.2),
      life: 1,
      decay: smoke ? 0.008 + Math.random() * 0.01 : 0.016 + Math.random() * 0.02,
      radius: smoke ? 2.5 + Math.random() * 3 * size : 1 + Math.random() * 2,
      color: smoke ? colors[5 + Math.floor(Math.random() * 2)] : colors[Math.floor(Math.random() * 5)],
      smoke: smoke,
      spark: !smoke && Math.random() < 0.35,
    })
  }
  // the shockwave ring
  particleList.push({ ring: true, x: px, y: py, r: 2, life: 1, max: 26 + 30 * size })
  if (!particleFrame) particleFrame = requestAnimationFrame(stepParticles)
}

function stepParticles() {
  var ctx = particleContext()
  ctx.clearRect(0, 0, particleCanvas.width, particleCanvas.height)
  var alive = []
  for (var n = 0; n < particleList.length; n++) {
    var p = particleList[n]
    if (p.ring) {
      p.r += (p.max - p.r) * 0.18
      p.life -= 0.06
      if (p.life <= 0) continue
      ctx.strokeStyle = "rgba(255, 230, 150, " + p.life * 0.8 + ")"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.stroke()
      alive.push(p)
      continue
    }
    p.x += p.vx
    p.y += p.vy
    p.vy += p.smoke ? -0.02 : 0.09 // smoke rises, debris falls
    p.vx *= 0.985
    p.life -= p.decay
    if (p.life <= 0) continue
    ctx.globalAlpha = Math.max(0, p.life)
    ctx.fillStyle = p.color
    if (p.spark) {
      ctx.fillRect(p.x, p.y, 2, 2)
    } else {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius * (p.smoke ? 2 - p.life : p.life), 0, Math.PI * 2)
      ctx.fill()
    }
    alive.push(p)
  }
  ctx.globalAlpha = 1
  particleList = alive
  particleFrame = alive.length ? requestAnimationFrame(stepParticles) : 0
}

function flash() {
  if (!particles) return
  var el = document.getElementById("ms-flash")
  if (!el) {
    el = document.createElement("div")
    el.id = "ms-flash"
    document.body.appendChild(el)
  }
  el.classList.remove("on")
  void el.offsetWidth // (restart the animation)
  el.classList.add("on")
}

function shake() {
  if (!particles) return
  boardEl.classList.remove("ms-shake")
  void boardEl.offsetWidth
  boardEl.classList.add("ms-shake")
}

// ---------------------------------------------------------------- the reveal ripple

var revealOrder = 0
var chainTimers = []

function msNewGame() {
  revealOrder = 0
  konamiUsed = false
  konamiIndex = 0
  chainTimers.forEach(clearTimeout)
  chainTimers = []
  closeDialog()
}

// Called before a click opens cells: the ripple starts from there
function msClickStarted() {
  revealOrder = 0
}

function msRevealed(cell) {
  if (!particles) return
  MS.pop(cell, Math.min(revealOrder * 9, 700))
  revealOrder++
}

// ---------------------------------------------------------------- losing

function msExplode(cell) {
  var c = cellCenter(cell)
  flash()
  shake()
  burst(c.x, c.y, 1)
}

// The other mines go off one after another (they show as revealed already; each gets its own little blast)
function msChainReaction(hit) {
  var mines = MS.otherMines(hit) // nearest first
  mines.forEach(function (m, n) {
    chainTimers.push(setTimeout(function () {
      var c = cellCenter(m)
      burst(c.x, c.y, 0.35)
      if (n % 4 === 0) shake()
    }, 120 + n * 70))
  })
  return 120 + mines.length * 70
}

var ROASTS = [
  "You clicked a mine. On purpose? Asking for the other {left} mines.",
  "Bold strategy: treating every square like a free sample.",
  "{time} seconds. That's how long your career as a minesweeper lasted.",
  "You uncovered {pct}% of the field before finding out what a mine is.",
  "The numbers were hints. HINTS. They weren't decorative.",
  "Somewhere, a 1 next to a mine is shaking its head at you.",
  "Even Troll Mode didn't expect you to fall for that.",
  "This is explosion number {losses} today. The field has started calling you by name.",
  "Your next game is sponsored by the Department of Hindsight.",
  "Pro tip: the mines are the ones that go boom.",
  "{moves} moves. Each one a little worse than the last.",
  "You lost to a 1995 game that ships with a smiley face for a button.",
  "The smiley face isn't dead. It's just embarrassed for you.",
  "Statistically, randomly guessing would have done better. And it did, in the other universe.",
  "Minesweeper Certification Exam: failed. Please return your flag.",
  "Have you considered Solitaire? The cards rarely explode.",
  "Do you have bad luck, or do you just make poor life decisions?",
  "Getting blown up is not good for your health.",
  "That is going to hurt in the morning. At least for the bits of you that remain.",
  "Ewww. A chunk of you just landed over here.",
  "Clicking on bombs is a choice. Not a good one.",
  "Me perro es en fuego.",
  "Well, there is your problem right there.",
  "Clippy would not have clicked on that one.",
  "This is not Contra. You can't just enter a Konami Code to get 30 lives.",
]
// Troll mode: you never stood a chance
var TROLL_ROASTS = [
  "Troll mode. Every square is the wrong square. You picked one anyway.",
  "In Troll mode the mine is wherever you click. It's very loyal.",
  "Congratulations, you've played Minesweeper exactly the way Troll mode intended.",
  "That square was safe right up until you looked at it.",
  "Windows 93.11 regrets to inform you that this was always going to happen.",
]
var TROLL_TIP = "\n\n(Game → Mode → Normal, if you'd like a fair fight.)"
// Guess punishment: it could have been a mine, so it was
var PUNISHED_ROASTS = [
  "That square could have been a mine. Guess Punishment noticed. Now it was.",
  "You guessed. The mines heard you.",
  "Logic would have found a safe square. You chose vibes.",
  "Somewhere on this board was a square you could prove safe. This was not it.",
  "Guessing is a valid strategy. Not here, though.",
]
var SHAPE_ROASTS = {
  hex: ["Six neighbours per square and you still found the one with a mine.", "Bees manage hexagons just fine. Just saying."],
  tri: ["Twelve neighbours. Twelve. And you picked the one that explodes.", "Triangles: the shape of a warning sign. Coincidence?"],
}
var MINDLESS_WINS = [
  "You won Mindless mode. Your brain stayed in power-saving mode the entire time.",
  "Mindless mode: complete. No thoughts were harmed in the making of this victory.",
]
var AUTOPILOT_WINS = [
  "You won! Autopilot did {autoMoves} of the moves, but the clever ones were all you.",
  "Victory, with a little help from Autopilot ({autoMoves} moves). You did the thinking. It did the clicking.",
]
var WIN_LINES = [
  "You won in {time} seconds. On {mode}. Your mother would be so proud, if she knew what Minesweeper was.",
  "Congratulations! You've proven you can count to 8.",
  "A flawless victory. The mines have filed a complaint.",
  "You won. Don't let it go to your head; it's a 1995 puzzle with a smiley face.",
  "Winner! Your prize is: another game. Press F2 to claim it.",
]

function fill(line, stats) {
  return line.replace(/\{(\w+)\}/g, function (_m, key) { return stats[key] })
}

function lossesToday() {
  var key = "minesweeper losses " + new Date().toDateString()
  var n = 1
  try {
    n = (parseInt(localStorage.getItem(key), 10) || 0) + 1
    localStorage.setItem(key, String(n))
  } catch (e) {}
  return n
}

function gameStats() {
  return MS.stats()
}

var lastRoast = -1
function msLost(cell, info) {
  info = info || {}
  var duration = msChainReaction(cell)
  var stats = gameStats()
  stats.losses = lossesToday()
  var line
  var pick = -1
  if (info.troll) {
    line = TROLL_ROASTS[Math.floor(Math.random() * TROLL_ROASTS.length)]
    // the way out, mentioned most of the time (the first time, always)
    if (stats.losses <= 1 || Math.random() < 0.6) line += TROLL_TIP
  } else if (info.punished) {
    line = PUNISHED_ROASTS[Math.floor(Math.random() * PUNISHED_ROASTS.length)]
  } else if (SHAPE_ROASTS[stats.tiling] && Math.random() < 0.3) {
    var lines = SHAPE_ROASTS[stats.tiling]
    line = lines[Math.floor(Math.random() * lines.length)]
  } else {
    do { pick = Math.floor(Math.random() * ROASTS.length) } while (pick === lastRoast && ROASTS.length > 1)
    lastRoast = pick
    line = fill(ROASTS[pick], stats)
  }
  if (stats.losses >= 3 && pick !== 7 && !info.troll) line += "\n\n(That's explosion #" + stats.losses + " today.)"
  if (!roasts) return
  chainTimers.push(setTimeout(function () {
    showDialog("You Exploded", line, "error", "I deserve this")
  }, Math.min(duration, 1500) + 400))
}

function msWon(info) {
  info = info || {}
  var stats = gameStats()
  var line = ""
  if (roasts) {
    var pool = stats.playMode === "mindless" ? MINDLESS_WINS : stats.playMode === "autopilot" && stats.autoMoves ? AUTOPILOT_WINS : WIN_LINES
    line = fill(pool[Math.floor(Math.random() * pool.length)], stats)
  } else {
    line = "You won in " + stats.time + " seconds."
  }
  if (stats.daily) line = "Daily board, " + stats.daily + ": cleared in " + stats.time + " seconds.\n\n" + line
  if (info.record && info.record.isNew) {
    line += info.record.best === undefined
      ? "\n\nFirst win on this board: " + stats.time + " seconds is the time to beat."
      : "\n\nNew best time! " + stats.time + " seconds (was " + info.record.best + ")."
  }
  line += efficiencyLine(info.efficiency)
  if (stats.hints) line += "\n\n(* With " + stats.hints + " hint" + (stats.hints === 1 ? "" : "s") + ". Deep Blue says you're welcome.)"
  if (konamiUsed) line += "\n\n(* With help from a cheat code. We saw that.)"
  // (cancelled if a new game starts first, like the explosions)
  chainTimers.push(setTimeout(function () { showDialog(roasts ? "You Won (Allegedly)" : "You Won", line, "info", "Thanks, I guess") }, 500))
}

// "This board needed 54 clicks. You used 61: 89% efficient."
var EFFICIENCY_QUIPS = [
  [110, "Fewer clicks than the minimum? Flags must have done some heavy lifting. Or Autopilot."],
  [100, "Perfectly efficient. Not a single wasted click. Are you a robot?"],
  [80, "Very tidy."],
  [60, "Some clicks were more decorative than others."],
  [0, "A lot of those clicks were just for fun, weren't they?"],
]
function efficiencyLine(e) {
  if (!e) return ""
  var text = "\n\nThis board needed " + e.needed + " click" + (e.needed === 1 ? "" : "s") + ". You used " + e.clicks + ": " + e.percent + "% efficient"
  if (e.perSecond) text += ", " + e.perSecond + " per second"
  text += "."
  if (e.autoMoves) text += " (Autopilot's " + e.autoMoves + " moves don't count.)"
  else if (roasts) {
    for (var k = 0; k < EFFICIENCY_QUIPS.length; k++) {
      if (e.percent >= EFFICIENCY_QUIPS[k][0]) {
        text += " " + EFFICIENCY_QUIPS[k][1]
        break
      }
    }
  }
  return text
}

// ---------------------------------------------------------------- the dialog

// Windows 93.11's own dialog when there is one (os.alert, as script.js uses); otherwise one drawn here.
function showDialog(title, message, icon, button) {
  try {
    if (window.top !== window.self && top.os && typeof top.os.alert === "function") {
      top.os.alert(message, { icon: icon, label: title, title: title })
      return
    }
  } catch (e) {}
  closeDialog()
  var el = document.createElement("div")
  el.id = "ms-dialog"
  el.innerHTML = '<div class="box" role="alertdialog" aria-labelledby="ms-dialog-title"><div class="title" id="ms-dialog-title"></div><div class="body"></div><div class="buttons"><button type="button"></button></div></div>'
  el.querySelector(".title").textContent = title
  el.querySelector(".body").textContent = message
  var ok = el.querySelector("button")
  ok.textContent = button
  ok.onclick = closeDialog
  el.addEventListener("keydown", function (e) { if (e.key === "Escape" || e.key === "Enter") closeDialog() })
  document.body.appendChild(el)
  ok.focus()
}

function closeDialog() {
  var el = document.getElementById("ms-dialog")
  if (el) el.remove()
}

// ---------------------------------------------------------------- the Konami code

var KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
var konamiIndex = 0
var konamiUsed = false
var konamiAudio = null

// Also called by MineSweeper.js for keys pressed while the window (not the board) has focus
function onKonamiKey(e) {
  var key = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key
  if (key === KONAMI[konamiIndex]) {
    konamiIndex++
    if (konamiIndex === KONAMI.length) {
      konamiIndex = 0
      konamiCode()
    }
  } else {
    konamiIndex = key === KONAMI[0] ? 1 : 0
  }
}
document.addEventListener("keydown", onKonamiKey)

function konamiCode() {
  try {
    konamiAudio = konamiAudio || new Audio(KONAMI_SOUND)
    konamiAudio.currentTime = 0
    var played = konamiAudio.play()
    if (played && played.catch) played.catch(function () {})
  } catch (e) {}
  revealMine()
  try {
    window.achievements && window.achievements.unlock("minesweeper.konami")
  } catch (e) {}
}

// Flags one mine that isn't flagged yet, and makes it glow. Before the first
// click there are no mines yet, so it happens right after it.
function revealMine() {
  var state = MS.state
  if (state.dead || state.win) return null
  if (!state.started) {
    konamiBeforeStart()
    return null
  }
  var cell = MS.flagRandomMine()
  if (cell !== null) konamiUsed = true
  return cell
}

// called by script.js after the first click, if the code came before it
function onKonamiReady() {
  revealMine()
}
