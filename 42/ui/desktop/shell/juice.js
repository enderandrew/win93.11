// Juice: the finishing touches that make Windows 93.11 feel alive.
//
// - windows open and close with more animations (on top of animate.css's),
//   each leaving a trail of particles, with a swoosh panned to where it is
// - every drag gets a random effect: wobbly, jelly, swing, ghosts, sparkles,
//   on fire or rainbow
// - let go of a window mid-fling and it keeps flying, bouncing off the edges
// - close windows fast enough and you get an arcade combo announcer
// - Effects > Do a Barrel Roll, Effects > Earthquake
//
// The swoosh is the scheme's --Sound-Swoosh, or swoosh.ogg in the Windows 93
// scheme folder. Settings live in localStorage ("w93.juice"), and the title
// bar menu's Effects > Juice submenu changes them.

import { announceEffect, cancelIncinerations, cancelMeltdown, gpuMeltdown, incinerate, syncCRT, visualQuality, VISUAL_BUDGETS } from "./displayEffects.js"
import { mixer } from "../../../lib/audio/mixer.js"
import { cssVar } from "../../../lib/cssom/cssVar.js"

const STORE = "w93.juice"
const SWOOSH = "/c/users/windows93/interface/themes/windows9x/schemes/Windows 93/swoosh.ogg"

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)")

const DEFAULTS = {
  quality: "auto",
  crt: false,
  solitaireShutdown: true,
  closeEffect: "random",
  drag: motionPreference.matches ? "off" : "random", // or one of DRAG_EFFECTS' ids
  animations: motionPreference.matches ? "classic" : "juicy", // juicy: classic + new
  particles: !motionPreference.matches,
  sounds: true,
  throwing: !motionPreference.matches,
  combos: true,
}

function readSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORE)) }
  } catch {
    return { ...DEFAULTS }
  }
}
export const juiceSettings = readSettings()
const QUALITY = VISUAL_BUDGETS
// The same quality policy is used by the new screensavers and shutdown effect.
export function effectsQuality() { return visualQuality(juiceSettings.quality) }
let saverActive = false
const canAnimate = () => !saverActive && !document.hidden && effectsQuality() !== "off"
const budget = () => QUALITY[effectsQuality()] ?? QUALITY.low
function saveSettings() {
  try {
    localStorage.setItem(STORE, JSON.stringify(juiceSettings))
  } catch {}
}

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const PALETTE = ["#000080", "#008080", "#800080", "#808000", "#ff0000", "#00ff00", "#ffff00", "#0000ff", "#ff00ff", "#00ffff", "#ffffff"]
const RAINBOW = ["#ff0000", "#ff9900", "#ffff00", "#33ff00", "#0099ff", "#6633ff"]

/* MARK: sound
-------------- */

let bufferSrc
let bufferPromise
let reversedPromise
let lastSwoosh = 0

function swooshSrc() {
  const val = cssVar.get("--Sound-Swoosh")
  if (!val) return SWOOSH
  const m = String(val).match(/url\(["']?(.*?)["']?\)|["'](.*?)["']/)
  let src = m ? m[1] || m[2] : val
  try {
    src = decodeURIComponent(src)
  } catch {}
  return src
}

function loadSwoosh() {
  const src = swooshSrc()
  if (src !== bufferSrc) {
    bufferSrc = src
    bufferPromise = fetch(encodeURI(src))
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(res.status))))
      .then((data) => mixer.context.decodeAudioData(data))
    bufferPromise.catch(() => {})
    reversedPromise = bufferPromise.then((buf) => {
      const rev = new AudioBuffer({ length: buf.length, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate })
      for (let c = 0; c < buf.numberOfChannels; c++) {
        rev.copyToChannel(buf.getChannelData(c).slice().reverse(), c)
      }
      return rev
    })
    reversedPromise.catch(() => {})
  }
  return bufferPromise
}

/**
 * A swoosh, panned to x and pitched a little differently every time.
 * reverse: a "whoosh in" (the sound played backwards), for things arriving.
 */
export async function swoosh({ x = innerWidth / 2, rate = 1, volume = 0.45, reverse = false } = {}) {
  if (globalThis.sys42?.safeMode || !juiceSettings.sounds) return
  const ctx = mixer.context
  if (ctx.state !== "running") return
  const now = performance.now()
  if (now - lastSwoosh < 70) return // a dozen windows restored at once: one swoosh
  lastSwoosh = now
  try {
    await loadSwoosh()
    const buffer = await (reverse ? reversedPromise : bufferPromise)
    const source = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate * rand(0.88, 1.15) })
    const pan = new StereoPannerNode(ctx, { pan: clamp((x / innerWidth) * 2 - 1, -0.85, 0.85) })
    const gain = new GainNode(ctx, { gain: volume })
    source.connect(gain).connect(pan).connect(mixer.mainTrack)
    source.start()
    source.onended = () => {
      source.disconnect()
      pan.disconnect()
      gain.disconnect()
    }
  } catch {}
}

/* MARK: particles
------------------ */

// two layers: "front" over everything (opening, closing), "back" just under
// the dragged window (its trails shouldn't cover it)
const layers = {}
let raf
let last = 0
let releaseTimer
const particles = []
const emitters = new Set()

