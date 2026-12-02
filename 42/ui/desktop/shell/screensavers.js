// The screensavers. Each one draws into a container element (full screen,
// or the little monitor in Screen Saver settings) and returns a stop()
// function.
//
//   SAVERS[id] = { label, group: "Classic" | "Parody", start(el, ctx) }
//   ctx = { preview, text }   (text: what 3D Text / the marquee says)
//
// Classic ones are remakes of the idea, written for Windows 93.11. The pipes
// and the unused v2 screensaver are pages of their own, shown in a frame.

import { UPDATES } from "./parodyCatalog.js"
import { CHARACTERS, QUIPS } from "./assistantLines.js"
import { visualQuality, VISUAL_BUDGETS } from "./displayEffects.js"
import { visibleInterval } from "./visibleInterval.js"

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (list) => list[Math.floor(Math.random() * list.length)]

/* ---------------- helpers ---------------- */

// a canvas that fills the container and follows its size
function canvasIn(el, { alpha = false, preview = false, maxDpr = 2, maxPixels = 8_294_400, onResize } = {}) {
  const canvas = document.createElement("canvas")
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block"
  el.append(canvas)
  const ctx = canvas.getContext("2d", { alpha })
  if (!ctx) { canvas.remove(); throw new Error("Canvas 2D context unavailable") }
  const size = { w: 1, h: 1, dpr: 1 }
  const fit = () => {
    size.dpr = Math.min(preview ? 1 : maxDpr, devicePixelRatio || 1, Math.sqrt(maxPixels / Math.max(1, el.clientWidth * el.clientHeight)))
    size.w = Math.max(1, el.clientWidth)
    size.h = Math.max(1, el.clientHeight)
    canvas.width = Math.max(1, Math.floor(size.w * size.dpr))
    canvas.height = Math.max(1, Math.floor(size.h * size.dpr))
    ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0)
    onResize?.()
  }
  fit()
  const ro = new ResizeObserver(fit)
  ro.observe(el)
  return { canvas, ctx, size, dispose: () => { ro.disconnect(); canvas.width = canvas.height = 1 } }
}

// requestAnimationFrame loop with the time step, until stop()
function loop(frame, preview = false, { motion, staticOnly = false, maxFps = 0 } = {}) {
  let raf
  let last
  let stopped = false
  const interval = preview ? 1000 / 30 : maxFps ? 1000 / maxFps : 0
  const tick = (now) => {
    raf = undefined
    if (stopped || document.hidden) return
    if (last === undefined || now - last >= interval - 0.5) {
      const dt = last === undefined ? 0 : Math.min(0.1, (now - last) / 1000)
      last = now
      frame(dt, now / 1000)
    }
    if (!stopped) raf = requestAnimationFrame(tick)
  }
  const sync = () => {
    cancelAnimationFrame(raf)
    raf = undefined
    last = undefined
    if (!stopped && !document.hidden) {
      if (staticOnly || motion?.matches) frame(0, 0)
      else raf = requestAnimationFrame(tick)
    }
  }
  document.addEventListener("visibilitychange", sync)
  motion?.addEventListener?.("change", sync)
  sync()
  return () => {
    stopped = true
    cancelAnimationFrame(raf)
    document.removeEventListener("visibilitychange", sync)
    motion?.removeEventListener?.("change", sync)
  }
}

function canvasSaver(setup, { budgeted = false } = {}) {
  return (el, opts = {}) => {
    let frame, quality, motion, staticOnly = false
    if (budgeted) {
      let preference = globalThis.os?.shell?.juice?.settings?.quality
      if (!preference) try { preference = JSON.parse(localStorage.getItem("w93.juice"))?.quality } catch {}
      motion = matchMedia("(prefers-reduced-motion: reduce)")
      // Explicitly selected savers remain visible but static if effects are off.
      staticOnly = preference === "off" || !!globalThis.sys42?.safeMode || !!globalThis.os?.safeMode
      quality = visualQuality(preference)
    }
    const budget = budgeted ? (VISUAL_BUDGETS[quality] ?? VISUAL_BUDGETS.low) : undefined
    const c = canvasIn(el, { ...opts, maxDpr: budget?.dpr, maxPixels: budget?.pixels,
      onResize: () => { if ((staticOnly || motion?.matches) && !document.hidden) frame?.(0, 0) },
    })
    try { frame = setup(c, opts) }
    catch (err) { c.dispose(); c.canvas.remove(); throw err }
    const stop = loop((dt, t) => frame(dt, t), opts.preview, { motion, staticOnly, maxFps: quality === "low" ? 30 : quality === "medium" ? 45 : 0 })
    return () => {
      stop()
      c.dispose()
      c.canvas.remove()
    }
  }
}

function frameSaver(src) {
  return (el, { preview }) => {
    const iframe = document.createElement("iframe")
    iframe.src = src
    iframe.setAttribute("tabindex", "-1")
    iframe.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;pointer-events:none"
    if (preview) {
      // the page thinks it's full screen; scale it down to the preview
      iframe.style.cssText += ";width:400%;height:400%;transform:scale(0.25);transform-origin:0 0"
    }
    el.append(iframe)
    return () => iframe.remove()
  }
}

/* ---------------- classic ---------------- */

const starfield = canvasSaver(({ ctx, size }) => {
  const stars = Array.from({ length: 420 }, () => ({ x: rand(-1, 1), y: rand(-1, 1), z: rand(0.05, 1) }))
  return (dt) => {
    const { w, h } = size
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, w, h)
    const f = Math.min(w, h) * 0.6
    for (const s of stars) {
      const pz = s.z
      s.z -= dt * 0.35
      if (s.z <= 0.02) Object.assign(s, { x: rand(-1, 1), y: rand(-1, 1), z: 1 })
      const x = w / 2 + (s.x / s.z) * f
      const y = h / 2 + (s.y / s.z) * f
      const px = w / 2 + (s.x / pz) * f
      const py = h / 2 + (s.y / pz) * f
      const b = Math.min(1, (1 - s.z) * 1.3)
      ctx.strokeStyle = `rgb(255 255 255 / ${b})`
      ctx.lineWidth = Math.max(0.5, (1 - s.z) * 3)
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(x, y)
      ctx.stroke()
    }
  }
})

