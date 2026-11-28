/*
  Solvers for Daily Challenges: "Solve" and "Board" challenges only use
  deals these can win, like Microsoft's guaranteed-winnable dailies.

  Cards are numbers: suit * 13 + (rank - 1), with suits in cards.png order
  (0 ♥, 1 ♦, 2 ♣, 3 ♠). Each solver gives up after `limit` positions and
  returns false, so a deal it can't prove winnable is never used.
*/

const suitOf = (c) => (c / 13) | 0
const rankOf = (c) => (c % 13) + 1
const red = (c) => suitOf(c) < 2

class TooHard extends Error {}

/* MARK: Klondike
================= */

// Draw 1 with unlimited passes: every stock card can be reached by
// cycling, so the stock is treated as a set of available cards.
export function solveKlondike(columns, stock, limit = 60000) {
  const start = {
    cols: columns.map((c) => ({ down: [...c.down], up: [...c.up] })),
    talon: [...stock],
    home: [0, 0, 0, 0],
  }
  const seen = new Set()
  let nodes = 0

  const copy = (s) => ({
    cols: s.cols.map((c) => ({ down: c.down.slice(), up: c.up.slice() })),
    talon: s.talon.slice(),
    home: s.home.slice(),
  })
  const flip = (col) => {
    if (col.up.length === 0 && col.down.length > 0) col.up.push(col.down.pop())
  }
  const canHome = (s, c) => s.home[suitOf(c)] === rankOf(c) - 1
  const safe = (s, c) => {
    const r = rankOf(c)
    if (r <= 2) return true
    const opposite = red(c) ? [2, 3] : [0, 1]
    return opposite.every((o) => s.home[o] >= r - 1)
  }
  const fits = (top, c) => (top === undefined ? rankOf(c) === 13 : red(top) !== red(c) && rankOf(top) === rankOf(c) + 1)
  const isEmpty = (col) => col.up.length === 0 && col.down.length === 0

  function autoplay(s) {
    let moved = true
    while (moved) {
      moved = false
      for (const col of s.cols) {
        const c = col.up.at(-1)
        if (c !== undefined && canHome(s, c) && safe(s, c)) {
          col.up.pop()
          s.home[suitOf(c)]++
          flip(col)
          moved = true
        }
      }
      for (let i = 0; i < s.talon.length; i++) {
        const c = s.talon[i]
        if (canHome(s, c) && safe(s, c)) {
          s.talon.splice(i--, 1)
          s.home[suitOf(c)]++
          moved = true
        }
      }
    }
  }

  function* moves(s) {
    // tableau card home
    for (let i = 0; i < 7; i++) {
      const c = s.cols[i].up.at(-1)
      if (c !== undefined && canHome(s, c)) {
        const n = copy(s)
        n.cols[i].up.pop()
        n.home[suitOf(c)]++
        flip(n.cols[i])
        yield n
      }
    }
    // tableau runs: a whole run (to uncover or empty a column), or part of
    // a run when that frees a card that can go home
    for (let i = 0; i < 7; i++) {
      const from = s.cols[i]
      for (let k = 0; k < from.up.length; k++) {
        if (k > 0 && !canHome(s, from.up[k - 1])) continue
        const c = from.up[k]
        for (let j = 0; j < 7; j++) {
          if (j === i) continue
          const to = s.cols[j]
          if (isEmpty(to)) {
            if (rankOf(c) !== 13 || (k === 0 && from.down.length === 0)) continue
          } else if (!fits(to.up.at(-1), c)) continue
          const n = copy(s)
          n.cols[j].up.push(...n.cols[i].up.splice(k))
          flip(n.cols[i])
          yield n
          if (isEmpty(to)) break // any empty column is as good as another
        }
      }
    }
    // stock card home, then stock card onto the tableau
    for (let t = 0; t < s.talon.length; t++) {
      const c = s.talon[t]
      if (canHome(s, c)) {
        const n = copy(s)
        n.talon.splice(t, 1)
        n.home[suitOf(c)]++
        yield n
      }
    }
    for (let t = 0; t < s.talon.length; t++) {
      const c = s.talon[t]
      for (let j = 0; j < 7; j++) {
        const to = s.cols[j]
        if (isEmpty(to) ? rankOf(c) !== 13 : !fits(to.up.at(-1), c)) continue
        const n = copy(s)
        n.talon.splice(t, 1)
        n.cols[j].up.push(c)
        yield n
        if (isEmpty(to)) break
      }
    }
  }

  function dfs(s) {
    autoplay(s)
    if (s.home.every((h) => h === 13)) return true
    const key =
      s.home.join() + "|" + s.cols.map((c) => c.down.length + ":" + c.up.join(".")).join("/") + "|" + s.talon.slice().sort((a, b) => a - b).join(".")
    if (seen.has(key)) return false
    seen.add(key)
    if (++nodes > limit) throw new TooHard()
    for (const n of moves(s)) if (dfs(n)) return true
    return false
  }

  try {
    return dfs(start)
  } catch (e) {
    if (e instanceof TooHard) return false
    throw e
  }
}

