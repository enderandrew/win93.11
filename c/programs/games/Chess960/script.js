import { alert, confirm, prompt } from "../../../../42/ui/layout/dialog.js"
import { Chess, HORDE_POSITION } from "./js/chess.js"
import { Chessboard } from "./js/chessboard.js"
import { bestMove } from "./ai.js"
import { createParody } from "./parody.js"
import { explode } from "./explosion.js"
import {
  createConnection,
  onlineBar,
  invitePanel,
  closeInvitePanel,
  formatCode,
  normalizeCode,
  playerName,
  setPlayerName,
} from "./online.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js).
// Loaded on the side, so the game still runs where there's no Windows 93.11.
const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)
function achieve(method, ...args) {
  achievementsReady.then((a) => a?.[method]?.(...args)).catch(() => {})
}
let noCredit = false // a game loaded from a file, or helped by a cheat

// Piece sets in ./img/chesspieces/<name>/{piece}.png
// NOTE: keep in sync with THEMES in Chess960.js (the menu)
export const THEMES = [
  "alpha", "california", "celtic", "chess24", "dilena", "eyes", "fantasy",
  "freak", "leipzig", "mario", "metro", "pixel", "prmi", "skulls", "spatial",
  "symbol", "uscf", "wikipedia",
]

// Sets drawn as pixel art look best with hard edges when scaled up
const PIXEL_THEMES = new Set(["pixel", "mario"])

const CLASSIC_SP = 518 // RNBQKBNR