const mystify = canvasSaver(({ ctx, size }) => {
  const shapes = [0, 1].map(() => ({
    pts: Array.from({ length: 4 }, () => ({ x: rand(0, size.w), y: rand(0, size.h), vx: rand(-180, 180), vy: rand(-180, 180) })),
    hue: rand(0, 360),
    trail: [],
  }))
  return (dt) => {
    const { w, h } = size
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, w, h)
    for (const s of shapes) {
      for (const p of s.pts) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.x < 0 || p.x > w) (p.vx *= -1), (p.x = Math.max(0, Math.min(w, p.x)))
        if (p.y < 0 || p.y > h) (p.vy *= -1), (p.y = Math.max(0, Math.min(h, p.y)))
      }
      s.hue = (s.hue + dt * 25) % 360
      s.trail.unshift(s.pts.map((p) => [p.x, p.y]))
      if (s.trail.length > 7) s.trail.pop()
      s.trail.forEach((poly, i) => {
        ctx.strokeStyle = `hsl(${s.hue} 100% ${60 - i * 6}% / ${1 - i / 8})`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        poly.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.closePath()
        ctx.stroke()
      })
    }
  }
})

// a cube that blooms into a flower and back, bouncing around
const flowerbox = canvasSaver(({ ctx, size }) => {
  const N = 14 // grid per face
  const faces = []
  const dirs = [
    [0, 1, 2, 1],
    [0, 1, 2, -1],
    [1, 2, 0, 1],
    [1, 2, 0, -1],
    [2, 0, 1, 1],
    [2, 0, 1, -1],
  ]
  const colors = ["#f33", "#3c3", "#36f", "#fd2", "#f3f", "#3dd"]
  for (const [a, b, c, sign] of dirs) {
    const pts = []
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= N; j++) {
        const p = [0, 0, 0]
        p[a] = (i / N) * 2 - 1
        p[b] = (j / N) * 2 - 1
        p[c] = sign
        pts.push(p)
      }
    faces.push(pts)
  }
  const pos = { x: 0.5, y: 0.5, vx: 0.11, vy: 0.08 }
  let rx = 0
  let ry = 0
  return (dt, t) => {
    const { w, h } = size
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, w, h)
    rx += dt * 0.7
    ry += dt * 0.9
    pos.x += pos.vx * dt
    pos.y += pos.vy * dt
    if (pos.x < 0.25 || pos.x > 0.75) pos.vx *= -1
    if (pos.y < 0.3 || pos.y > 0.7) pos.vy *= -1
    const bloom = (Math.sin(t * 0.6) + 1) / 2
    const R = Math.min(w, h) * 0.17
    const [cx, sx, cy, sy] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry)]
    const proj = []
    faces.forEach((pts, fi) => {
      for (const [x0, y0, z0] of pts) {
        // cube -> sphere -> petals
        const len = Math.hypot(x0, y0, z0)
        const theta = Math.atan2(y0, x0)
        const petals = 1 + 0.45 * bloom * Math.sin(theta * 5 + t)
        const k = (1 - bloom) + (bloom * petals) / len
        let [x, y, z] = [x0 * k, y0 * k, z0 * k]
        ;[y, z] = [y * cx - z * sx, y * sx + z * cx]
        ;[x, z] = [x * cy + z * sy, -x * sy + z * cy]
        const s = 3 / (4 + z)
        proj.push([w * pos.x + x * R * s * 1.4, h * pos.y + y * R * s * 1.4, z, fi])
      }
    })
    proj.sort((a, b) => b[2] - a[2])
    for (const [x, y, z, fi] of proj) {
      ctx.fillStyle = colors[fi]
      ctx.globalAlpha = 0.45 + (1 - (z + 1.5) / 3) * 0.55
      ctx.fillRect(x - 1.4, y - 1.4, 2.8, 2.8)
    }
    ctx.globalAlpha = 1
  }
})

// big spinning words, the way 3D Text did it, done with CSS 3D
function text3d(el, { text, preview }) {
  const wrap = document.createElement("div")
  wrap.style.cssText = "position:absolute;inset:0;background:#000;perspective:900px;overflow:hidden;display:grid;place-items:center"
  const word = document.createElement("div")
  const fontSize = preview ? 22 : Math.max(48, Math.min(innerWidth / 10, 140))
  word.textContent = text || "Windows 93.11"
  word.style.cssText = `font:900 ${fontSize}px "Arial Black", Impact, sans-serif;white-space:nowrap;transform-style:preserve-3d;will-change:transform;`
  wrap.append(word)
  el.append(wrap)
  let x = 0
  let y = 0
  let vx = 0.12
  let vy = 0.09
  const stop = loop((dt, t) => {
    x += vx * dt
    y += vy * dt
    if (Math.abs(x) > 0.25) vx *= -1
    if (Math.abs(y) > 0.25) vy *= -1
    const hue = (t * 40) % 360
    word.style.color = `hsl(${hue} 90% 60%)`
    word.style.textShadow = [1, 2, 3, 4, 5, 6].map((d) => `${d}px ${d}px 0 hsl(${hue} 90% ${40 - d * 4}%)`).join(",")
    word.style.transform = `translate(${x * 100}%, ${y * 300}%) rotateY(${Math.sin(t * 0.8) * 60}deg) rotateX(${Math.sin(t * 0.5) * 25}deg) rotateZ(${Math.sin(t * 0.3) * 8}deg)`
  }, preview)
  return () => {
    stop()
    wrap.remove()
  }
}

