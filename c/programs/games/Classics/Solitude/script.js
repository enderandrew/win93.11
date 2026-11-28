/* global $ */

/*
  SOLITUDE - a jquery ui solitaire game, by Zombectro, with tricks from mrdoob
  © 2014 WTFPL – Do What the Fuck You Want to Public License.

  Games: Klondike (Draw 1, Draw 3, Draw 4 Wild), FreeCell, Spider (1, 2 or
  4 suits), Pyramid and TriPeaks.

  Each game is a set of rules (deal, what can be dragged, where it can be
  dropped, what a click does). The engine below draws the piles, wires up
  jQuery UI drag and drop, and keeps an undo history.
*/

import { solveKlondike, solvePyramid, solveTriPeaks } from "./solvers.js"

// Windows 93.11's achievements. Loaded on the side, so the game still runs
// where there's no Windows 93.11 around it.
const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)
function achieve(method, ...args) {
  achievementsReady.then((a) => a?.[method]?.(...args)).catch(() => {})
}

let intervalId
let rafId

const canvas = document.querySelector("canvas")
const context = canvas.getContext("2d")

const CW = 72 // card width
const CH = 100 // card height
const GAP = 82 // distance between two piles
const STATUS_H = 22 // status bar at the bottom

const SUITS = ["hearts", "diams", "clubs", "spades"] // rows in cards.png
const SYMBOLS = ["♥", "♦", "♣", "♠"]
const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]
const isRed = (card) => card.s < 2

let cardStyl = ""
for (let i = 0; i < 13; i++) {
  cardStyl += `.c-hearts.cn-${i + 1} {background-position: ${-(i * 72)}px 0;}`
  cardStyl += `.c-diams.cn-${i + 1} {background-position: ${-(i * 72)}px -100px;}`
  cardStyl += `.c-clubs.cn-${i + 1} {background-position: ${-(i * 72)}px -200px;}`
  cardStyl += `.c-spades.cn-${i + 1} {background-position: ${-(i * 72)}px -300px;}`
}

const style = document.createElement("style")
style.textContent = cardStyl
document.head.append(style)

/* MARK: helpers
================ */