// Board colors (CSS in style.css). "w93" is the default teal & purple.
// NOTE: keep in sync with BOARDS in Chess960.js (the menu)
export const BOARDS = [
  "w93", "tournament", "wood", "newspaper", "blueprint",
  "vaporwave", "hotdog", "minesweeper", "gameboy",
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Chess variants (rules live in js/chess.js, strategy in ai.js)
// NOTE: keep in sync with VARIANTS in Chess960.js (the menu)
export const VARIANTS = {
  standard: {
    label: "Standard",
    rules: "Normal chess rules.",
  },
  antichess: {
    label: "Losing Chess",
    pgn: "Antichess",
    rules:
      "Lose all your pieces (or get stalemated) to win. Captures are compulsory, the king is an ordinary piece, there is no check, and pawns may promote to kings.",
  },
  atomic: {
    label: "Atomic",
    pgn: "Atomic",
    rules:
      "Every capture causes an explosion that destroys the capturing piece, the captured piece and all non-pawn pieces on the 8 surrounding squares. Blow up the enemy king to win. Kings can't capture, and touching kings can't give check.",
  },
  threeCheck: {
    label: "Three-Check",
    pgn: "Three-check",
    rules: "Checkmate wins as usual, but so does giving check three times.",
  },
  kingOfTheHill: {
    label: "King of the Hill",
    pgn: "King of the Hill",
    rules:
      "Checkmate wins as usual, but so does getting your king safely onto one of the four centre squares (d4, e4, d5, e5).",
  },
  horde: {
    label: "Horde",
    pgn: "Horde",
    rules:
      "White has 36 pawns and no king; Black has a normal army. White wins by checkmating Black. Black wins by capturing every white piece. White pawns on the first rank may move two squares.",
  },
}

const OUTCOME_LINES = {
  checkmate: ["Checkmate — you win!", "Checkmate — the computer wins."],
  explosion: ["💥 The enemy king exploded — you win!", "💥 Your king exploded — the computer wins."],
  threeChecks: ["Third check — you win!", "Third check — the computer wins."],
  hill: ["👑 Your king took the hill — you win!", "👑 The computer's king took the hill."],
  hordeDestroyed: ["The horde has been wiped out — you win!", "Your horde has been wiped out — the computer wins."],
  noPieces: ["You lost all your pieces — you win!", "The computer lost all its pieces — it wins!"],
  noMoves: ["You have no moves left — you win!", "The computer has no moves left — it wins!"],
}

const DRAW_LINES = {
  stalemate: "Stalemate — it's a draw.",
  fiftyMoves: "Draw by the 50-move rule.",
  insufficientMaterial: "Draw — insufficient material.",
  repetition: "Draw by threefold repetition.",
}
const PIECE_NAMES = { q: "Queen", r: "Rook", b: "Bishop", n: "Knight", k: "King" }

let board
let game
let currentTheme
let gameOverShown = false
let pendingPromotion = false
let thinking = false
let resigned = null // "w" | "b" once someone resigns
let resignedLastGame = false

const state = {
  difficulty: Number(loadSetting("difficulty") ?? 3),
  mode: "960",
  theme: loadSetting("theme") ?? "random", // "random" or a THEMES entry
  playerColor: loadSetting("playerColor") === "b" ? "b" : "w",
  orientation: "white",
  showMoves: loadSetting("showMoves") === "1",
  board: BOARDS.includes(loadSetting("board")) ? loadSetting("board") : "w93",
  variant: loadSetting("variant") in VARIANTS ? loadSetting("variant") : "standard",
}

const newChess = (fen) => new Chess(fen, { variant: state.variant })

// Online game (see the "Online play" section): null when playing the computer
let online = null
let offlineSettings = null // the menu settings to go back to afterwards

const isOver = () => Boolean(resigned) || Boolean(online?.result) || game.isGameOver()

const aiColor = () => (state.playerColor === "w" ? "b" : "w")

// Info the app window shows in its title bar (see Chess960.js)
const gameInfo = {
  sp: CLASSIC_SP,
  theme: undefined,
  mode: state.mode,
  variant: state.variant,
}

function loadSetting(key) {
  try {
    return localStorage.getItem(`chess960.${key}`) ?? undefined
  } catch {
    return undefined
  }
}

function saveSetting(key, value) {
  try {
    localStorage.setItem(`chess960.${key}`, String(value))
  } catch {}
}

/* MARK: Chess960 positions
=========================== */

// Standard Scharnagl numbering: SP 0–959, SP 518 = classic RNBQKBNR.
// https://en.wikipedia.org/wiki/Fischer_random_chess_numbering_scheme

const KNIGHT_TABLE = [
  [0, 1], [0, 2], [0, 3], [0, 4], [1, 2],
  [1, 3], [1, 4], [2, 3], [2, 4], [3, 4],
]

function spToRank(n) {
  const rank = Array.from({ length: 8 })
  const free = () => [...rank.keys()].filter((i) => !rank[i])

  rank[(n % 4) * 2 + 1] = "B" // light-squared bishop: b, d, f, h
  n = Math.floor(n / 4)
  rank[(n % 4) * 2] = "B" // dark-squared bishop: a, c, e, g
  n = Math.floor(n / 4)
  rank[free()[n % 6]] = "Q"
  n = Math.floor(n / 6)

  const f = free()
  const [k1, k2] = KNIGHT_TABLE[n]
  rank[f[k1]] = "N"
  rank[f[k2]] = "N"

  const [r1, k, r2] = free()
  rank[r1] = "R"
  rank[k] = "K"
  rank[r2] = "R"

  return rank.join("")
}

let rankIndex
function rankToSp(rank) {
  rankIndex ??= new Map(Array.from({ length: 960 }, (_, i) => [spToRank(i), i]))
  return rankIndex.get(rank)
}

// SP number of a FEN's starting back rank, if it is a 960 start position
function spFromFen(fen) {
  const rows = fen.split(" ")[0].split("/")
  return rankToSp(rows[7])
}

/* MARK: Computer player
======================== */

// Runs in a Web Worker so the window stays responsive. If workers aren't
// available (or the worker fails to load) it runs here instead.
let worker
let aiRequest = 0

function getWorker() {
  if (worker !== undefined) return worker
  try {
    worker = new Worker(new URL("./ai-worker.js", import.meta.url), {
      type: "module",
    })
    worker.addEventListener("error", (e) => {
      console.warn("Chess AI worker failed, using main thread", e)
      worker = null
    })
  } catch {
    worker = null
  }
  return worker
}

function computeMove(fen, depth, id, options) {
  const w = getWorker()
  if (!w) {
    return new Promise((resolve) =>
      setTimeout(() => resolve(bestMove(newChess(fen), depth, options)), 30),
    )
  }
  return new Promise((resolve) => {
    const onMessage = ({ data }) => {
      if (data.id !== id) return
      cleanup()
      resolve(data.move)
    }
    const onError = () => {
      cleanup()
      resolve(bestMove(newChess(fen), depth, options)) // fallback
    }
    const cleanup = () => {
      w.removeEventListener("message", onMessage)
      w.removeEventListener("error", onError)
    }
    w.addEventListener("message", onMessage)
    w.addEventListener("error", onError)
    w.postMessage({ id, fen, depth, options, variant: state.variant })
  })
}

// Abandon any search in progress (new game, undo, loading a game…)
function cancelAI() {
  aiRequest++
  if (thinking && worker) {
    worker.terminate()
    worker = undefined
  }
  setThinking(false)
}

function setThinking(value) {
  thinking = value
  document.body.classList.toggle("thinking", value)
  updateStatus()
}

async function makeAIMove() {
  if (online) return // the other player moves
  if (isOver()) return displayGameOver()
  if (game.turn() !== aiColor() || thinking) return

  const id = ++aiRequest
  const fen = game.fen()
  setThinking(true)
  const move = await computeMove(fen, state.difficulty, id, {
    noPawns: parody.pawnsOnStrike(),
  })
  if (id !== aiRequest || game.fen() !== fen) return // stale
  setThinking(false)
  if (!move) return

  game.move(move.san)
  board.position(game.fen())
  showExplosion(250) // Atomic: after the move animation
  parody.onMove(lastMove(), "ai")
  afterMove()
  if (!isOver()) parody.onPlayerTurn().then(updateStatus)
}

const lastMove = () => game.history({ verbose: true }).at(-1)

/* MARK: Game flow
================== */

function onDragStart(source, piece) {
  if (
    thinking ||
    pendingPromotion ||
    isOver() ||
    game.turn() !== state.playerColor ||
    piece[0] !== state.playerColor
  ) {
    return false
  }
  if (online) {
    if (online.conn) return false // not connected: the move couldn't be sent
    if (!online.names[aiColor()]) {
      parody.say("Waiting for an opponent. Click the code at the top to copy the invite link.")
      return false
    }
  }
  if (piece[1] === "P" && parody.pawnsOnStrike()) {
    parody.say("✊ Pawns are on strike! Move something else.")
    return false
  }
}

function gameOverMessage() {
  const r = online?.result
  if (r) {
    const them = opponentName()
    if (r.reason === "agreed") return "Draw agreed."
    if (r.reason === "tooLong") return "Draw: this game went on long enough to bore the server."
    if (r.reason === "resigned") return r.by === state.playerColor ? "You resigned." : `${them} resigned — you win!`
    if (r.reason === "left") return r.by === state.playerColor ? "You left the game." : `${them} left the game — you win!`
  }
  if (resigned) {
    return resigned === state.playerColor ? "You resigned." : personalize("The computer resigned.")
  }
  const outcome = game.outcome()
  if (!outcome) return ""
  if (outcome.winner === null) return DRAW_LINES[outcome.reason] ?? "It's a draw."
  const [youWin, youLose] = OUTCOME_LINES[outcome.reason] ?? ["You win!", "The computer wins."]
  return personalize(outcome.winner === state.playerColor ? youWin : youLose)
}

function resultTag() {
  if (online?.result) {
    const { winner } = online.result
    return winner === null ? "1/2-1/2" : winner === "w" ? "1-0" : "0-1"
  }
  if (resigned) return resigned === "w" ? "0-1" : "1-0"
  const outcome = game.outcome()
  if (!outcome) return "*"
  if (outcome.winner === null) return "1/2-1/2"
  return outcome.winner === "w" ? "1-0" : "0-1"
}

// The final position stays on the board so you can look at it, undo,
// or save the game. Start again with Game → New Game.
async function displayGameOver() {
  updateStatus()
  if (gameOverShown) return
  gameOverShown = true
  achieveGameOver()
  await alert(gameOverMessage())
}

// Which achievements the end of a game earns
function achieveGameOver() {
  const outcome = game.outcome()
  if (!outcome || resigned) return
  if (outcome.winner === null) return noCredit || achieve("unlock", "chess960.draw")
  if (outcome.winner !== state.playerColor) return
  if (noCredit) return achieve("unlock", "chess960.cheatwin")
  achieve("unlock", "chess960.win")
  achieve("collect", "chess960.variants", state.variant)
  if (state.variant !== "standard") achieve("unlock", `chess960.${state.variant}`)
  if (state.difficulty === 0) achieve("unlock", "chess960.generous")
  if (state.difficulty >= 3) achieve("unlock", "chess960.level3")
  if (state.difficulty >= 5) achieve("unlock", "chess960.level5")
  if (state.playerColor === "b") achieve("unlock", "chess960.black")
  if (state.variant === "standard" && gameInfo.sp === CLASSIC_SP) achieve("unlock", "chess960.classic")
  if (state.variant === "standard" && gameInfo.sp !== CLASSIC_SP && Number.isInteger(gameInfo.sp)) achieve("collect", "chess960.positions", gameInfo.sp)
  const myMoves = game.history({ verbose: true }).filter((m) => m.color === state.playerColor).length
  if (state.difficulty >= 2 && myMoves <= 20) achieve("unlock", "chess960.quick")
}

// After any move (yours or the computer's)
function afterMove() {
  updateHighlights()
  renderMoveHistory()
  updateStatus()
  if (isOver()) displayGameOver()
}

function showExplosion(delay = 0) {
  if (state.variant !== "atomic") return
  const boom = game.lastExplosion()
  if (boom) setTimeout(() => explode(boom.center, boom.squares), delay)
}

function playerMoved() {
  const mine = lastMove()
  if (mine?.promotion) achieve("unlock", "chess960.promote")
  if (/[kq]/.test(mine?.flags ?? "")) achieve("unlock", "chess960.castle")
  showExplosion()
  const move = lastMove()
  parody.onMove(move, "player")
  if (online) {
    // the server checks it and passes it on; it answers with the same move
    net.send({ t: "move", ply: game.history().length - 1, san: move.san })
    afterMove()
    return
  }
  afterMove()
  if (!isOver()) setTimeout(makeAIMove, 250)
}

const onDrop = function (source, target) {
  removeGreySquares()
  if (source === target) return "snapback"

  const candidates = game.moves({ square: source, verbose: true })
  if (candidates.some((m) => m.to === target && m.promotion)) {
    pendingPromotion = true
    choosePromotion(state.playerColor).then((promotion) => {
      pendingPromotion = false
      if (promotion) {
        game.move({ from: source, to: target, promotion })
        board.position(game.fen(), false)
        playerMoved()
      } else {
        board.position(game.fen(), false) // cancelled: put the pawn back
      }
    })
    return
  }

  try {
    // chess.js also accepts the king dropped onto its own rook (castling)
    game.move({ from: source, to: target })
  } catch {
    explainIllegal(source, target)
    return "snapback"
  }

  playerMoved()
}

// Variant rules that make a normal-looking move illegal
function explainIllegal(source, target) {
  const piece = game.get(source)
  const victim = game.get(target)
  if (state.variant === "antichess") {
    if (game.moves({ verbose: true }).some((m) => m.captured)) {
      parody.say("Captures are compulsory in Losing Chess!")
    }
  } else if (state.variant === "atomic" && piece?.type === "k" && victim) {
    parody.say("Kings can't capture in Atomic. They'd explode.")
  }
}

const onSnapEnd = function () {
  if (!pendingPromotion) board.position(game.fen())
}

const onMouseoverSquare = function (square) {
  if (thinking || pendingPromotion) return
  const moves = game.moves({ square, verbose: true })
  if (moves.length === 0) return

  greySquare(square)
  for (const move of moves) greySquare(move.to)
}

const onMouseoutSquare = function () {
  removeGreySquares()
}

function removeGreySquares() {
  for (const item of document.querySelectorAll(".cb-square")) {
    item.classList.remove("greyed")
  }
}

function greySquare(square) {
  for (const item of document.querySelectorAll(".square-" + square)) {
    item.classList.add("greyed")
  }
}

/* MARK: Highlights
=================== */

function updateHighlights() {
  for (const el of document.querySelectorAll(".last-move, .in-check, .hill")) {
    el.classList.remove("last-move", "in-check", "hill")
  }

  if (state.variant === "kingOfTheHill") {
    for (const sq of ["d4", "e4", "d5", "e5"]) {
      document.querySelector(".square-" + sq)?.classList.add("hill")
    }
  }
  updateHud()

  const history = game.history({ verbose: true })
  const last = history.at(-1)
  if (last) {
    for (const sq of [last.from, last.to]) {
      document.querySelector(".square-" + sq)?.classList.add("last-move")
    }
  }

  if (game.inCheck()) {
    const king = game
      .board()
      .flat()
      .find((p) => p?.type === "k" && p.color === game.turn())
    if (king) document.querySelector(".square-" + king.square)?.classList.add("in-check")
  }
}

/* MARK: Move list & status
=========================== */

function renderMoveHistory() {
  const list = document.querySelector("#moves")
  if (!list) return
  const moves = game.history()
  const startFields = game.header().FEN?.split(" ") ?? []
  const startsWithBlack = startFields[1] === "b"
  const items = []
  let i = 0
  let number = Number(startFields[5]) || 1
  if (startsWithBlack && moves.length) {
    items.push([number++, "…", moves[i++]])
  }
  for (; i < moves.length; i += 2) {
    items.push([number++, moves[i], moves[i + 1] ?? ""])
  }

  list.replaceChildren(
    ...items.map(([n, w, b], idx) => {
      const li = document.createElement("li")
      const num = Object.assign(document.createElement("span"), {
        className: "num",
        textContent: `${n}.`,
      })
      const white = Object.assign(document.createElement("span"), { textContent: w })
      const black = Object.assign(document.createElement("span"), { textContent: b })
      // mark the most recent move
      if (idx === items.length - 1) (b ? black : white).className = "current"
      li.append(num, white, black)
      return li
    }),
  )
  list.scrollTop = list.scrollHeight
}

// Three-check counters over the board
function updateHud() {
  const hud = document.querySelector("#hud")
  if (!hud) return
  if (state.variant !== "threeCheck" || !game) {
    hud.hidden = true
    return
  }
  const checks = game.checks()
  const me = state.playerColor
  const ai = aiColor()
  const pips = (n) => "✚".repeat(Math.min(n, 3)) + "·".repeat(Math.max(0, 3 - n))
  hud.textContent = `You ${pips(checks[me])}  CPU ${pips(checks[ai])}`
  hud.title = "Checks given (three wins)"
  hud.hidden = false
}

function updateStatus() {
  updateOnlineBar()
  const el = document.querySelector("#status")
  if (!el || !game) return
  if (online) {
    el.textContent = isOver()
      ? gameOverMessage()
      : !online.names[aiColor()]
        ? "Waiting for an opponent…"
        : game.turn() === state.playerColor
          ? game.inCheck()
            ? "Check! Your move."
            : "Your move."
          : `${opponentName()}'s move.`
    return
  }
  el.textContent = isOver()
    ? gameOverMessage()
    : thinking
      ? "Thinking…"
      : game.turn() === state.playerColor
        ? game.inCheck()
          ? "Check! Your move."
          : parody.pawnsOnStrike()
            ? "Your move. (Pawns on strike)"
            : "Your move."
        : "Computer's move."
}

function setMoveList(show) {
  state.showMoves = Boolean(show)
  saveSetting("showMoves", state.showMoves ? "1" : "0")
  document.querySelector("#side").hidden = !state.showMoves
}

/* MARK: Promotion picker
========================= */

function pieceUrl(code) {
  return new URL(`./img/chesspieces/${currentTheme}/${code}.png`, import.meta.url).href
}

function choosePromotion(color) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div")
    overlay.className = "promo"
    const box = document.createElement("div")
    box.className = "promo__box"
    box.setAttribute("role", "dialog")
    box.setAttribute("aria-label", "Promote pawn to")

    const done = (value) => {
      overlay.remove()
      document.removeEventListener("keydown", onKey)
      resolve(value)
    }
    const onKey = (e) => {
      if (e.key === "Escape") done(null)
      const shortcut = { q: "q", r: "r", b: "b", n: "n", k: state.variant === "antichess" ? "k" : undefined }[e.key.toLowerCase()]
      if (shortcut) done(shortcut)
    }

    const types = state.variant === "antichess" ? ["q", "r", "b", "n", "k"] : ["q", "r", "b", "n"]
    for (const type of types) {
      const btn = document.createElement("button")
      btn.className = "promo__piece"
      btn.title = `${PIECE_NAMES[type]} (${type.toUpperCase()})`
      const img = new Image()
      img.src = pieceUrl(color + type.toUpperCase())
      img.alt = PIECE_NAMES[type]
      btn.append(img)
      btn.onclick = (e) => {
        e.stopPropagation()
        done(type)
      }
      box.append(btn)
    }

    overlay.onclick = () => done(null)
    overlay.append(box)
    document.body.append(overlay)
    document.addEventListener("keydown", onKey)
    box.querySelector("button").focus()
  })
}

