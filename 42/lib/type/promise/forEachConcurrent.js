// Bounded worker pool. Stop assigning work after a failure, but wait for
// active jobs to settle before returning (especially important for moves).
export async function forEachConcurrent(items, limit, fn) {
  let next = 0
  let failed = false
  let error
  async function worker() {
    while (!failed && next < items.length) {
      const i = next++
      try { await fn(items[i], i) }
      catch (err) {
        if (!failed) { failed = true; error = err }
      }
    }
  }
  const count = Math.max(1, Math.min(items.length, Math.floor(limit) || 1))
  await Promise.all(Array.from({ length: count }, worker))
  if (failed) throw error
}