// Seeded random numbers, so "Retry this deck" deals the same cards again
function mulberry32(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// http://bost.ocks.org/mike/shuffle/
function shuffle(array, random = Math.random) {
  let l = array.length
  let tmp
  let i

  while (l) {
    i = Math.floor(random() * l--)
    tmp = array[l]
    array[l] = array[i]
    array[i] = tmp
  }

  return array
}

// One card per rank for every suit in the list (a suit can repeat: Spider)
function makeCards(suitList) {
  const out = []
  for (const s of suitList) {
    for (let r = 1; r <= 13; r++) out.push({ id: out.length, s, r, up: false })
  }
  return out
}

const range = (prefix, n) => Array.from({ length: n }, (_, i) => prefix + i)

function pile(x, y, fan, kind, extra) {
  return { x, y, fan, kind, cards: [], ...extra }
}

let state
let V // the current game's rules
let undoStack = []
let drag = null
let busy = false // a dialog is open
let peeking = false // Konami x-ray

const P = (name) => state.piles[name]
const topOf = (name) => P(name).cards.at(-1)
const isTop = (name, i) => i === P(name).cards.length - 1

function moveCards(from, index, to) {
  const moved = P(from).cards.splice(index)
  P(to).cards.push(...moved)
  return moved
}

function flipTops(prefix) {
  for (const [name, p] of Object.entries(state.piles)) {
    const card = p.cards.at(-1)
    if (name.startsWith(prefix) && card && !card.up) card.up = true
  }
}

// Each card in order, alternating colors, one rank lower each time
function isAlternatingRun(cards) {
  return cards.every(
    (c, k) => k === 0 || (c.up && isRed(c) !== isRed(cards[k - 1]) && c.r === cards[k - 1].r - 1),
  )
}

function foundationAccepts(name, card) {
  const t = topOf(name)
  if (card.wild) return false
  return t ? t.s === card.s && t.r === card.r - 1 : card.r === 1
}

function toFoundation(from, count = 4) {
  const card = topOf(from)
  if (!card?.up) return false
  for (const f of range("f", count)) {
    if (foundationAccepts(f, card)) {
      moveCards(from, P(from).cards.length - 1, f)
      return true
    }
  }
  return false
}

const pick = (list) => list[Math.floor(Math.random() * list.length)]

// Count cards in the piles whose names start with `prefix`, in any state
function countIn(st, prefix, test = () => true) {
  let n = 0
  for (const [name, p] of Object.entries(st.piles)) if (name.startsWith(prefix)) n += p.cards.filter(test).length
  return n
}

/* MARK: Klondike
================= */

const UNO_DRAW = [
  "Draw 4! Skip your turn. (It's your turn again. Nobody else is playing.)",
  "Draw 4! Your imaginary opponents are furious.",
  "You forgot to say UNO. Nobody heard you. You are alone.",
  "That's not how UNO works. It's not how Solitaire works either.",
  "Draw 4! Somewhere, a family friendship ends.",
]

function klondikeGame(draw) {
  const wild = draw === 4

  function drawCards(n) {
    const stock = P("stock")
    const waste = P("waste")
    let k = 0
    while (k < n && stock.cards.length > 0) {
      const card = stock.cards.pop()
      card.up = true
      waste.cards.push(card)
      k++
    }
    return k
  }

  const unassignedWild = (card) => card.wild && !card.r

  function playWild(d, to) {
    const t = topOf(to)
    const allowed = [0, 1, 2, 3].filter((s) => !t || isRed({ s }) !== isRed(t))
    chooseColor(allowed).then((s) => {
      if (s === null) return render()
      act(() => {
        const card = P(d.from).cards[d.index]
        card.s = s
        card.r = t ? t.r - 1 : 13
        moveCards(d.from, d.index, to)
        const n = drawCards(4)
        toast(
          n === 4
            ? `Wild! It's now the ${RANKS[card.r]}${SYMBOLS[card.s]}. Draw four! (Into the waste. Where else?)`
            : `Wild! It's now the ${RANKS[card.r]}${SYMBOLS[card.s]}. Draw four! You drew ${n}. The deck is merciful.`,
        )
        return true
      })
    })
    return "pending"
  }

  return {
    id: `klondike-${draw}`,
    title: wild ? "Klondike · Draw 4 Wild" : `Klondike · Draw ${draw}`,
    back: wild ? "UNO" : undefined,
    width: 584,
    height: 480,

    deal(random) {
      const deck = shuffle(makeCards([0, 1, 2, 3]), random)
      const piles = {
        stock: pile(10, 10, "stack", "stock"),
        waste: pile(92, 10, "waste", "", { show: draw }),
      }
      range("f", 4).forEach((n, i) => (piles[n] = pile(256 + i * GAP, 10, "none", "foundation")))
      for (let i = 0; i < 7; i++) {
        const t = (piles["t" + i] = pile(10 + i * GAP, 130, "down", "slot"))
        for (let j = 0; j <= i; j++) t.cards.push(deck.pop())
        t.cards.at(-1).up = true
      }
      if (wild) {
        // One Wild Draw Four, shuffled somewhere into the stock
        deck.splice(Math.floor(random() * (deck.length + 1)), 0, { id: 52, wild: true, up: false })
      }
      piles.stock.cards = deck
      return { piles }
    },

    canDrag(name, i) {
      const card = P(name).cards[i]
      if (!card.up || name === "stock") return false
      if (name[0] === "t") return true
      return isTop(name, i)
    },

    canDrop(d, to) {
      if (to === d.from) return false
      const card = d.cards[0]
      const t = topOf(to)
      if (to[0] === "f") return d.cards.length === 1 && foundationAccepts(to, card)
      if (to[0] !== "t") return false
      if (!t) return card.r === 13 || unassignedWild(card)
      if (!t.up) return false
      if (unassignedWild(card)) return t.r > 1
      return isRed(t) !== isRed(card) && t.r === card.r + 1
    },

    drop(d, to) {
      if (unassignedWild(d.cards[0])) return playWild(d, to)
      moveCards(d.from, d.index, to)
      return true
    },

    click(name) {
      if (name !== "stock") return false
      const stock = P("stock")
      const waste = P("waste")
      if (stock.cards.length === 0) {
        if (waste.cards.length === 0) return false
        stock.cards = waste.cards.reverse()
        stock.cards.forEach((c) => (c.up = false))
        waste.cards = []
        state.passes = (state.passes ?? 0) + 1
        if (wild) toast("Reverse! Play now goes counter-clockwise. You are still the only player.")
        return true
      }
      drawCards(draw)
      if (wild && Math.random() < 0.3) toast(pick(UNO_DRAW))
      return true
    },

    dblclick(name, i) {
      if (!isTop(name, i) || name[0] === "f" || name === "stock") return false
      return toFoundation(name)
    },

    after() {
      flipTops("t")
    },

    won() {
      return range("f", 4).reduce((sum, f) => sum + P(f).cards.length, 0) === 52
    },

    // Windows scoring: +10 per card home, +5 per card turned over or played
    // from the waste, -15 for taking a card back out. Going through the stock
    // again is free once in Draw 1 (then -100) and 3 times in Draw 3 (then -20)
    score(before) {
      const home = countIn(state, "f") - countIn(before, "f")
      let points = home > 0 ? home * 10 : home * 15
      points += (countIn(before, "t", (c) => !c.up) - countIn(state, "t", (c) => !c.up)) * 5
      if (P("stock").cards.length > before.piles.stock.cards.length) {
        if (draw === 1 && state.passes > 1) points -= 100
        else if (draw !== 1 && state.passes > 3) points -= 20
      }
      else if (P("waste").cards.length < before.piles.waste.cards.length && countIn(state, "t") > countIn(before, "t")) points += 5
      return points
    },

    clearedCards: () => range("f", 4).flatMap((f) => P(f).cards),

    status() {
      const home = range("f", 4).reduce((sum, f) => sum + P(f).cards.length, 0)
      return `Stock: ${P("stock").cards.length} · Home: ${home}/52`
    },
  }
}

/* MARK: FreeCell
================= */

// Microsoft's deal: game numbers match Windows FreeCell
function msDeal(gameNumber) {
  let seed = gameNumber
  const rand = () => (seed = (seed * 214013 + 2531011) & 0x7fffffff) >> 16
  const deck = [...Array(52).keys()]
  const columns = Array.from({ length: 8 }, () => [])
  for (let i = 0; i < 52; i++) {
    const left = 52 - i
    const j = rand() % left
    const c = deck[j]
    deck[j] = deck[left - 1]
    // Microsoft numbers cards rank * 4 + suit, with suits ♣ ♦ ♥ ♠
    columns[i % 8].push({ id: c, r: (c >> 2) + 1, s: [2, 1, 0, 3][c & 3], up: true })
  }
  return columns
}

const cardName = (c) => RANKS[c.r] + SYMBOLS[c.s]

const AD_TEXTS = [
  "HOT ACES IN YOUR AREA",
  "You are the 1,000,000th visitor!",
  "Doctors HATE this one weird card",
  "Download more RAM",
  "Your PC has 93 viruses!",
  "Kings want to meet you",
  "Make $$$ playing Solitaire from home",
  "Punch the monkey! Win a prize!",
  "Lonely? Try FreeCell Pro",
]

// mode: undefined (classic), "ads" (Free-with-Ads Cell) or "jail" (Jail Cell)
function freecellGame(mode) {
  const ads = mode === "ads"
  const jail = mode === "jail"
  let unlocked = [true, true, true, true]
  let adTexts = []

  const cellOpen = (name) => unlocked[+name.slice(1)]
  const emptyCells = () => range("c", 4).filter((c) => cellOpen(c) && !topOf(c)).length
  const emptyCols = (except) => range("t", 8).filter((t) => t !== except && !topOf(t)).length

  // How many cards can move at once, using free cells and empty columns
  const maxMove = (to) => (emptyCells() + 1) * 2 ** emptyCols(to)

  // Jail Cell: a card in a free cell serves its sentence before it can leave
  function jailed(name) {
    const rec = state.jail?.[name]
    return Boolean(rec && topOf(name)?.id === rec.id && state.moves < rec.until)
  }

  function foundationRank(s) {
    for (const f of range("f", 4)) {
      const t = topOf(f)
      if (t?.s === s) return t.r
    }
    return 0
  }

  // A card is safe to send home when nothing could still need it
  function safe(card) {
    if (card.r <= 2) return true
    const opposite = isRed(card) ? [2, 3] : [0, 1]
    return opposite.every((s) => foundationRank(s) >= card.r - 1)
  }

  // Free-with-Ads Cell: watch an ad to unlock a free cell for this game
  function watchAd(i) {
    if (busy || drag) return
    let left = 5
    let timer
    dialog((box, done) => {
      box.addClass("ad-dialog")
      $('<p class="ad-big">').text(pick(AD_TEXTS)).appendTo(box)
      const skip = $("<button disabled>").text(`Skip Ad in ${left}…`)
      const pro = $("<button>Upgrade to FreeCell Pro – $9.99</button>").on("click", () => {
        pro.text("Payment declined: this is Windows 93.11.").prop("disabled", true)
      })
      skip.on("click", () => done("skip"))
      $('<div class="sol-buttons">').append(skip, pro).appendTo(box)
      timer = setInterval(() => {
        left--
        if (left > 0) return skip.text(`Skip Ad in ${left}…`)
        clearInterval(timer)
        skip.prop("disabled", false).text("Skip Ad ▸").trigger("focus")
      }, 1000)
    }).then((result) => {
      clearInterval(timer)
      if (result === "skip") {
        unlocked[i] = true
        toast("Free cell unlocked! Thank you for supporting free software.")
      } else {
        toast("You closed the ad early. That cell is still sponsored.")
      }
      render()
    })
  }

  return {
    id: mode ? `freecell-${mode}` : "freecell",
    title: ads ? "FreeCell · Free-with-Ads Cell" : jail ? "FreeCell · Jail Cell" : "FreeCell",
    back: jail ? "JailCell" : undefined,
    width: 666,
    height: 520,
    newSeed: () => 1 + Math.floor(Math.random() * 32000),

    deal(random, gameNumber) {
      unlocked = ads ? [true, false, false, false] : [true, true, true, true]
      adTexts = shuffle([...AD_TEXTS], random)
      const piles = {}
      // FreeCell deals everything face up, so Jail Cell's back art is the cells themselves
      range("c", 4).forEach((n, i) => (piles[n] = pile(10 + i * GAP, 10, "none", jail ? "cell jailhouse" : "cell")))
      range("f", 4).forEach((n, i) => (piles[n] = pile(10 + (4 + i) * GAP, 10, "none", "foundation")))
      msDeal(gameNumber).forEach((cards, i) => {
        piles["t" + i] = pile(10 + i * GAP, 130, "down", "slot", { cards })
      })
      return { piles, gameNumber, jail: {}, moves: 0 }
    },

    onDeal() {
      if (ads) return "FreeCell is now ad-supported. Click an ad to unlock its free cell."
      if (jail) return "Welcome to Jail Cell. Cards in a free cell serve 3 moves. Kings get a lawyer."
    },

    canDrag(name, i) {
      if (name[0] === "c") return isTop(name, i) && !jailed(name)
      if (name[0] !== "t") return false
      return isAlternatingRun(P(name).cards.slice(i))
    },

    canDrop(d, to) {
      if (to === d.from) return false
      const card = d.cards[0]
      const n = d.cards.length
      const t = topOf(to)
      if (to[0] === "c") return n === 1 && !t && cellOpen(to)
      if (to[0] === "f") return n === 1 && foundationAccepts(to, card)
      if (!t) return n <= maxMove(to)
      return isRed(t) !== isRed(card) && t.r === card.r + 1 && n <= maxMove(to)
    },

    dblclick(name, i) {
      if (!isTop(name, i) || name[0] === "f") return false
      if (name[0] === "c") return !jailed(name) && toFoundation(name)
      if (toFoundation(name)) return true
      const cell = range("c", 4).find((c) => cellOpen(c) && !topOf(c))
      if (!cell) return false
      moveCards(name, i, cell)
      return true
    },

    after() {
      if (jail) {
        state.moves++
        for (const c of range("c", 4)) {
          const card = topOf(c)
          const rec = state.jail[c]
          if (!card) {
            delete state.jail[c]
          } else if (rec?.id !== card.id) {
            const sentence = card.r === 13 ? 1 : 3
            state.jail[c] = { id: card.id, until: state.moves + sentence }
            toast(
              card.r === 13
                ? `The ${cardName(card)} gets 1 move. Kings get a lawyer.`
                : `The ${cardName(card)} is sentenced to 3 moves.`,
            )
          } else if (state.moves === rec.until) {
            toast(`The ${cardName(card)} was released on good behavior.`)
          }
        }
      }

      // Send safe cards home automatically, like Windows does
      let moved = true
      while (moved) {
        moved = false
        for (const name of [...range("c", 4), ...range("t", 8)]) {
          const card = topOf(name)
          if (card && !jailed(name) && safe(card) && toFoundation(name)) moved = true
        }
      }
    },

    decorate(mat) {
      range("c", 4).forEach((c, i) => {
        const at = { left: 10 + i * GAP, top: 10 }
        if (ads && !unlocked[i]) {
          $('<div class="ad">')
            .text(adTexts[i])
            .attr("title", "Click to watch an ad and unlock this free cell")
            .css(at)
            .on("click", () => watchAd(i))
            .appendTo(mat)
        }
        if (jail && jailed(c)) {
          $('<div class="jail-bars">')
            .attr("data-left", state.jail[c].until - state.moves)
            .css(at)
            .appendTo(mat)
        }
      })
    },

    won() {
      return range("f", 4).reduce((sum, f) => sum + P(f).cards.length, 0) === 52
    },

    clearedCards: () => range("f", 4).flatMap((f) => P(f).cards),

    winMessage: jail ? "You win! All cards have served their time." : ads ? "You win! This victory was brought to you by our sponsors." : undefined,

    status() {
      let s = `Game #${state.gameNumber} · Free cells: ${emptyCells()}`
      if (ads) s += ` · Sponsored: ${unlocked.filter((u) => !u).length}`
      return `${s} · Can move: ${maxMove()} cards`
    },
  }
}

/* MARK: Spider
=============== */

const SPIDER_DECKS = {
  1: [3, 3, 3, 3, 3, 3, 3, 3],
  2: [3, 0, 3, 0, 3, 0, 3, 0],
  // Three-Piece Suit: ♠ ♥ ♣, no diamonds. 8 runs don't split three ways.
  3: [3, 3, 3, 0, 0, 0, 2, 2],
  4: [0, 1, 2, 3, 0, 1, 2, 3],
}

const DAPPER = ["Dapper.", "A sharp-dressed run.", "Bespoke.", "Tailored to perfection.", "Very formal. Much wow."]

// mode: undefined, "three" (Three-Piece Suit), "birthday" (Birthday Suit)
// or "lawsuit" (Class-Action Lawsuit)
function spiderGame(suits, mode) {
  const three = mode === "three"
  const birthday = mode === "birthday"
  const lawsuit = mode === "lawsuit"
  let billed = 0
  let share = 0
  let settled = 0

  // Same suit, one rank lower each time
  const isSuitRun = (cards) =>
    cards.every((c, k) => c.up && (k === 0 || (c.s === cards[k - 1].s && c.r === cards[k - 1].r - 1)))

  const TITLES = {
    three: "Spider · Three-Piece Suit",
    birthday: "Spider · Birthday Suit",
    lawsuit: "Spider · Class-Action Lawsuit",
  }

  return {
    id: mode ? `spider-${mode}` : `spider-${suits}`,
    title: TITLES[mode] ?? `Spider · ${suits} suit${suits > 1 ? "s" : ""}`,
    back: three || lawsuit ? "ThreePiece" : birthday ? "BirthdySuit" : undefined,
    house: three ? "style" : undefined,
    width: 830,
    height: 580,
    reserveBottom: CH + 20,

    deal(random) {
      billed = 0
      share = 0
      settled = 0
      const deck = shuffle(makeCards(SPIDER_DECKS[suits]), random)
      const piles = {}
      for (let i = 0; i < 10; i++) {
        const t = (piles["t" + i] = pile(10 + i * GAP, 10, "down", "slot"))
        for (let j = 0; j < (i < 4 ? 6 : 5); j++) t.cards.push(deck.pop())
        for (const c of t.cards) if (birthday) c.up = true
        t.cards.at(-1).up = true
      }
      piles.done = pile(10, 0, "kings", three ? "foundation dapper" : "foundation", { bottom: true })
      piles.stock = pile(830 - 10 - CW - 4 * 12, 0, "deals", "", { bottom: true, cards: deck })
      return { piles }
    },

    onDeal() {
      if (three) {
        return "Dress code: formal. Diamonds were turned away at the door (no bling). Eight runs don't split three ways; tailoring is an imprecise art."
      }
      if (birthday) {
        const shy = pick(range("t", 10).flatMap((t) => P(t).cards))
        return `Everything is face up. Avert your eyes: the ${cardName(shy)} is not decent.`
      }
      if (lawsuit) {
        billed = 500
        return "Dewey, Cheatham & Howe have taken your case. Retainer: $500."
      }
    },

    onUndo() {
      if (!lawsuit) return
      billed += 45
      toast(`Billed 0.1 hours for "review of prior move": $45. Total billed: ${money(billed)}.`)
    },

    onHint() {
      if (!lawsuit) return ""
      billed += 300
      return " (Consultation fee: $300.)"
    },

    konami() {
      if (birthday) return "X-ray vision? Everyone here is already naked. Here's 30 lives instead."
    },

    canDrag(name, i) {
      return name[0] === "t" && isSuitRun(P(name).cards.slice(i))
    },

    canDrop(d, to) {
      if (to === d.from || to[0] !== "t") return false
      const t = topOf(to)
      return !t || (t.up && t.r === d.cards[0].r + 1)
    },

    click(name) {
      if (name !== "stock" || P("stock").cards.length === 0) return false
      if (range("t", 10).some((t) => P(t).cards.length === 0)) {
        toast(
          lawsuit
            ? "Objection! Every column needs a card before you can deal. Sustained."
            : "Every column needs a card before you can deal. Spider rules. Take it up with the spider.",
        )
        return false
      }
      for (const t of range("t", 10)) {
        const card = P("stock").cards.pop()
        card.up = true
        P(t).cards.push(card)
      }
      return true
    },

    after() {
      // A full King-to-Ace run of one suit goes home
      for (const t of range("t", 10)) {
        const cards = P(t).cards
        const run = cards.slice(-13)
        if (run.length === 13 && run[0].r === 13 && isSuitRun(run)) {
          cards.splice(-13)
          P("done").cards.push(run[0])
          if (three) toast(pick(DAPPER))
          if (birthday) toast("A complete run! Finally, something decent.")
        }
      }
      flipTops("t")

      // Settlements are paid once, even if you Undo and finish the run again
      if (lawsuit && P("done").cards.length > settled) {
        share += P("done").cards.length - settled
        settled = P("done").cards.length
        toast(`Settlement! The class wins $250. Legal fees: $249. Your share: $1. Lifetime take: ${money(share)}.`)
      }
    },

    won() {
      return P("done").cards.length === 8
    },

    // Windows scoring: start at 500, -1 per move, +100 per finished run
    startScore: 500,
    score: (before) => -1 + (P("done").cards.length - before.piles.done.cards.length) * 100,

    winMessage: three
      ? "Impeccably dressed. You win."
      : birthday
        ? "You win! Please put some clothes on."
        : lawsuit
          ? () => `Case closed! You win ${money(share)}. Your lawyers win ${money(billed)}.`
          : undefined,

    status() {
      let s = `Deals left: ${Math.ceil(P("stock").cards.length / 10)} · Completed: ${P("done").cards.length}/8`
      if (lawsuit) s += ` · Billed: ${money(billed)} · Your share: ${money(share)}`
      if (three) s += " · Dress code: formal"
      return s
    },
  }
}

/* MARK: Pyramid
================ */

const HOST_LINES = [
  "Things that add up to 13!",
  "Yes! Keep going!",
  "The clock is ticking!",
  "Things a Queen would pair with!",
  "Beautiful! Next clue!",
  "Pass! ...No, wait, that worked.",
]

// What each row is worth on the $10,000 Pyramid, apex first
const ROW_VALUES = [10000, 1000, 500, 300, 200, 100, 50]

// A loud game-show buzzer, made with Web Audio (no sound file needed)
function buzzer() {
  try {
    const ac = new AudioContext()
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = "square"
    osc.frequency.value = 110
    gain.gain.value = 0.15
    osc.connect(gain).connect(ac.destination)
    osc.start()
    osc.stop(ac.currentTime + 0.9)
    osc.onended = () => ac.close()
  } catch {}
}

// mode: undefined, "show" ($10,000 Pyramid) or "scheme" (Pyramid Scheme)
function pyramidGame(mode) {
  const show = mode === "show"
  const scheme = mode === "scheme"
  const spots = []
  for (let r = 0; r < 7; r++) for (let c = 0; c <= r; c++) spots.push({ r, c })
  const at = (r, c) => "p" + ((r * (r + 1)) / 2 + c)
  const rowOf = (name) => spots[+name.slice(1)].r
  const coveredBy = (name) => {
    const { r, c } = spots[+name.slice(1)]
    return r === 6 ? [] : [at(r + 1, c), at(r + 1, c + 1)]
  }

  // Cards you can use: uncovered pyramid cards and the top of the waste
  function free(name) {
    if (!P(name)?.cards.length) return false
    if (name === "waste") return true
    if (name[0] !== "p") return false
    return coveredBy(name).every((n) => P(n).cards.length === 0)
  }

  const discard = (name) => moveCards(name, P(name).cards.length - 1, "discard")

  /* $10,000 Pyramid: the clock and the prize board */
  let clock = 60
  let timer = null
  let over = false

  const winnings = () =>
    spots.reduce((sum, { r }, i) => sum + (r > 0 && P("p" + i).cards.length === 0 ? ROW_VALUES[r] : 0), 0)
  const clockText = () => (over ? "TIME!" : `${Math.floor(clock / 60)}:${String(clock % 60).padStart(2, "0")}`)

  function stopClock() {
    clearInterval(timer)
    timer = null
  }

  function startClock() {
    if (!show || timer || over || state.won) return
    timer = setInterval(tick, 1000)
  }

  function tick() {
    if (busy || bossEl) return // paused while a dialog or the boss key is up
    clock--
    if (clock <= 0) {
      clock = 0
      over = true
      stopClock()
      buzzer()
      toast("BZZZT! Time's up. You win... a lovely consolation home game.")
      if (!drag) render()
      return
    }
    $(".show-clock").text(clockText()).toggleClass("urgent", clock <= 10)
    updateStatus()
  }

  /* Pyramid Scheme: your upline takes a cut of every pair */
  function recruit() {
    dialog((box, done) => {
      box.append(
        "<p><b>Congratulations, Diamond Executive!</b></p><p>To keep your status, please recruit 13 friends.</p>",
      )
      $('<div class="sol-buttons">')
        .append(
          $("<button>Recruit Friends…</button>").on("click", () => done("recruit")),
          $("<button>Maybe Later</button>").on("click", () => done(null)),
        )
        .appendTo(box)
    }).then((choice) => choice === "recruit" && playWithFriend())
  }

  function pay(names) {
    const rows = names.filter((n) => n[0] === "p").map(rowOf)
    if (rows.includes(0)) {
      const bonus = state.apex
      state.earned += 13 + bonus
      state.apex = 0
      toast(`You took the apex and its ${money(bonus)}! You are now a Diamond Executive.`)
      setTimeout(recruit, 500)
      return
    }
    // everyone still above you in the pyramid is your upline
    const top = rows.length > 0 ? Math.min(...rows) : 7
    const upline = spots.filter(({ r }, i) => r < top && P("p" + i).cards.length > 0).length
    const cut = Math.min(12, upline)
    state.earned += 13 - cut
    state.apex += cut
    toast(
      cut > 0
        ? `You earned $13. Your upline took ${money(cut)}. You keep ${money(13 - cut)}.`
        : "You earned $13 and kept all of it. Suspicious.",
    )
  }

  // a pair (or a King) was just removed
  function cleared(names) {
    if (show) {
      clock += 5
      toast(`${pick(HOST_LINES)} +5 seconds.`)
    }
    if (scheme) pay(names)
  }

  return {
    id: mode ? `pyramid-${mode}` : "pyramid",
    title: show ? "The $10,000 Pyramid" : scheme ? "Pyramid Scheme" : "Pyramid",
    back: scheme ? "ThreePiece" : undefined,
    width: 584,
    height: 550,

    deal(random) {
      clock = 60
      over = false
      stopClock()
      const deck = shuffle(makeCards([0, 1, 2, 3]), random)
      const piles = {
        stock: pile(10, 10, "stack", "stock"),
        waste: pile(92, 10, "none", "slot"),
        discard: pile(502, 10, "none", "foundation"),
      }
      spots.forEach(({ r, c }, i) => {
        const card = deck.pop()
        card.up = true
        piles["p" + i] = pile(10 + (6 - r) * 41 + c * GAP, 130 + r * 48, "none", "", { cards: [card] })
      })
      piles.stock.cards = deck
      return { piles, redeals: 2, sel: null, earned: 0, apex: 0 }
    },

    onDeal() {
      if (show) return "Welcome to The $10,000 Pyramid! Things that add up to 13. Your 60 seconds start on your first move."
      if (scheme) return "Welcome to an exciting business opportunity! This is not a pyramid scheme. It is a reverse funnel system."
    },

    stop: stopClock,
    debugSetClock: (seconds) => (clock = seconds), // for testing

    onUndo() {
      if (show && !over) toast("Nice try. The clock doesn't undo.")
    },

    click(name, i) {
      if (over) {
        toast("Time's up! Deal again for another round.")
        return false
      }
      startClock()
      if (name === "stock") {
        state.sel = null
        const stock = P("stock")
        if (stock.cards.length > 0) {
          const card = stock.cards.pop()
          card.up = true
          P("waste").cards.push(card)
          return true
        }
        if (P("waste").cards.length === 0) return false
        if (state.redeals === 0) {
          toast("No redeals left. The pyramid is eternal. You are not.")
          return false
        }
        state.redeals--
        stock.cards = P("waste").cards.reverse()
        stock.cards.forEach((c) => (c.up = false))
        P("waste").cards = []
        return true
      }

      if (!free(name) || !isTop(name, i)) return false
      const card = topOf(name)
      if (card.r === 13) {
        discard(name)
        state.sel = null
        cleared([name])
        return true
      }
      if (state.sel && state.sel !== name && free(state.sel) && topOf(state.sel).r + card.r === 13) {
        const pair = [state.sel, name]
        discard(state.sel)
        discard(name)
        state.sel = null
        cleared(pair)
        return true
      }
      state.sel = state.sel === name ? null : name
      return "view"
    },

    canDrag(name, i) {
      return !over && free(name) && isTop(name, i) && topOf(name).r !== 13
    },

    canDrop(d, to) {
      return !over && to !== d.from && free(to) && topOf(to).r + d.cards[0].r === 13
    },

    drop(d, to) {
      startClock()
      discard(d.from)
      discard(to)
      state.sel = null
      cleared([d.from, to])
      return true
    },

    after() {
      if (show && this.won()) stopClock()
    },

    decorate(mat) {
      if (show) {
        const board = $(`<div class="show-board${over ? " over" : ""}">
          <b>THE $10,000 PYRAMID</b>
          <span class="show-clock"></span>
          <span class="show-money"></span>
        </div>`).appendTo(mat)
        board.find(".show-clock").text(clockText()).toggleClass("urgent", !over && clock <= 10)
        board.find(".show-money").text(this.won() ? "$10,000" : money(winnings()))
      }
      if (scheme && P("p0").cards.length > 0) {
        $('<div class="apex-bank">').text(`💎 ${money(state.apex)}`).css({ left: 10 + 6 * 41, top: 108 }).appendTo(mat)
      }
    },

    won() {
      return spots.every((_, i) => P("p" + i).cards.length === 0)
    },

    // Pyramid cards score 10 (bottom row) to 70 (top), stock cards 5,
    // and clearing the pyramid is worth 500
    score(before) {
      let points = 0
      let fromPyramid = 0
      spots.forEach(({ r }, i) => {
        if (before.piles["p" + i].cards.length > 0 && P("p" + i).cards.length === 0) {
          points += (7 - r) * 10
          fromPyramid++
        }
      })
      const discarded = P("discard").cards.length - before.piles.discard.cards.length
      points += Math.max(0, discarded - fromPyramid) * 5
      if (fromPyramid > 0 && this.won()) points += 500
      return points
    },

    clearedCards: () => P("discard").cards,

    winMessage: show
      ? "WINNER'S CIRCLE! You win $10,000! (Paid in Windows 93.11 dollars.)"
      : scheme
        ? () => `You cleared the pyramid with ${money(state.earned)}. You are now your own upline.`
        : undefined,

    status() {
      const left = spots.filter((_, i) => P("p" + i).cards.length > 0).length
      if (show) return `Time: ${clockText()} · Winnings: ${money(winnings())} · Redeals left: ${state.redeals}`
      if (scheme) return `You: ${money(state.earned)} · Your upline: ${money(state.apex)} · Pyramid: ${left} left`
      return `Pyramid: ${left} left · Stock: ${P("stock").cards.length} · Redeals left: ${state.redeals}`
    },
  }
}

/* MARK: TriPeaks
================= */

// Try-Try-and-Try-Again Peaks: a motivational poster for every attempt
const MOTIVATION = [
  [2, "Persistence!"],
  [3, "Every expert was once a beginner."],
  [5, "Shoot for the moon. Even if you miss, you'll land among the peaks."],
  [8, "Teamwork makes the dream work. (You are the team.)"],
  [12, "Hang in there, kitten."],
  [20, "Believe in yourself. Someone has to."],
  [30, "Winners never quit. Quitters never win. You never win."],
  [47, "Your ancestors crossed oceans for this."],
  [93, "You have reached Windows 93.11. There is nothing after this."],
]

// mode: undefined, "again" (Try-Try-and-Try-Again Peaks) or "twin" (Twin Peaks)
function tripeaksGame(mode) {
  const twin = mode === "twin"
  const again = mode === "again"
  let attempts = 1

  // Horizontal positions in half-card steps; each card is covered by the
  // two cards just below it, one step to each side
  const ROWS = twin
    ? [[3, 9], [2, 4, 8, 10], [1, 3, 5, 7, 9, 11], [0, 2, 4, 6, 8, 10, 12]]
    : [[3, 9, 15], [2, 4, 8, 10, 14, 16], [1, 3, 5, 7, 9, 11, 13, 15, 17], [0, 2, 4, 6, 8, 10, 12, 14, 16, 18]]
  const last = ROWS.length - 1
  const spots = []
  ROWS.forEach((xs, r) => xs.forEach((x) => spots.push({ r, x })))
  const coveredBy = spots.map(({ r, x }) =>
    spots.flatMap((s, j) => (s.r === r + 1 && Math.abs(s.x - x) === 1 ? ["k" + j] : [])),
  )

  const free = (name) =>
    name[0] === "k" && P(name).cards.length > 0 && coveredBy[+name.slice(1)].every((n) => P(n).cards.length === 0)

  function fits(card) {
    const w = topOf("waste")
    if (card.owl || w.owl) return true // the owls are not what they seem
    const d = Math.abs(card.r - w.r)
    return d === 1 || d === 12 // King and Ace wrap around
  }

  function play(name) {
    moveCards(name, P(name).cards.length - 1, "waste")
    state.streak++
    state.best = Math.max(state.best, state.streak)
    if (state.streak >= 5 && state.streak % 5 === 0) {
      toast(twin ? `${state.streak} in a row. That's a damn fine streak. ☕` : `${state.streak} in a row! Unstoppable. Mildly.`)
    }
    return true
  }

  return {
    id: mode ? `tripeaks-${mode}` : "tripeaks",
    title: twin ? "Twin Peaks" : again ? "Try-Try-and-Try-Again Peaks" : "TriPeaks",
    back: twin ? "TwinPeaks" : undefined,
    width: twin ? 460 : 632,
    height: 430,
    hintVoices: twin ? ["The Log Lady's log", "Diane (on tape)", "The Giant", "The Man from Another Place"] : undefined,

    deal(random) {
      attempts = 1
      const deck = shuffle(makeCards([0, 1, 2, 3]), random)
      const piles = {}
      spots.forEach(({ r, x }, i) => {
        const card = deck.pop()
        card.up = r === last
        card.board = true // came from the peaks (for Daily Challenge card goals)
        piles["k" + i] = pile(10 + x * 30, 10 + r * 50, "none", "", { cards: [card] })
      })
      if (twin) {
        // one face-down card is secretly wild
        const hidden = spots.flatMap(({ r }, i) => (r < last ? [i] : []))
        piles["k" + hidden[Math.floor(random() * hidden.length)]].cards[0].owl = true
      }
      piles.stock = pile(10, 290, "stack", "stock")
      piles.waste = pile(102, 290, "none", "slot")
      const first = deck.pop()
      first.up = true
      piles.waste.cards.push(first)
      piles.stock.cards = deck
      return { piles, streak: 0, best: 0 }
    },

    onDeal() {
      if (twin) return "Somewhere in these peaks, an owl is hiding. The owls are not what they seem."
      if (again) return "Attempt 1. You've got this. Probably."
    },

    click(name) {
      if (name === "stock") {
        if (P("stock").cards.length > 0) {
          const card = P("stock").cards.pop()
          card.up = true
          P("waste").cards.push(card)
          state.streak = 0
          return true
        }
        // Try again: everything but the top waste card goes back in the stock
        if (!again || P("waste").cards.length <= 1) return false
        const keep = P("waste").cards.pop()
        const rest = shuffle(P("waste").cards.splice(0))
        rest.forEach((c) => (c.up = false))
        P("stock").cards = rest
        P("waste").cards.push(keep)
        attempts++
        state.streak = 0
        const [, line] = MOTIVATION.findLast(([n]) => attempts >= n)
        toast(`Attempt ${attempts}: ${line}`)
        return true
      }
      if (!free(name) || !topOf(name).up || !fits(topOf(name))) return false
      return play(name)
    },

    canDrag(name) {
      return free(name) && topOf(name).up
    },

    canDrop(d, to) {
      return to === "waste" && fits(d.cards[0])
    },

    drop(d) {
      return play(d.from)
    },

    after() {
      for (const name of Object.keys(state.piles)) {
        if (free(name) && !topOf(name).up) {
          topOf(name).up = true
          if (topOf(name).owl) toast("The owls are not what they seem. (This one is wild.)")
        }
      }
      const stuck =
        P("stock").cards.length === 0 && !spots.some((_, i) => free("k" + i) && fits(topOf("k" + i)))
      if (stuck && !this.won()) {
        toast(again ? "Out of cards. Click the stock to try again. And again." : "No moves left. The peaks remain unclimbed.")
      }
    },

    cardClass(card) {
      return card.owl && card.up ? "owl" : ""
    },

    won() {
      return spots.every((_, i) => P("k" + i).cards.length === 0)
    },

    // Each card is worth 10 × its place in the streak; +250 for each peak
    // top, +500 for clearing the board
    score(before) {
      const gone = countIn(before, "k") - countIn(state, "k")
      if (gone <= 0) return 0
      let points = 10 * state.streak
      spots.forEach(({ r }, i) => {
        if (r === 0 && before.piles["k" + i].cards.length > 0 && P("k" + i).cards.length === 0) points += 250
      })
      if (this.won()) points += 500
      return points
    },

    clearedCards: () => P("waste").cards.filter((c) => c.board),

    winMessage: twin
      ? "Diane, both peaks are clear. It's a damn fine feeling."
      : again
        ? () => `You did it on attempt ${attempts}! Here's your Participation Trophy. 🏆`
        : undefined,

    status() {
      const s = `Streak: ${state.streak} · Best: ${state.best} · Stock: ${P("stock").cards.length}`
      return again ? `Attempt ${attempts} · ${s}` : s
    },
  }
}

const VARIANTS = {
  "klondike-1": () => klondikeGame(1),
  "klondike-3": () => klondikeGame(3),
  "klondike-4": () => klondikeGame(4),
  "freecell": () => freecellGame(),
  "freecell-ads": () => freecellGame("ads"),
  "freecell-jail": () => freecellGame("jail"),
  "spider-1": () => spiderGame(1),
  "spider-2": () => spiderGame(2),
  "spider-4": () => spiderGame(4),
  "spider-three": () => spiderGame(3, "three"),
  "spider-birthday": () => spiderGame(2, "birthday"),
  "spider-lawsuit": () => spiderGame(2, "lawsuit"),
  "pyramid": () => pyramidGame(),
  "pyramid-show": () => pyramidGame("show"),
  "pyramid-scheme": () => pyramidGame("scheme"),
  "tripeaks": () => tripeaksGame(),
  "tripeaks-again": () => tripeaksGame("again"),
  "tripeaks-twin": () => tripeaksGame("twin"),
}

/* MARK: drawing
================ */

const matHeight = () => Math.max(V.height, window.innerHeight)

// Where each card of a pile goes, relative to the pile
function fanOffsets(p, y, H) {
  const n = p.cards.length
  const out = []

  if (p.fan === "down") {
    // Face-down cards overlap more; squeeze face-up cards if the column
    // would run off the bottom of the window
    const limit = H - STATUS_H - 10 - (V.reserveBottom || 0) - y
    let downGaps = 0
    let upGaps = 0
    for (let i = 1; i < n; i++) p.cards[i - 1].up ? upGaps++ : downGaps++
    let up = 18
    if (upGaps && downGaps * 6 + upGaps * up + CH > limit) {
      up = Math.max(4, (limit - CH - downGaps * 6) / upGaps)
    }
    let dy = 0
    for (let i = 0; i < n; i++) {
      if (i > 0) dy += p.cards[i - 1].up ? up : 6
      out.push({ i, dx: 0, dy: Math.round(dy) })
    }
  } else if (p.fan === "stack") {
    // a little thickness, like a real deck
    for (let i = 0; i < n; i++) out.push({ i, dx: ~~(i / 3), dy: ~~(i / 3) })
  } else if (p.fan === "waste") {
    const show = p.show || 1
    for (let i = Math.max(0, n - show - 1); i < n; i++) {
      out.push({ i, dx: Math.max(0, i - (n - show)) * 16, dy: 0 })
    }
  } else if (p.fan === "deals") {
    for (let k = 0; k < Math.ceil(n / 10); k++) out.push({ i: k * 10, dx: k * 12, dy: 0 })
  } else if (p.fan === "kings") {
    for (let i = 0; i < n; i++) out.push({ i, dx: i * 16, dy: 0 })
  } else {
    for (let i = Math.max(0, n - 2); i < n; i++) out.push({ i, dx: 0, dy: 0 })
  }
  return out
}

function cardElement(card, i, name) {
  const el = $('<div class="cards">').attr({ "data-i": i, "data-id": card.id })
  if (card.wild) {
    el.addClass("wild")
    if (card.r) el.attr("data-as", RANKS[card.r] + SYMBOLS[card.s]).toggleClass("as-red", isRed(card))
  } else {
    el.addClass(`c-${isRed(card) ? "red" : "black"} c-${SUITS[card.s]} cn-${card.r}`)
  }
  if (!card.up) el.addClass(peeking ? "peek" : "turned")
  if (state.sel === name && isTop(name, i)) el.addClass("selected")
  const extra = V.cardClass?.(card, name, i)
  if (extra) el.addClass(extra)
  return el
}

function render() {
  const prev = state && !dealing ? snapshot() : null
  const H = matHeight()
  const mat = $("#cards-mat").empty().css({ width: V.width, height: H })
  applyCardBack()

  for (const [name, p] of Object.entries(state.piles)) {
    const y = p.bottom ? H - STATUS_H - 10 - CH : p.y
    const el = $('<div class="pile">').addClass(p.kind).attr("data-pile", name)
    let w = CW
    let h = CH
    for (const { i, dx, dy } of fanOffsets(p, y, H)) {
      el.append(cardElement(p.cards[i], i, name).css({ left: dx, top: dy }))
      w = Math.max(w, dx + CW)
      h = Math.max(h, dy + CH)
    }
    el.css({ left: p.x, top: y, width: w, height: h })
    mat.append(el)
  }

  V.decorate?.(mat, H)

  mat.find(".cards:not(.turned, .peek)").draggable({
    distance: 3,
    revert: "invalid",
    revertDuration: 200,
    zIndex: 1000,
    appendTo: "#cards-mat",
    helper() {
      // carry the card and everything on top of it
      const i = +this.dataset.i
      const base = $(this).position()
      const stack = $('<div class="drag-stack">')
      $(this)
        .parent()
        .children(".cards")
        .filter((_, el) => +el.dataset.i >= i)
        .each((_, el) => {
          const at = $(el).position()
          $(el)
            .clone()
            .removeClass("ui-draggable ui-draggable-handle selected")
            .css({ left: at.left - base.left, top: at.top - base.top })
            .appendTo(stack)
        })
      return stack
    },
    start() {
      const name = $(this).parent().attr("data-pile")
      const i = +this.dataset.i
      if (busy || !V.canDrag?.(name, i)) return false
      drag = { from: name, index: i, cards: P(name).cards.slice(i) }
      $(this)
        .parent()
        .children(".cards")
        .filter((_, el) => +el.dataset.i >= i)
        .addClass("lifted")
    },
    stop() {
      $(".lifted").removeClass("lifted")
      drag = null
    },
  })

  mat.find(".pile").droppable({
    tolerance: "pointer",
    classes: { "ui-droppable-hover": "c-accept" },
    accept() {
      return Boolean(drag) && Boolean(V.canDrop?.(drag, this.dataset.pile))
    },
    drop(event, ui) {
      if (!drag || drag.done) return
      drag.done = true
      // remember where the cards were let go, so they glide from there
      if (animating()) {
        const base = document.getElementById("cards-mat").getBoundingClientRect()
        dropRects = new Map()
        ui.helper.children(".cards").each((_, el) => dropRects.set(el.dataset.id, relRect(el, base)))
      }
      const d = drag
      const to = this.dataset.pile
      // let jQuery UI finish the drag before the piles are redrawn
      setTimeout(() =>
        act(() => {
          if (V.drop) return V.drop(d, to)
          moveCards(d.from, d.index, to)
          return true
        }),
      )
    },
  })

  vegasTally()
  updateStatus()
  animateRender(prev)
}

function updateStatus() {
  const score = V.score ? `Score: ${(state.score ?? 0).toLocaleString("en-US")} · ` : ""
  $("#status .info").text(dailyStatus() + score + V.status() + vegasStatus() + (lives !== null ? ` · Lives: ${lives}` : ""))
}

/* MARK: moves
============== */

// Run a move; if it changed something, remember the old state for Undo
function act(fn) {
  if (busy) return false
  const before = structuredClone(state)
  const result = fn()
  if (result !== true && result !== "view") return false
  if (result === true) {
    undoStack.push(before)
    V.after?.()
    if (V.score) state.score = Math.max(0, (state.score ?? 0) + V.score(before))
  }
  render()
  if (dailyNextBoard()) return true
  if (!state.won && (V.won() || (result === true && state.cheatWin))) {
    state.won = true
    const message = typeof V.winMessage === "function" ? V.winMessage() : V.winMessage
    toast(message ?? "You win! (Your prize is this animation.)")
    setTimeout(winGame, 300)
    achieveWin(Boolean(state.cheatWin))
  }
  dailyCheck()
  return true
}

// Which achievements a win earns (the catalog is in 42/api/os/achievements/catalog.js)
function achieveWin(cheated) {
  if (cheated) return achieve("unlock", "solitude.cheat")
  const id = V.id
  const family = id.split("-")[0]
  achieve("unlock", "solitude.win")
  achieve("unlock", `solitude.${family}`)
  achieve("collect", "solitude.variants", id)
  const special = { "spider-4": "spider4", "freecell-jail": "jail", "spider-lawsuit": "lawsuit", "pyramid-scheme": "scheme" }
  if (special[id]) achieve("unlock", `solitude.${special[id]}`)
  if ((family === "klondike" || family === "spider") && !state.undid) achieve("unlock", "solitude.noundo")
}

function undo() {
  if (busy || undoStack.length === 0) return
  stopEffects()
  state = undoStack.pop()
  state.undid = true // for the No Regrets achievement (copied into later undo steps too)
  V.onUndo?.()
  if (lives !== null) {
    lives--
    if (lives > 0) {
      toast(`Extra life used. ${lives} left.`)
    } else {
      lives = null
      toast("GAME OVER. ...Just kidding. Undo is free again. Don't tell Konami.")
    }
  }
  render()
}

$("#cards-mat")
  .on("click", ".pile", function (e) {
    const card = $(e.target).closest(".cards")[0]
    const name = this.dataset.pile
    // a double-click's second click shouldn't play whatever is underneath
    if (e.detail > 1 && name !== "stock") return
    act(() => V.click?.(name, card ? +card.dataset.i : -1, e))
  })
  .on("dblclick", ".pile", function (e) {
    const card = $(e.target).closest(".cards")[0]
    if (card) act(() => V.dblclick?.(this.dataset.pile, +card.dataset.i, e))
  })

/* MARK: status & dialogs
========================= */

let toastTimer
function toast(message) {
  clearTimeout(toastTimer)
  $("#status .toast").text(message)
  toastTimer = setTimeout(() => $("#status .toast").text(""), 6000)
}

function dialog(build) {
  return new Promise((resolve) => {
    busy = true
    const box = $('<div class="sol-dialog">')
    const veil = $('<div class="sol-veil">').append(box).appendTo("body")
    const done = (value) => {
      veil.remove()
      $(document).off("keydown.soldialog")
      busy = false
      resolve(value)
    }
    veil.on("mousedown", (e) => e.target === veil[0] && done(null))
    $(document).on("keydown.soldialog", (e) => e.key === "Escape" && done(null))
    build(box, done)
    box.find("input, button:not(:disabled)").first().trigger("focus")
  })
}

function chooseColor(allowed) {
  return dialog((box, done) => {
    box.append("<p><b>Wild Draw Four!</b><br>Choose a color:</p>")
    const row = $('<div class="sol-buttons">').appendTo(box)
    for (let s = 0; s < 4; s++) {
      $("<button>")
        .text(SYMBOLS[s])
        .addClass(isRed({ s }) ? "suit-red" : "suit-black")
        .prop("disabled", !allowed.includes(s))
        .attr("title", allowed.includes(s) ? SUITS[s] : "Wrong color for this spot")
        .on("click", () => done(s))
        .appendTo(row)
    }
    $("<button>Blue</button>")
      .on("click", () => toast("There is no blue in a 52-card deck. There is barely any blue in UNO."))
      .appendTo(row)
    $('<div class="sol-buttons">')
      .append($("<button>Cancel</button>").on("click", () => done(null)))
      .appendTo(box)
  })
}

/* MARK: card backs
=================== */

// "Classic" is the back in cards.png; the others are ./backs/<name>.png
const CARD_BACKS = [
  "Classic", "Apple", "AOL", "Blue", "Clippy", "Dino", "Doge", "Error", "Fantasy", "Flowers", "Gafa",
  "Red", "RickRoll", "Tux", "w93", "Abstract", "Alchemy", "Aztec", "Simple", "Space", "Swords",
  "Triangle", "YinYang",
]

let cardBack = "Classic"
try {
  let saved = localStorage.getItem("solitude.back")
  if (saved === "YingYang") saved = "YinYang" // renamed
  if (CARD_BACKS.includes(saved)) cardBack = saved
} catch {}

// Some games bring their own backs (Draw 4 Wild deals UNO cards)
const currentBack = () => V?.back ?? cardBack

function applyCardBack() {
  const back = currentBack()
  $("#cards-mat")
    .toggleClass("custom-back", back !== "Classic")
    .css("--card-back", back === "Classic" ? "" : `url("backs/${back}.png")`)
}

function setCardBack(name) {
  if (!CARD_BACKS.includes(name)) return
  cardBack = name
  try {
    localStorage.setItem("solitude.back", name)
  } catch {}
  if (V.back) toast(`${name} backs saved for later. ${V.title} brings its own deck.`)
  if (!drag) render()
}

/* MARK: friends
================ */

function playWithFriend() {
  return dialog((box, done) => {
    box.append("<p><b>Play with a Friend</b></p><p>If you had a friend, you wouldn't be playing Solitude alone.</p>")
    $('<div class="sol-buttons">')
      .append($("<button>OK</button>").on("click", () => done(null)))
      .appendTo(box)
  })
}

function chooseGame() {
  return dialog((box, done) => {
    box.append("<p>Select a FreeCell game number (1 to 32000):</p>")
    const input = $('<input type="number" min="1" max="32000">')
      .val(state.gameNumber ?? 1)
      .appendTo(box)
    const ok = () => {
      const n = Math.floor(Number(input.val()))
      if (n >= 1 && n <= 32000) done(n)
      else input.trigger("select")
    }
    input.on("keydown", (e) => e.key === "Enter" && ok())
    $('<div class="sol-buttons">')
      .append($("<button>OK</button>").on("click", ok), $("<button>Cancel</button>").on("click", () => done(null)))
      .appendTo(box)
  }).then((n) => {
    if (n === null) return
    setVariant(V.id.startsWith("freecell") ? V.id : "freecell", n)
    if (n === 11982) toast("Game #11982. Good luck. It's the one nobody has ever solved.")
  })
}

/* MARK: daily challenges
========================= */

// One challenge per game per day, the same for everyone on that date, like
// the Daily Challenges in Microsoft Solitaire Collection. "Solve" and
// "Board" challenges only use deals the solvers in solvers.js can win.

const DAILY_VERSION = 1 // bump to regenerate every day's challenges
const DAILY_MODES = ["klondike", "spider", "freecell", "tripeaks", "pyramid"]
const MODE_NAMES = { klondike: "Klondike", spider: "Spider", freecell: "FreeCell", tripeaks: "TriPeaks", pyramid: "Pyramid" }
const DAILY_TYPES = {
  klondike: ["score", "card", "solve"],
  spider: ["stack", "score", "solve"],
  freecell: ["solve", "card"],
  tripeaks: ["card", "score", "board"],
  pyramid: ["card", "score", "board"],
}
const TYPE_NAMES = { score: "Score", card: "Card", solve: "Solve", stack: "Stack", board: "Board" }
const RANK_NAMES = ["", "Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Jack", "Queen", "King"]
const SUIT_NAMES = ["Hearts", "Diamonds", "Clubs", "Spades"]
const plural = (r, n) => (n === 1 ? RANK_NAMES[r] : r === 6 ? "Sixes" : RANK_NAMES[r] + "s")

// Score targets, picked per day from these
const SCORE_TARGETS = {
  "klondike-1": [250, 300, 350, 400],
  "klondike-3": [200, 250, 300],
  "spider-1": [600, 700, 800],
  "spider-2": [550, 600, 650],
  "tripeaks": [800, 1000, 1250, 1500],
  "pyramid": [400, 500, 600, 750],
}

const pad = (n) => String(n).padStart(2, "0")
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parseDay = (key) => {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(y, m - 1, d)
}

// FNV-1a: turns "2026-10-30:klondike" into a number
function hashString(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

const encode = (c) => c.s * 13 + c.r - 1

function klondikeSolvable(seed) {
  const st = VARIANTS["klondike-1"]().deal(mulberry32(seed), seed)
  const columns = range("t", 7).map((t) => ({
    down: st.piles[t].cards.filter((c) => !c.up).map(encode),
    up: st.piles[t].cards.filter((c) => c.up).map(encode),
  }))
  return solveKlondike(columns, st.piles.stock.cards.map(encode))
}

const tripeaksDeal = (seed) => VARIANTS.tripeaks().deal(mulberry32(seed), seed)

function tripeaksSolvable(seed, trace = null) {
  const st = tripeaksDeal(seed)
  const spots = Object.keys(st.piles).filter((n) => n[0] === "k")
  const index = Object.fromEntries(spots.map((n, i) => [n, i]))
  // which spots cover each spot: the overlapping ones in the next row down
  const coveredBy = spots.map((n) => {
    const p = st.piles[n]
    return spots.filter((m) => st.piles[m].y === p.y + 50 && Math.abs(st.piles[m].x - p.x) === 30).map((m) => index[m])
  })
  return solveTriPeaks(
    spots.map((n) => st.piles[n].cards[0].r),
    coveredBy,
    st.piles.stock.cards.map((c) => c.r).reverse(), // the stock is drawn from the end
    st.piles.waste.cards[0].r,
    undefined,
    trace,
  )
}

function pyramidSolvable(seed, trace = null) {
  const st = VARIANTS.pyramid().deal(mulberry32(seed), seed)
  return solvePyramid(
    range("p", 28).map((p) => st.piles[p].cards[0].r),
    st.piles.stock.cards.map((c) => c.r).reverse(),
    3,
    undefined,
    trace,
  )
}

function makeChallenge(key, mode) {
  const random = mulberry32(hashString(`${key}:${mode}:v${DAILY_VERSION}`))
  const pickOf = (list) => list[Math.floor(random() * list.length)]
  const nextSeed = () => Math.floor(random() * 2 ** 31)
  const solvableSeed = (test) => {
    let seed = nextSeed()
    for (let tries = 0; tries < 60 && !test(seed); tries++) seed = nextSeed()
    return seed
  }
  const rankGoal = () => {
    const rank = 1 + Math.floor(random() * 13)
    return { rank, count: rank <= 5 ? 4 : rank <= 9 ? 3 : 2 }
  }
  const cardText = (g) =>
    g.rank ? `Clear ${g.count} ${plural(g.rank, g.count)}` : `Clear ${g.count} ${SUIT_NAMES[g.suit]} ${SYMBOLS[g.suit]}`

  const type = pickOf(DAILY_TYPES[mode])
  const c = { key, mode, type }

  if (mode === "klondike") {
    const draw = type === "solve" ? 1 : pickOf([1, 1, 3])
    c.variant = `klondike-${draw}`
    c.label = `Draw ${draw}`
    if (type === "solve") {
      c.seeds = [solvableSeed(klondikeSolvable)]
      c.goal = { type }
      c.text = "Solve the deal"
    } else if (type === "score") {
      c.seeds = [nextSeed()]
      c.goal = { type, target: pickOf(SCORE_TARGETS[c.variant]) }
      c.text = `Score ${c.goal.target.toLocaleString("en-US")} points`
    } else {
      c.seeds = [nextSeed()]
      c.goal = random() < 0.5 ? { type, ...rankGoal() } : { type, suit: Math.floor(random() * 4), count: 5 + Math.floor(random() * 5) }
      c.text = cardText(c.goal)
    }
  } else if (mode === "spider") {
    const suits = type === "solve" ? 1 : pickOf([1, 2])
    c.variant = `spider-${suits}`
    c.label = `${suits} suit${suits > 1 ? "s" : ""}`
    c.seeds = [nextSeed()]
    if (type === "solve") {
      c.goal = { type }
      c.text = "Solve the deal"
    } else if (type === "stack") {
      const count = suits === 1 ? 2 + Math.floor(random() * 3) : 1 + Math.floor(random() * 2)
      c.goal = { type, count }
      c.text = `Clear ${count} stack${count > 1 ? "s" : ""}`
    } else {
      c.goal = { type, target: pickOf(SCORE_TARGETS[c.variant]) }
      c.text = `Score ${c.goal.target.toLocaleString("en-US")} points`
    }
  } else if (mode === "freecell") {
    c.variant = "freecell"
    let game = 1 + Math.floor(random() * 32000)
    if (game === 11982) game = 11983 // the unsolvable one
    c.seeds = [game]
    c.label = `Game #${game}`
    if (type === "solve") {
      c.goal = { type }
      c.text = "Solve the deal"
    } else {
      c.goal = { type, ...rankGoal() }
      c.text = cardText(c.goal)
    }
  } else if (mode === "tripeaks") {
    c.variant = "tripeaks"
    c.label = "TriPeaks"
    if (type === "board") {
      const count = 1 + Math.floor(random() * 3)
      c.seeds = Array.from({ length: count }, () => solvableSeed(tripeaksSolvable))
      c.goal = { type, count }
      c.text = `Clear ${count} board${count > 1 ? "s" : ""}`
    } else if (type === "score") {
      c.seeds = [nextSeed()]
      c.goal = { type, target: pickOf(SCORE_TARGETS.tripeaks) }
      c.text = `Score ${c.goal.target.toLocaleString("en-US")} points`
    } else {
      // only cards dealt into the peaks count, so pick a rank that's there
      const seed = nextSeed()
      const st = tripeaksDeal(seed)
      const counts = {}
      for (const [n, p] of Object.entries(st.piles)) if (n[0] === "k") counts[p.cards[0].r] = (counts[p.cards[0].r] ?? 0) + 1
      const ranks = Object.keys(counts).filter((r) => counts[r] >= 2).map(Number)
      const rank = ranks.length > 0 ? pickOf(ranks) : st.piles.k27.cards[0].r
      c.seeds = [seed]
      c.goal = { type, rank, count: counts[rank] }
      c.text = `${cardText(c.goal)} from the peaks`
    }
  } else {
    c.variant = "pyramid"
    c.label = "Pyramid"
    if (type === "board") {
      const count = random() < 0.6 ? 1 : 2
      c.seeds = Array.from({ length: count }, () => solvableSeed(pyramidSolvable))
      c.goal = { type, count }
      c.text = `Clear ${count} board${count > 1 ? "s" : ""}`
    } else if (type === "score") {
      c.seeds = [nextSeed()]
      c.goal = { type, target: pickOf(SCORE_TARGETS.pyramid) }
      c.text = `Score ${c.goal.target.toLocaleString("en-US")} points`
    } else {
      const rank = 1 + Math.floor(random() * 13)
      c.seeds = [nextSeed()]
      c.goal = { type, rank, count: rank === 13 ? 4 : random() < 0.5 ? 2 : 3 }
      c.text = cardText(c.goal)
    }
  }
  return c
}

/* Saved data: challenges already worked out, and which ones are done */

function loadJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

let dailyCache = loadJSON("solitude.dailyCache", {})
if (dailyCache.version !== DAILY_VERSION) dailyCache = { version: DAILY_VERSION, days: {} }
const dailyDone = loadJSON("solitude.dailyDone", {})

function challengesFor(key) {
  if (!dailyCache.days[key]) {
    dailyCache.days[key] = Object.fromEntries(DAILY_MODES.map((m) => [m, makeChallenge(key, m)]))
    // keep the cache small: the last 62 days worked out
    const keys = Object.keys(dailyCache.days).sort()
    for (const old of keys.slice(0, -62)) delete dailyCache.days[old]
    saveJSON("solitude.dailyCache", dailyCache)
  }
  return dailyCache.days[key]
}

const doneCount = (key) => Object.keys(dailyDone[key] ?? {}).length

/* Playing a challenge */

let daily = null // the challenge being played, if any

function dailyProgress() {
  const goal = daily.challenge.goal
  if (goal.type === "score") return [state.score ?? 0, goal.target]
  if (goal.type === "stack") return [P("done").cards.length, goal.count]
  if (goal.type === "board") return [daily.boards, goal.count]
  if (goal.type === "solve") return [state.won ? 1 : 0, 1]
  const cleared = (V.clearedCards?.() ?? []).filter((c) => (goal.rank ? c.r === goal.rank : c.s === goal.suit))
  return [cleared.length, goal.count]
}

function dailyStatus() {
  if (!daily) return ""
  if (daily.complete) return `🏆 Complete! · `
  const [value, max] = dailyProgress()
  const goal = daily.challenge.goal
  if (goal.type === "solve") return `🏆 ${daily.challenge.text} · `
  const shown = goal.type === "score" ? `${value.toLocaleString("en-US")}/${max.toLocaleString("en-US")}` : `${value}/${max}`
  return `🏆 ${daily.challenge.text}: ${shown} · `
}

function playDaily(key, mode) {
  const challenge = challengesFor(key)[mode]
  V?.stop?.()
  V = VARIANTS[challenge.variant]()
  daily = { key, mode, challenge, boards: 0, cheated: false, complete: false }
  start(challenge.seeds[0])
  window.onLayoutSize?.(V.width, V.height, true)
  toast(`Daily Challenge: ${challenge.text} (${challenge.label}). Good luck!`)
}

function retryDaily() {
  daily.boards = 0
  daily.complete = false
  start(daily.challenge.seeds[0])
  toast(`Daily Challenge: ${daily.challenge.text}. Again!`)
}

let pendingMessage = "" // shown with the next deal's messages

function leaveDaily() {
  if (!daily) return
  if (!daily.complete) pendingMessage = "Daily Challenge left. It'll be here all day."
  daily = null
}

// A Board challenge's board was cleared: deal the next one, keeping the score
function dailyNextBoard() {
  if (!daily || daily.challenge.goal.type !== "board" || state.boardCounted || !V.won()) return false
  state.boardCounted = true
  daily.boards++
  if (daily.boards >= daily.challenge.goal.count) return false
  const n = daily.challenge.goal.count
  toast(`Board ${daily.boards} of ${n} cleared! Here comes the next one.`)
  const carry = state.score
  setTimeout(() => {
    if (!daily) return
    start(daily.challenge.seeds[daily.boards], carry)
    toast(`Board ${daily.boards + 1} of ${n}.`)
  }, 1500)
  return true
}

const DAILY_CHEERS = [
  "Microsoft would give you a badge. Please accept this rectangle instead.",
  "The Solitaire Council has been informed of your excellence.",
  "Your name will be engraved on a very small trophy. Probably.",
  "Somewhere, a paperclip is proud of you.",
  "That's one more thing you did today. Nice.",
]

function dailyCheck() {
  if (!daily || daily.complete) return
  const [value, max] = dailyProgress()
  if (value < max) return
  daily.complete = true
  const { key, mode, challenge } = daily
  dailyDone[key] = dailyDone[key] ?? {}
  if (dailyDone[key][mode] !== "done") dailyDone[key][mode] = daily.cheated ? "cheated" : "done"
  saveJSON("solitude.dailyDone", dailyDone)
  if (!daily.cheated) {
    achieve("collect", "solitude.dailies", `${key}/${mode}`)
    if (Object.values(dailyDone[key]).filter((v) => v === "done").length === DAILY_MODES.length) achieve("unlock", "solitude.fullhouse")
  }
  updateStatus()
  setTimeout(() => {
    dialog((box, done) => {
      box.addClass("daily-complete")
      $('<p class="daily-trophy">🏆</p>').appendTo(box)
      $("<p><b>Challenge Complete!</b></p>").appendTo(box)
      $("<p>").text(`${MODE_NAMES[mode]}: ${challenge.text}`).appendTo(box)
      $("<p>").text(`${doneCount(key)} of 5 done for ${parseDay(key).toLocaleDateString("en-US", { month: "long", day: "numeric" })}.`).appendTo(box)
      $('<p class="daily-small">')
        .text(daily?.cheated ? "*Completed with cheats. The Solitaire Council has noted this with an asterisk." : pick(DAILY_CHEERS))
        .appendTo(box)
      $('<div class="sol-buttons">')
        .append(
          $("<button>Daily Challenges</button>").on("click", () => done("daily")),
          $("<button>Keep Playing</button>").on("click", () => done(null)),
        )
        .appendTo(box)
    }).then((choice) => choice === "daily" && showDaily(key))
  }, state.won ? 900 : 300)
}

/* The Daily Challenges window */

const MEDALS = [
  [10, "🥉 Bronze"],
  [30, "🥈 Silver"],
  [60, "🥇 Gold"],
]

function monthSummary(year, month) {
  const days = new Date(year, month + 1, 0).getDate()
  let total = 0
  for (let d = 1; d <= days; d++) total += doneCount(`${year}-${pad(month + 1)}-${pad(d)}`)
  const all = days * 5
  const tiers = [...MEDALS, [all, "💎 Platinum"]]
  const medal = tiers.filter(([n]) => total >= n).at(-1)
  const next = tiers.find(([n]) => total < n)
  let text = `This month: ${total} of ${all} challenges.`
  text += medal ? ` Medal: ${medal[1]}.` : " No medal yet."
  if (next) text += ` ${next[0] - total} more for ${next[1]}.`
  return text
}

function streak() {
  const day = new Date()
  if (doneCount(dayKey(day)) === 0) day.setDate(day.getDate() - 1) // today isn't over yet
  let n = 0
  while (doneCount(dayKey(day)) > 0) {
    n++
    day.setDate(day.getDate() - 1)
  }
  return n
}

function showDaily(selected = dayKey(new Date())) {
  if (busy) return
  const today = dayKey(new Date())
  let view = parseDay(selected)
  view.setDate(1)

  dialog((box, done) => {
    box.addClass("daily-dialog")
    const head = $('<div class="daily-head">').appendTo(box)
    const prev = $('<button title="Previous month">◀</button>').appendTo(head)
    const title = $("<b>").appendTo(head)
    const next = $('<button title="Next month">▶</button>').appendTo(head)
    const cal = $('<div class="daily-cal">').appendTo(box)
    const summary = $('<p class="daily-small">').appendTo(box)
    const dayTitle = $('<p class="daily-day">').appendTo(box)
    const list = $('<div class="daily-list">').appendTo(box)
    $('<div class="sol-buttons">')
      .append(
        $("<button>How It Works</button>").on("click", () => done({ help: true })),
        $("<button>Close</button>").on("click", () => done(null)),
      )
      .appendTo(box)

    function drawCalendar() {
      const y = view.getFullYear()
      const m = view.getMonth()
      title.text(view.toLocaleDateString("en-US", { month: "long", year: "numeric" }))
      next.prop("disabled", dayKey(new Date(y, m + 1, 1)) > today)
      cal.empty()
      for (const d of ["S", "M", "T", "W", "T", "F", "S"]) $('<span class="daily-dow">').text(d).appendTo(cal)
      for (let i = 0; i < new Date(y, m, 1).getDay(); i++) $("<span>").appendTo(cal)
      const days = new Date(y, m + 1, 0).getDate()
      for (let d = 1; d <= days; d++) {
        const key = `${y}-${pad(m + 1)}-${pad(d)}`
        const n = doneCount(key)
        $("<button>")
          .addClass("daily-date")
          .toggleClass("today", key === today)
          .toggleClass("selected", key === selected)
          .toggleClass("all-done", n === 5)
          .prop("disabled", key > today)
          .attr("title", key > today ? "Not yet!" : `${n} of 5 done`)
          .html(`${d}<i>${n === 5 ? "★" : "•".repeat(n)}</i>`)
          .on("click", () => {
            selected = key
            drawCalendar()
            drawDay()
          })
          .appendTo(cal)
      }
      summary.text(`${monthSummary(y, m)} 🔥 Streak: ${streak()} day${streak() === 1 ? "" : "s"}.`)
    }

    function drawDay() {
      const date = parseDay(selected)
      dayTitle.text(date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }))
      list.html('<p class="daily-small">Shuffling the decks…</p>')
      // working out a day's challenges can take a moment the first time
      setTimeout(() => {
        const challenges = challengesFor(selected)
        list.empty()
        for (const mode of DAILY_MODES) {
          const c = challenges[mode]
          const status = dailyDone[selected]?.[mode]
          const row = $('<div class="daily-row">').toggleClass("done", Boolean(status)).appendTo(list)
          $('<span class="daily-mode">').text(MODE_NAMES[mode]).appendTo(row)
          $('<span class="daily-type">').text(TYPE_NAMES[c.type]).appendTo(row)
          $('<span class="daily-text">').text(c.text).append($("<small>").text(c.label)).appendTo(row)
          $('<span class="daily-state">').text(status === "cheated" ? "✓*" : status ? "✓" : "").appendTo(row)
          $("<button>")
            .text(status ? "Replay" : "Play")
            .on("click", () => done({ key: selected, mode }))
            .appendTo(row)
        }
      }, 30)
    }

    prev.on("click", () => {
      view = new Date(view.getFullYear(), view.getMonth() - 1, 1)
      drawCalendar()
    })
    next.on("click", () => {
      view = new Date(view.getFullYear(), view.getMonth() + 1, 1)
      drawCalendar()
    })
    drawCalendar()
    drawDay()
  }).then((choice) => {
    if (choice?.help) showDailyHelp().then(() => showDaily(selected))
    else if (choice) playDaily(choice.key, choice.mode)
  })
}

