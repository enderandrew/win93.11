// Bounded, inert visual overlays. Never clone a live application or iframe.
export function displayAllowed() {
  return !document.hidden && !globalThis.sys42?.safeMode && !globalThis.os?.safeMode &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches && !globalThis.document?.documentElement?.classList?.contains?.('w93-reduced-motion')
}
export const VISUAL_BUDGETS = Object.freeze({
  low: { dpr: 1, pixels: 2_073_600, particles: 160, density: .3 },
  medium: { dpr: 1.5, pixels: 4_147_200, particles: 400, density: .6 },
  high: { dpr: 2, pixels: 8_294_400, particles: 900, density: 1 },
})
export function visualQuality(preference = "auto") {
  if (globalThis.sys42?.safeMode || globalThis.os?.safeMode || matchMedia('(prefers-reduced-motion: reduce)').matches || globalThis.document?.documentElement?.classList?.contains?.('w93-reduced-motion') || preference === 'off') return 'off'
  if (Object.hasOwn(VISUAL_BUDGETS, preference)) return preference
  if ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4) return 'low'
  return innerWidth * innerHeight * (devicePixelRatio || 1) ** 2 > 8_294_400 ? 'medium' : 'high'
}
const incinerations = new Set()
export function cancelIncinerations() { for (const stop of incinerations) stop(false) }
export function incinerate(el, allowed = displayAllowed) {
  if (!allowed() || !el?.isConnected || typeof el.animate !== 'function') return Promise.resolve(false)
  return new Promise(resolve => {
    let animation, timer, done = false
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const stop = completed => {
      if (done) return; done = true
      clearTimeout(timer); animation?.cancel(); incinerations.delete(stop)
      document.removeEventListener('visibilitychange', abort); window.removeEventListener('ui:screensaver.start', abort)
      motion.removeEventListener?.('change', abort); el.removeEventListener('ui:dialog.destroy', abort)
      if (completed) announceEffect('incineration')
      resolve(completed)
    }
    const abort = () => stop(false)
    try {
      animation = el.animate([
        { clipPath: 'inset(0 0 0 0)', filter: 'none', opacity: 1 },
        { clipPath: 'inset(0 0 45% 0)', filter: 'sepia(.8) saturate(1.8)', opacity: .9, offset: .5 },
        { clipPath: 'inset(0 0 100% 0)', filter: 'sepia(1) brightness(.4)', opacity: 0 },
      ], { duration: 650, easing: 'ease-in', fill: 'forwards' })
      incinerations.add(stop)
      document.addEventListener('visibilitychange', abort); window.addEventListener('ui:screensaver.start', abort)
      motion.addEventListener?.('change', abort); el.addEventListener('ui:dialog.destroy', abort)
      timer = setTimeout(abort, 950)
      animation.finished.then(() => stop(allowed()), abort)
    } catch { stop(false) }
  })
}
export function announceEffect(id) {
  window.dispatchEvent(new CustomEvent('ui:visual.effect', { detail: { id } }))
}
export function createOverlay(className, css) {
  const el = document.createElement('div')
  el.className = className
  el.setAttribute('aria-hidden', 'true')
  el.inert = true
  el.style.cssText = `position:fixed;pointer-events:none;overflow:hidden;z-index:2147482000;${css}`
  document.body.append(el)
  return el
}
let crt
export function syncCRT(enabled) {
  if (!enabled || !displayAllowed()) { crt?.remove(); crt = undefined; return false }
  if (crt?.isConnected) return true
  crt = createOverlay('ui-crt-display', 'inset:0;background:repeating-linear-gradient(0deg,#0003 0px,#0003 1px,transparent 1px,transparent 4px),repeating-linear-gradient(90deg,#ff424208 0px,#ff424208 1px,#62ff7208 1px,#62ff7208 2px,#638aff08 2px,#638aff08 3px),radial-gradient(ellipse at center,transparent 55%,#0005 100%);box-shadow:inset 0 0 35px #0005;')
  return true
}
let stopMeltdown
export function cancelMeltdown() { stopMeltdown?.() }
export function gpuMeltdown(target, allowed = displayAllowed) {
  if (!allowed() || !target?.isConnected) return false
  cancelMeltdown()
  const r = target.getBoundingClientRect()
  if (!r.width || !r.height) return false
  const el = createOverlay('ui-gpu-meltdown', `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;contain:strict;`)
  // Static, subdued corruption bars; no flicker or brightness cycling.
  for (let i = 0; i < 9; i++) {
    const bar = document.createElement('div')
    bar.style.cssText = `position:absolute;left:${(i*17)%55}%;top:${8+i*10}%;width:${35+(i*13)%45}%;height:${2+i%3}%;background:${['#548a91','#8d516e','#373e52'][i%3]};opacity:.65;`
    el.append(bar)
  }
  const label = document.createElement('div')
  label.textContent = 'GPU.EXE — simulated graphics malfunction'
  label.style.cssText = 'position:absolute;bottom:4px;left:4px;background:#202030;color:#fff;padding:4px;font:12px monospace'
  el.append(label)
  let timer
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const stop = () => {
    clearTimeout(timer); el.remove(); document.removeEventListener('visibilitychange', stop)
    window.removeEventListener('ui:screensaver.start', stop); window.removeEventListener('resize', stop); motion.removeEventListener?.('change', stop)
    target.removeEventListener('ui:dialog.destroy', stop); target.removeEventListener('ui:dialog.close', stop); target.removeEventListener('ui:dialog.drag-start', stop)
    if (stopMeltdown === stop) stopMeltdown = undefined
  }
  stopMeltdown = stop
  document.addEventListener('visibilitychange', stop)
  window.addEventListener('ui:screensaver.start', stop); window.addEventListener('resize', stop)
  motion.addEventListener?.('change', stop)
  target.addEventListener('ui:dialog.destroy', stop); target.addEventListener('ui:dialog.close', stop); target.addEventListener('ui:dialog.drag-start', stop)
  timer = setTimeout(stop, 1400)
  announceEffect('meltdown')
  return true
}