function layer(name) {
  if (layers[name]) return layers[name]
  const canvas = document.createElement("canvas")
  canvas.className = `ui-juice-${name}`
  canvas.ariaHidden = "true"
  canvas.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${name === "front" ? 100_001 : 9999}`
  document.body.append(canvas)
  const ctx = canvas.getContext("2d")
  const fit = () => {
    const q = budget()
    const dpr = Math.min(devicePixelRatio || 1, q.dpr, Math.sqrt(q.pixels / Math.max(1, innerWidth * innerHeight)))
    canvas.width = Math.max(1, Math.floor(innerWidth * dpr))
    canvas.height = Math.max(1, Math.floor(innerHeight * dpr))
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  fit()
  addEventListener("resize", fit)
  layers[name] = { canvas, ctx, fit }
  return layers[name]
}

function releaseLayers() {
  clearTimeout(releaseTimer)
  releaseTimer = undefined
  for (const [name, { canvas, fit }] of Object.entries(layers)) {
    removeEventListener("resize", fit)
    canvas.width = canvas.height = 1
    canvas.remove()
    delete layers[name]
  }
}

function cancelEffects() {
  cancelIncinerations()
  cancelAnimationFrame(raf)
  raf = undefined
  particles.length = 0
  for (const emitter of emitters) emitter.cancel?.()
  emitters.clear()
  drag = undefined
  for (const f of flings.values()) f.stop()
  clearTimeout(comboTimer)
  comboCount = 0
  releaseLayers()
}

function setBackLayerUnder(dialogEl) {
  const z = Number.parseInt(getComputedStyle(dialogEl).zIndex)
  layer("back").canvas.style.zIndex = String(Number.isFinite(z) ? z - 1 : 9999)
}

function spawn(p) {
  if (!juiceSettings.particles || !canAnimate()) return
  const q = budget()
  if (Math.random() >= q.density) return
  while (particles.length >= q.particles) particles.shift()
  particles.push({ vx: 0, vy: 0, g: 0, rot: 0, vr: 0, layer: "front", life: 0, ...p })
  run()
}

function addEmitter(emitter) {
  emitters.add(emitter)
  run()
  return emitter
}

function run() {
  clearTimeout(releaseTimer)
  releaseTimer = undefined
  if (raf !== undefined) return
  last = performance.now()
  raf = requestAnimationFrame(frame)
}

function frame(now) {
  if (!canAnimate()) return cancelEffects()
  const dt = Math.min(50, now - last)
  last = now

  for (const e of emitters) {
    e.tick?.(dt, now)
    if (e.done) emitters.delete(e)
  }

  for (const { ctx } of Object.values(layers)) ctx.clearRect(0, 0, innerWidth, innerHeight)

  for (const e of emitters) e.draw?.(layer(e.layer ?? "front").ctx, now)

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.life += dt
    if (p.life >= p.max) {
      particles.splice(i, 1)
      continue
    }
    p.vy += p.g * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.rot += p.vr * dt
    drawParticle(layer(p.layer).ctx, p)
  }

  if (particles.length || emitters.size) raf = requestAnimationFrame(frame)
  else {
    raf = undefined
    for (const { ctx } of Object.values(layers)) ctx.clearRect(0, 0, innerWidth, innerHeight)
    releaseTimer = setTimeout(releaseLayers, 750)
  }
}

function star(ctx, x, y, r) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const rr = i % 2 ? r * 0.3 : r
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
}

function drawParticle(ctx, p) {
  const t = p.life / p.max
  ctx.save()
  ctx.globalAlpha = p.alpha ?? 1 - t
  switch (p.kind) {
    case "star": {
      ctx.fillStyle = p.color
      ctx.globalAlpha *= 0.6 + 0.4 * Math.sin(p.life / 40)
      star(ctx, p.x, p.y, p.size * (1 - t * 0.5))
      break
    }
    case "smoke": {
      ctx.fillStyle = p.color ?? "#999"
      ctx.globalAlpha = 0.35 * (1 - t)
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * (1 + t * 2.5), 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case "flame": {
      ctx.fillStyle = t < 0.25 ? "#fff6a0" : t < 0.5 ? "#ffcc00" : t < 0.75 ? "#ff6600" : "#cc1100"
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * (1 - t * 0.7), 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case "confetti": {
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
      break
    }
    case "text": {
      ctx.font = `bold ${p.size}px Impact, "Arial Black", sans-serif`
      ctx.textAlign = "center"
      ctx.lineWidth = 4
      ctx.strokeStyle = "#000"
      ctx.fillStyle = p.color
      ctx.strokeText(p.text, p.x, p.y)
      ctx.fillText(p.text, p.x, p.y)
      break
    }
    default: {
      // "pixel": a square from the 16-colour palette
      ctx.fillStyle = p.color
      const s = p.size
      ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s)
    }
  }
  ctx.restore()
}

function pointOnEdge(r) {
  const per = 2 * (r.width + r.height)
  let d = Math.random() * per
  if (d < r.width) return { x: r.left + d, y: r.top, nx: 0, ny: -1 }
  d -= r.width
  if (d < r.height) return { x: r.right, y: r.top + d, nx: 1, ny: 0 }
  d -= r.height
  if (d < r.width) return { x: r.right - d, y: r.bottom, nx: 0, ny: 1 }
  d -= r.width
  return { x: r.left, y: r.bottom - d, nx: -1, ny: 0 }
}

// one particle of a style, at an edge point, pushed outwards
function emitOne(style, pt, { speed = 0.12, layer: lay = "front", vx = 0, vy = 0 } = {}) {
  const out = { x: pt.x, y: pt.y, layer: lay }
  const push = (k) => ({ vx: pt.nx * speed * k + rand(-0.04, 0.04) + vx, vy: pt.ny * speed * k + rand(-0.04, 0.04) + vy })
  switch (style) {
    case "sparkle":
      return spawn({ ...out, ...push(rand(0.3, 1)), kind: "star", size: rand(3, 7), color: pick(["#fff", "#fff9b0", "#ffe14d", "#b0f0ff"]), max: rand(400, 800), g: 0.0002 })
    case "smoke":
      return spawn({ ...out, ...push(rand(0.2, 0.6)), kind: "smoke", size: rand(4, 10), color: pick(["#888", "#aaa", "#777"]), max: rand(500, 900), g: -0.0001 })
    case "confetti":
      return spawn({ ...out, ...push(rand(0.6, 1.4)), kind: "confetti", size: rand(6, 11), color: pick(PALETTE), max: rand(700, 1200), g: 0.0009, vr: rand(-0.02, 0.02) })
    case "flame":
      return spawn({ ...out, vx: rand(-0.03, 0.03) + vx * 0.3, vy: rand(-0.2, -0.08), kind: "flame", size: rand(5, 11), max: rand(350, 650), g: -0.0002 })
    case "rainbow":
      return spawn({ ...out, ...push(rand(0.3, 1)), kind: "pixel", size: 5, color: pick(RAINBOW), max: rand(400, 800), g: 0.0003 })
    default:
      return spawn({ ...out, ...push(rand(0.4, 1.2)), kind: "pixel", size: pick([3, 4, 5, 6]), color: pick(PALETTE), max: rand(500, 900), g: 0.0007 })
  }
}

/** A burst of particles around an element (or a rect). */
export function burst(target, style = "sparkle", count = 40) {
  if (!juiceSettings.particles || !canAnimate()) return
  const r = target instanceof Element ? target.getBoundingClientRect() : target
  for (let i = 0; i < count; i++) emitOne(style, pointOnEdge(r), { speed: 0.25 })
}

// particles from an element's edges for a while, following it as it moves
function trail(el, style, ms = 700, rate = 0.35) {
  if (!juiceSettings.particles || style === "none" || !canAnimate()) return
  let t = 0
  let acc = 0
  addEmitter({
    dialogEl: el,
    tick(dt) {
      t += dt
      if (t > ms || !el.isConnected) {
        this.done = true
        return
      }
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return
      acc += dt * rate
      while (acc >= 1) {
        acc--
        emitOne(style, pointOnEdge(r))
      }
    },
  })
}

// Windows 3.1's zoom rectangles, from one rect to another
function zoomRects(from, to, ms = 260) {
  if (!canAnimate()) return Promise.resolve()
  return new Promise((resolve) => {
    let t = 0
    addEmitter({
      cancel: resolve,
      tick(dt) {
        t += dt
        if (t >= ms) {
          this.done = true
          resolve()
        }
      },
      draw(ctx) {
        ctx.save()
        ctx.strokeStyle = "#000"
        ctx.lineWidth = 2
        ctx.setLineDash([4, 3])
        const steps = 6
        const head = Math.min(1, t / ms)
        for (let i = 0; i < steps; i++) {
          const k = head - (i * 0.1)
          if (k < 0) continue
          const lerp = (a, b) => a + (b - a) * k
          ctx.globalAlpha = 1 - i / steps
          ctx.strokeRect(lerp(from.left, to.left), lerp(from.top, to.top), lerp(from.width, to.width), lerp(from.height, to.height))
        }
        ctx.restore()
      },
    })
  })
}

/* MARK: open & close
--------------------- */

const centerOf = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })

function taskbarButtonRect(dialogEl) {
  for (const btn of document.querySelectorAll("#taskbar button")) {
    if (btn.dialogEl === dialogEl) return btn.getBoundingClientRect()
  }
  const start = document.querySelector("#start")
  if (start) return start.getBoundingClientRect()
  return { left: 0, top: innerHeight - 30, width: 60, height: 30, right: 60, bottom: innerHeight }
}

function trashRect() {
  for (const icon of document.querySelectorAll("#desktop ui-icon")) {
    const value = icon.value ?? icon.getAttribute("value") ?? ""
    if (/\/trash\/?$/i.test(value)) return icon.getBoundingClientRect()
  }
  return { left: innerWidth - 80, top: innerHeight - 120, width: 40, height: 40, right: innerWidth - 40, bottom: innerHeight - 80 }
}

async function play(el, keyframes, options, origin) {
  const before = el.style.transformOrigin
  if (origin) el.style.transformOrigin = origin
  try {
    await el.animate(keyframes, { fill: "none", ...options }).finished
  } catch {}
  if (origin) el.style.transformOrigin = before
}

function shakeScreen(power = 6, ms = 350) {
  if (!canAnimate()) return
  const target = document.querySelector("#desktop") ?? document.body
  const frames = []
  for (let i = 0; i < 8; i++) frames.push({ transform: `translate(${rand(-power, power)}px, ${rand(-power, power)}px)` })
  frames.push({ transform: "none" })
  target.animate(frames, { duration: ms, easing: "linear" })
}

const OPEN_FX = [
  {
    name: "crt", particles: "sparkle",
    run: (el) => play(el, [
      { transform: "scale(1, 0.01)", filter: "brightness(5)" },
      { transform: "scale(1, 0.03)", filter: "brightness(4)", offset: 0.35 },
      { transform: "scale(1, 1)", filter: "brightness(1)" },
    ], { duration: 380, easing: "ease-out" }),
  },
  {
    name: "vortex", particles: "sparkle",
    run: (el) => play(el, [
      { transform: "rotate(-540deg) scale(0)", opacity: 0 },
      { transform: "rotate(0) scale(1)", opacity: 1 },
    ], { duration: 650, easing: "cubic-bezier(.2,.8,.25,1)" }),
  },
  {
    name: "slam", particles: "smoke",
    async run(el) {
      await play(el, [
        { transform: "scale(2.6)", opacity: 0 },
        { transform: "scale(0.94)", opacity: 1, offset: 0.75 },
        { transform: "scale(1)" },
      ], { duration: 420, easing: "cubic-bezier(.55,0,1,.45)" })
      shakeScreen()
      const r = el.getBoundingClientRect()
      for (let i = 0; i < 26; i++) emitOne("smoke", { x: rand(r.left, r.right), y: r.bottom, nx: 0, ny: 0 }, { vx: rand(-0.25, 0.25), vy: rand(-0.08, 0) })
    },
  },
  {
    name: "jelly", particles: "confetti",
    run: (el) => play(el, [
      { transform: "scale(0.2)", opacity: 0 },
      { transform: "scale(1.18, 0.82)", opacity: 1, offset: 0.4 },
      { transform: "scale(0.9, 1.1)", offset: 0.6 },
      { transform: "scale(1.05, 0.96)", offset: 0.8 },
      { transform: "scale(1)" },
    ], { duration: 700, easing: "ease-out" }),
  },
  {
    name: "unfold", particles: "pixels",
    run: (el) => play(el, [
      { transform: "perspective(900px) rotateX(-90deg)", opacity: 0 },
      { transform: "perspective(900px) rotateX(20deg)", opacity: 1, offset: 0.7 },
      { transform: "perspective(900px) rotateX(0)" },
    ], { duration: 600, easing: "ease-out" }, "50% 0"),
  },
  {
    name: "teleport", particles: "sparkle",
    run: (el) => play(el, [
      { transform: "scale(0.02, 1.6)", filter: "brightness(6) hue-rotate(90deg)", opacity: 0 },
      { transform: "scale(0.02, 1.2)", filter: "brightness(6) hue-rotate(90deg)", opacity: 1, offset: 0.3 },
      { transform: "scale(1, 1)", filter: "none" },
    ], { duration: 500, easing: "ease-out" }),
  },
  {
    // Windows 3.1, by way of the taskbar
    name: "zoomRects", particles: "none",
    async run(el) {
      const to = el.getBoundingClientRect()
      el.style.opacity = "0"
      await zoomRects(taskbarButtonRect(el), to)
      el.style.opacity = "1"
    },
  },
  {
    name: "genie", particles: "rainbow",
    run(el) {
      const r = el.getBoundingClientRect()
      const b = centerOf(taskbarButtonRect(el))
      const c = centerOf(r)
      return play(el, [
        { transform: `translate(${b.x - c.x}px, ${b.y - c.y}px) scale(0.05, 0.02) skewX(30deg)`, opacity: 0 },
        { transform: `translate(${(b.x - c.x) * 0.3}px, ${(b.y - c.y) * 0.3}px) scale(0.6, 0.4) skewX(10deg)`, opacity: 1, offset: 0.5 },
        { transform: "none" },
      ], { duration: 560, easing: "ease-out" })
    },
  },
]

const CLOSE_FX = [
  {
    name: "incineration", particles: "flame",
    run: (el) => incinerate(el, canAnimate),
  },
  {
    name: "crtOff", particles: "sparkle",
    run: (el) => play(el, [
      { transform: "scale(1, 1)", filter: "brightness(1)" },
      { transform: "scale(1, 0.01)", filter: "brightness(4)", offset: 0.5 },
      { transform: "scale(0.01, 0.01)", filter: "brightness(6)", opacity: 1, offset: 0.85 },
      { transform: "scale(0, 0)", opacity: 0 },
    ], { duration: 420, easing: "ease-in", fill: "forwards" }),
  },
  {
    name: "vortex", particles: "sparkle",
    run: (el) => play(el, [
      { transform: "rotate(0) scale(1)", opacity: 1 },
      { transform: "rotate(720deg) scale(0)", opacity: 0 },
    ], { duration: 600, easing: "cubic-bezier(.6,0,.8,.4)", fill: "forwards" }),
  },
  {
    // crumpled up and thrown in the Recycle Bin
    name: "crumple", particles: "pixels",
    async run(el) {
      const r = el.getBoundingClientRect()
      const c = centerOf(r)
      const t = centerOf(trashRect())
      await play(el, [
        { transform: "scale(1) rotate(0)", borderRadius: "0" },
        { transform: "scale(0.35) rotate(-90deg)", borderRadius: "40%", filter: "grayscale(0.6) contrast(1.4)", offset: 0.35 },
        { transform: `translate(${(t.x - c.x) * 0.5}px, ${Math.min(t.y, c.y) - c.y - 160}px) scale(0.12) rotate(200deg)`, borderRadius: "50%", offset: 0.7 },
        { transform: `translate(${t.x - c.x}px, ${t.y - c.y}px) scale(0.05) rotate(420deg)`, borderRadius: "50%", opacity: 0.8 },
      ], { duration: 900, easing: "ease-in-out", fill: "forwards" })
      burst(trashRect(), "smoke", 14)
    },
  },
  {
    name: "genie", particles: "rainbow",
    run(el) {
      const r = el.getBoundingClientRect()
      const b = centerOf(taskbarButtonRect(el))
      const c = centerOf(r)
      return play(el, [
        { transform: "none", opacity: 1 },
        { transform: `translate(${(b.x - c.x) * 0.3}px, ${(b.y - c.y) * 0.3}px) scale(0.6, 0.4) skewX(-10deg)`, offset: 0.5 },
        { transform: `translate(${b.x - c.x}px, ${b.y - c.y}px) scale(0.05, 0.02) skewX(-30deg)`, opacity: 0 },
      ], { duration: 520, easing: "ease-in", fill: "forwards" })
    },
  },
  {
    // the window turns to dust, regrettably
    name: "dust", particles: "none",
    async run(el) {
      const r = el.getBoundingClientRect()
      if (juiceSettings.particles) {
        for (let i = 0; i < 220; i++) {
          spawn({ x: rand(r.left, r.right), y: rand(r.top, r.bottom), vx: rand(0.05, 0.35), vy: rand(-0.25, 0.02), kind: "pixel", size: pick([2, 3, 4]), color: pick(["#7a5a3a", "#9a7a50", "#555", "#c0c0c0", "#000080"]), max: rand(600, 1400), g: -0.00005 })
        }
      }
      await play(el, [
        { opacity: 1, filter: "none" },
        { opacity: 0, filter: "blur(6px) sepia(1)" },
      ], { duration: 700, easing: "ease-in", fill: "forwards" })
    },
  },
  {
    // yeeted off the screen
    name: "yeet", particles: "confetti",
    run(el) {
      const dir = Math.random() < 0.5 ? -1 : 1
      return play(el, [
        { transform: "none", opacity: 1 },
        { transform: `translate(${dir * -30}px, 20px) rotate(${dir * -6}deg)`, offset: 0.2 },
        { transform: `translate(${dir * innerWidth}px, ${-innerHeight * 0.6}px) rotate(${dir * 540}deg) scale(0.4)`, opacity: 0.6 },
      ], { duration: 650, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" })
    },
  },
  {
    name: "zoomRects", particles: "none",
    async run(el) {
      const from = el.getBoundingClientRect()
      el.style.opacity = "0"
      await zoomRects(from, taskbarButtonRect(el))
    },
  },
  {
    name: "blackHole", particles: "smoke",
    run: (el) => play(el, [
      { transform: "none", filter: "none", opacity: 1 },
      { transform: "rotate(25deg) scale(0.7) skewX(20deg)", filter: "hue-rotate(180deg) brightness(0.7)", offset: 0.45 },
      { transform: "rotate(360deg) scale(0) skewX(60deg)", filter: "brightness(0)", opacity: 0 },
    ], { duration: 700, easing: "ease-in", fill: "forwards" }),
  },
]

/**
 * Opening a window. classic: animate.css's own random pick (desktop.js gives
 * it as a function), sometimes replaced by one of OPEN_FX.
 */
export async function juiceIn(dialogEl, classic) {
  const r = dialogEl.getBoundingClientRect()
  swoosh({ x: centerOf(r).x, reverse: true, rate: 1.1 })
  if (!canAnimate()) return
  const ours = juiceSettings.animations === "juicy" && Math.random() < 0.55
  if (!ours) {
    trail(dialogEl, pick(["sparkle", "pixels", "confetti"]), 650)
    return classic?.()
  }
  const fx = pick(OPEN_FX)
  dialogEl.dataset.juice = fx.name
  trail(dialogEl, fx.particles, 650)
  try {
    await fx.run(dialogEl)
  } catch {
    dialogEl.style.opacity = "1"
  }
  delete dialogEl.dataset.juice
}

export async function juiceOut(dialogEl, classic) {
  const r = dialogEl.getBoundingClientRect()
  swoosh({ x: centerOf(r).x, rate: 0.95 })
  if (dialogEl.app) combo(r)
  if (!canAnimate()) return
  const ours = juiceSettings.animations === "juicy" && (juiceSettings.closeEffect === "incineration" || Math.random() < 0.55)
  if (!ours) {
    trail(dialogEl, pick(["smoke", "pixels", "sparkle"]), 700)
    return classic?.()
  }
  const fx = CLOSE_FX.find(f => f.name === juiceSettings.closeEffect) ?? pick(CLOSE_FX)
  dialogEl.dataset.juice = fx.name
  trail(dialogEl, fx.particles, 700)
  await fx.run(dialogEl).catch(() => {})
}

/* MARK: combos
--------------- */

const COMBO_NAMES = ["", "", "DOUBLE CLOSE!", "TRIPLE CLOSE!", "MULTI CLOSE!", "MEGA CLOSE!!", "ULTRA CLOSE!!", "M-M-M-MONSTER CLOSE!!!", "WINDOWS-PALOOZA!!!", "TASKBAR GENOCIDE", "ALT+F4 GOD"]
let comboCount = 0
let comboTimer

function floatText(text, x, y, { size = 34, color = "#ffeb3b", ms = 1300 } = {}) {
  spawn({ x, y, vy: -0.06, kind: "text", text, size, color, max: ms, alpha: undefined })
}

function combo(r) {
  if (!juiceSettings.combos || !canAnimate()) return
  comboCount++
  clearTimeout(comboTimer)
  comboTimer = setTimeout(() => (comboCount = 0), 1600)
  const c = centerOf(r)
  if (comboCount >= 2) {
    const name = COMBO_NAMES[Math.min(comboCount, COMBO_NAMES.length - 1)]
    floatText(name, c.x, c.y, { size: 28 + Math.min(comboCount, 8) * 4, color: pick(["#ffeb3b", "#ff5555", "#55ffff", "#ff55ff"]) })
    floatText(`+${comboCount * 100}`, c.x, c.y + 36, { size: 22, color: "#fff" })
    if (comboCount >= 4) shakeScreen(3 + comboCount, 300)
    swoosh({ x: c.x, rate: 1 + comboCount * 0.08, volume: 0.3 })
    lastSwoosh = 0
  }
}

/* MARK: drag effects
--------------------- */

export const DRAG_EFFECTS = [
  { id: "wobbly", label: "Wobbly" },
  { id: "jelly", label: "Jelly" },
  { id: "swing", label: "Swing" },
  { id: "ghosts", label: "Ghosts" },
  { id: "sparkles", label: "Sparkles" },
  { id: "fire", label: "On Fire" },
  { id: "rainbow", label: "Rainbow" },
]

let drag // the drag in progress
const flings = new Map() // dialogEl -> fling

function springStep(s, target, dt, k, damp) {
  // semi-implicit Euler, per millisecond
  const acc = (target - s.v) * k - s.vel * damp
  s.vel += acc * dt
  s.v += s.vel * dt
}

function pointerPos(dialogEl, x, y) {
  const d = dialogEl.movable?.dragger
  const area = dialogEl.parentElement.getBoundingClientRect()
  return { px: x + (d?.offsetX ?? 0) + area.left, py: y + (d?.offsetY ?? 0) + area.top, ox: d?.offsetX ?? 0, oy: d?.offsetY ?? 0 }
}

function startDrag(e) {
  const dialogEl = e.target
  flings.get(dialogEl)?.stop()
  if (!canAnimate()) return
  if (drag) drag.released = true
  const setting = juiceSettings.drag
  const effect = setting === "random" ? pick(DRAG_EFFECTS).id : setting
  const { ox, oy } = pointerPos(dialogEl, e.detail.x, e.detail.y)
  const now = performance.now()
  drag = {
    dialogEl,
    effect,
    samples: [{ x: e.detail.x, y: e.detail.y, t: now }],
    vx: 0,
    vy: 0,
    ox,
    oy,
    a: { v: 0, vel: 0 }, // springs
    b: { v: 0, vel: 0 },
    s: { v: 1, vel: 0 },
    angle: 0,
    released: false,
    lastGhost: 0,
    history: [],
  }
  if (effect === "off") return
  setBackLayerUnder(dialogEl)
  addEmitter(dragEmitter(drag))
}

function moveDrag(e) {
  if (!drag || drag.dialogEl !== e.target) return
  const now = performance.now()
  drag.samples.push({ x: e.detail.x, y: e.detail.y, t: now })
  while (drag.samples.length > 2 && now - drag.samples[0].t > 80) drag.samples.shift()
  const first = drag.samples[0]
  const lastS = drag.samples.at(-1)
  const dt = Math.max(1, lastS.t - first.t)
  drag.vx = (lastS.x - first.x) / dt
  drag.vy = (lastS.y - first.y) / dt
}

function stopDrag(e) {
  if (!drag || drag.dialogEl !== e.target) return
  const d = drag
  d.released = true
  drag = undefined
  const snapped = e.defaultPrevented // Aero Snap took it
  const stale = performance.now() - (d.samples.at(-1)?.t ?? 0) > 90
  const speed = Math.hypot(d.vx, d.vy)
  if (canAnimate() && !snapped && !stale && juiceSettings.throwing && speed > 1) fling(d.dialogEl, d.vx, d.vy)
}

// what each drag effect does every frame
function dragEmitter(d) {
  const el = d.dialogEl
  return {
    layer: "back",
    dialogEl: el,
    cancel() {
      el.style.removeProperty("transform")
      el.style.removeProperty("transform-origin")
    },
    tick(dt, now) {
      if (!el.isConnected) {
        this.done = true
        return
      }
      // after release, keep the motion going until the springs settle
      const vx = d.released ? 0 : d.vx
      const vy = d.released ? 0 : d.vy
      if (d.released) {
        d.vx *= 0.8
        d.vy *= 0.8
      }
      const r = el.getBoundingClientRect()
      const speed = Math.hypot(vx, vy)

      switch (d.effect) {
        case "wobbly": {
          // points away from where you hold it lag behind, then jiggle
          springStep(d.a, clamp(-vx * 9, -28, 28), dt, 0.0009, 0.018)
          springStep(d.b, clamp(-vy * 5, -18, 18), dt, 0.0009, 0.018)
          el.style.transformOrigin = `${d.ox}px ${d.oy}px`
          el.style.transform = `skew(${d.a.v.toFixed(2)}deg, ${(d.b.v * (d.ox > r.width / 2 ? 1 : -1)).toFixed(2)}deg)`
          break
        }
        case "jelly": {
          const target = 1 + clamp(speed * 0.18, 0, 0.35)
          springStep(d.s, target, dt, 0.0012, 0.03)
          if (speed > 0.05) d.angle = Math.atan2(vy, vx)
          const a = (d.angle * 180) / Math.PI
          el.style.transformOrigin = "50% 50%"
          el.style.transform = `rotate(${a}deg) scale(${d.s.v.toFixed(3)}, ${(1 / d.s.v).toFixed(3)}) rotate(${-a}deg)`
          break
        }
        case "swing": {
          // hangs from where you hold it, like a picture frame
          springStep(d.a, clamp(-vx * 14, -35, 35), dt, 0.0006, 0.012)
          el.style.transformOrigin = `${d.ox}px ${d.oy}px`
          el.style.transform = `rotate(${d.a.v.toFixed(2)}deg)`
          break
        }
        case "ghosts": {
          if (!d.released && speed > 0.05 && now - d.lastGhost > 28) {
            d.lastGhost = now
            d.history.push({ r: { left: r.left, top: r.top, width: r.width, height: r.height }, t: now })
          }
          break
        }
        case "sparkles": {
          if (!d.released) for (let i = 0; i < Math.min(6, speed * 4); i++) emitOne("sparkle", pointOnEdge(r), { layer: "back", speed: 0.05, vx: -vx * 0.3, vy: -vy * 0.3 })
          break
        }
        case "fire": {
          if (!d.released) {
            const n = 1 + Math.min(8, speed * 5)
            for (let i = 0; i < n; i++) emitOne("flame", { x: rand(r.left, r.right), y: r.bottom - 2, nx: 0, ny: 0 }, { layer: "back", vx: -vx * 0.5 })
            if (Math.random() < 0.3) emitOne("smoke", { x: rand(r.left, r.right), y: r.top, nx: 0, ny: -1 }, { layer: "back", speed: 0.05 })
          }
          break
        }
        case "rainbow": {
          if (!d.released) d.history.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, t: now })
          break
        }
      }

      // ghosts and rainbow fade out on their own
      const keep = d.effect === "rainbow" ? 700 : 420
      while (d.history.length && now - d.history[0].t > keep) d.history.shift()

      const springsSettled =
        Math.abs(d.a.v) < 0.05 && Math.abs(d.a.vel) < 0.001 &&
        Math.abs(d.b.v) < 0.05 && Math.abs(d.b.vel) < 0.001 &&
        Math.abs(d.s.v - 1) < 0.002 && Math.abs(d.s.vel) < 0.0001
      if (d.released && springsSettled && d.history.length === 0) {
        el.style.removeProperty("transform")
        el.style.removeProperty("transform-origin")
        this.done = true
      }
    },
    draw(ctx, now) {
      if (d.effect === "ghosts") {
        for (const g of d.history) {
          const k = 1 - (now - g.t) / 420
          ctx.save()
          ctx.globalAlpha = 0.35 * k
          ctx.fillStyle = "#c0c0c0"
          ctx.fillRect(g.r.left, g.r.top, g.r.width, g.r.height)
          ctx.fillStyle = "#000080"
          ctx.fillRect(g.r.left + 3, g.r.top + 3, g.r.width - 6, 18)
          ctx.strokeStyle = "#000"
          ctx.strokeRect(g.r.left + 0.5, g.r.top + 0.5, g.r.width - 1, g.r.height - 1)
          ctx.restore()
        }
      } else if (d.effect === "rainbow" && d.history.length > 1) {
        const stripe = 7
        ctx.save()
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        RAINBOW.forEach((color, i) => {
          ctx.strokeStyle = color
          ctx.lineWidth = stripe
          ctx.beginPath()
          d.history.forEach((p, j) => {
            const off = (i - RAINBOW.length / 2) * stripe + stripe / 2
            const wave = Math.sin((p.t + j * 30) / 60) * 3
            if (j === 0) ctx.moveTo(p.x, p.y + off + wave)
            else ctx.lineTo(p.x, p.y + off + wave)
          })
          ctx.globalAlpha = 0.85
          ctx.stroke()
        })
        ctx.restore()
      }
    },
  }
}

// a thrown window keeps going, bounces off the edges, and slows down
function fling(dialogEl, vx, vy) {
  const area = dialogEl.parentElement
  if (!area || dialogEl.maximized) return
  dialogEl.dispatchEvent(new CustomEvent("ui:dialog.throw", { bubbles: true, detail: { vx, vy } }))
  const max = 3.2
  const sp = Math.hypot(vx, vy)
  if (sp > max) {
    vx = (vx / sp) * max
    vy = (vy / sp) * max
  }
  let x = dialogEl.x
  let y = dialogEl.y
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  swoosh({ x: dialogEl.getBoundingClientRect().left, rate: 1.25, volume: 0.35 })
  let stopped = false
  let prev = performance.now()
  let frameId
  const f = {
    stop() {
      if (stopped) return
      stopped = true
      cancelAnimationFrame(frameId)
      flings.delete(dialogEl)
      if (dialogEl.isConnected) dialogEl.savePosition?.()
    },
  }
  flings.set(dialogEl, f)
  const step = (now) => {
    if (stopped || !dialogEl.isConnected || !canAnimate()) return f.stop()
    const dt = Math.min(32, now - prev)
    prev = now
    const W = area.clientWidth - dialogEl.offsetWidth
    const H = area.clientHeight - dialogEl.offsetHeight
    x += vx * dt
    y += vy * dt
    let bonk = false
    if (x < 0) [x, vx, bonk] = [0, -vx * 0.6, true]
    if (x > W) [x, vx, bonk] = [Math.max(0, W), -vx * 0.6, true]
    if (y < 0) [y, vy, bonk] = [0, -vy * 0.6, true]
    if (y > H) [y, vy, bonk] = [Math.max(0, H), -vy * 0.6, true]
    if (bonk && Math.hypot(vx, vy) > 0.4) {
      const r = dialogEl.getBoundingClientRect()
      swoosh({ x: r.left + r.width / 2, rate: 1.6, volume: 0.25 })
      lastSwoosh = 0
      burst(r, "pixels", 12)
    }
    const decay = Math.pow(0.9965, dt)
    vx *= decay
    vy *= decay
    dialogEl.x = x
    dialogEl.y = y
    if (Math.hypot(vx, vy) < 0.04) return f.stop()
    frameId = requestAnimationFrame(step)
  }
  frameId = requestAnimationFrame(step)
}

/* MARK: one-offs
----------------- */

export function barrelRoll(dialogEl) {
  if (!canAnimate()) return
  const r = dialogEl.getBoundingClientRect()
  swoosh({ x: centerOf(r).x, rate: 0.9 })
  trail(dialogEl, "sparkle", 900)
  return play(dialogEl, [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 900, easing: "ease-in-out" }, "50% 50%")
}

export function earthquake() {
  if (!canAnimate()) return
  swoosh({ rate: 0.6, volume: 0.6 })
  shakeScreen(14, 900)
  for (const el of document.querySelectorAll("ui-dialog")) {
    if (el.minimized) continue
    const frames = []
    for (let i = 0; i < 10; i++) frames.push({ transform: `translate(${rand(-10, 10)}px, ${rand(-8, 8)}px) rotate(${rand(-3, 3)}deg)` })
    frames.push({ transform: "none" })
    el.animate(frames, { duration: rand(700, 1000), easing: "linear" })
    burst(el, "smoke", 8)
  }
}

/** The assistant (or anything small) popping in or out. */
export async function popIn(el) {
  const r = el.getBoundingClientRect()
  swoosh({ x: centerOf(r).x, reverse: true, rate: 1.2, volume: 0.35 })
  if (canAnimate()) {
    await play(el, [
      { transform: "translateY(120%) scale(0.4)", opacity: 0 },
      { transform: "translateY(-10%) scale(1.1)", opacity: 1, offset: 0.65 },
      { transform: "none" },
    ], { duration: 520, easing: "ease-out" })
  }
  burst(el.querySelector(".ui-assistant__figure") ?? el, "sparkle", 26)
}

export async function popOut(el) {
  const r = el.getBoundingClientRect()
  swoosh({ x: centerOf(r).x, rate: 1.1, volume: 0.35 })
  burst(el.querySelector(".ui-assistant__figure") ?? el, "smoke", 18)
  if (canAnimate()) {
    await play(el, [
      { transform: "none", opacity: 1 },
      { transform: "translateY(-12%) scale(1.1)", offset: 0.25 },
      { transform: "translateY(130%) scale(0.3) rotate(25deg)", opacity: 0 },
    ], { duration: 460, easing: "ease-in", fill: "forwards" })
  }
}

/* MARK: menu
------------- */

/** Shared settings setter for the window menu and Control Panel. */
export function setJuiceSetting(key, value) {
  if (!Object.hasOwn(DEFAULTS, key)) return false
  if (typeof DEFAULTS[key] === "boolean" && typeof value !== "boolean") return false
  if (key === "quality" && !["auto", "low", "medium", "high", "off"].includes(value)) return false
  if (key === "closeEffect" && !["random", "incineration"].includes(value)) return false
  if (key === "animations" && !["juicy", "classic"].includes(value)) return false
  if (key === "drag" && !["off", "random", ...DRAG_EFFECTS.map(f=>f.id)].includes(value)) return false
  juiceSettings[key] = value
  if (key === "quality") {
    if (!canAnimate()) cancelEffects()
    else {
      for (const { fit } of Object.values(layers)) fit()
      const excess = particles.length - budget().particles
      if (excess > 0) particles.splice(0, excess)
    }
  }
  if (key === "quality" || key === "crt") {
    if (!canAnimate()) cancelMeltdown()
    document.documentElement.classList.toggle?.("w93-visuals-enabled", canAnimate())
    const shown = syncCRT(juiceSettings.crt && canAnimate())
    if (key === "crt" && shown) announceEffect("crt")
  }
  saveSettings()
  window.dispatchEvent(new CustomEvent("ui:juice.change", { detail: { key, value } }))
  return true
}
export function previewMeltdown(dialogEl) { return gpuMeltdown(dialogEl, canAnimate) }

/** Items for the title bar's Effects menu. */
export function juiceMenu(dialogEl) {
  const set = setJuiceSetting
  return [
    {
      label: "Do a Barrel Roll",
      action: () => {
        barrelRoll(dialogEl)
        window.dispatchEvent(new CustomEvent("ui:juice.barrel-roll"))
      },
    },
    { label: "Earthquake", action: () => earthquake() },
    "---",
    {
      label: "Juice",
      content: [
        {
          label: "Effects Quality",
          content: ["auto", "low", "medium", "high", "off"].map(value => ({
            tag: "radio", name: "juice-quality", label: value[0].toUpperCase() + value.slice(1),
            checked: juiceSettings.quality === value, action: () => set("quality", value),
          })),
        },
        {
          label: "Drag Effect",
          content: [
            { tag: "radio", name: "juice-drag", label: "Random (every drag)", checked: juiceSettings.drag === "random", action: () => set("drag", "random") },
            ...DRAG_EFFECTS.map(({ id, label }) => ({ tag: "radio", name: "juice-drag", label, checked: juiceSettings.drag === id, action: () => set("drag", id) })),
            { tag: "radio", name: "juice-drag", label: "Off", checked: juiceSettings.drag === "off", action: () => set("drag", "off") },
          ],
        },
        {
          label: "Window Animations",
          content: [
            { tag: "radio", name: "juice-anim", label: "Juicy", checked: juiceSettings.animations === "juicy", action: () => set("animations", "juicy") },
            { tag: "radio", name: "juice-anim", label: "Classic", checked: juiceSettings.animations === "classic", action: () => set("animations", "classic") },
          ],
        },
        {
          label: "Close Effect",
          content: [["random", "Random"], ["incineration", "Incineration"]].map(([value,label]) => ({
            tag: "radio", name: "juice-close", label, checked: juiceSettings.closeEffect === value, action: () => set("closeEffect", value),
          })),
        },
        { tag: "checkbox", label: "CRT Display Mode", checked: juiceSettings.crt, action: (e, el) => set("crt", el.checked) },
        { label: "GPU Meltdown (simulated)", action: () => previewMeltdown(dialogEl) },
        { tag: "checkbox", label: "Solitaire Shutdown", checked: juiceSettings.solitaireShutdown, action: (e, el) => set("solitaireShutdown", el.checked) },
        "---",
        { tag: "checkbox", label: "Particles", checked: juiceSettings.particles, action: (e, el) => set("particles", el.checked) },
        { tag: "checkbox", label: "Swoosh Sounds", checked: juiceSettings.sounds, action: (e, el) => set("sounds", el.checked) },
        { tag: "checkbox", label: "Throw Windows", checked: juiceSettings.throwing, action: (e, el) => set("throwing", el.checked) },
        { tag: "checkbox", label: "Close Combos", checked: juiceSettings.combos, action: (e, el) => set("combos", el.checked) },
      ],
    },
  ]
}

/* MARK: start
-------------- */

let started = false
export function initJuice() {
  if (started) return
  started = true
  document.addEventListener("ui:dialog.drag-start", startDrag)
  document.addEventListener("ui:dialog.dragging", moveDrag)
  // on window, so Aero Snap (on document) has already had its say
  window.addEventListener("ui:dialog.drag-stop", stopDrag)
  const syncDisplay = () => { document.documentElement.classList.toggle?.("w93-visuals-enabled", canAnimate()); syncCRT(juiceSettings.crt && canAnimate()); if (!canAnimate()) cancelMeltdown() }
  syncDisplay()
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancelEffects(); syncDisplay() })
  const syncMotion = () => { if (!canAnimate()) cancelEffects(); syncDisplay() }
  motionPreference.addEventListener?.("change", syncMotion)
  window.addEventListener("ui:accessibility.change", syncMotion)
  window.addEventListener("ui:screensaver.start", () => { saverActive = true; cancelEffects(); syncDisplay() })
  window.addEventListener("ui:screensaver.stop", () => { saverActive = false; syncDisplay() })
  document.addEventListener("ui:dialog.close", ({ target }) => {
    flings.get(target)?.stop()
    if (drag?.dialogEl === target) drag = undefined
    for (const emitter of emitters) {
      if (emitter.dialogEl === target) { emitter.cancel?.(); emitters.delete(emitter) }
    }
  })
  // fetch the swoosh once the sound system is up
  requestIdleCallback?.(() => loadSwoosh())
}

export const juice = { swoosh, burst, barrelRoll, earthquake, popIn, popOut, settings: juiceSettings, set: setJuiceSetting, quality: effectsQuality, meltdown: previewMeltdown }

// every animation by name, to try one from the console:
// (await import("/42/ui/desktop/shell/juice.js")).juiceFx.close.find((f) => f.name === "crumple").run(someWindow)
export const juiceFx = { open: OPEN_FX, close: CLOSE_FX }
