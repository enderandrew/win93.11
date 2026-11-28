// Computer player: minimax with alpha-beta pruning on chess.js's internal
// move objects (much faster than SAN strings), captures searched first.
// Used by ai-worker.js, and directly by script.js if workers aren't available.
//
// Variant-aware: each variant changes what "good" means —
//   Losing Chess   fewer pieces is better
//   Atomic         normal material, but explosions are part of the moves
//   Three-check    each check given is worth a lot
//   King of the Hill  kings are pulled toward the centre
//   Horde          normal material; wiping out the horde wins
// and the search stops at variant wins (exploded king, third check, …).
//
// options.generous (difficulty 0): plays to LOSE material — the search
// simply roots for the other side.

const VALUES = { p: 10, n: 30, b: 30, r: 50, q: 90, k: 900 }
// In Losing Chess the king is an ordinary piece
const ANTI_VALUES = { p: 10, n: 30, b: 30, r: 50, q: 90, k: 30 }
const MATE = 100_000
const CHECK_VALUE = 45 // Three-check: one check ≈ half a queen

function material(game) {
  const values = game._variant === "antichess" ? ANTI_VALUES : VALUES
  const board = game._board
  let score = 0
  for (let i = 0; i < 128; i++) {
    if (i & 0x88) {
      i += 7
      continue
    }
    const piece = board[i]
    if (piece) score += piece.color === "w" ? values[piece.type] : -values[piece.type]
  }
  return score
}

// distance (in king moves) from a 0x88 square to the nearest centre square
function hillDistance(sq) {
  const file = sq & 0xf
  const rank = sq >> 4
  const df = file < 3 ? 3 - file : file > 4 ? file - 4 : 0
  const dr = rank < 3 ? 3 - rank : rank > 4 ? rank - 4 : 0
  return Math.max(df, dr)
}

// White-positive score of a position that isn't decided yet
function evaluate(game) {
  let score = material(game)
  switch (game._variant) {
    case "antichess":
      return -score // shedding material is the goal
    case "threeCheck":
      score += (game._checks.w - game._checks.b) * CHECK_VALUE
      break
    case "kingOfTheHill": {
      const { w, b } = game._kings
      if (w !== -1) score += (3 - hillDistance(w)) * 12
      if (b !== -1) score -= (3 - hillDistance(b)) * 12
      break
    }
  }
  return score
}

// Winner if a variant rule has already ended the game ("w"/"b"), else null
function variantWinner(game) {
  if (!game._variantDecided()) return null
  switch (game._variant) {
    case "atomic":
      return game._kings.w === -1 ? "b" : "w"
    case "threeCheck":
      return game._checks.w >= 3 ? "w" : "b"
    case "kingOfTheHill":
      return game._kings.w !== -1 && hillDistance(game._kings.w) === 0 ? "w" : "b"
    case "horde":
      return "b"
    case "antichess":
      return game._turn // out of pieces = you win
  }
  return null
}

// Winner when the side to move has no legal moves ("draw" for stalemate)
function noMovesResult(game) {
  if (game._variant === "antichess") return game._turn
  if (game._isKingAttacked(game._turn)) return game._turn === "w" ? "b" : "w"
  return "draw"
}

// captures (most valuable victim first) and promotions before quiet moves
function ordered(moves) {
  for (let i = moves.length - 1; i > 0; i--) {
    // light shuffle so equal moves vary from game to game
    const j = Math.floor(Math.random() * (i + 1))
    ;[moves[i], moves[j]] = [moves[j], moves[i]]
  }
  const key = (m) =>
    (m.captured ? VALUES[m.captured] * 10 - VALUES[m.piece] : 0) +
    (m.promotion ? VALUES[m.promotion] * 10 : 0)
  return moves.sort((a, b) => key(b) - key(a))
}

/**
 * ctx.root  colour we're choosing a move for
 * ctx.want  +1 to win, -1 to lose on purpose (generous)
 */
function score(ctx, winner, depth) {
  if (winner === "draw") return 0
  const good = winner === ctx.root ? 1 : -1
  return good * ctx.want * (MATE + depth) // prefer quicker results
}

function search(game, depth, alpha, beta, maximizing, ctx) {
  const winner = variantWinner(game)
  if (winner) return score(ctx, winner, depth)

  if (depth === 0) {
    const sign = ctx.root === "w" ? 1 : -1
    return evaluate(game) * sign * ctx.want
  }

  const moves = ordered(game._moves({ legal: true }))
  if (moves.length === 0) return score(ctx, noMovesResult(game), depth)

  if (maximizing) {
    let best = -Infinity
    for (const move of moves) {
      game._makeMove(move)
      best = Math.max(best, search(game, depth - 1, alpha, beta, false, ctx))
      game._undoMove()
      alpha = Math.max(alpha, best)
      if (beta <= alpha) break
    }
    return best
  }

  let best = Infinity
  for (const move of moves) {
    game._makeMove(move)
    best = Math.min(best, search(game, depth - 1, alpha, beta, true, ctx))
    game._undoMove()
    beta = Math.min(beta, best)
    if (beta <= alpha) break
  }
  return best
}

function rootMoves(game, options) {
  let moves = game._moves({ legal: true })
  // Pawn Union strike: no pawn moves, unless there is nothing else
  if (options?.noPawns) {
    const others = moves.filter((m) => m.piece !== "p")
    if (others.length > 0) moves = others
  }
  return ordered(moves)
}

function pretty(game, move) {
  if (!move) return null
  const { san, from, to, promotion } = game._makePretty(move)
  return { san, from, to, promotion }
}

function choose(game, depth, options, want, pickLowest = false) {
  const ctx = { root: game._turn, want }
  let best = pickLowest ? Infinity : -Infinity
  let found = null

  for (const move of rootMoves(game, options)) {
    game._makeMove(move)
    const value = pickLowest
      ? search(game, depth - 1, -Infinity, Infinity, false, ctx)
      : search(game, depth - 1, best, Infinity, false, ctx)
    game._undoMove()
    if (found === null || (pickLowest ? value < best : value > best)) {
      best = value
      found = move
    }
  }

  return pretty(game, found)
}

/**
 * Best move for the side to move.
 * @param {import("./js/chess.js").Chess} game
 * @param {number} depth  difficulty level (plies); 0 = generous
 * @param {{noPawns?: boolean, generous?: boolean}} [options]
 * @returns {{san: string, from: string, to: string, promotion?: string} | null}
 */
export function bestMove(game, depth, options = {}) {
  const generous = options.generous || depth <= 0
  // generous: look 2 plies ahead so it can see what it's giving away
  return choose(game, generous ? 2 : depth, options, generous ? -1 : 1)
}

/**
 * The move that does the most damage to the side playing it, assuming
 * the opponent replies well. Powers the "Deep Blue 93" hint.
 */
export function worstMove(game, depth = 2, options) {
  return choose(game, depth, options, 1, true)
}