// Pure bounded trajectory: time in seconds, coordinates in pixels.
export function bouncePosition(t, x, y, vx, width, height, floor) {
  const span = Math.max(1, width)
  const phase = ((x + vx*t) % (2*span) + 2*span) % (2*span)
  const px = phase <= span ? phase : 2*span-phase
  const base = Math.max(0, floor-height), top = Math.min(base, Math.max(0,y))
  const gravity = 2400
  const fall = Math.sqrt(2*(base-top)/gravity)
  if (t <= fall) return { x: px, y: Math.min(base,top+gravity*t*t/2) }
  let remaining=t-fall, velocity=Math.min(1250,Math.max(200,gravity*fall*.72))
  for (let i=0; i<10; i++) {
    const duration=2*velocity/gravity
    if (remaining<=duration) return { x:px, y:Math.max(0,base-velocity*remaining+gravity*remaining*remaining/2) }
    remaining-=duration; velocity*=.72
  }
  return {x:px,y:base}
}
function fallbackSnapshot(win) {
  const label = String(win.label || win.title || 'Windows 93.11').slice(0,80).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><rect width="300" height="200" fill="#c0c0c0" stroke="#444" stroke-width="3"/><rect x="4" y="4" width="292" height="25" fill="#143e8a"/><text x="9" y="20" fill="#fff" font-family="sans-serif" font-size="12">${label}</text><rect x="12" y="42" width="276" height="144" fill="#e5e5e5"/><text x="150" y="120" text-anchor="middle" font-family="monospace" font-size="16" fill="#555">Windows 93.11</text></svg>`)
}
const SVG_DATA = 'data:image/svg+xml;charset=utf-8,'
function compactImage(src) {
  // Many trail nodes share the same short object URL instead of repeatedly
  // assigning a potentially megabyte-sized encoded SVG attribute.
  if (src.startsWith(SVG_DATA)) {
    try {
      const url = URL.createObjectURL(new Blob([decodeURIComponent(src.slice(SVG_DATA.length))], {type:'image/svg+xml'}))
      return { src:url, dispose:()=>URL.revokeObjectURL(url) }
    } catch {}
  }
  return {src, dispose:()=>{}}
}
export function solitaireShutdown(windows, snapshot, { allowed = displayAllowed, quality = 'medium' } = {}) {
  if (quality === 'off' || !allowed()) return Promise.resolve(false)
  const max = quality === 'low' ? 2 : quality === 'high' ? 6 : 4
  const cards = []
  let bytes = 0, attempts = 0
  for (const win of windows) {
    if (cards.length >= max || !allowed()) break
    if (!win.isConnected || win.minimized || win.dataset?.willDisconnect || win.classList.contains('hide') || win.classList.contains('ui-dialog-shutdown')) continue
    const r = win.getBoundingClientRect()
    if (!r.width || !r.height) continue
    if (++attempts > max*2) break
    let src
    try { src = snapshot(win) } catch {}
    if (typeof src !== "string" || !src.startsWith("data:image/") || bytes + src.length*2 > 6*1024*1024) src = fallbackSnapshot(win)
    if (bytes + src.length*2 > 6*1024*1024) continue
    bytes += src.length*2
    const scale = Math.min(1, 300/r.width, 200/r.height)
    cards.push({src, x:r.left, y:r.top, w:r.width*scale, h:r.height*scale})
  }
  if (!cards.length) return Promise.resolve(false)
  if (!allowed()) return Promise.resolve(false)
  const layer = createOverlay('ui-solitaire-shutdown', 'inset:0;contain:strict;')
  const resources = cards.map(c => compactImage(c.src))
  cards.forEach((c,i) => { c.src = resources[i].src })
  const nodes = cards.map((c) => {
    const img = document.createElement('img'); img.src = c.src; img.alt = ''
    img.style.cssText = `position:absolute;left:0;top:0;width:${c.w}px;height:${c.h}px;box-shadow:2px 3px 6px #0008;`
    img.style.transform = `translate(${c.x}px,${c.y}px)`
    layer.append(img); return img
  })
  return new Promise(resolve => {
    let raf, timer, done = false, start, lastTrail = -1
    const trails = []
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const stop = (completed = false) => {
      if (done) return; done = true
      cancelAnimationFrame(raf); clearTimeout(timer); layer.remove()
      for (const resource of resources) resource.dispose()
      document.removeEventListener('visibilitychange', abort); window.removeEventListener('ui:screensaver.start', abort)
      motion.removeEventListener?.('change', abort); window.removeEventListener('resize', abort)
      if (completed) announceEffect('solitaire')
      resolve(completed)
    }
    const abort = () => stop(false)
    document.addEventListener('visibilitychange', abort); window.addEventListener('ui:screensaver.start', abort)
    motion.addEventListener?.('change', abort)
    window.addEventListener('resize', abort)
    const tick = now => {
      if (!allowed()) return stop(false)
      start ??= now
      const t = (now-start)/1000
      if (t >= 1.65) return stop(true)
      const stamp = Math.floor(t*8)
      cards.forEach((c,i) => {
        const pos = bouncePosition(t,c.x,c.y,(i%2?-1:1)*(160+i*43),innerWidth-c.w,c.h,innerHeight)
        nodes[i].style.transform = `translate(${pos.x}px,${pos.y}px)`
        if (stamp !== lastTrail) {
          const copy = document.createElement('img'); copy.src = c.src; copy.alt = ''
          copy.style.cssText = `position:absolute;left:0;top:0;width:${c.w}px;height:${c.h}px;transform:translate(${pos.x}px,${pos.y}px);opacity:.42;`
          layer.insertBefore(copy,nodes[0]); trails.push(copy)
          if (trails.length > 24) trails.shift().remove()
        }
      })
      lastTrail = stamp; raf = requestAnimationFrame(tick)
    }
    timer = setTimeout(() => stop(false), 2000)
    raf = requestAnimationFrame(tick)
  })
}