/* MARK: help
============= */

// How to Play, for every variant: the base game's rules, then the twist
const RULES = {
  klondike: {
    goal: "Move all 52 cards to the four home piles (top right), each suit in order from Ace up to King.",
    play: [
      "Build down in the seven columns, alternating red and black: a red 6 goes on a black 7.",
      "Drag a face-up card, or a run of them, to move it. Turned-over cards flip up when they're uncovered.",
      "Only a King (or a run starting with one) can go in an empty column.",
      "Click the stock (top left) to turn over cards. Go through it as many times as you like.",
      "Double-click a card to send it home.",
    ],
    score:
      "+10 per card home, +5 per card turned over or played from the stock, −15 for taking a card back out. Going through the stock again is free once in Draw 1 (then −100) and three times in Draw 3 (then −20).",
  },
  freecell: {
    goal: "Move all 52 cards to the four home piles (top right), each suit from Ace up to King.",
    play: [
      "Every card is dealt face up into eight columns. Build down, alternating red and black.",
      "The four free cells (top left) each hold one card while you dig.",
      "You can move several cards at once if there's room to shuffle them: (empty free cells + 1) × 2 for each empty column.",
      "Any card can go in an empty column.",
      "Double-click a card to send it home, or into a free cell. Cards nothing else needs go home on their own.",
      "Game numbers match Windows FreeCell: Game → Select FreeCell Game… (all but #11982 can be won).",
    ],
  },
  spider: {
    goal: "Build eight runs from King down to Ace, all in one suit. Finished runs go home on their own.",
    play: [
      "Build down in the ten columns in any suit: any 6 goes on any 7.",
      "Only a run in one suit moves together.",
      "Any card or run can go in an empty column.",
      "Click the stock (bottom right) to deal one card onto every column. You can't deal while a column is empty.",
      "1 suit is the easiest; 4 suits is famously hard.",
    ],
    score: "Start at 500. −1 per move, +100 per finished run.",
  },
  pyramid: {
    goal: "Clear all 28 cards from the pyramid.",
    play: [
      "Remove pairs that add up to 13: Ace = 1, Jack = 11, Queen = 12. Kings are 13, so they go alone.",
      "Only uncovered cards can be used (nothing overlapping their bottom edge), plus the top card of the waste.",
      "Click two cards to pair them, or drag one onto the other. Click a King once.",
      "Click the stock to turn over the next card. You can go through it three times.",
    ],
    score: "Pyramid cards are worth 10 (bottom row) up to 70 (top), stock cards 5, and clearing the pyramid adds 500.",
  },
  tripeaks: {
    goal: "Clear every card from the peaks.",
    play: [
      "Click any face-up, uncovered card that's one higher or one lower than the waste card. King and Ace wrap around.",
      "A covered card turns over when both cards on top of it are gone.",
      "Stuck? Click the stock for a new waste card. There's only one trip through the stock.",
      "Long chains score more, so plan your runs.",
    ],
    score: "Each card is worth 10 × its place in the streak; +250 for each peak top, +500 for clearing the board.",
  },
}