/* MARK: TriPeaks
================= */

// board: ranks of the tableau cards; coveredBy: for each spot, the spots
// covering it; stock: ranks in drawing order; waste: the starting card
export function solveTriPeaks(board, coveredBy, stock, waste, limit = 400000, trace = null) {
  const full = 2 ** board.length - 1
  const bit = board.map((_, i) => 2 ** i)
  const seen = new Set()
  let nodes = 0

  const free = (mask, i) => !(mask & bit[i]) && coveredBy[i].every((j) => mask & bit[j])
  const fits = (a, b) => {
    const d = Math.abs(a - b)
    return d === 1 || d === 12
  }

  function dfs(mask, drawn, top) {
    if (mask === full) return true
    const key = mask * 64 * 16 + drawn * 16 + top
    if (seen.has(key)) return false
    seen.add(key)
    if (++nodes > limit) throw new TooHard()
    for (let i = 0; i < board.length; i++) {
      if (free(mask, i) && fits(board[i], top) && dfs(mask | bit[i], drawn, board[i])) {
        trace?.unshift({ play: i })
        return true
      }
    }
    if (drawn < stock.length && dfs(mask, drawn + 1, stock[drawn])) {
      trace?.unshift({ draw: true })
      return true
    }
    return false
  }

  try {
    return dfs(0, 0, waste)
  } catch (e) {
    if (e instanceof TooHard) return false
    throw e
  }
}

/* MARK: Pyramid
================ */

// pyramid: 28 ranks, row by row; stock: ranks in drawing order. Pairs add
// up to 13, Kings go alone, only the top of the waste is playable, and the
// stock can be gone through `passes` times.
export function solvePyramid(pyramid, stock, passes = 3, limit = 150000, trace = null) {
  const spots = []
  for (let r = 0; r < 7; r++) for (let c = 0; c <= r; c++) spots.push({ r, c })
  const at = (r, c) => (r * (r + 1)) / 2 + c
  const coveredBy = spots.map(({ r, c }) => (r === 6 ? [] : [at(r + 1, c), at(r + 1, c + 1)]))
  const bit = (i) => 2 ** i
  const FULL = 2 ** 28 - 1
  const seen = new Map() // pyramid mask → positions of the stock already tried
  let nodes = 0

  const free = (mask, i) => !(mask & bit(i)) && coveredBy[i].every((j) => mask & bit(j))

  // the waste's top card: the last card drawn that hasn't been paired away
  function wasteTop(gone, pos) {
    for (let t = pos - 1; t >= 0; t--) if (!(gone & bit(t))) return t
    return -1
  }

  function dfs(mask, gone, pos, left) {
    if (mask === FULL) return true
    let tried = seen.get(mask)
    if (!tried) seen.set(mask, (tried = new Set()))
    const key = gone * 128 + pos * 4 + left
    if (tried.has(key)) return false
    tried.add(key)
    if (++nodes > limit) throw new TooHard()

    const frees = []
    for (let i = 0; i < 28; i++) if (free(mask, i)) frees.push(i)

    const did = (move, ok) => {
      if (ok) trace?.unshift(move)
      return ok
    }

    // Kings always go: there's never a reason to keep one
    for (const i of frees) if (pyramid[i] === 13) return did({ king: i }, dfs(mask | bit(i), gone, pos, left))
    const w = wasteTop(gone, pos)
    if (w >= 0 && stock[w] === 13) return did({ wasteKing: true }, dfs(mask, gone | bit(w), pos, left))

    for (let a = 0; a < frees.length; a++) {
      for (let b = a + 1; b < frees.length; b++) {
        const i = frees[a]
        const j = frees[b]
        if (pyramid[i] + pyramid[j] === 13 && dfs(mask | bit(i) | bit(j), gone, pos, left)) return did({ pair: [i, j] }, true)
      }
    }
    if (w >= 0) {
      for (const i of frees) {
        if (pyramid[i] + stock[w] === 13 && dfs(mask | bit(i), gone | bit(w), pos, left)) return did({ wastePair: i }, true)
      }
    }
    // draw the next card, or start another pass
    let next = pos
    while (next < stock.length && gone & bit(next)) next++
    if (next < stock.length) return did({ draw: true }, dfs(mask, gone, next + 1, left))
    return left > 1 && did({ recycle: true }, dfs(mask, gone, 0, left - 1))
  }

  try {
    return dfs(0, 0, 0, passes)
  } catch (e) {
    if (e instanceof TooHard) return false
    throw e
  }
}
