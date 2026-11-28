/*
  Bananamp visualization host.

  Runs Windows 93 v2 bananamp visualizations (./visual/*.js) unchanged:
  each one calls define({ options, init }) and init() returns { render, destroy? }.
  This page provides what bananamp used to: define(), $player, changeBampColor(),
  the container div/canvas, asset preloading, and the render loop.

  The audio comes from MediaPlayer through a bridge (see bridge.js) that
  Visualizer.js hands over with window.bananampHost.start(). Opened on its own,
  it runs on made-up audio so there's still something to look at.
*/

import { VISUALIZATIONS, DEFAULT_VIZ, vizById } from "./list.js"

const stage = document.getElementById("stage")
const osd = document.getElementById("osd")

let bridge = null
let controller = null // the Visualizer window (menu, switching)
let current = null // { def, viz, ctx, api, div, ... }
let rafId = 0
let analyser = null
let freq = new Uint8Array(512)
let wave = new Uint8Array(1024)
let started = false
let hostSignal = new AbortController()

/* ---------------- $player, define(), changeBampColor() ---------------- */

let color = "#00ff88"

const $player = {
  get color() {
    return bridge ? bridge.color : color
  },
  set color(value) {
    color = value
    if (bridge) bridge.color = value
  },
  get infos() {
    return {
      title: bridge?.title ?? "Windows 93",
      cover: bridge?.cover ?? "blank.png",
    }
  },

  /**
   * Beat detection on the bass end of the spectrum. update(freq) is true on a kick;
   * current/max/min/average are 0-255 like the frequency data.
   */
  createKick({ bins = 8, threshold = 1.18, floor = 40, decay = 0.995 } = {}) {
    let hold = 0
    const kick = {
      current: 0,
      max: 1,
      min: 255,
      average: 0,
      update(data) {
        let sum = 0
        const n = Math.min(bins, data.length)
        for (let i = 0; i < n; i++) sum += data[i]
        const value = Math.round(sum / Math.max(1, n))
        kick.current = value
        kick.max = Math.max(1, Math.max(value, kick.max * decay))
        kick.min = Math.min(value, kick.min + (255 - kick.min) * (1 - decay))
        kick.average = kick.average * 0.9 + value * 0.1
        if (hold > 0) hold--
        const hit = hold === 0 && value > floor && value > kick.average * threshold
        if (hit) hold = 6
        return hit || (hold > 3 && value > floor)
      },
    }
    return kick
  },

  /** a separate analyser, for visualizations that want more (or less) detail */
  createAnalyser(options = {}) {
    if (!bridge) {
      const size = (options.fftSize ?? 2048) / 2
      const data = new Uint8Array(size)
      return {
        frequency() {
          fakeFrequency(data)
          return data
        },
        timeDomain() {
          return data
        },
        disconnect() {},
      }
    }
    const a = bridge.createAnalyser(options)
    const f = new Uint8Array(a.frequencyBinCount)
    const t = new Uint8Array(a.fftSize)
    current?.extraAnalysers.push(a)
    return {
      analyser: a,
      frequencyBinCount: a.frequencyBinCount,
      frequency() {
        a.getByteFrequencyData(f)
        return f
      },
      timeDomain() {
        a.getByteTimeDomainData(t)
        return t
      },
      disconnect() {
        bridge?.release(a)
      },
    }
  },
}

window.$player = $player
window.changeBampColor = (value) => {
  if (value) $player.color = value
}

let defined = null
window.define = (def) => {
  defined = def
}

/* ---------------- made-up audio (no MediaPlayer attached) ---------------- */

let t0 = performance.now()
function fakeFrequency(data) {
  const t = (performance.now() - t0) / 1000
  const beat = Math.max(0, Math.cos(t * Math.PI * 2 * 2)) ** 8 // 120 bpm
  for (let i = 0; i < data.length; i++) {
    const x = i / data.length
    const shape = 210 * Math.exp(-x * 4) + 40 * Math.sin(x * 40 + t * 3) * Math.exp(-x * 2)
    const kick = x < 0.06 ? beat * 60 : 0
    data[i] = Math.max(0, Math.min(255, shape + kick + Math.random() * 20 - x * 30))
  }
}
function fakeWave(data) {
  const t = (performance.now() - t0) / 1000
  for (let i = 0; i < data.length; i++) {
    const p = (i / data.length) * Math.PI * 2
    data[i] = 128 + 60 * Math.sin(p * 3 + t * 5) * Math.sin(t) + 25 * Math.sin(p * 17 - t * 9)
  }
}

/* ---------------- loading ---------------- */

const loadScript = (src) =>
  new Promise((resolve, reject) => {
    const s = document.createElement("script")
    s.src = src
    s.onload = () => resolve(s)
    s.onerror = () => reject(new Error(`Couldn't load ${src}`))
    document.head.append(s)
  })

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Couldn't load ${src}`))
    img.src = src
  })

const loadCSS = (href) =>
  new Promise((resolve) => {
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = href
    link.onload = link.onerror = () => resolve(link)
    document.head.append(link)
  })

async function loadAssets(list = []) {
  const out = []
  // in order: later scripts often extend earlier ones
  for (const src of list) {
    if (/\.js$/i.test(src)) out.push(await loadScript(src))
    else if (/\.css$/i.test(src)) out.push(await loadCSS(src))
    else if (/\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(src)) out.push(await loadImage(src))
    else out.push(await (await fetch(src)).arrayBuffer())
  }
  return out
}

/* ---------------- running one ---------------- */