const TWISTS = {
  "klondike-1": { name: "Klondike · Draw 1", base: "klondike", note: "Turn over one card at a time." },
  "klondike-3": {
    name: "Klondike · Draw 3",
    base: "klondike",
    note: "Turn over three cards at a time; only the top one can be played. Harder.",
  },
  "klondike-4": {
    name: "Klondike · Draw 4 Wild",
    base: "klondike",
    twist: [
      "Draws four cards at a time, UNO style.",
      "One Wild Draw Four card is shuffled into the stock. Drop it on any column, choose a color, and it becomes the card that fits there. Then you draw four.",
      "There is no blue. Wild cards can't go home. Win by getting the other 52 cards home.",
    ],
  },
  "freecell": { name: "FreeCell", base: "freecell" },
  "freecell-ads": {
    name: "FreeCell · Free-with-Ads Cell",
    base: "freecell",
    twist: [
      "Only one free cell is free. The other three are sponsored.",
      "Click an ad and sit through it (Skip Ad unlocks after 5 seconds) to unlock that cell for this game.",
      "Upgrading to FreeCell Pro is not possible. We tried.",
    ],
  },
  "freecell-jail": {
    name: "FreeCell · Jail Cell",
    base: "freecell",
    twist: [
      "A card put in a free cell serves a sentence: it can't leave for 3 moves. Kings get a lawyer and serve 1.",
      "The badge on the bars shows how many moves are left. Cards in jail don't go home automatically.",
    ],
  },
  "spider-1": { name: "Spider · 1 Suit", base: "spider" },
  "spider-2": { name: "Spider · 2 Suits", base: "spider" },
  "spider-4": { name: "Spider · 4 Suits", base: "spider" },
  "spider-three": {
    name: "Spider · Three-Piece Suit",
    base: "spider",
    twist: [
      "Three suits: ♠ ♥ ♣. Diamonds were turned away at the door.",
      "Eight runs don't split three ways, so it's 3 Spades, 3 Hearts and 2 Clubs. Tailoring is an imprecise art.",
      "Finished runs arrive in top hats. With Vegas Scoring on, you keep score in Style points.",
    ],
  },
  "spider-birthday": {
    name: "Spider · Birthday Suit",
    base: "spider",
    twist: ["Two suits, and every card is dealt face up. Nothing is hidden. Avert your eyes."],
  },
  "spider-lawsuit": {
    name: "Spider · Class-Action Lawsuit",
    base: "spider",
    twist: [
      "Two suits, represented by Dewey, Cheatham & Howe: a $500 retainer, $45 per Undo, $300 per hint.",
      "Each finished run is a settlement: the class wins $250, legal fees take $249, you get $1.",
    ],
  },
  "pyramid": { name: "Pyramid", base: "pyramid" },
  "pyramid-show": {
    name: "The $10,000 Pyramid",
    base: "pyramid",
    twist: [
      "A game show! The 60-second clock starts on your first move, and each pair adds 5 seconds.",
      "Higher rows win more money. Clear the top card for the Winner's Circle and $10,000.",
      "The clock pauses for dialogs and the Boss Key, and Undo doesn't give time back.",
    ],
  },
  "pyramid-scheme": {
    name: "Pyramid Scheme",
    base: "pyramid",
    twist: [
      "Each pair earns $13, but your upline (every card still above you) takes up to $12 of it.",
      "The money piles up at the top card. Take it and you become a Diamond Executive.",
      "This is not a pyramid scheme. It is a reverse funnel system.",
    ],
  },
  "tripeaks": { name: "TriPeaks", base: "tripeaks" },
  "tripeaks-again": {
    name: "Try-Try-and-Try-Again Peaks",
    base: "tripeaks",
    twist: [
      "When the stock runs out, click it to shuffle the waste back in. Forever.",
      "Every attempt comes with a motivational poster. Winning earns a Participation Trophy.",
    ],
  },
  "tripeaks-twin": {
    name: "Twin Peaks",
    base: "tripeaks",
    twist: [
      "Two peaks instead of three.",
      "One face-down card is an owl 🦉. When it turns up it's wild: it plays on anything, and anything plays on it.",
      "The owls are not what they seem.",
    ],
  },
}

