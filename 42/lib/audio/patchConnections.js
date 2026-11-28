const FADE = 0.005
const connections = new WeakMap()

function isStopped(context) {
  return context.state !== "running" && !("startRendering" in context)
}

/**
 * Run cleanup after the patch fade, using audio time rather than wall time.
 * @param {BaseAudioContext} context
 * @param {() => void} callback
 */
export function afterPatchFade(context, callback) {
  if (isStopped(context)) {
    queueMicrotask(callback)
    return
  }
  const timer = new ConstantSourceNode(context)
  timer.onended = callback
  timer.start()
  timer.stop(context.currentTime + FADE)
  return timer
}

function ramp(route, value) {
  const now = route.node.context.currentTime
  const param = route.node.gain
  const progress = route.end > now ? (now - route.start) / FADE : 1
  const current = route.from + (route.to - route.from) * progress
  param.cancelScheduledValues(now)
  param.setValueAtTime(current, now)
  param.linearRampToValueAtTime(value, now + FADE)
  route.from = current
  route.to = value
  route.start = now
  route.end = now + FADE
}

function release(source, target, routes, route) {
  // An app may already have disconnected its own node during teardown.
  try {
    source.disconnect(route.node)
  } catch {}
  route.node.disconnect()
  routes.delete(target)
}

/**
 * Connect a patch route, fading only its own gain over five milliseconds.
 * @param {AudioNode} source
 * @param {AudioNode | AudioParam} target
 * @param {boolean} [immediate]
 */
export function connectPatch(source, target, immediate = false) {
  let routes = connections.get(source)
  if (!routes) connections.set(source, (routes = new Map()))
  let route = routes.get(target)
  if (route) {
    if (route.active) return target
    if (route.timer) route.timer.onended = null
    route.active = true
    ramp(route, 1)
    return target
  }
  const node = new GainNode(source.context, { gain: immediate ? 1 : 0 })
  node.connect(target)
  source.connect(node)
  route = { node, active: true, from: node.gain.value, to: node.gain.value }
  routes.set(target, route)
  if (!immediate) ramp(route, 1)
  return target
}

/**
 * Fade and release a route; reconnecting during the fade reuses its gain.
 * @param {AudioNode} source
 * @param {AudioNode | AudioParam} [target]
 * @param {{immediate?: boolean, fade?: boolean}} [options]
 */
export function disconnectPatch(
  source,
  target,
  { immediate = false, fade = true } = {},
) {
  const routes = connections.get(source)
  if (!routes) return
  for (const [destination, route] of routes) {
    if (target && destination !== target) continue
    if (!route.active && !immediate) continue
    if (route.timer) route.timer.onended = null
    route.active = false
    if (immediate || isStopped(source.context)) {
      release(source, destination, routes, route)
    } else {
      if (fade) ramp(route, 0)
      route.timer = afterPatchFade(source.context, () =>
        release(source, destination, routes, route),
      )
    }
  }
}