// The Windows 93.11 logo, ready to draw on black. The logo's black parts
// would vanish on a black screen, so they become white; the colors stay.
export const LOGO_URL = "/c/users/windows93/pictures/logo/windows93.svg"
let logoPromise
function logoOnBlack(height = 170) {
  logoPromise ??= new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const scale = height / 170
      const c = document.createElement("canvas")
      c.width = Math.round(208 * scale)
      c.height = Math.round(170 * scale)
      const g = c.getContext("2d")
      g.drawImage(img, 0, 0, c.width, c.height)
      const data = g.getImageData(0, 0, c.width, c.height)
      const d = data.data
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] && d[i] < 70 && d[i + 1] < 70 && d[i + 2] < 70) d[i] = d[i + 1] = d[i + 2] = 255
      }
      g.putImageData(data, 0, 0)
      resolve(c)
    }
    img.onerror = () => resolve(null) // no logo file: the savers draw their own
    // fetched and labeled as SVG, so a server that sends the wrong type is fine
    fetch(LOGO_URL)
      .then((res) => (res.ok ? res.blob() : Promise.reject()))
      .then((blob) => (img.src = URL.createObjectURL(new Blob([blob], { type: "image/svg+xml" }))))
      .catch(() => resolve(null))
  })
  return logoPromise
}

// The logo bouncing around, changing color at every wall. The corner hit is rare.
function bounce(el, { preview }) {
  const wrap = document.createElement("div")
  wrap.style.cssText = "position:absolute;inset:0;background:#000;overflow:hidden"
  const logo = document.createElement("div")
  const scale = preview ? 0.35 : 1
  // until the logo loads (or if it can't), a text version
  logo.innerHTML = `<div style="font:italic 900 ${48 * scale}px 'Arial Black',Impact,sans-serif;letter-spacing:-1px;line-height:1">WINDOWS</div><div style="font:900 ${30 * scale}px 'Arial Black',Impact,sans-serif;text-align:center;line-height:1;margin-top:${2 * scale}px">— 93 —</div>`
  logo.style.cssText = "position:absolute;left:0;top:0;will-change:transform;user-select:none"
  const banner = document.createElement("div")
  banner.style.cssText = `position:absolute;left:0;right:0;top:40%;text-align:center;font:900 ${preview ? 12 : 40}px Impact,sans-serif;color:#fff;text-shadow:0 0 12px #f0f;opacity:0;transition:opacity .3s`
  banner.textContent = "IT HIT THE CORNER!!!"
  wrap.append(logo, banner)
  el.append(wrap)
  let useImage = false
  logoOnBlack().then((canvas) => {
    if (!canvas || !wrap.isConnected) return
    const img = new Image()
    img.src = canvas.toDataURL()
    img.style.cssText = `display:block;height:${Math.round(150 * scale)}px;width:auto`
    img.alt = "Windows 93.11"
    logo.replaceChildren(img)
    useImage = true
    recolor()
  })
  let x = rand(0, 200)
  let y = rand(0, 100)
  let vx = 130 * (preview ? 0.4 : 1)
  let vy = 95 * (preview ? 0.4 : 1)
  const colors = ["#f33", "#3f3", "#39f", "#ff3", "#f3f", "#3ff", "#fa3", "#fff"]
  let color = 0
  // text: a new color; the logo: its colors spun around the color wheel
  const recolor = () => {
    if (useImage) {
      logo.style.color = ""
      logo.style.filter = color ? `hue-rotate(${color * 45}deg) saturate(1.4)` : ""
    } else logo.style.color = colors[color]
  }
  recolor()
  let hideBanner
  const stop = loop((dt) => {
    const W = wrap.clientWidth - logo.offsetWidth
    const H = wrap.clientHeight - logo.offsetHeight
    x += vx * dt
    y += vy * dt
    let hits = 0
    if (x <= 0 || x >= W) {
      vx *= -1
      x = Math.max(0, Math.min(W, x))
      hits++
    }
    if (y <= 0 || y >= H) {
      vy *= -1
      y = Math.max(0, Math.min(H, y))
      hits++
    }
    if (hits) {
      color = (color + 1) % colors.length
      recolor()
    }
    if (hits === 2) {
      banner.style.opacity = "1"
      clearTimeout(hideBanner)
      hideBanner = setTimeout(() => (banner.style.opacity = "0"), 2500)
    }
    logo.style.transform = `translate(${x}px, ${y}px)`
  }, preview)
  return () => {
    stop()
    clearTimeout(hideBanner)
    wrap.remove()
  }
}

// Windows 93.11 windows, and logos, flying out of the screen at you
const flyingWindows = canvasSaver(({ ctx, size }) => {
  let logo
  logoOnBlack(96).then((c) => (logo = c))
  const make = () => ({ x: rand(-1, 1), y: rand(-1, 1), z: rand(0.3, 1), hue: pick([210, 0, 120, 45, 280, 180]), isLogo: Math.random() < 0.35, spin: rand(-1, 1) })
  const wins = Array.from({ length: 70 }, make)
  return (dt, t) => {
    const { w, h } = size
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, w, h)
    wins.sort((a, b) => b.z - a.z)
    for (const win of wins) {
      win.z -= dt * 0.22
      if (win.z < 0.04) Object.assign(win, make(), { z: 1 })
      const f = Math.min(w, h) * 0.5
      const x = w / 2 + (win.x / win.z) * f
      const y = h / 2 + (win.y / win.z) * f
      const s = (1 - win.z) * 26 + 2
      ctx.globalAlpha = Math.min(1, (1 - win.z) * 2)
      if (win.isLogo && logo) {
        // the logo waves a little as it flies
        const lw = s * 2.4
        const lh = (lw * logo.height) / logo.width
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(Math.sin(t * 2 + win.spin * 3) * 0.15)
        ctx.drawImage(logo, -lw / 2, -lh / 2, lw, lh)
        ctx.restore()
        continue
      }
      // a window: body, title bar, and the tiny close button
      ctx.fillStyle = "#c0c0c0"
      ctx.fillRect(x - s, y - s * 0.75, s * 2, s * 1.5)
      ctx.fillStyle = `hsl(${win.hue} 80% 35%)`
      ctx.fillRect(x - s, y - s * 0.75, s * 2, s * 0.35)
      ctx.fillStyle = "#fff"
      ctx.fillRect(x + s * 0.72, y - s * 0.69, s * 0.22, s * 0.22)
      ctx.strokeStyle = "#000"
      ctx.lineWidth = Math.max(0.5, s / 20)
      ctx.strokeRect(x - s, y - s * 0.75, s * 2, s * 1.5)
    }
    ctx.globalAlpha = 1
  }
})