/* MARK: Board & piece themes
============================= */

function randomTheme() {
  const pool = THEMES.filter((t) => t !== currentTheme) // no repeats
  return pool[Math.floor(Math.random() * pool.length)]
}

function resolveTheme() {
  return THEMES.includes(state.theme) ? state.theme : randomTheme()
}

function createBoard(fen) {
  board?.destroy()

  const boardEl = document.querySelector("#board")
  boardEl.dataset.theme = currentTheme
  boardEl.classList.toggle("pixel-pieces", PIXEL_THEMES.has(currentTheme))

  board = new Chessboard("#board", {
    draggable: true,
    position: fen,
    orientation: state.orientation,
    pieceTheme: decodeURI(
      new URL(`./img/chesspieces/${currentTheme}/{piece}.png`, import.meta.url)
        .href,
    ),
    showNotation: false,
    moveSpeed: 200,
    snapbackSpeed: 200,
    onDragStart,
    onDrop,
    onMouseoutSquare,
    onMouseoverSquare,
    onSnapEnd,
    showErrors(code, msg, obj) {
      console.log(code, msg, obj)
    },
  })

  updateHighlights()
}

// name: a THEMES entry, or "random" for a new random set now and each game
function setTheme(name) {
  state.theme = name
  saveSetting("theme", name)
  if (state.pawnMode) return startPawnLife() // new pieces, new life
  currentTheme = resolveTheme()
  createBoard(game.fen())
  notify()
}

