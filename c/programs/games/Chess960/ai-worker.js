// Runs the computer player off the main thread so the window stays
// responsive while it thinks.
import { Chess } from "./js/chess.js"
import { bestMove } from "./ai.js"

self.addEventListener("message", ({ data }) => {
  const { id, fen, depth, options, variant } = data
  let move = null
  try {
    move = bestMove(new Chess(fen, { variant }), depth, options)
  } catch (err) {
    console.error(err)
  }
  self.postMessage({ id, move })
})