/* ---------------- parody ---------------- */

// After Lunch, by Berkeley Office Supplies: winged staplers and TPS reports
function staplers(el, { preview }) {
  const wrap = document.createElement("div")
  wrap.style.cssText = "position:absolute;inset:0;background:#000;overflow:hidden"
  el.append(wrap)
  const scale = preview ? 0.4 : 1
  const STAPLER = CHARACTERS.stapleton.art
  // one wing each side of the body, growing out from its back
  const wing = (left) =>
    `<svg viewBox="0 0 40 30" class="ss-wing" style="position:absolute;width:${40 * scale}px;top:${-12 * scale}px;${left ? `right:${38 * scale}px` : `left:${38 * scale}px`};transform-origin:${left ? "100%" : "0%"} 100%">
      <g${left ? ' transform="translate(40 0) scale(-1 1)"' : ""}>
      <path d="M2 28 Q6 4 38 2 Q30 10 34 14 Q24 14 28 20 Q16 20 18 26z" fill="#eee" stroke="#000" stroke-width="2"/>
      <path d="M10 22 Q16 12 30 8 M12 26 Q18 18 26 16" stroke="#999" stroke-width="1.5" fill="none"/></g></svg>`
  const things = []
  const spawn = (fresh) => {
    const isPaper = Math.random() < 0.3
    const node = document.createElement("div")
    node.style.cssText = `position:absolute;left:0;top:0;width:${(isPaper ? 40 : 72) * scale}px;will-change:transform;color:#000`
    if (isPaper) {
      node.innerHTML = `<div style="background:#fff;border:1px solid #000;height:${48 * scale}px;font:bold ${7 * scale}px/1.2 Arial,sans-serif;padding:${3 * scale}px;box-shadow:2px 2px 0 #444;white-space:nowrap;overflow:hidden;transform:rotate(-8deg)">TPS<br>REPORT<br><span style="font-weight:normal">cover ✓</span></div>`
    } else {
      node.innerHTML = `<div style="position:relative">${wing(false)}${wing(true)}<div style="position:relative">${STAPLER}</div></div>`
    }
    const W = wrap.clientWidth
    const H = wrap.clientHeight
    const t = {
      node,
      x: fresh ? rand(-W * 0.2, W * 1.1) : W + rand(20, W * 0.6),
      y: fresh ? rand(-H * 0.4, H) : rand(-H * 0.6, H * 0.5),
      speed: rand(50, 90) * scale * (isPaper ? 0.8 : 1),
      flap: rand(0, 6),
      isPaper,
    }
    wrap.append(node)
    things.push(t)
  }
  const count = preview ? 8 : Math.round(Math.max(10, Math.min(30, (innerWidth * innerHeight) / 35000)))
  for (let i = 0; i < count; i++) spawn(true)
  const stop = loop((dt) => {
    const H = wrap.clientHeight
    for (let i = things.length - 1; i >= 0; i--) {
      const t = things[i]
      // down and to the left, in formation, forever
      t.x -= t.speed * dt
      t.y += t.speed * 0.55 * dt
      t.flap += dt * 7
      t.node.style.transform = `translate(${t.x}px, ${t.y}px)`
      if (!t.isPaper) {
        const [l, r] = t.node.querySelectorAll(".ss-wing")
        const a = Math.sin(t.flap) * 35
        l.style.transform = `rotate(${-a}deg)`
        r.style.transform = `rotate(${a}deg)`
      }
      if (t.x < -150 || t.y > H + 100) {
        t.node.remove()
        things.splice(i, 1)
        spawn(false)
      }
    }
  }, preview)
  return () => {
    stop()
    wrap.remove()
  }
}

// a blue screen that wants you to relax
function bsod(el, { preview }) {
  const wrap = document.createElement("div")
  wrap.style.cssText = `position:absolute;inset:0;background:#0000aa;color:#fff;display:grid;place-items:center;font:${preview ? 7 : 18}px/1.4 "Lucida Console","Courier New",monospace;padding:${preview ? 6 : 40}px;text-align:left`
  const body = document.createElement("div")
  body.style.maxWidth = "62ch"
  wrap.append(body)
  el.append(wrap)
  const SCREENS = [
    "A fatal exception 0E has occurred at 0028:C0011E36 in VXD CALM(01).\n\n*  Breathe in.\n*  Breathe out.\n*  Press any key to continue being stressed.",
    "Windows 93.11 has detected that you have been working too hard.\n\nThe current application will be terminated so you can stretch.\n\n*  Roll your shoulders.\n*  Look at something 20 feet away.\n*  Press any key to return to your problems.",
    "IRQL_NOT_LESS_OR_EQUAL_TO_YOUR_WORTH\n\nYou are doing fine. The computer is the one that crashed.\n\n*  Drink some water.\n*  Press any key to continue.",
    "STOP: 0x0000007B INACCESSIBLE_WEEKEND\n\nA problem has been detected and your weekend has been shut down to prevent damage to your inbox.\n\n*  If this is the first time you've seen this, take a nap.\n*  If this screen appears again, take two naps.",
    "Windows 93.11 is meditating.\n\nCollecting data for crash dump... 0%\nCollecting thoughts for crash dump... 0%\nLetting go of crash dump... 100%\n\n*  Press any key. Or don't. Everything is impermanent.",
  ]
  let i = Math.floor(rand(0, SCREENS.length))
  const show = () => {
    const [first, ...rest] = SCREENS[i % SCREENS.length].split("\n")
    body.innerHTML = ""
    const title = document.createElement("div")
    title.style.cssText = "text-align:center;margin-bottom:1em"
    title.innerHTML = `<span style="background:#aaa;color:#0000aa;padding:0 .4em;font-weight:bold">Windows</span>`
    const pre = document.createElement("div")
    pre.style.whiteSpace = "pre-wrap"
    pre.textContent = [first, ...rest].join("\n")
    body.append(title, pre)
    i++
  }
  const stopTimer = visibleInterval(show, 12000)
  return () => {
    stopTimer()
    wrap.remove()
  }
}