function flipBoard() {
  state.orientation = state.orientation === "white" ? "black" : "white"
  board.orientation(state.orientation)
  updateHighlights() // squares were rebuilt
}

function notify() {
  gameInfo.theme = currentTheme
  gameInfo.mode = state.mode
  gameInfo.variant = state.variant
  gameInfo.online = online ? { code: online.code, opponent: online.names[aiColor()] ?? null } : null
  window.onGameInfo?.({ ...gameInfo })
}

/* MARK: New game / undo
======================== */

function setHeaders() {
  const level =
    state.difficulty === 0 ? "Computer (level 0, generous)" : `Computer (level ${state.difficulty})`
  const variant = VARIANTS[state.variant]
  const d = new Date()
  const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`
  if (online) {
    game.header(
      "Event",
      `Online ${state.variant !== "standard" ? VARIANTS[state.variant].label : gameInfo.sp === CLASSIC_SP ? "game" : `Chess960 game (position ${gameInfo.sp})`}`,
      "Site", "Windows 93.11 (online)",
      "Date", date,
      "White", online.names.w ?? "?",
      "Black", online.names.b ?? "?",
    )
    return
  }
  game.header(
    "Event",
    state.variant !== "standard"
      ? `${variant.label} game`
      : gameInfo.sp === CLASSIC_SP
        ? "Casual game"
        : `Chess960 position ${gameInfo.sp}`,
    "Site", "Windows 93.11",
    "Date", date,
    "White", state.playerColor === "w" ? "Player" : level,
    "Black", state.playerColor === "b" ? "Player" : level,
  )
}

// sp: optional Chess960 start position number (0–959)
function newGame(sp) {
  if (online) {
    // New Game or Mode from the menu: that means leaving the online game
    const wantedMode = state.mode
    leaveOnline().then((left) => {
      if (!left) return restoreOnlineSettings()
      if (state.mode !== wantedMode) {
        state.mode = wantedMode
        newGame(sp)
      }
    })
    return
  }
  if (state.pawnMode) return startPawnLife()
  cancelAI()
  gameOverShown = false
  pendingPromotion = false
  resignedLastGame = Boolean(resigned)
  resigned = null
  noCredit = false
  parody.onNewGame()
  document.querySelector(".promo")?.remove()

  if (state.mode === "classic") {
    sp = CLASSIC_SP
  } else if (!Number.isInteger(sp) || sp < 0 || sp > 959) {
    sp = Math.floor(Math.random() * 960)
  }

  const start = spToRank(sp)
  let fen = `${start.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${start} w KQkq - 0 1`
  if (state.variant === "horde") {
    fen = HORDE_POSITION // fixed setup
    sp = null
  } else if (state.variant === "antichess") {
    fen = fen.replace(" KQkq ", " - ") // no castling
  }

  game = newChess(fen)
  gameInfo.sp = sp
  setHeaders()

  state.orientation = state.playerColor === "w" ? "white" : "black"
  currentTheme = resolveTheme()
  createBoard(fen)
  if (resignedLastGame) {
    // the old board slid away; slide a fresh one in
    document.querySelector(".cb-board")?.classList.add("slide-in")
  }
  renderMoveHistory()
  updateStatus()
  notify()
  if (state.variant !== "standard") {
    parody.say(`${VARIANTS[state.variant].label}: ${VARIANTS[state.variant].rules}`, 6500)
  }

  if (state.playerColor === "b") setTimeout(makeAIMove, 400)
}

function setVariant(name) {
  if (!(name in VARIANTS)) return
  if (online) {
    parody.say("The variant is fixed for this online game. Leave it (Online menu) to change it.")
    return notify()
  }
  state.variant = name
  saveSetting("variant", name)
  newGame()
}

function showVariantRules() {
  const v = VARIANTS[state.variant]
  return alert(`${v.label}\n\n${v.rules}`)
}

// Takes back your last move (and the computer's reply)
function undoMove() {
  if (online) {
    parody.say("No take-backs online. Your opponent saw that.")
    return
  }
  if (pendingPromotion || resigned) return
  const wasThinking = thinking
  cancelAI()

  const played = game.history().length
  if (!played) return

  // computer already replied → take back 2; otherwise just yours
  const count = !wasThinking && game.turn() === state.playerColor ? 2 : 1
  if (count > played) return // only the computer's opening move so far

  for (let i = 0; i < count; i++) game.undo()
  gameOverShown = false
  parody.onUndo()
  board.position(game.fen(), false)
  afterMove()
}

function setPlayerColor(color) {
  if (online) {
    parody.say("Online, the server picks the colours. Probably with a coin. Probably.")
    return notify()
  }
  if (color === "p") {
    state.pawnMode = true
    return startPawnLife()
  }
  state.pawnMode = false
  state.playerColor = color === "b" ? "b" : "w"
  saveSetting("playerColor", state.playerColor)
  newGame(state.mode === "classic" ? undefined : (gameInfo.sp ?? undefined))
}

function setDifficulty(level) {
  state.difficulty = level
  saveSetting("difficulty", level)
}

async function choosePosition() {
  if (online) {
    parody.say("Pick a position before hosting: Online → Host uses the position on your board.")
    return
  }
  const res = await prompt("Start position number (0–959).\n518 is classic chess.", {
    value: String(gameInfo.sp ?? CLASSIC_SP),
  })
  // 42's prompt may resolve to the string or to an object holding it
  const value = typeof res === "object" && res !== null ? res.value : res
  if (value === undefined || value === null || value === false || value === "") return

  const sp = Number.parseInt(value, 10)
  if (!(sp >= 0 && sp <= 959)) {
    await alert("Please enter a number from 0 to 959.")
    return
  }
  if (state.mode === "classic" && sp !== CLASSIC_SP) state.mode = "960"
  newGame(sp)
}

/* MARK: Rule changes mid-game
=============================== */

// Continue from a position that wasn't reached by legal moves (Chess 961,
// Konami cheat). Earlier moves can't be undone past this point.
function rebaseGame(fen) {
  const headers = { ...game.header() }
  delete headers.SetUp
  delete headers.FEN
  cancelAI()
  game = newChess(fen)
  for (const [k, v] of Object.entries(headers)) game.header(k, v)
  board.position(fen, false)
  afterMove()
}

/* MARK: Resign with dignity
============================ */

const RESIGN_LINES = [
  "You resigned with dignity.\n\nThe computer accepts your surrender graciously and promises not to tell anyone.\n\n(It has already told everyone.)",
  "You resigned with dignity.\n\nYour king has been placed in a nice retirement home with a view of the sea.",
  "You resigned with dignity.\n\nThe computer would like to remind you that it was never in doubt.",
]

async function resign() {
  if (isOver() || pendingPromotion) return
  if (online && !online.names[aiColor()]) return leaveOnline() // nobody to resign to
  cancelAI()
  if (online) net.send({ t: "resign" })
  resigned = state.playerColor
  gameOverShown = true
  achieve("unlock", "chess960.resign")
  updateStatus()

  // the king tips over…
  const king = game
    .board()
    .flat()
    .find((p) => p?.type === "k" && p.color === state.playerColor)
  document.querySelector(`.square-${king?.square} img`)?.classList.add("tipped")
  await sleep(900)

  // …and the board slides off the screen
  document.querySelector(".cb-board")?.classList.add("slide-away")
  await sleep(1000)

  await alert(RESIGN_LINES[Math.floor(Math.random() * RESIGN_LINES.length)])
  renderMoveHistory()
  updateStatus()
}

/* MARK: Board colors
===================== */

function setBoardTheme(name) {
  state.board = BOARDS.includes(name) ? name : "w93"
  saveSetting("board", state.board)
  document.querySelector("#app").dataset.board = state.board
}

/* MARK: PGN
============ */

function getPGN() {
  const h = game.header()
  // Seven Tag Roster first, as the PGN standard asks
  const ordered = {
    Event: h.Event ?? "Casual game",
    Site: h.Site ?? "Windows 93.11",
    Date: h.Date ?? "????.??.??",
    Round: h.Round ?? "-",
    White: h.White ?? "?",
    Black: h.Black ?? "?",
    Result: resultTag(),
  }
  if (state.variant !== "standard") {
    ordered.Variant = VARIANTS[state.variant].pgn
  } else if ((gameInfo.sp !== CLASSIC_SP && gameInfo.sp !== null) || h.Variant) {
    ordered.Variant = "Chess960"
  }
  for (const [k, v] of Object.entries(h)) if (!(k in ordered)) ordered[k] = v
  game._header = ordered
  return game.pgn({ maxWidth: 80 }) + "\n"
}

function suggestedFileName() {
  const d = new Date()
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  const pos =
    state.variant === "horde"
      ? ""
      : gameInfo.sp === CLASSIC_SP
        ? "-classic"
        : gameInfo.sp === null
          ? "-custom"
          : `-960-${gameInfo.sp}`
  const kind = state.variant === "standard" ? "chess" : state.variant.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())
  return `${kind}${pos}-${stamp}.pgn`
}

// PGN [Variant "…"] tag → our variant key
function variantFromPgn(text) {
  const tag = String(text).match(/\[Variant\s+"([^"]*)"\]/i)?.[1].toLowerCase() ?? ""
  if (/anti|losing|suicide|giveaway/.test(tag)) return "antichess"
  if (/atomic/.test(tag)) return "atomic"
  if (/three|3/.test(tag)) return "threeCheck"
  if (/hill|koth/.test(tag)) return "kingOfTheHill"
  if (/horde/.test(tag)) return "horde"
  return "standard"
}

async function loadPGN(text) {
  if (online && !(await leaveOnline())) return false
  const variant = variantFromPgn(text)
  const loaded = new Chess(undefined, { variant })
  try {
    loaded.loadPgn(String(text))
  } catch (err) {
    await alert(`Couldn't read this game:\n\n${err.message}`)
    return false
  }

  cancelAI()
  if (state.pawnMode) {
    state.pawnMode = false
    for (const t of pawnTimers) clearTimeout(t)
    parody.hideClippy()
  }
  game = loaded
  gameOverShown = false
  noCredit = true // finishing someone else's game doesn't count
  state.variant = variant
  saveSetting("variant", variant)

  const startFen = game.header().FEN
  // null = a custom start (not one of the 960 standard positions)
  const sp = startFen ? (spFromFen(startFen) ?? null) : CLASSIC_SP
  gameInfo.sp = sp
  state.mode = sp === CLASSIC_SP ? "classic" : "960"

  createBoard(game.fen())
  afterMove()
  notify()

  if (!game.isGameOver() && game.turn() === aiColor()) setTimeout(makeAIMove, 400)
  return true
}

