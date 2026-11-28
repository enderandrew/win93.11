// Decorative refreshes do not need a live interval in a background tab.
// Resume with a fresh value, and release the visibility listener on disposal.
export function visibleInterval(callback, ms, { active = () => true } = {}) {
  let timer
  let disposed = false
  function pause() {
    clearInterval(timer)
    timer = undefined
  }
  function tick() {
    if (disposed) return
    if (!active()) return dispose()
    if (!document.hidden) callback()
  }
  function sync() {
    pause()
    if (disposed) return
    if (!active()) return dispose()
    if (document.hidden) return
    tick()
    if (!disposed) timer = setInterval(tick, ms)
  }
  function dispose() {
    disposed = true
    pause()
    document.removeEventListener("visibilitychange", sync)
  }
  document.addEventListener("visibilitychange", sync)
  try { sync() } catch (err) { dispose(); throw err }
  return dispose
}

// Observe only the window's ancestor chain, not mutations in application DOMs.
// A component can be moved between workspaces; rebind when it is reparented.
export function watchDisconnect(el, callback) {
  let ancestors = []
  const observer = new MutationObserver(check)
  function check() {
    if (!el.isConnected) { observer.disconnect(); callback(); return }
    const next = []
    for (let parent = el.parentNode ?? el.parentElement; parent; parent = parent.parentNode ?? parent.parentElement) next.push(parent)
    if (next.length === ancestors.length && next.every((node, i) => node === ancestors[i])) return
    observer.disconnect()
    ancestors = next
    for (const node of ancestors) observer.observe(node, { childList: true })
  }
  check()
  return () => observer.disconnect()
}