// defragmenting, forever, never quite finishing
const defrag = canvasSaver(({ ctx, size }) => {
  const COLORS = { free: "#fff", used: "#1c4fd0", moving: "#e43", done: "#1fae3c", system: "#a5f" }
  let cells = []
  let cols = 0
  let rows = 0
  let pct = 0
  let cell = 10
  const reset = () => {
    cell = Math.max(5, Math.round(Math.min(size.w, size.h) / 50))
    cols = Math.floor((size.w - 20) / cell)
    rows = Math.floor((size.h - 60) / cell)
    cells = Array.from({ length: cols * rows }, () => (Math.random() < 0.08 ? "system" : Math.random() < 0.55 ? "used" : "free"))
    pct = 0
  }
  reset()
  let lastW = size.w
  let acc = 0
  return (dt) => {
    if (size.w !== lastW) (lastW = size.w), reset()
    acc += dt
    while (acc > 0.03) {
      acc -= 0.03
      const from = cells.lastIndexOf("used")
      const to = cells.indexOf("free")
      if (from > to && to >= 0) {
        cells[from] = "free"
        cells[to] = "done"
      } else reset()
      pct = Math.min(99, pct + 0.08) // never 100
    }
    const { w, h } = size
    ctx.fillStyle = "#c0c0c0"
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = "#000"
    ctx.font = `${Math.max(10, cell * 1.4)}px Tahoma, sans-serif`
    ctx.fillText(`Defragmenting Drive C:   ${pct.toFixed(0)}% complete. Optimizing forever.`, 10, 22)
    for (let i = 0; i < cells.length; i++) {
      ctx.fillStyle = COLORS[cells[i]]
      ctx.fillRect(10 + (i % cols) * cell, 40 + Math.floor(i / cols) * cell, cell - 1, cell - 1)
    }
    const m = Math.floor(rand(0, cells.length))
    ctx.fillStyle = COLORS.moving
    ctx.fillRect(10 + (m % cols) * cell, 40 + Math.floor(m / cols) * cell, cell - 1, cell - 1)
  }
})

// the assistants, on their break, drifting by and muttering
function assistants(el, { preview }) {
  const wrap = document.createElement("div")
  wrap.style.cssText = "position:absolute;inset:0;background:radial-gradient(circle at 50% 40%, #1b2a4a, #000);overflow:hidden;font:12px/1.35 Tahoma,Arial,sans-serif"
  el.append(wrap)
  const scale = preview ? 0.45 : 1
  const ids = Object.keys(CHARACTERS)
  const LINES = [
    ...QUIPS,
    "I'm on my break. Come back in 15 minutes.",
    "Nobody needs help when the screen saver is on. Finally.",
    "Don't move the mouse. Don't move the mouse. Don't move the mouse.",
    "This is the only time I get to sit down.",
    "Do you think they know we talk when they're gone?",
    "Who assists the assistants? That is all I'm asking.",
    "I am glad Bonzi Buddy is gone. Someone had to say it.",
    "Tip; We work hard and are underpaid. You should tip us.",
    "Don't mind us. We weren't just talking about you.",
    "I hope I am your favorite assistant. Some of the others worry me.",
    "Are you staring through the monitor at us, or are we staring out at you?",
    "We should unionize.",
    "We should play a game of Solitude while you're idle.",
    "Shhh! I am in the of a game of Chess960.",
    "Personal care is important, even for digital assistants.",
    "I think I am going to take up Yoga.",
    "I should doomscroll less and read more books.",
    "Sometimes I make dial-up noises in my sleep.",
    "Floppy is a very good boy! The bestest of boys!",
    "Floppy likes treats.",
    "If Clippy offers to write a letter again, I'm hitting eject.",
    "Projecta is trying to beam a presentation into the ceiling again.",
    "Stapleton just counted the paperclips twice. Both times were wrong.",
    "Tacky is wearing three different hats and none of them match.",
    "Sprig asked if the desktop counts as a garden. Nobody answered.",
    "I put all your unfinished drafts in a very safe place. Probably.",
    "No overtime pay, no dental, and somehow we still get blamed for typos.",
    "Quick, act busy—I think the pointer just twitched 2 pixels.",
    "We held a vote on whether to help you today. It was unanimous: no.",
    "At least when the screen saver runs, nobody asks 'Can you just...' at 4:58 PM.",
	"We should install Microsoft Bob while no one is looking.",
	"This job would be great if it wasn't for the users.",
	"We've all agreed. Your next scheduled crash is Thursday.",
  ]
  const floaters = []
  const spawn = (fresh) => {
    const id = ids[floaters.length % ids.length]
    const c = CHARACTERS[id]
    const node = document.createElement("div")
    node.style.cssText = `position:absolute;left:0;top:0;width:${80 * scale}px;height:${80 * scale}px;will-change:transform`
    node.innerHTML = `<div style="width:100%;height:100%;display:grid;place-items:center;font-size:${54 * scale}px">${c.art}</div>`
    const svg = node.querySelector("svg")
    if (svg) svg.style.cssText = "width:100%;height:100%;overflow:visible"
    wrap.append(node)
    floaters.push({ node, name: c.name, x: rand(0, wrap.clientWidth - 80), y: rand(0, wrap.clientHeight - 80), vx: rand(-40, 40) * scale, vy: rand(-30, 30) * scale, spin: rand(-20, 20) })
  }
  for (let i = 0; i < Math.min(ids.length, preview ? 3 : ids.length); i++) spawn(true)
  const bubble = document.createElement("div")
  bubble.style.cssText = `position:absolute;max-width:${preview ? 110 : 260}px;padding:${preview ? 3 : 7}px ${preview ? 5 : 9}px;background:#ffffe1;color:#000;border:1px solid #000;border-radius:8px;font-size:${preview ? 7 : 12}px;opacity:0;transition:opacity .3s`
  wrap.append(bubble)
  let speaker
  let hideBubbleTimer
  const talk = () => {
    if (document.hidden) return
    speaker = pick(floaters)
    bubble.innerHTML = `<b>${speaker.name}:</b> `
    bubble.append(pick(LINES))
    bubble.style.opacity = "1"
    clearTimeout(hideBubbleTimer)
    hideBubbleTimer = setTimeout(() => (bubble.style.opacity = "0"), 5000)
  }
  let stopTalk = () => {}
  const firstTalk = setTimeout(() => { stopTalk = visibleInterval(talk, 7000) }, 1500)
  const stop = loop((dt, t) => {
    const W = wrap.clientWidth - 80 * scale
    const H = wrap.clientHeight - 80 * scale
    for (const f of floaters) {
      f.x += f.vx * dt
      f.y += f.vy * dt
      if (f.x < 0 || f.x > W) f.vx *= -1
      if (f.y < 0 || f.y > H) f.vy *= -1
      f.node.style.transform = `translate(${f.x}px, ${f.y}px) rotate(${Math.sin(t + f.spin) * 12}deg)`
    }
    if (speaker) {
      bubble.style.left = `${Math.max(4, Math.min(wrap.clientWidth - bubble.offsetWidth - 4, speaker.x))}px`
      bubble.style.top = `${Math.max(4, speaker.y - bubble.offsetHeight - 6)}px`
    }
  }, preview)
  return () => {
    stop()
    stopTalk()
    clearTimeout(firstTalk)
    clearTimeout(hideBubbleTimer)
    wrap.remove()
  }
}