/* MARK: Play As: Pawn
======================= */

// You are a pawn. The game moves you. You have no say in the matter.
const PAWN_LIFE = [
  ["e4", "Good news: you've been played to <b>e4</b>. The centre! Very prestigious."],
  ["e5", "You didn't choose that. Nobody asked you.<br>That's what being a pawn is like."],
  ["e6", "Fun fact: \"pawn\" comes from the Latin for <i>foot soldier</i>.<br>You are a foot."],
  ["e7", "Almost there! Not that you had any say in it."],
]
let pawnTimers = []

function startPawnLife() {
  cancelAI()
  for (const t of pawnTimers) clearTimeout(t)
  pawnTimers = []
  parody.onNewGame()
  document.querySelector(".promo")?.remove()

  game = new Chess() // placeholder so the rest of the app has a game object
  board?.destroy()
  currentTheme = resolveTheme()
  const boardEl = document.querySelector("#board")
  boardEl.classList.toggle("pixel-pieces", PIXEL_THEMES.has(currentTheme))
  board = new Chessboard("#board", {
    draggable: false, // you are not in control
    position: { e2: "wP" },
    pieceTheme: decodeURI(new URL(`./img/chesspieces/${currentTheme}/{piece}.png`, import.meta.url).href),
    showNotation: false,
    moveSpeed: 600,
  })
  document.querySelector("#hud").hidden = true
  document.querySelector("#status").textContent = "You are a pawn. You have no moves."
  document.querySelector("#moves").replaceChildren()
  window.onGameInfo?.({ ...gameInfo, pawn: true, theme: currentTheme })

  const later = (ms, fn) => pawnTimers.push(setTimeout(fn, ms))
  later(400, () =>
    parody.clippySays("It looks like you're a pawn.<br>Would you like help making decisions?", [
      { label: "Yes please" },
      { label: "I can make my own decisions" },
    ]),
  )

  let t = 2800
  for (const [square, line] of PAWN_LIFE) {
    later(t, () => {
      board.position({ [square]: "wP" })
      parody.clippySays(line)
    })
    t += 3200
  }
  later(t, () => {
    board.position({ e8: "wQ" })
    achieve("unlock", "chess960.pawn")
    parody.clippySays("Congratulations! You've been promoted to <b>Queen</b>.<br>You still can't move.")
  })
  later(t + 3600, () =>
    parody.clippySays("It looks like you've reached the end of your career.<br>Would you like to be a pawn again?", [
      { label: "Be a pawn again", action: startPawnLife },
      { label: "Play as White", action: () => setPlayerColor("w") },
    ]),
  )
}

