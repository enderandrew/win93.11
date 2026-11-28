// Chess 93 extras: commentary, Clippy, Microsoft Sam, Deep Blue 93,
// the Pawn Union and Chess 961. script.js calls the on*() hooks; the
// menu (Chess960.js) toggles the settings through window.parody.

import { worstMove } from "./ai.js"

const VALUES = { p: 10, n: 30, b: 30, r: 50, q: 90, k: 0 }
const PIECE_WORDS = { K: "King", Q: "Queen", R: "Rook", B: "Bishop", N: "Knight" }

const DEFAULTS = {
  commentary: true,
  clippy: true,
  announcer: false,
  chess961: false,
  pawnUnion: false,
}

const QUIET_PLAYER = [
  "Interesting. Very interesting.",
  "A move. Definitely a move.",
  "Grandmasters hate this one weird trick.",
  "The computer is pretending to be impressed.",
  "Bold strategy. Let's see if it pays off.",
  "I see what you did there. I don't understand it, but I see it.",
  "This position is now available on CD-ROM.",
]
const QUIET_AI = [
  "The computer thought about that for 0.3 seconds. It feels great about it.",
  "The computer is humming the Windows 93.11 startup sound.",
  "That move was brought to you by a 33 MHz processor.",
]
const CAPTURES = ["Delicious.", "The crowd goes mild.", "Rude, but effective.", "Yoink."]
const BLUNDERS = [
  "Bold. Wrong, but bold.",
  "That piece is in a better place now.",
  "A gift! The computer says thank you.",
  "Ah. The famous sacrifice of nothing for nothing.",
]

// Difficulty 0: the computer is trying to give its pieces away
const GENEROUS_HANG = [
  "The computer insists you take its {piece}.",
  "Free {piece}! No purchase necessary.",
  "The computer is feeling generous today. Its {piece} is yours.",
  "Merry Christmas! Love, the computer. (One {piece}, slightly used.)",
  "The computer has placed its {piece} on the curb with a FREE sign.",
]
const GENEROUS_THANKS = [
  "The computer thanks you for accepting its gift.",
  "The computer is touched. It got you something else, too.",
  "A gift, gratefully received. The computer is beaming.",
]
const PIECE_LABEL = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" }

const ATOMIC_BOOMS = [
  "💥 KABOOM!",
  "That's going to leave a mark.",
  "Collateral damage: acceptable.",
  "Nobody saw that coming. Mostly because they were vaporized.",
  "The neighbours are filing a noise complaint.",
]

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("chess960.parody") ?? "{}") }
  } catch {
    return { ...DEFAULTS }
  }
}

/**
 * @param {{
 *   game: () => import("./js/chess.js").Chess,
 *   player: () => "w" | "b",
 *   isOver: () => boolean,
 *   isThinking: () => boolean,
 *   alert: (msg: string, opts?: any) => Promise<any>,
 *   rebaseGame: (fen: string) => void,
 *   resign: () => void,
 * }} api
 */