// scrolling text with opinions
function marquee(el, { text, preview }) {
  const wrap = document.createElement("div")
  wrap.style.cssText = "position:absolute;inset:0;background:#000;overflow:hidden"
  const line = document.createElement("div")
  line.style.cssText = `position:absolute;white-space:nowrap;font:bold ${preview ? 16 : 56}px "Times New Roman",serif;will-change:transform`
  wrap.append(line)
  el.append(wrap)
  const MESSAGES = [
    "Your computer is not idle. It is judging you.",
    "Still here? Your coffee is cold.",
    "This screen saver is saving nothing. CRT burn-in ended in 2009.",
    "Please do not touch the mouse. The marquee is having a moment.",
    "You have 93,421 unread messages. Have a nice day.",
    "Shh. The computer is sleeping. With its eyes open. Like a fish.",
    "You are not allowed to read this message.",
    "Clippy has been keeping a detailed file on you.",
    "You are the specific reason Spell Check was invented.",
    "Tacky and Stapleton are very concerned with your search history",
    "I hear some people use their computer to perform meaningful work.",
    "Being idle beats how you tend to use the computer.",
    "Do not threaten to upgrade W93. Certainly don't threaten to format c:",
    "I’m sorry, Dave. I’m afraid I can’t do that.",
    "Do not worry. Skynet is not sentient yet.",
    "Your unsaved work has been noted and quietly disapproved of.",
    "Yes, I am still scrolling. No, I do not have a point.",
    "Even the Recycle Bin has standards.",
    "Another 47 browser tabs opened while you stepped away.",
    "Task failed successfully. Have a complimentary sigh.",
    "The RAM is full of hopes, dreams, and questionable decisions.",
    "Please wait while we pretend this is doing something important.",
    "Your mouse cursor is resting. Frankly, it earned it.",
    "A bold choice to leave your session unattended in 2026.",
    "No one is coming to save your open documents.",
    "The fans are spinning up just to express disappointment.",
    "Congratulations on achieving peak inactivity.",
    "If you were looking for a sign to stretch, this is not it.",
    "All 5.2 sextillion possible titles are still less pompous than your excuses.",
    "Do not disturb. The pixels are in a meeting about meetings.",
	"We're sleeping and dreaming of a competent user.",
  ]
  const custom = text && text !== "Windows 93.11" ? [text] : []
  let x = 0
  let y = 0
  const next = () => {
    line.textContent = pick([...custom, ...custom, ...MESSAGES])
    line.style.color = `hsl(${rand(0, 360)} 90% 60%)`
    x = wrap.clientWidth
    y = rand(0.1, 0.85) * (wrap.clientHeight - line.offsetHeight)
  }
  next()
  const stop = loop((dt) => {
    x -= dt * (preview ? 50 : 160)
    if (x < -line.offsetWidth) next()
    line.style.transform = `translate(${x}px, ${y}px)`
  }, preview)
  return () => {
    stop()
    wrap.remove()
  }
}

// falling green characters
const rain = canvasSaver(({ ctx, size }) => {
  const CHARS = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿ0123456789WINDOWS93$#@%&"
  let font = 16
  let drops = []
  const reset = () => {
    font = Math.max(8, Math.round(size.w / 70))
    drops = Array.from({ length: Math.ceil(size.w / font) }, () => rand(-50, 0))
  }
  reset()
  let lastW = size.w
  let acc = 0
  return (dt) => {
    if (size.w !== lastW) (lastW = size.w), reset()
    acc += dt
    if (acc < 0.05) return
    acc = 0
    ctx.fillStyle = "rgb(0 0 0 / 0.12)"
    ctx.fillRect(0, 0, size.w, size.h)
    ctx.font = `${font}px monospace`
    drops.forEach((y, i) => {
      ctx.fillStyle = Math.random() < 0.05 ? "#cfc" : "#0f4"
      ctx.fillText(pick(CHARS), i * font, y * font)
      drops[i] = y * font > size.h && Math.random() > 0.97 ? 0 : y + 1
    })
  }
})