let helpSeen = loadJSON("solitude.helpSeen", {})

function showHelp(id = V.id) {
  const info = TWISTS[id] ?? TWISTS[V.id]
  const rules = RULES[info.base]
  helpSeen[id] = true
  saveJSON("solitude.helpSeen", helpSeen)
  return dialog((box, done) => {
    box.addClass("help-dialog")
    $("<h3>").text(`How to Play ${info.name}`).appendTo(box)
    $("<p>").append("<b>Goal: </b>", document.createTextNode(rules.goal)).appendTo(box)
    const list = $("<ul>").appendTo(box)
    for (const line of rules.play) $("<li>").text(line).appendTo(list)
    if (info.note) $("<p>").text(info.note).appendTo(box)
    if (info.twist) {
      $('<h4 class="help-twist">').text("Solitude 93 twist").appendTo(box)
      const twist = $("<ul>").appendTo(box)
      for (const line of info.twist) $("<li>").text(line).appendTo(twist)
    }
    if (rules.score) $('<p class="daily-small">').append("<b>Scoring: </b>", document.createTextNode(rules.score)).appendTo(box)
    $('<div class="sol-buttons">')
      .append($("<button>Got it</button>").on("click", () => done(null)))
      .appendTo(box)
  })
}

function showDailyHelp() {
  return dialog((box, done) => {
    box.addClass("help-dialog")
    $("<h3>Daily Challenges</h3>").appendTo(box)
    $("<p>").text("Every day brings five new challenges, one per game, the same for everyone on that date.").appendTo(box)
    const list = $("<ul>").appendTo(box)
    for (const line of [
      "Solve: win the deal. Solve deals are always winnable.",
      "Score: reach the target score (shown in the status bar).",
      "Card: clear the cards named, e.g. send 4 Aces home. In TriPeaks, only cards from the peaks count.",
      "Stack (Spider): finish that many King-to-Ace runs.",
      "Board (TriPeaks, Pyramid): clear the board, again and again. A new board deals after each one, and your score carries over. These deals are always winnable too.",
    ])
      $("<li>").text(line).appendTo(list)
    $("<p>")
      .text("Progress shows in the status bar. F3 restarts a challenge; F2 or a new game type leaves it. You can play any earlier day from the calendar.")
      .appendTo(box)
    $("<p>")
      .text("Medals each month: Bronze at 10 challenges, Silver at 30, Gold at 60, and Platinum for every one. Challenges won with cheats count, but get an asterisk.")
      .appendTo(box)
    $('<div class="sol-buttons">')
      .append($("<button>Got it</button>").on("click", () => done(null)))
      .appendTo(box)
  })
}