/* MARK: Bobby Fischer explains Chess960
========================================= */

const FISCHER_MP3 = new URL("./mp3/Bobby Fischer explaining random chess.mp3", import.meta.url).href

let fischerAudio
function playFischer() {
  document.querySelector(".tape")?.remove()
  fischerAudio?.pause()
  fischerAudio = new Audio(FISCHER_MP3)

  const fmt = (t) =>
    Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : "-:--"

  const box = document.createElement("div")
  box.className = "tape"
  box.setAttribute("role", "dialog")
  box.setAttribute("aria-label", "Bobby Fischer explains Chess960")
  box.innerHTML = `
    <div class="tape__bar">📼 Bobby Fischer explains Chess960 <button class="tape__close" aria-label="Close">×</button></div>
    <div class="tape__body">
      <p>Fischer Random chess, explained by its inventor: why the back rank is shuffled, and why that's good for chess.</p>
      <div class="tape__controls">
        <button class="tape__play">▶ Play</button>
        <input class="tape__seek" type="range" min="0" max="1000" value="0" aria-label="Position">
        <span class="tape__time">0:00 / -:--</span>
      </div>
    </div>`
  document.querySelector("#app").append(box)

  const play = box.querySelector(".tape__play")
  const seek = box.querySelector(".tape__seek")
  const time = box.querySelector(".tape__time")
  const a = fischerAudio

  const close = () => {
    a.pause()
    box.remove()
  }
  play.onclick = () => (a.paused ? a.play() : a.pause())
  a.onplay = () => (play.textContent = "❚❚ Pause")
  a.onpause = () => (play.textContent = "▶ Play")
  a.onended = () => {
    play.textContent = "↺ Replay"
    achieve("unlock", "chess960.fischer")
  }
  a.ontimeupdate = a.onloadedmetadata = () => {
    time.textContent = `${fmt(a.currentTime)} / ${fmt(a.duration)}`
    if (a.duration) seek.value = String((a.currentTime / a.duration) * 1000)
  }
  a.onerror = () => {
    time.textContent = "Tape not found"
    play.disabled = true
  }
  seek.oninput = () => {
    if (a.duration) a.currentTime = (seek.value / 1000) * a.duration
  }
  box.querySelector(".tape__close").onclick = close
  box.addEventListener("keydown", (e) => e.key === "Escape" && close())

  a.play().catch(() => {}) // autoplay may be blocked; the button still works
  play.focus()
}

/* MARK: Konami code
==================== */

const KONAMI = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a",
]
let konamiIndex = 0

