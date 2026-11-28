import { ensureElement } from "../type/element/ensureElement.js"
import { configure } from "../../api/configure.js"

const DEFAULTS = {
  /** Edge activation distance in pixels. */
  threshold: 40,
  /** Initial edge dwell time in milliseconds. */
  delay: 100,
  /** Speed at the edge and maximum speed, in pixels per second. */
  speed: 600,
  maxSpeed: 1800,
  /** Pointer velocity multiplier (set to zero to disable). */
  acceleration: 0.25,
  /** Allow scrolling when the pointer leaves the container. */
  outside: true,
  directions: { up: true, down: true, left: true, right: true },
}

/** @typedef {Partial<DEFAULTS>} HoverScrollOptions */

/** Edge scrolling for an active pointer interaction. */
export class HoverScroll {
  /**
   * @param {string | HTMLElement} el
   * @param {boolean | HoverScrollOptions} [options]
   */
  constructor(el, options) {
    this.el = ensureElement(el)
    this.config = configure(DEFAULTS, options)
  }

  /**
   * @param {{x: number, y: number}} point
   * @param {Function} [cb] Called after the scroll position changes.
   */
  update(point, cb) {
    const now = performance.now()
    const elapsed = this.updated === undefined ? 0 : now - this.updated
    this.velocity =
      elapsed > 0
        ? (Math.hypot(point.x - this.point.x, point.y - this.point.y) * 1000) /
          elapsed
        : 0
    this.point = { x: point.x, y: point.y }
    this.updated = now
    this.callback = cb
    if (this.loopId === undefined) {
      this.started = now
      this.previous = now
      this.loopId = requestAnimationFrame((time) => this.tick(time))
    }
  }

  tick(time) {
    const { el, config, point } = this
    const rect = el.getBoundingClientRect()
    const left = Math.max(0, rect.left + el.clientLeft)
    const top = Math.max(0, rect.top + el.clientTop)
    const right = Math.min(
      innerWidth,
      rect.left + el.clientLeft + el.clientWidth,
    )
    const bottom = Math.min(
      innerHeight,
      rect.top + el.clientTop + el.clientHeight,
    )
    const outside =
      point.x < left || point.x > right || point.y < top || point.y > bottom
    const velocity =
      this.velocity * Math.max(0, 1 - (time - this.updated) / 200)
    const speed = (pos, min, max, negative, positive) => {
      const threshold = Math.min(config.threshold, (max - min) / 2)
      if (threshold <= 0) return 0
      const distance =
        pos < min + threshold
          ? pos - min - threshold
          : pos > max - threshold
            ? pos - max + threshold
            : 0
      if (!config.directions[distance < 0 ? negative : positive]) return 0
      return (
        Math.sign(distance) *
        Math.min(
          config.maxSpeed,
          config.speed * (Math.abs(distance) / threshold) ** 1.5 +
            (distance ? velocity * config.acceleration : 0),
        )
      )
    }
    const x = speed(point.x, left, right, "left", "right")
    const y = speed(point.y, top, bottom, "up", "down")
    if (!el.isConnected || (!config.outside && outside) || (!x && !y)) {
      this.loopId = undefined
      return
    }
    const elapsed = Math.min(32, time - this.previous) / 1000
    this.previous = time
    if (time - this.started >= config.delay) {
      const { scrollLeft, scrollTop } = el
      el.scrollBy({ left: x * elapsed, top: y * elapsed, behavior: "instant" })
      if (el.scrollLeft !== scrollLeft || el.scrollTop !== scrollTop) {
        this.callback?.()
      }
    }
    // The callback may stop the interaction or switch destinations.
    if (this.loopId !== undefined) {
      this.loopId = requestAnimationFrame((time) => this.tick(time))
    }
  }

  clear() {
    cancelAnimationFrame(this.loopId)
    this.loopId = undefined
    this.updated = undefined
    this.point = undefined
    this.callback = undefined
  }

  destroy() {
    this.clear()
  }
}