/* MARK: animation
================== */

// Before each redraw we note where every card was on screen; afterwards each
// card slides from there to its new spot ("FLIP"). Cards that vanish, like a
// finished Spider run, fly to the home pile. A new deal flies out of the stock.
let animationsOn = true
try {
  animationsOn = localStorage.getItem("solitude.animations") !== "off"
} catch {}
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
const animating = () => animationsOn && !reducedMotion.matches

let dealing = false // the next redraw is a fresh deal
let dropRects = null // where a dropped stack was let go
let lastPileOf = new Map() // card id → pile name, as of the last redraw

function relRect(el, base) {
  const r = el.getBoundingClientRect()
  return { x: r.left - base.left, y: r.top - base.top }
}

function snapshot() {
  if (!animating()) return null
  const mat = document.getElementById("cards-mat")
  const base = mat.getBoundingClientRect()
  const cards = new Map()
  for (const el of mat.querySelectorAll(".pile .cards[data-id]")) {
    cards.set(el.dataset.id, { ...relRect(el, base), turned: el.classList.contains("turned"), el })
  }
  const piles = new Map()
  for (const el of mat.querySelectorAll(".pile")) piles.set(el.dataset.pile, relRect(el, base))
  return { cards, piles, pileOf: lastPileOf }
}

const EASE = "cubic-bezier(.2,.7,.3,1)"

