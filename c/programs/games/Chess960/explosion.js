// Atomic chess explosion: fireball, sparks, smoke and a shockwave drawn on
// a canvas laid over the board, plus a little screen shake.

const FIRE = ["#fffbe0", "#fff3a0", "#ffd23f", "#ff9f1c", "#ff5e00", "#e01e00"]
const SMOKE = ["#5a5a5a", "#6e6e6e", "#858585", "#3f3f3f"]

const rand = (min, max) => min + Math.random() * (max - min)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

function squareCenter(square, origin) {
  const el = document.querySelector(".square-" + square)
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: r.left - origin.left + r.width / 2, y: r.top - origin.top + r.height / 2 }
}

/**
 * @param {string} center    square of the capture ("e5")
 * @param {string[]} squares squares whose pieces were destroyed
 */
export function explode(center, squares = []) {
  const boardEl = document.querySelector(".cb-board")
  if (!boardEl) return

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  const rect = boardEl.getBoundingClientRect()
  const size = rect.width / 8 // one square
  const scale = size / 40

  // canvas a bit bigger than the board so sparks can fly off the edge
  const pad = size * 1.5
  const canvas = document.createElement("canvas")
  canvas.className = "boom"
  const dpr = window.devicePixelRatio || 1
  const w = rect.width + pad * 2
  const h = rect.height + pad * 2
  canvas.width = w * dpr
  canvas.height = h * dpr
  Object.assign(canvas.style, {
    left: `${rect.left - pad}px`,
    top: `${rect.top - pad}px`,
    width: `${w}px`,
    height: `${h}px`,
  })
  document.body.append(canvas)
  const ctx = canvas.getContext("2d")
  ctx.scale(dpr, dpr)

  const origin = { left: rect.left - pad, top: rect.top - pad }
  const c0 = squareCenter(center, origin)
  if (!c0) {
    canvas.remove()
    return
  }

  const particles = []
  const add = (p, count, power) => {
    for (let i = 0; i < (reduced ? count / 3 : count); i++) {
      const angle = rand(0, Math.PI * 2)
      const speed = rand(0.3, 1) * power * scale
      const kind = Math.random() < 0.7 ? "fire" : Math.random() < 0.5 ? "spark" : "smoke"
      particles.push({
        kind,
        x: p.x + rand(-4, 4) * scale,
        y: p.y + rand(-4, 4) * scale,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === "smoke" ? 0.6 * scale : 0),
        life: 0,
        max: kind === "smoke" ? rand(55, 85) : kind === "spark" ? rand(25, 45) : rand(30, 55),
        size: (kind === "smoke" ? rand(5, 9) : kind === "spark" ? rand(1, 2) : rand(3, 7)) * scale,
        color: kind === "smoke" ? pick(SMOKE) : pick(FIRE),
      })
    }
  }

  add(c0, 90, 6)
  for (const sq of squares) {
    if (sq === center) continue
    const p = squareCenter(sq, origin)
    if (p) add(p, 35, 3.5)
  }

  // the surrounding blast area (3×3 squares) flashes
  const shock = { r: size * 0.2, max: size * 1.7, alpha: 0.9 }

  if (!reduced) {
    boardEl.classList.remove("shake")
    void boardEl.offsetWidth // restart the animation
    boardEl.classList.add("shake")
    setTimeout(() => boardEl.classList.remove("shake"), 450)
  }

  let frame = 0
  function tick() {
    frame++
    ctx.clearRect(0, 0, w, h)

    // white flash on the first frames
    if (frame < 5) {
      ctx.fillStyle = `rgb(255 255 230 / ${0.5 - frame * 0.1})`
      ctx.fillRect(c0.x - size * 1.5, c0.y - size * 1.5, size * 3, size * 3)
    }

    // shockwave ring
    if (shock.alpha > 0) {
      shock.r += (shock.max - shock.r) * 0.18
      shock.alpha -= 0.04
      ctx.strokeStyle = `rgb(255 220 120 / ${Math.max(0, shock.alpha)})`
      ctx.lineWidth = 3 * scale
      ctx.beginPath()
      ctx.arc(c0.x, c0.y, shock.r, 0, Math.PI * 2)
      ctx.stroke()
    }

    let alive = 0
    ctx.globalCompositeOperation = "source-over"
    for (const p of particles) {
      if (p.life >= p.max) continue
      alive++
      p.life++
      const t = p.life / p.max
      p.x += p.vx
      p.y += p.vy
      p.vx *= 0.94
      p.vy = p.vy * 0.94 + (p.kind === "smoke" ? -0.02 : 0.05) * scale

      if (p.kind === "smoke") {
        ctx.globalAlpha = (1 - t) * 0.45
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (1 + t * 1.5), 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.globalAlpha = 1 - t
        ctx.fillStyle = p.color
        const s = p.kind === "spark" ? p.size : p.size * (1 - t * 0.6)
        // chunky pixels suit Windows 93.11 better than smooth circles
        ctx.fillRect(Math.round(p.x - s), Math.round(p.y - s), Math.ceil(s * 2), Math.ceil(s * 2))
      }
    }
    ctx.globalAlpha = 1

    if (alive > 0 || shock.alpha > 0) requestAnimationFrame(tick)
    else canvas.remove()
  }
  requestAnimationFrame(tick)
}