const stats = {
  domElement: document.createElement("div"),
  begin() {},
  end() {},
  update() {},
  setMode() {},
}

let divCount = 0

function setup() {
  const { def } = current
  const options = def.options ?? {}

  // fresh container each time: visualizations restyle it and hang listeners on it
  current.div?.remove()
  const div = document.createElement("div")
  div.id = `bamp-viz-${++divCount}`
  div.className = "bamp-viz"
  stage.append(div)
  current.div = div

  const width = stage.clientWidth || 320
  const height = stage.clientHeight || 200

  let canvas = null
  let ctx = null
  if (options.canvas !== false) {
    canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    if (options.pixelArt !== false) canvas.style.imageRendering = "pixelated"
    div.append(canvas)
    ctx = canvas.getContext("2d")
  }

  const binCount = analyser ? analyser.frequencyBinCount : 512
  const context = {
    div,
    canvas,
    ctx,
    width,
    height,
    assets: current.assets,
    title: $player.infos.title,
    frequencyBinCount: binCount,
    stats,
    options,
  }
  current.extraAnalysers = []
  current.api = def.init.call(context, div, canvas, ctx, binCount) ?? {}
  current.size = `${width}x${height}`
}

function teardown() {
  if (!current) return
  try {
    current.api?.destroy?.()
  } catch (err) {
    console.warn(err)
  }
  for (const a of current.extraAnalysers ?? []) bridge?.release(a)
  current.extraAnalysers = []
  current.div?.remove()
  current.div = null
}

let last = 0
function frame(now) {
  rafId = requestAnimationFrame(frame)
  if (!current?.api?.render) return
  const fps = current.def.options?.fps
  if (fps && now - last < 1000 / fps - 2) return
  last = now
  if (analyser) {
    analyser.getByteFrequencyData(freq)
    analyser.getByteTimeDomainData(wave)
  } else {
    fakeFrequency(freq)
    fakeWave(wave)
  }
  try {
    current.api.render(freq, wave)
  } catch (err) {
    cancelAnimationFrame(rafId)
    showError(err)
  }
}

function showError(err) {
  console.error(err)
  osd.textContent = `${current?.viz?.title ?? "This visualization"} crashed: ${err?.message ?? err}`
  osd.classList.add("show", "error")
}

export function showOSD(text, ms = 2200) {
  osd.textContent = text
  osd.classList.remove("error")
  osd.classList.add("show")
  clearTimeout(showOSD.timer)
  showOSD.timer = setTimeout(() => osd.classList.remove("show"), ms)
}

async function run(id) {
  const viz = vizById(id) ?? vizById(DEFAULT_VIZ)
  defined = null
  await loadScript(`visual/${viz.id}.js`)
  const def = defined
  if (!def?.init) throw new Error(`${viz.id}.js didn't define a visualization`)
  const options = def.options ?? {}
  if (options.playerColor) $player.color = options.playerColor
  const assets = await loadAssets(options.assets)
  current = { viz, def, assets, api: null, div: null, extraAnalysers: [] }
  setup()
  showOSD(viz.title)
  cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(frame)
}

/* ---------------- resizing ---------------- */

let resizeTimer
new ResizeObserver(() => {
  if (!current || current.def.options?.adaptSize === false) return
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    if (!current || current.size === `${stage.clientWidth}x${stage.clientHeight}`) return
    teardown()
    try {
      setup()
    } catch (err) {
      showError(err)
    }
  }, 200)
}).observe(stage)

/* ---------------- keyboard + mouse ---------------- */

document.addEventListener("keydown", (e) => {
  if (e.target.closest?.("input, textarea")) return
  if (e.key === "ArrowRight" || e.key === "n") controller?.next()
  else if (e.key === "ArrowLeft" || e.key === "p") controller?.prev()
  else if (e.key === "r" || e.key === "R") controller?.random()
  else if (e.key === "f" || e.key === "F" || e.key === "Enter") toggleFullscreen()
  else if (e.key === "Escape" && document.fullscreenElement) document.exitFullscreen()
  else return
  e.preventDefault()
})
stage.addEventListener("dblclick", (e) => {
  if (e.target.closest?.("input, button")) return
  toggleFullscreen()
})

export function toggleFullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen()
  const req = document.documentElement.requestFullscreen?.()
  req?.catch(() => controller?.maximize?.())
  if (!req) controller?.maximize?.()
}

/* ---------------- start ---------------- */

/**
 * Called by Visualizer.js once this page has loaded.
 * @param {{ bridge?: object, viz?: string, controller?: object }} options
 */
async function start(options = {}) {
  if (started) return
  started = true
  bridge = options.bridge ?? null
  controller = options.controller ?? null
  if (bridge) {
    analyser = bridge.analyser
    freq = new Uint8Array(analyser.frequencyBinCount)
    wave = new Uint8Array(analyser.fftSize)
    bridge.signal?.addEventListener("abort", stop, { once: true })
  }
  try {
    await run(options.viz ?? new URLSearchParams(location.search).get("viz") ?? DEFAULT_VIZ)
  } catch (err) {
    showError(err)
  }
}

function stop() {
  cancelAnimationFrame(rafId)
  teardown()
  hostSignal.abort()
}

window.addEventListener("pagehide", stop)

window.bananampHost = { start, stop, showOSD, toggleFullscreen, list: VISUALIZATIONS }
window.dispatchEvent(new Event("bananamp-ready"))

// opened directly (not from MediaPlayer): run on made-up audio
if (window.parent === window || new URLSearchParams(location.search).has("demo")) {
  start({})
}