export function createParody(api) {
  const settings = loadSettings()

  let clippyLevel = 0
  let strike = null // { plies } while the Pawn Union is out
  let pliesSincePromotion = 0
  let shuffleAtMove = 0
  let shuffled = false
  let lastPlayerMove
  let balloonTimer

  // Online, "the computer" is a person: use their name
  function them(text) {
    const name = api.opponentName?.()
    return name ? text.replace(/\b[Tt]he computer\b/g, name) : text
  }

  function set(key, value) {
    settings[key] = Boolean(value)
    try {
      localStorage.setItem("chess960.parody", JSON.stringify(settings))
    } catch {}
    if (key === "announcer" && !value) window.speechSynthesis?.cancel()
    if (key === "clippy" && !value) hideClippy()
    if (key === "pawnUnion" && !value) strike = null
  }

  /* MARK: balloons
  ----------------- */

  function say(text, ms = 3800) {
    let el = document.querySelector(".balloon")
    if (!el) {
      el = document.createElement("div")
      el.className = "balloon"
      el.setAttribute("role", "status")
      document.querySelector("#app").append(el)
    }
    el.textContent = text
    el.classList.add("balloon--show")
    clearTimeout(balloonTimer)
    balloonTimer = setTimeout(() => el.classList.remove("balloon--show"), ms)
  }

  function hideBalloon() {
    document.querySelector(".balloon")?.classList.remove("balloon--show")
  }

  /* MARK: commentary
  ------------------- */

  // the player's best capture available right now (after the computer moved)
  function hungPiece() {
    let best = null
    for (const m of api.game().moves({ verbose: true })) {
      if (m.captured && m.captured !== "p" && (!best || VALUES[m.captured] > VALUES[best])) {
        best = m.captured
      }
    }
    return best
  }

  // variant-specific lines take priority over the generic ones
  function variantComment(move, by) {
    const variant = api.variant()
    const mine = by === "player"
    if (variant === "atomic" && move.captured) return pick(ATOMIC_BOOMS)
    if (variant === "antichess" && move.captured) {
      return mine
        ? "You took one of its pieces. The computer is delighted."
        : "The computer took your piece. That's… good for you, actually."
    }
    if (variant === "threeCheck" && move.san.includes("+")) {
      const n = api.game().checks()[move.color]
      if (n >= 3) return null // game over message covers it
      return mine
        ? `Check #${n}! ${n === 2 ? "One more and it's over." : "Two to go."}`
        : `That's check #${n} for the computer.${n === 2 ? " Careful now." : ""}`
    }
    if (variant === "kingOfTheHill" && move.piece === "k") {
      const file = move.to.charCodeAt(0) - 97
      const rank = Number(move.to[1]) - 1
      const dist = Math.max(
        file < 3 ? 3 - file : file > 4 ? file - 4 : 0,
        rank < 3 ? 3 - rank : rank > 4 ? rank - 4 : 0,
      )
      if (dist === 1) {
        return mine ? "The king is going on a hike. ⛰" : "The computer's king is eyeing the hill."
      }
    }
    if (variant === "horde" && move.captured) {
      const hordeIsMine = api.player() === "w"
      if (move.color === "b") {
        return hordeIsMine ? "One down. Thirty-something to go." : "The horde has lost a member. Nobody noticed."
      }
      return "The horde advances!"
    }
    return null
  }

  function comment(move, by) {
    if (!settings.commentary) return
    const isCastle = /[kq]/.test(move.flags)
    const generous = api.difficulty() === 0
    let line = variantComment(move, by)
    if (line) {
      if (by === "player") lastPlayerMove = move
      say(them(line))
      return
    }

    if (by === "player") {
      if (move.san.includes("#")) line = "Checkmate! The computer requests a recount."
      else if (isCastle) line = "The king retreats to his summer home."
      else if (move.promotion) line = "From pawn to royalty. The American dream."
      else if (move.san.includes("+")) line = "Check! The computer pretends not to be worried."
      else if (move.captured && generous) line = pick(GENEROUS_THANKS)
      else if (move.captured) line = pick(CAPTURES)
      else if (Math.random() < 0.25) line = pick(QUIET_PLAYER)
      lastPlayerMove = move
    } else {
      const lost = move.captured ? VALUES[move.captured] : 0
      const traded =
        lastPlayerMove?.captured && VALUES[lastPlayerMove.captured] >= lost
      const hung = generous ? hungPiece() : null
      if (move.san.includes("#")) {
        line = generous
          ? "Checkmate?! The computer is mortified. That was not supposed to happen."
          : "Checkmate. The computer will be insufferable about this."
      } else if (hung) line = pick(GENEROUS_HANG).replace("{piece}", PIECE_LABEL[hung])
      else if (lost >= 30 && !traded) line = pick(BLUNDERS)
      else if (move.san.includes("+")) line = "The computer would like you to look at your king."
      else if (Math.random() < 0.12) line = pick(QUIET_AI)
    }

    if (line) say(them(line))
  }

  /* MARK: Microsoft Sam
  ---------------------- */

  function speakSquare(sq) {
    return `${sq[0].toUpperCase()} ${sq[1]}`
  }

  function describe(san) {
    if (san.startsWith("O-O-O")) return "Castles queenside"
    if (san.startsWith("O-O")) return "Castles kingside"
    const squares = san.match(/[a-h][1-8]/g) ?? []
    const dest = squares.at(-1)
    const piece = PIECE_WORDS[san[0]] ?? "Pawn"
    const verb = san.includes("x") ? "takes" : "to"
    let text = `${piece} ${verb} ${speakSquare(dest)}`
    const promo = san.match(/=([QRBN])/)
    if (promo) text += `, promotes to ${PIECE_WORDS[promo[1]]}`
    return text
  }

  function announce(move, by) {
    if (!settings.announcer || !window.speechSynthesis) return
    let text = (by === "ai" ? `${api.opponentName?.() ?? "Computer"}. ` : "") + describe(move.san) + "."
    if (move.san.includes("#")) text += " Checkmate."
    else if (move.san.includes("+")) text += " Check."
    if (Math.random() < 0.2) text += " Interesting. Very interesting."

    const u = new SpeechSynthesisUtterance(text)
    const voice = speechSynthesis
      .getVoices()
      .find((v) => /\bSam\b|David|Microsoft/i.test(v.name))
    if (voice) u.voice = voice
    u.rate = 0.8
    u.pitch = 0.5
    speechSynthesis.speak(u)
  }

  /* MARK: Clippy
  --------------- */

  function material(game, color) {
    let score = 0
    for (const p of game.board().flat()) {
      if (p) score += p.color === color ? VALUES[p.type] : -VALUES[p.type]
    }
    return score
  }

  function checkClippy() {
    if (!settings.clippy || api.isOver()) return
    // material doesn't tell who's losing in these
    if (["antichess", "horde"].includes(api.variant())) return
    const thresholds = [-25, -60]
    if (clippyLevel >= thresholds.length) return
    if (material(api.game(), api.player()) > thresholds[clippyLevel]) return
    clippyLevel++
    showClippy()
  }

  function showClippy() {
    hideClippy()
    const el = document.createElement("div")
    el.className = "clippy"
    el.innerHTML = `
      <div class="clippy__balloon">
        <p>It looks like you're losing.<br>Would you like help resigning?</p>
        <button data-act="resign">Help me resign</button>
        <button data-act="no">No, I'm winning (emotionally)</button>
        <button data-act="never">Don't show this tip again</button>
      </div>
      <div class="clippy__clip" aria-hidden="true">📎</div>`
    el.addEventListener("click", (e) => {
      const act = e.target.closest("button")?.dataset.act
      if (!act) return
      hideClippy()
      if (act === "resign") api.achieve?.("chess960.clippy")
      if (act === "resign") api.resign()
      if (act === "never") set("clippy", false)
    })
    document.querySelector("#app").append(el)
  }

  // Clippy with any message and buttons: [{ label, action }]
  function clippySays(html, buttons = []) {
    hideClippy()
    const el = document.createElement("div")
    el.className = "clippy"
    const balloon = document.createElement("div")
    balloon.className = "clippy__balloon"
    const p = document.createElement("p")
    p.innerHTML = html
    balloon.append(p)
    for (const { label, action } of buttons) {
      const b = document.createElement("button")
      b.textContent = label
      b.onclick = () => {
        hideClippy()
        action?.()
      }
      balloon.append(b)
    }
    el.append(balloon)
    el.insertAdjacentHTML("beforeend", '<div class="clippy__clip" aria-hidden="true">📎</div>')
    document.querySelector("#app").append(el)
  }

  function hideClippy() {
    document.querySelector(".clippy")?.remove()
  }

  /* MARK: Pawn Union
  ------------------- */

  async function callStrike() {
    const game = api.game()
    pliesSincePromotion = 0
    const canMoveOther = game.moves({ verbose: true }).some((m) => m.piece !== "p")
    if (!canMoveOther) {
      say("The Pawn Union considered a strike, but you have nothing else to move. Solidarity postponed.")
      return
    }
    strike = { plies: 2 } // your move and the computer's reply
    api.achieve?.("chess960.strike")
    await api.alert(
      "📢 The Pawn Union (Local 64) is on strike!\n\n" +
        "No pawns will move this turn, yours or the computer's.\n\n" +
        "Demands: dental coverage, and a path to promotion that doesn't involve walking the entire board.",
      { label: "Pawn Union Local 64", icon: "warning" },
    )
  }

  function pawnsOnStrike() {
    return Boolean(strike)
  }

  /* MARK: Chess 961
  ------------------ */

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
  }

  // Reshuffle the pieces (not the king) still on each side's back rank.
  function reshuffle() {
    const game = api.game()
    const player = api.player()
    const original = game.fen()

    for (let attempt = 0; attempt < 40; attempt++) {
      const g = api.newChess(original)
      for (const [color, rank] of [["w", 1], ["b", 8]]) {
        const squares = [..."abcdefgh"]
          .map((f) => f + rank)
          .filter((sq) => {
            const p = g.get(sq)
            return p && p.color === color && p.type !== "k" && p.type !== "p"
          })
        const pieces = shuffle(squares.map((sq) => g.get(sq)))
        squares.forEach((sq, i) => {
          g.remove(sq)
          g.put({ type: pieces[i].type, color }, sq)
        })
      }

      // castling is revoked (rooks have moved); no en passant
      const parts = g.fen().split(" ")
      parts[2] = "-"
      parts[3] = "-"
      const fen = parts.join(" ")
      if (fen.split(" ")[0] === original.split(" ")[0]) continue

      // must stay legal: the computer (not to move) can't be in check,
      // and the player shouldn't be mated by the shuffle itself
      const test = api.newChess(fen)
      if (api.variant() !== "antichess") {
        const aiKing = test.board().flat().find((p) => p?.type === "k" && p.color !== player)
        if (aiKing && test.isAttacked(aiKing.square, player)) continue
      }
      if (test.isGameOver()) continue
      return fen
    }
    return null
  }

  async function chess961() {
    shuffled = true
    const fen = reshuffle()
    if (!fen) return
    api.rebaseGame(fen)
    api.achieve?.("chess960.chess961")
    await api.alert(
      "♻️ CHESS 961 ♻️\n\n" +
        "By order of the Fischer Random Fairness Committee, both back ranks have been reshuffled.\n\n" +
        "Castling rights have been revoked. Please do not appeal.",
      { label: "Fischer Random Fairness Committee", icon: "info" },
    )
  }

  /* MARK: Deep Blue 93
  --------------------- */

  async function deepBlueHint() {
    const game = api.game()
    if (api.isOver() || api.isThinking() || game.turn() !== api.player()) {
      await api.alert("Deep Blue 93 only analyzes on your turn.\n\nIt is a very busy computer.", {
        label: "Deep Blue 93",
        icon: "info",
      })
      return
    }

    const move = worstMove(api.newChess(game.fen()), 2, { noPawns: Boolean(strike) })
    if (!move) return

    for (const [sq, cls] of [[move.from, "hint-from"], [move.to, "hint-to"]]) {
      document.querySelector(".square-" + sq)?.classList.add("hint", cls)
    }
    setTimeout(() => {
      for (const el of document.querySelectorAll(".hint")) {
        el.classList.remove("hint", "hint-from", "hint-to")
      }
    }, 6000)

    const billions = (Math.random() * 90 + 10).toFixed(1)
    await api.alert(
      `DEEP BLUE 93 ANALYSIS\n\n` +
        `Positions evaluated: ${billions} billion\n` +
        `Recommended move: ${move.san}\n` +
        `Confidence: 100%\n\n` +
        `Deep Blue 93 has never lost a game it remembers.`,
      { label: "Deep Blue 93", icon: "info", width: 320 },
    )
  }

  /* MARK: hooks from script.js
  ----------------------------- */

  function onNewGame() {
    clippyLevel = 0
    strike = null
    pliesSincePromotion = 0
    shuffled = false
    shuffleAtMove = 8 + Math.floor(Math.random() * 13) // move 8–20
    lastPlayerMove = undefined
    hideClippy()
    hideBalloon()
  }

  function onUndo() {
    strike = null
    hideClippy()
  }

  // after every move, by "player" or "ai"
  function onMove(move, by) {
    pliesSincePromotion = move.promotion ? 0 : pliesSincePromotion + 1

    // extras must never break the game itself
    for (const fn of [announce, comment]) {
      try {
        fn(move, by)
      } catch (err) {
        console.warn("Chess 93:", err)
      }
    }

    if (strike && --strike.plies <= 0) {
      strike = null
      say("The strike is over. The pawns return to work, grumbling.")
    }

    if (by === "ai") {
      try {
        checkClippy()
      } catch (err) {
        console.warn("Chess 93:", err)
      }
    }
  }

  // when it becomes the player's turn (and the game isn't over)
  async function onPlayerTurn() {
    await sleep(0)
    const game = api.game()
    if (settings.chess961 && !shuffled) {
      const moveNumber = Number(game.fen().split(" ")[5])
      if (moveNumber >= shuffleAtMove) return chess961()
    }
    if (settings.pawnUnion && !strike && pliesSincePromotion >= 40) {
      return callStrike()
    }
  }

  return {
    settings,
    set,
    say,
    clippySays,
    hideClippy,
    deepBlueHint,
    pawnsOnStrike,
    onNewGame,
    onUndo,
    onMove,
    onPlayerTurn,
  }
}