document.addEventListener("keydown", (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
  konamiIndex = key === KONAMI[konamiIndex] ? konamiIndex + 1 : key === KONAMI[0] ? 1 : 0
  if (konamiIndex < KONAMI.length) return
  konamiIndex = 0

  try {
    new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg").play().catch(() => {})
  } catch {}

  if (state.pawnMode) {
    parody.clippySays("It looks like you entered a cheat code.<br>Pawns don't get cheat codes.")
    return
  }
  if (online) {
    parody.say("Cheat codes are disabled online. FIDE is watching. So is your opponent.")
    return
  }

  const me = state.playerColor
  if (isOver() || game.turn() !== me || thinking) return

  const g = newChess(game.fen())
  let promoted = 0
  for (const row of g.board()) {
    for (const cell of row) {
      if (cell?.type === "p" && cell.color === me) {
        g.remove(cell.square)
        g.put({ type: "q", color: me }, cell.square)
        promoted++
      }
    }
  }
  if (!promoted) return

  noCredit = true
  achieve("unlock", "chess960.konami")
  rebaseGame(g.fen())
  alert(
    `Cheat activated!\n\n${promoted} pawn${promoted === 1 ? " has" : "s have"} been promoted for years of loyal service.\n\nThe computer has filed a complaint with FIDE.`,
  )
})

/* MARK: Online play
===================== */

// Two people, one board, a server in the middle (online.js and
// server/chess93-server.mjs). The opponent takes the computer's place: their
// moves arrive from the server instead of from the AI. Invite links
// (enderandrew.com/?chess=CODE) open Chess960 and call joinOnline(CODE).

const COLOR_NAMES = { w: "White", b: "Black" }

const opponentName = () => (online ? (online.names[aiColor()] ?? "Your opponent") : null)

// "The computer wins." → "Bob wins." when playing a person
function personalize(text) {
  const name = opponentName()
  return name ? text.replace(/\b[Tt]he computer\b/g, name) : text
}

let bar // the strip along the top (online.js), made on first use

function updateOnlineBar() {
  if (!online || !bar) return
  const them = opponentName()
  let text
  let presence
  if (online.conn) {
    text = online.conn
    presence = "offline"
  } else if (!online.names[aiColor()]) {
    text = "Waiting for an opponent… click the code to copy the invite link"
    presence = "none"
  } else {
    const turn = isOver()
      ? gameOverMessage()
      : game.turn() === state.playerColor
        ? "Your move"
        : `${them}'s move`
    text = `You (${COLOR_NAMES[state.playerColor]}) vs ${them} · ${turn}`
    if (online.opponent === "away") text += ` · ${them} disconnected`
    if (online.opponent === "left") text += ` · ${them} left`
    presence = online.opponent === "online" ? "online" : "away"
  }
  bar.update(text, presence)
}

// The server sent the whole game: on joining, when the opponent arrives, on
// a rematch, after reconnecting, or to fix things after a rejected move.
function enterOnline(snap, { rematch = false } = {}) {
  const first = !online
  if (first) {
    if (state.pawnMode) {
      state.pawnMode = false
      for (const t of pawnTimers) clearTimeout(t)
    }
    offlineSettings ??= { variant: state.variant, mode: state.mode, playerColor: state.playerColor }
    parody.onNewGame()
  }
  cancelAI()
  const hadOpponent = Boolean(online?.names[aiColor()])
  const colorChanged = online && online.color !== snap.color

  online = {
    code: snap.code,
    color: snap.color,
    variant: snap.variant,
    mode: snap.mode,
    names: snap.names,
    opponent: snap.opponent,
    result: snap.result,
    host: snap.host ?? online?.host ?? false,
    conn: "",
  }
  state.variant = snap.variant
  state.mode = snap.mode
  state.playerColor = snap.color
  state.orientation = snap.color === "w" ? "white" : "black"

  resigned = null
  pendingPromotion = false
  gameOverShown = Boolean(snap.result) // an old result doesn't pop up again
  document.querySelector(".promo")?.remove()

  const g = newChess(snap.fen)
  for (const san of snap.moves) g.move(san)
  game = g
  gameInfo.sp = snap.sp
  setHeaders()

  if (first || rematch || colorChanged || !board) {
    if (rematch) parody.onNewGame()
    currentTheme = first || rematch ? resolveTheme() : currentTheme
    createBoard(game.fen())
  } else {
    board.position(game.fen(), false)
  }

  bar ??= onlineBar()
  bar.show(snap.code)
  updateHighlights()
  renderMoveHistory()
  updateStatus()
  notify()

  const them = opponentName()
  if (!snap.names[aiColor()]) {
    if (online.host) showInvite()
  } else {
    closeInvitePanel()
    if (first && !online.host) {
      parody.say(`You're playing ${them}. You are ${COLOR_NAMES[snap.color]}.`, 5000)
    } else if (!hadOpponent) {
      parody.say(`${them} joined! You are ${COLOR_NAMES[snap.color]}.`, 5000)
    } else if (rematch) {
      parody.say(`Rematch! You are ${COLOR_NAMES[snap.color]} this time.`, 5000)
    }
  }
  if (snap.drawOffer === aiColor() && !snap.result) answerDraw()
}

function showInvite() {
  if (!online) return
  const v = VARIANTS[online.variant]
  const position =
    online.variant === "horde"
      ? ""
      : online.mode === "classic"
        ? " · Classic"
        : ` · Chess960 #${gameInfo.sp}`
  invitePanel(online.code, {
    describe: `${v.label}${position} · You play ${COLOR_NAMES[online.color]}`,
    onCancel: () => leaveOnline({ ask: false }),
  })
}

function onlineMove(msg) {
  if (!online) return
  const played = game.history().length
  if (msg.by === online.color) {
    // our own move coming back: already on the board
    if (msg.ply !== played - 1) net.send({ t: "sync" })
    return
  }
  if (msg.ply !== played) return net.send({ t: "sync" })
  try {
    game.move(msg.san)
  } catch {
    return net.send({ t: "sync" })
  }
  board.position(game.fen())
  showExplosion(250) // Atomic: after the move animation
  parody.onMove(lastMove(), "ai")
  afterMove()
}

function onlineOver(result) {
  if (!online) return
  online.result = result
  if (result.reason === "resigned" && result.by === aiColor()) {
    // their king tips over too
    const king = game
      .board()
      .flat()
      .find((p) => p?.type === "k" && p.color === aiColor())
    document.querySelector(`.square-${king?.square} img`)?.classList.add("tipped")
  }
  updateStatus()
  displayGameOver().then(() => {
    if (online?.result && online.opponent !== "left") {
      parody.say("Online → Rematch for another game.", 5000)
    }
  })
}

async function answerDraw() {
  const ok = await confirm(`${opponentName()} offers a draw.`, {
    label: "Draw Offer",
    icon: "question",
    agree: "Accept",
    decline: "Play On",
  })
  if (!online || online.result) return
  net.send({ t: "draw", action: ok ? "accept" : "decline" })
}

// Put the menu settings back after "Stay" in the leave question
function restoreOnlineSettings() {
  if (!online) return
  state.variant = online.variant
  state.mode = online.mode
  notify()
}