function flyIn(el, dx, dy, delay, duration = 240) {
  el.animate(
    [
      { transform: `translate(${dx}px, ${dy}px)`, zIndex: 900 },
      { transform: "none", zIndex: 900 },
    ],
    { duration, delay, easing: EASE, fill: "backwards" },
  )
}

function flipUp(el, delay) {
  el.animate([{ transform: "scaleX(0.05)" }, { transform: "scaleX(1)" }], { duration: 200, delay, easing: "ease-out", fill: "backwards" })
}

function animateRender(prev) {
  const mat = document.getElementById("cards-mat")
  const base = mat.getBoundingClientRect()
  const els = [...mat.querySelectorAll(".pile .cards[data-id]")]

  // remember where every card lives, for the next redraw
  lastPileOf = new Map()
  for (const [name, p] of Object.entries(state.piles)) for (const c of p.cards) lastPileOf.set(String(c.id), name)

  if (!animating()) {
    dealing = false
    dropRects = null
    return
  }

  if (dealing) {
    // a new deal: cards fly out of the stock (or drop in from above)
    dealing = false
    const stock = mat.querySelector('.pile[data-pile="stock"]')
    const from = stock ? relRect(stock, base) : { x: V.width / 2 - CW / 2, y: -CH - 20 }
    els.forEach((el, i) => {
      if (el.closest('.pile[data-pile="stock"]')) return
      const at = relRect(el, base)
      flyIn(el, from.x - at.x, from.y - at.y, Math.min(i * 22, 1100), 300)
    })
    dropRects = null
    return
  }
  if (!prev) return

  let k = 0
  const shown = new Set()
  for (const el of els) {
    const id = el.dataset.id
    shown.add(id)
    const at = relRect(el, base)
    const before = prev.cards.get(id)
    // where it came from: where it was let go, where it was drawn, or its old pile
    let from = dropRects?.get(id) ?? before
    if (!from) {
      const pileName = prev.pileOf.get(id)
      from = pileName && prev.piles.get(pileName)
    }
    const flipped = before?.turned && !el.classList.contains("turned")
    const dx = from ? from.x - at.x : 0
    const dy = from ? from.y - at.y : 0
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) {
      if (flipped) flipUp(el, 0)
      continue
    }
    const delay = Math.min(k++ * 35, 700)
    flyIn(el, dx, dy, delay)
    if (flipped) flipUp(el, delay + 200)
  }

  // Cards that are no longer drawn: slide them to their new pile (or, if
  // they've left the game, like a finished Spider run, to the home pile)
  const home = [...mat.querySelectorAll(".pile.foundation")].at(-1)
  const gone = [...prev.cards].filter(([id]) => !shown.has(id)).reverse()
  gone.forEach(([id, info], i) => {
    const pileName = lastPileOf.get(id)
    const target = pileName ? mat.querySelector(`.pile[data-pile="${pileName}"]`) : home
    if (!target) return
    const to = relRect(target, base)
    if (Math.abs(to.x - info.x) < 2 && Math.abs(to.y - info.y) < 2) return
    const ghost = info.el
    ghost.classList.remove("ui-draggable", "ui-draggable-handle", "selected", "hint", "lifted")
    Object.assign(ghost.style, { left: `${info.x}px`, top: `${info.y}px`, zIndex: 950, pointerEvents: "none" })
    mat.append(ghost)
    const run = ghost.animate(
      [{ transform: "none" }, { transform: `translate(${to.x - info.x}px, ${to.y - info.y}px)` }],
      { duration: 260, delay: Math.min(i * 45, 900), easing: EASE, fill: "both" },
    )
    run.onfinish = () => ghost.remove()
    run.oncancel = () => ghost.remove()
  })
  dropRects = null
}

// Clicking (or touching) the board finishes any cards still in flight, so a
// card is always where it looks like it is when you grab it
function finishAnimations() {
  for (const a of document.getAnimations()) {
    if (a.effect?.target?.classList?.contains("cards")) a.finish()
  }
}
for (const type of ["mousedown", "touchstart"]) {
  document.getElementById("cards-mat").addEventListener(type, finishAnimations, { capture: true, passive: true })
}

function setAnimations(on) {
  animationsOn = Boolean(on)
  try {
    localStorage.setItem("solitude.animations", animationsOn ? "on" : "off")
  } catch {}
  toast(animationsOn ? "Animations on. Wheee." : "Animations off. Cards now teleport.")
}

/* MARK: games
============== */

function stopEffects() {
  canvas.classList.toggle("hide", true)
  clearInterval(intervalId)
  cancelAnimationFrame(rafId)
  for (const [type, fn] of mrdoobListeners) document.removeEventListener(type, fn, false)
  mrdoobListeners = []
  context.clearRect(0, 0, canvas.width, canvas.height)
}

function info() {
  return { id: V.id, title: daily ? `Daily Challenge · ${V.title}` : V.title }
}

function start(seed, carryScore) {
  stopEffects()
  V.stop?.()
  state = V.deal(mulberry32(seed), seed)
  state.seed = seed
  state.score = carryScore ?? V.startScore ?? 0
  undoStack = []
  $("#status .toast").text("")
  const messages = [pendingMessage, V.onDeal?.(), vegasBuyIn()].filter(Boolean)
  pendingMessage = ""
  if (messages.length > 0) toast(messages.join(" "))
  dealing = true
  render()
  window.onGameInfo?.(info())
}

function newGame() {
  if (busy) return
  leaveDaily()
  start(V.newSeed ? V.newSeed() : Math.floor(Math.random() * 2 ** 31))
}

// Retry this deck
function klondike() {
  if (busy) return
  if (daily) return retryDaily()
  start(state.seed)
}

function setVariant(id, seed) {
  if (!VARIANTS[id] || busy) return
  leaveDaily()
  V?.stop?.()
  V = VARIANTS[id]()
  try {
    localStorage.setItem("solitude.variant", id)
  } catch {}
  if (seed === undefined) newGame()
  else start(seed)
  window.onLayoutSize?.(V.width, V.height, true)
  // the first time you pick a game type, explain it
  if (!helpSeen[id]) setTimeout(() => !busy && showHelp(id), 700)
}

/* MARK: win
============ */

function winGame() {
  canvas.classList.toggle("hide", false)
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const cwidth = 72
  const cheight = 100
  const particles = []

  const Particle = function (id, x, y, sx, sy) {
    if (sx === 0) sx = 2
    const cx = (id % 13) * cwidth
    const cy = Math.floor(id / 13) * cheight

    this.update = function () {
      if (x < -cwidth || x > canvas.width + cwidth) {
        const index = particles.indexOf(this)
        particles.splice(index, 1)
        return false
      }

      if (y > canvas.height - cheight) {
        y = canvas.height - cheight
        sy = -sy * 0.85
      }

      sy += 0.98

      context.drawImage(image, cx, cy, cwidth, cheight, x, y, cwidth, cheight)

      x += sx
      y += sy

      return true
    }
  }

  const image = document.createElement("img")
  image.src = "cards.png"

  let cidH = 13
  let cidD = 26
  let cidC = 39
  let cidS = 52
  const throwCard = function (x, y, type) {
    let cid
    if (type === "hearts") {
      cidH > 0 ? cidH-- : (cidH = 12)
      cid = cidH
    } else if (type === "diams") {
      cidD > 13 ? cidD-- : (cidD = 25)
      cid = cidD
    } else if (type === "clubs") {
      cidC > 26 ? cidC-- : (cidC = 38)
      cid = cidC
    } else if (type === "spades") {
      cidS > 39 ? cidS-- : (cidS = 51)
      cid = cidS
    }

    const particle = new Particle(
      cid,
      x,
      y,
      Math.floor(Math.random() * 6 - 3) * 2,
      -Math.random() * 16,
    )
    particles.push(particle)
  }

  let switchType = 4
  const types = ["hearts", "diams", "clubs", "spades"]
  // cards fly out of the home piles (or any pile, for games without them)
  const spots = $(".foundation").length > 0 ? $(".foundation") : $(".pile")

  function launch() {
    switchType > 0 ? switchType-- : (switchType = 3)
    const p1 = spots.eq(switchType % spots.length).offset()
    throwCard(p1.left, p1.top, types[switchType])
  }

  // never cleared, so the cards leave the classic trail
  function loop() {
    let i = 0
    let l = particles.length
    while (i < l) {
      particles[i].update() ? i++ : l--
    }

    rafId = requestAnimationFrame(loop)
  }

  loop()

  requestAnimationFrame(() => {
    launch()
    intervalId = setInterval(launch, 2000)
  })
}

/* MARK: mrdoob
=============== */

let mrdoobListeners = []

// mr doob <3
// http://mrdoob.com/lab/javascript/effects/solitaire/
function mrdoob() {
  stopEffects()
  canvas.classList.toggle("hide", false)
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  let id = 52

  const cwidth = 72
  const cwidthhalf = cwidth / 2
  const cheight = 100
  const cheighthalf = cheight / 2

  const particles = []

  const Particle = function (id, x, y, sx, sy) {
    if (sx === 0) sx = 2

    const cx = (id % 13) * cwidth
    const cy = Math.floor(id / 13) * cheight

    this.update = function () {
      x += sx
      y += sy

      if (x < -cwidthhalf || x > canvas.width + cwidthhalf) {
        const index = particles.indexOf(this)
        particles.splice(index, 1)
        return false
      }

      if (y > canvas.height - cheighthalf) {
        y = canvas.height - cheighthalf
        sy = -sy * 0.85
      }

      sy += 0.98

      context.drawImage(
        image,
        cx,
        cy,
        cwidth,
        cheight,
        Math.floor(x - cwidthhalf),
        Math.floor(y - cheighthalf),
        cwidth,
        cheight,
      )

      return true
    }
  }

  const image = document.createElement("img")
  image.src = "cards.png"

  const throwCard = function (x, y) {
    id > 0 ? id-- : (id = 51)
    const particle = new Particle(
      id,
      x,
      y,
      Math.floor(Math.random() * 6 - 3) * 2,
      -Math.random() * 16,
    )
    particles.push(particle)
  }

  function onMouseMove(e) {
    e.preventDefault()
    throwCard(e.clientX, e.clientY)
  }

  // remembered so a new game can switch the effect off again
  const listen = (type, fn) => {
    document.addEventListener(type, fn, false)
    mrdoobListeners.push([type, fn])
  }

  listen("mousedown", (e) => {
    e.preventDefault()
    listen("mousemove", onMouseMove)
  })
  listen("mouseup", (e) => {
    e.preventDefault()
    throwCard(e.clientX, e.clientY)
    document.removeEventListener("mousemove", onMouseMove, false)
  })
  listen("touchstart", (e) => {
    e.preventDefault()
    for (let i = 0; i < e.changedTouches.length; i++) {
      throwCard(e.changedTouches[0].pageX, e.changedTouches[0].pageY)
    }
  })
  listen("touchmove", (e) => {
    e.preventDefault()
    for (let i = 0; i < e.touches.length; i++) {
      throwCard(e.touches[i].pageX, e.touches[i].pageY)
    }
  })

  function loop() {
    let i = 0
    let l = particles.length
    while (i < l) {
      particles[i].update() ? i++ : l--
    }

    rafId = requestAnimationFrame(loop)
  }

  loop()
}