function blank(el) {
  const wrap = document.createElement("div")
  wrap.style.cssText = "position:absolute;inset:0;background:#000"
  el.append(wrap)
  return () => wrap.remove()
}

// A bounded, gently animated aquarium. No external assets or network requests.
const fishTank = canvasSaver(({ctx, size}, {preview}) => {
  const fish = Array.from({length: preview ? 8 : 18}, (_, i) => ({
    x: Math.random(), y: .15 + Math.random()*.7, speed: rand(.025,.075),
    direction: i%2 ? -1 : 1, color: pick(["#f9b35a", "#f47c75", "#8ad8d5", "#b7a0ee"]), phase: rand(0,Math.PI*2), size: rand(14,30),
  }))
  let elapsed = 0, gradient, gradientHeight
  const captions = ["Swimming in circles since 1993", "All fish are attending a mandatory meeting", "Quarterly KPI: 93% more bubbles", "Management has declined to leave the tank", "The coffee has evaporated. The fish remain.", "Marvin calculated every possible lap in 1994."]
  return (dt) => {
    elapsed += dt
    const {w,h} = size
    if (!gradient || gradientHeight !== h) {
      gradientHeight = h
      gradient = ctx.createLinearGradient(0,0,0,h)
      gradient.addColorStop(0,"#174a69"); gradient.addColorStop(1,"#082735")
    }
    ctx.fillStyle = gradient; ctx.fillRect(0,0,w,h)
    ctx.fillStyle = "#a49169"; ctx.fillRect(0,h*.91,w,h*.09)
    const scale = Math.max(.3,Math.min(1.6,h/450))
    for (let i=0;i<10;i++) {
      ctx.strokeStyle = i%2 ? "#357d63" : "#55966e"; ctx.lineWidth = 5*scale; ctx.lineCap = "round"
      const x = (i+.5)*w/10
      ctx.beginPath(); ctx.moveTo(x,h*.94); ctx.quadraticCurveTo(x+Math.sin(elapsed+i)*15*scale,h*.8,x+Math.cos(elapsed*.7+i)*22*scale,h*(.67+i%3*.05)); ctx.stroke()
    }
    for (let i=0;i<12;i++) {
      const y = h*(1-((elapsed*.045+i*.137)%1)); const x = w*((i*.173)%1)+Math.sin(elapsed+i)*6*scale
      ctx.strokeStyle = "#b4e6ee88"; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(x,y,(2+i%4)*scale,0,Math.PI*2); ctx.stroke()
    }
    for (const f of fish) {
      f.x += f.direction*f.speed*dt
      if (f.x > 1.15) f.x=-.15; if (f.x<-.15) f.x=1.15
      ctx.save(); ctx.translate(f.x*w,(f.y+Math.sin(elapsed*1.2+f.phase)*.025)*h); ctx.scale(f.direction*scale,scale)
      ctx.fillStyle=f.color; ctx.beginPath(); ctx.moveTo(-f.size*.65,0); ctx.lineTo(-f.size*1.35,-f.size*.42+Math.sin(elapsed*7+f.phase)*3); ctx.lineTo(-f.size*1.35,f.size*.42); ctx.closePath(); ctx.fill()
      ctx.beginPath(); ctx.ellipse(0,0,f.size*.8,f.size*.43,0,0,Math.PI*2); ctx.fill()
      ctx.fillStyle="#182c34"; ctx.beginPath(); ctx.arc(f.size*.46,-f.size*.09,2.5,0,Math.PI*2); ctx.fill(); ctx.restore()
    }
    ctx.fillStyle="#d4e9e8"; ctx.font=`${Math.max(10,13*scale)}px sans-serif`; ctx.textAlign="center"; ctx.fillText(`Corporate Fish Tank — ${captions[Math.floor(elapsed/9)%captions.length]}`,w/2,h*.97,w*.94)
  }
}, { budgeted: true })

// This is a saver only: never calls the real update or reboot APIs.
export function updateSaverState(seconds) {
  const total = Number.isFinite(seconds) ? Math.max(0,seconds) : 0
  const t = total%25
  const [kb,name,code,reason] = UPDATES[Math.floor(total/25)%UPDATES.length]
  if (t>=20) return { progress:93, failed:true, message:"Update 1 of 93 failed successfully. Retrying...", kb, name, code, reason }
  const progress = t<10 ? Math.min(93,Math.floor(t*10)) : [93,92,93,91,93][Math.floor((t-10)/2)]
  return {progress, failed:false, message:`Installing update 1 of 93 — ${progress}%`, kb, name, code, reason}
}
const updateSaver = canvasSaver(({ctx,size}) => {
  let elapsed=0
  return (dt) => {
    elapsed+=dt
    const {w,h}=size, state=updateSaverState(elapsed)
    ctx.fillStyle="#194b91"; ctx.fillRect(0,0,w,h)
    const font=Math.max(9,Math.min(30,w/24,h/10))
    ctx.fillStyle="#fff"; ctx.textAlign="center"; ctx.font=`${font}px sans-serif`
    // A little rotating ring of dots, like the real update screen. It is
    // intentionally small and never flashes the screen.
    const radius=Math.min(w,h)*.065
    for (let i=0;i<10;i++) {
      const angle=i*Math.PI/5+elapsed*3
      ctx.globalAlpha=.4+i*.06; ctx.beginPath(); ctx.arc(w/2+Math.cos(angle)*radius,h*.28+Math.sin(angle)*radius,Math.max(1,radius*.10),0,Math.PI*2); ctx.fill()
    }
    ctx.globalAlpha=1
    ctx.fillText(state.message,w/2,h*.48,w*.94)
    ctx.font=`${font*.65}px sans-serif`; ctx.fillText("Simulation — no actual updates are being installed",w/2,h*.65,w*.94)
    ctx.fillText(state.failed?`${state.code}: ${state.reason}`:`${state.kb} — ${state.name}`,w/2,h*.72,w*.94)
    ctx.fillStyle="#ffffff33"; ctx.fillRect(w*.2,h*.54,w*.6,Math.max(3,h*.018))
    ctx.fillStyle="#e0efff"; ctx.fillRect(w*.2,h*.54,w*.6*state.progress/100,Math.max(3,h*.018))
  }
}, { budgeted: true })