const net = createConnection({
  status(text) {
    if (!online) return
    online.conn = text
    updateStatus()
  },
  joined: (msg) => enterOnline(msg),
  start: (msg) => enterOnline(msg, { rematch: Boolean(msg.rematch) }),
  sync: (msg) => enterOnline(msg),
  reject(msg) {
    parody.say(msg.reason)
    enterOnline(msg)
  },
  move: onlineMove,
  over: (msg) => onlineOver(msg.result),
  presence(msg) {
    if (!online) return
    online.opponent = msg.opponent
    if (msg.name) online.names[aiColor()] = msg.name
    const them = opponentName()
    if (msg.opponent === "away") parody.say(`${them} disconnected. Waiting for them to come back…`, 5000)
    if (msg.opponent === "online" && online.names[aiColor()]) parody.say(`${them} is back.`)
    if (msg.opponent === "left") parody.say(`${them} left the game.`, 5000)
    updateStatus()
    notify()
  },
  draw(msg) {
    if (msg.action === "offer") answerDraw()
    if (msg.action === "decline") parody.say(`${opponentName()} declined the draw. Play on!`)
  },
  rematch() {
    parody.say(`${opponentName()} wants a rematch. Online → Rematch to accept.`, 6000)
  },
  chat(msg) {
    parody.say(`💬 ${msg.name}: ${msg.text}`, 7000)
  },
  replaced() {
    alert("This online game was opened in another window, so it closed here.", {
      label: "Chess 93 Online",
      icon: "info",
    })
    leaveOnlineHere()
  },
  error(msg) {
    alert(msg.message, { label: "Chess 93 Online", icon: "warning" })
    if (!net.inGame && online) leaveOnlineHere()
  },
  async lost() {
    if (!online) return
    online.conn = "Can't reach the server."
    updateStatus()
    const retry = await confirm(
      "Lost the connection to the Chess 93 server.\n\nThe game is kept on the server for a while, so you can carry on when it's back.",
      { label: "Chess 93 Online", icon: "warning", agree: "Try Again", decline: "Leave Game" },
    )
    if (!online) return
    if (retry) net.reconnect()
    else leaveOnline({ ask: false })
  },
})

/* the Online menu (Chess960.js) */

async function hostOnline() {
  if (online && !(await leaveOnline())) return
  if (state.pawnMode) setPlayerColor("w")
  net.host({
    variant: state.variant,
    mode: state.mode,
    color: state.playerColor,
    // the position on your board (Choose Position… picks one)
    sp: state.mode === "960" && Number.isInteger(gameInfo.sp) ? gameInfo.sp : undefined,
  })
}

async function joinOnline(code) {
  if (code === undefined) {
    const res = await prompt("Invite code from your opponent:", { label: "Join Online Game" })
    code = typeof res === "object" && res !== null ? res.value : res
    if (!code) return
  }
  code = normalizeCode(code)
  if (code.length < 4) {
    await alert("That doesn't look like an invite code. They look like K7Q-X4M.")
    return
  }
  if (online?.code === code) return // already there
  if (online && !(await leaveOnline())) return
  net.join(code)
}

async function leaveOnline({ ask = true } = {}) {
  if (!online) return true
  const inProgress = !online.result && online.names[aiColor()] && game.history().length > 0
  if (ask && inProgress) {
    const ok = await confirm("Leave this online game?\n\nLeaving a game in progress counts as resigning.", {
      label: "Chess 93 Online",
      icon: "question",
      agree: "Leave",
      decline: "Stay",
    })
    if (!ok) return false
  }
  net.leave()
  leaveOnlineHere()
  return true
}

// back to playing the computer, with the settings from before
function leaveOnlineHere() {
  online = null
  closeInvitePanel()
  bar?.hide()
  if (offlineSettings) {
    Object.assign(state, offlineSettings)
    offlineSettings = null
  }
  newGame()
}

function offerDraw() {
  if (!online?.names[aiColor()] || isOver()) return parody.say("There's no online game to draw.")
  net.send({ t: "draw", action: "offer" })
  parody.say(`Draw offered. Waiting for ${opponentName()}…`)
}

function rematch() {
  if (!online) return parody.say("Rematch is for online games. Online → Host to start one.")
  if (!online.result) return parody.say("Finish this game first. Or offer a draw.")
  if (online.opponent === "left") return parody.say(`${opponentName()} has left. Host a new game instead.`)
  net.send({ t: "rematch" })
  parody.say(`Rematch requested. Waiting for ${opponentName()}…`)
}

async function sendChat() {
  if (!online?.names[aiColor()]) return parody.say("Nobody to talk to yet.")
  const res = await prompt(`Say something to ${opponentName()}:`, { label: "Send Message" })
  const text = String((typeof res === "object" && res !== null ? res.value : res) ?? "").trim()
  if (!text) return
  net.send({ t: "chat", text: text.slice(0, 140) })
  parody.say(`💬 You: ${text.slice(0, 140)}`)
}

async function changeName() {
  const res = await prompt("Your name in online games:", { label: "Your Name", value: playerName() })
  const name = typeof res === "object" && res !== null ? res.value : res
  if (name) setPlayerName(name)
}

const onlineInfo = () =>
  online
    ? {
        code: online.code,
        invite: formatCode(online.code),
        waiting: !online.names[aiColor()],
        over: Boolean(online.result),
      }
    : null

/* MARK: Init
============= */

const parody = createParody({
  game: () => game,
  newChess,
  variant: () => state.variant,
  difficulty: () => (online ? 3 : state.difficulty), // nobody is being generous online
  opponentName: () => opponentName(),
  player: () => state.playerColor,
  isOver,
  isThinking: () => thinking,
  alert,
  rebaseGame,
  resign: () => resign(),
  achieve: (id) => achieve("unlock", id),
})

setMoveList(state.showMoves)
setBoardTheme(state.board)
newGame()

Object.assign(window, {
  state,
  playFischer,
  VARIANTS,
  setVariant,
  showVariantRules,
  parody,
  BOARDS,
  resign,
  setBoardTheme,
  deepBlueHint: () => (achieve("unlock", "chess960.deepblue"), parody.deepBlueHint()),
  gameInfo,
  THEMES,
  newGame,
  undoMove,
  flipBoard,
  setTheme,
  setPlayerColor,
  setDifficulty,
  setMoveList,
  choosePosition,
  getPGN,
  loadPGN,
  suggestedFileName,
  hostOnline,
  joinOnline,
  leaveOnline,
  showInvite,
  offerDraw,
  rematch,
  sendChat,
  changeName,
  onlineInfo,
})