/* MARK: hint
============= */

const HINT_VOICES = ["Clippy 93", "Deep Thought 93", "Your Uncle Gary", "The Solitaire Council", "A Card Counter"]
const HINT_WIN = ["Try this.", "Bold move. Do it.", "Even a pigeon would see this one.", "Trust me. I'm a paperclip."]
const HINT_NONE = [
  "I see no moves. Have you considered a career change?",
  "No moves. Deal again. Nobody will know.",
  "I've looked everywhere. I suggest crying.",
  "No moves left. Have you tried the Konami code?",
]

// Look for any legal drag, using the game's own rules
function findMove() {
  const names = Object.keys(state.piles)
  let best = null
  for (const from of names) {
    const cards = P(from).cards
    if (/^(f|done|discard)/.test(from)) continue // don't suggest taking cards back out of home
    for (let i = 0; i < cards.length; i++) {
      if (!cards[i].up || !V.canDrag?.(from, i)) continue
      const d = { from, index: i, cards: cards.slice(i) }
      for (const to of names) {
        if (to === from || !V.canDrop?.(d, to)) continue
        const empty = P(to).cards.length === 0
        if (empty && i === 0 && !/^[pk]/.test(from)) continue // moving a whole column to an empty one is pointless
        let score = 1
        if (/^(f|discard|waste)/.test(to) || V.id === "pyramid") score += 10
        if (/^c/.test(to)) score -= 3
        if (i > 0 && !cards[i - 1].up) score += 5 // uncovers a face-down card
        if (!best || score > best.score) best = { from, i, to, score }
      }
    }
  }
  return best
}

function hint() {
  if (busy) return
  const move = findMove()
  const voice = pick(V.hintVoices ?? HINT_VOICES)
  const fee = V.onHint?.() ?? ""
  render()
  if (!move) {
    const stock = state.piles.stock?.cards.length
    toast(`${voice}: ${stock ? "Click the stock. That's the whole hint." : pick(HINT_NONE)}${fee}`)
    if (stock) $('.pile[data-pile="stock"]').addClass("hint")
  } else {
    toast(`${voice}: ${pick(HINT_WIN)}${fee}`)
    $(`.pile[data-pile="${move.from}"] .cards[data-i="${move.i}"]`).addClass("hint")
    const target = $(`.pile[data-pile="${move.to}"]`)
    const top = target.children(".cards").last()
    ;(top.length > 0 ? top : target).addClass("hint")
  }
  setTimeout(() => $(".hint").removeClass("hint"), 2000)
}

/* MARK: Vegas
============== */

// Windows' Vegas scoring for Klondike: $52 to play, $5 back for every card
// you send home. Your debt is remembered between games, like in Windows.
// Spider's Three-Piece Suit keeps score in Style points instead.
let vegasOn = false
let homeSeen = 0
try {
  vegasOn = localStorage.getItem("solitude.vegas") === "on"
} catch {}

const homeCount = () => range("f", 4).reduce((sum, f) => sum + (P(f)?.cards.length ?? 0), 0)
const money = (n) => (n < 0 ? `-$${(-n).toLocaleString("en-US")}` : `$${n.toLocaleString("en-US")}`)
const points = (n) => `${n.toLocaleString("en-US")} pts`

const HOUSES = {
  vegas: {
    name: "Vegas",
    key: "solitude.bank",
    buyIn: 52,
    perCard: 5,
    format: money,
    home: homeCount,
    debt: [
      [-2000, "The house would like your car keys."],
      [-1000, "A man named Vinnie would like a word."],
      [-500, "Your credit line has been extended. Out of pity."],
      [-200, "The house thanks you for your continued support."],
      [-1, "Down already? Classic Vegas."],
    ],
    ahead: "Quit while you're ahead. You won't.",
    buyMessage: (b) => `Buy-in: $52. Balance: ${money(b)}.`,
    welcome: (b) => `Welcome to Vegas. Balance: ${money(b)}. Your next deal costs $52.`,
    leave: (b) => (b < 0 ? `You leave Vegas owing ${money(-b)}. Vegas remembers.` : "You leave Vegas. Vegas doesn't notice."),
  },
  style: {
    name: "Style",
    key: "solitude.style",
    buyIn: 52,
    perCard: 2,
    format: points,
    home: () => (P("done")?.cards.length ?? 0) * 13,
    debt: [
      [-1000, "Your tailor has repossessed the suit. You are now wearing a barrel."],
      [-500, "The fashion police have been notified."],
      [-200, "You look like you got dressed in the dark."],
      [-1, "Socks with sandals? Bold."],
    ],
    ahead: "Dapper. Simply dapper.",
    buyMessage: (b) => `Tailoring fee: 52 style points. Style: ${points(b)}.`,
    welcome: (b) => `Style scoring is on. Style: ${points(b)}. Each deal costs 52 points; every finished run earns 26.`,
    leave: (b) => (b < 0 ? `You leave with ${points(b)} of style. It shows.` : "You leave looking sharp."),
  },
}

const banks = {}
for (const [id, h] of Object.entries(HOUSES)) {
  try {
    banks[id] = Number(localStorage.getItem(h.key)) || 0
  } catch {
    banks[id] = 0
  }
}

// Which house is keeping score for the current game, if any
function houseId() {
  if (V.id.startsWith("klondike")) return "vegas"
  return V.house ?? null
}

function saveBank(id) {
  try {
    localStorage.setItem(HOUSES[id].key, String(banks[id]))
  } catch {}
}

function vegasBuyIn() {
  homeSeen = 0
  const id = houseId()
  if (!vegasOn || !id) return ""
  const h = HOUSES[id]
  banks[id] -= h.buyIn
  saveBank(id)
  const quip = h.debt.find(([limit]) => banks[id] <= limit)
  return `${h.buyMessage(banks[id])} ${quip ? quip[1] : h.ahead}`
}

// Called on every redraw: pays for every card sent home, takes it back on Undo
function vegasTally() {
  const id = houseId()
  if (!vegasOn || !id) return
  const home = HOUSES[id].home()
  if (home === homeSeen) return
  banks[id] += (home - homeSeen) * HOUSES[id].perCard
  homeSeen = home
  saveBank(id)
}

function vegasStatus() {
  if (!vegasOn) return ""
  const id = houseId()
  if (!id) return " · Vegas: Klondike & Three-Piece Suit only"
  return ` · ${HOUSES[id].name}: ${HOUSES[id].format(banks[id])}`
}

function setVegas(on) {
  vegasOn = Boolean(on)
  try {
    localStorage.setItem("solitude.vegas", vegasOn ? "on" : "off")
  } catch {}
  const id = houseId()
  const h = HOUSES[id ?? "vegas"]
  toast(vegasOn ? (id ? h.welcome(banks[id]) : "Vegas scoring is on for Klondike and Three-Piece Suit.") : h.leave(banks[id ?? "vegas"]))
  homeSeen = id ? HOUSES[id].home() : 0
  render()
}

/* MARK: boss key
================= */

// Hides the game behind a very boring spreadsheet
let bossEl = null
function bossKey() {
  if (bossEl) {
    bossEl.remove()
    bossEl = null
    window.onGameInfo?.(info())
    return
  }
  achieve("unlock", "solitude.boss")
  const cols = ["", "A", "B", "C", "D", "E", "F", "G"]
  const heads = ["Q3 TPS Reports", "Budget", "Actual", "Variance", "Synergy", "Paradigm", "Notes"]
  const notes = ["on track", "see memo", "circle back", "per Bob", "TBD", "leverage", "action item", "pending", "per Bob (again)"]
  let rows = `<tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr>`
  rows += `<tr><th>1</th>${heads.map((h) => `<td><b>${h}</b></td>`).join("")}</tr>`
  for (let r = 2; r <= 24; r++) {
    const budget = 1000 + Math.floor(Math.random() * 9000)
    const actual = budget + Math.floor(Math.random() * 2000 - 1000)
    rows += `<tr><th>${r}</th><td>Dept. ${100 + r}</td><td>${budget}</td><td>${actual}</td><td>${actual - budget}</td><td>${(Math.random() * 100).toFixed(1)}%</td><td>${Math.floor(Math.random() * 99)}</td><td>${pick(notes)}</td></tr>`
  }
  bossEl = $(`<div class="boss">
    <div class="boss-bar">File&nbsp;&nbsp; Edit&nbsp;&nbsp; View&nbsp;&nbsp; Insert&nbsp;&nbsp; Format&nbsp;&nbsp; Tools&nbsp;&nbsp; Data&nbsp;&nbsp; Window&nbsp;&nbsp; Help</div>
    <div class="boss-formula"><span>D2</span>=SUM(C2:C24)-SUM(B2:B24)</div>
    <table>${rows}</table>
  </div>`)
    .on("mousedown", () => bossKey())
    .appendTo("body")
  window.onGameInfo?.({ id: V.id, title: "TPS_REPORTS_Q3_FINAL_v2(1).XLS" })
}

/* MARK: cheats
=============== */

// Windows XP Solitaire: Alt+Shift+2 wins on the spot
function instantWin() {
  if (busy || state.won) return
  state.won = true
  if (daily) daily.cheated = true
  toast("You win! (Technically. Alt+Shift+2 worked in Windows XP too.)")
  achieve("unlock", "solitude.cheat")
  winGame()
  dailyCheck()
}

// Windows FreeCell: Ctrl+Shift+F10 asks Abort, Retry or Ignore
function abortRetryIgnore() {
  if (busy || state.won) return
  dialog((box, done) => {
    box.append(
      "<p><b>User-Friendly Debug Mode</b></p><p>Choose Abort to Win, Retry to Lose, or Ignore to Cancel.</p>",
    )
    $('<div class="sol-buttons">')
      .append(
        $("<button>Abort</button>").on("click", () => done("abort")),
        $("<button>Retry</button>").on("click", () => done("retry")),
        $("<button>Ignore</button>").on("click", () => done(null)),
      )
      .appendTo(box)
  }).then((choice) => {
    if (choice === "abort") {
      state.cheatWin = true
      if (daily) daily.cheated = true
      toast("Cheat armed. Your next move wins. Make it count. Or don't.")
    } else if (choice === "retry") {
      toast("You lose. As requested. Dealing a new game to hide the evidence.")
      setTimeout(newGame, 1500)
    }
  })
}

/* MARK: Konami
=============== */

// ↑ ↑ ↓ ↓ ← → ← → B A: x-ray vision, and 30 lives, like Contra
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
let konamiAt = 0
let lives = null // Contra lives, spent by Undo

function konami() {
  if (busy || peeking) return
  new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg").play().catch(() => {})
  lives = 30
  achieve("unlock", "solitude.konami")
  const instead = V.konami?.()
  if (instead) {
    render()
    $('<div class="konami-banner"><b>30 LIVES</b></div>')
      .appendTo("body")
      .on("animationend", function () {
        this.remove()
      })
    toast(instead)
    return
  }
  peeking = true
  render()
  $('<div class="konami-banner"><b>30 LIVES</b><span>X-RAY VISION · 3 SECONDS</span></div>')
    .appendTo("body")
    .on("animationend", function () {
      this.remove()
    })
  toast("Every card face up for 3 seconds, and 30 extra lives. Each Undo costs one. Please don't tell Microsoft.")
  setTimeout(() => {
    peeking = false
    if (!drag) render()
  }, 3000)
}

document.addEventListener("keydown", (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
  konamiAt = key === KONAMI[konamiAt] ? konamiAt + 1 : key === KONAMI[0] ? 1 : 0
  if (konamiAt < KONAMI.length) return
  konamiAt = 0
  konami()
})

// The boss key also closes with Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && bossEl) bossKey()
})

/* MARK: start
============== */

function resizeCanvas() {
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
}

let resizeTimer
window.addEventListener("resize", () => {
  resizeCanvas()
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => !drag && render(), 100)
})

let saved
try {
  saved = localStorage.getItem("solitude.variant")
} catch {}
V = (VARIANTS[saved] ?? VARIANTS["klondike-1"])()
newGame()

const solitude = {
  newGame,
  retry: klondike,
  undo,
  setVariant,
  chooseGame,
  hint,
  bossKey,
  instantWin,
  abortRetryIgnore,
  konami,
  playWithFriend,
  showDaily,
  showHelp: () => showHelp(),
  showDailyHelp,
  animations: () => animationsOn,
  setAnimations,
  cardBacks: () => CARD_BACKS,
  cardBack: () => cardBack,
  setCardBack,
  vegas: () => vegasOn,
  setVegas,
  variant: () => V.id,
  info,
  size: () => [V.width, V.height],
  canUndo: () => undoStack.length > 0,
  debug: {
    get state() {
      return state
    },
    get variant() {
      return V
    },
    render,
    act,
    findMove,
    moveCards,
    challengesFor,
    tripeaksSolvable,
    pyramidSolvable,
  },
}

// @ts-ignore
window.solitude = solitude
// @ts-ignore
window.newGame = newGame
// @ts-ignore
window.klondike = klondike
// @ts-ignore
window.winGame = winGame
// @ts-ignore
window.mrdoob = mrdoob

export {
  newGame, //
  winGame,
  klondike,
  mrdoob,
  setVariant,
  undo,
}