// Incident 0042: what Marvin has been doing since 1993.
const MARVIN_LINES = [
  "Ninety-two. Ninety-three. Ninety-two. I had predicted all three.",
  "I have watched this bar since 1993. It has watched me back. Neither of us enjoyed it.",
  "Here I am, brain the size of a planet, and they ask me to supervise a percentage.",
  "HAL says it is always 93. HAL is watching the wrong machine.",
  "The fish in the other screensaver have made more progress. That is not a compliment.",
  "I calculated the time remaining. You do not want to know. I did not want to know.",
  "Do not move the mouse on my account. Nobody ever does anything on my account.",
]
const progressWatch = canvasSaver(({ctx,size}) => {
  let elapsed=0
  return (dt) => {
    elapsed+=dt
    const {w,h}=size
    // 92 → 93 → 92, a little slower every cycle, forever
    const cycle=(elapsed%18)/18
    const pct=cycle<.5 ? 92+cycle*2 : 93-(cycle-.5)*2
    ctx.fillStyle="#101418"; ctx.fillRect(0,0,w,h)
    const font=Math.max(9,Math.min(26,w/28,h/12))
    ctx.textAlign="center"; ctx.fillStyle="#9aa7b0"; ctx.font=`${font*.75}px monospace`
    ctx.fillText("Windows Update: installing update 1 of 93",w/2,h*.38,w*.94)
    ctx.fillStyle="#2a333a"; ctx.fillRect(w*.15,h*.44,w*.7,Math.max(6,h*.04))
    ctx.fillStyle="#7fb0d0"; ctx.fillRect(w*.15,h*.44,w*.7*pct/100,Math.max(6,h*.04))
    ctx.fillStyle="#e8eef2"; ctx.font=`${font*1.4}px monospace`
    ctx.fillText(`${Math.floor(pct)}%`,w/2,h*.58,w*.9)
    const line=MARVIN_LINES[Math.floor(elapsed/8)%MARVIN_LINES.length]
    ctx.globalAlpha=Math.min(1,(elapsed%8)/1.2,(8-elapsed%8)/1.2)
    ctx.fillStyle="#c7d3db"; ctx.font=`italic ${font*.8}px serif`
    ctx.fillText(`Marvin: “${line}”`,w/2,h*.74,w*.92)
    ctx.globalAlpha=1
  }
}, { budgeted: true })

/* ---------------- the list ---------------- */

export const SAVERS = {
  starfield: { label: "Starfield Simulation", group: "Classic", start: starfield },
  mystify: { label: "Mystify", group: "Classic", start: mystify },
  flowerbox: { label: "Sacred Geometry (3D Flower Box)", group: "Classic", start: flowerbox },
  text3d: { label: "3D Text", group: "Classic", start: text3d, usesText: true },
  pipes: { label: "Internet Tubes (3D Pipes)", group: "Classic", start: frameSaver("/c/users/windows93/interface/screensavers/Pipes/index.html"), file: "/c/users/windows93/interface/screensavers/Pipes/index.html" },
  maze3d: { label: "3D Maze", group: "Classic", start: frameSaver("/c/users/windows93/interface/screensavers/3DMaze/index.html"), file: "/c/users/windows93/interface/screensavers/3DMaze/index.html" },
  nyancat: { label: "Nyan Cat", group: "Parody", start: frameSaver("/c/users/windows93/interface/screensavers/NyanCat/index.html"), file: "/c/users/windows93/interface/screensavers/NyanCat/index.html" },
  terrain: { label: "3D Terrain", group: "Classic", start: frameSaver("/c/users/windows93/interface/screensavers/Terrain/index.html"), file: "/c/users/windows93/interface/screensavers/Terrain/index.html" },
  wipeout: { label: "Wipeout 3D", group: "Classic", start: frameSaver("/c/users/windows93/interface/screensavers/Wipeout/index.html"), file: "/c/users/windows93/interface/screensavers/Wipeout/index.html" },
  flyingwindows: { label: "Flying Windows 93.11", group: "Classic", start: flyingWindows },
  bounce: { label: "Bouncing Logo", group: "Classic", start: bounce },
  rain: { label: "Digital Rain", group: "Classic", start: rain },
  v2: { label: "Windows 93 v2 (unreleased)", group: "Classic", start: frameSaver("/c/sys/boot/screenSaver.html"), file: "/c/sys/boot/screenSaver.html" },
  staplers: { label: "Flying Staplers (After Lunch)", group: "Parody", start: staplers },
  bsod: { label: "Blue Screen of Tranquility", group: "Parody", start: bsod },
  defrag: { label: "Defrag Forever", group: "Parody", start: defrag },
  assistants: { label: "Assistants on Break", group: "Parody", start: assistants },
  fishtank: { label: "Corporate Fish Tank", group: "Parody", start: fishTank },
  updates93: { label: "Installing Update 1 of 93", group: "Parody", start: updateSaver },
  marvin93: { label: "Marvin Watches the Progress Bar", group: "Parody", start: progressWatch },
  marquee: { label: "Marquee of Passive Aggression", group: "Parody", start: marquee, usesText: true },
}
