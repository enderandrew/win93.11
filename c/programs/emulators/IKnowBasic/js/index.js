import alert from "/c/sys/ui/invocables/alert.js"
import basic from "./basic.js"
import TTY from "./tty.js"
import DOS from "./dos.js"
import LoRes from "./lores.js"
import HiRes from "./hires.js"

function Bell() {
  this.play = function () {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.gain = this.ctx.createGain()
      this.gain.gain.value = 0.75
      this.gain.connect(this.ctx.destination)
    }

    if (this.osc) this.osc.disconnect()
    this.osc = this.ctx.createOscillator()
    this.osc.type = "square"
    this.osc.frequency.value = 935
    this.osc.connect(this.gain)
    this.osc.start(this.ctx.currentTime)
    this.osc.stop(this.ctx.currentTime + 0.1)
  }

  this.stop = function () {}
}

const $ = (s) => document.querySelector(s)

const tty = new TTY($("#screen"), $("#frame"))
const dos = new DOS(tty)
const lores = new LoRes($("#lores"), 40, 48)
const hires = new HiRes($("#hires"), 280, 192)
const hires2 = new HiRes($("#hires2"), 280, 192)
const display = {
  state: { graphics: false, full: true, page1: true, lores: true },
  setState(...args) {
    while (args.length > 0) {
      const state = args.shift()
      const value = args.shift()
      this.state[state] = value
    }

    if (this.state.graphics) {
      lores.show(this.state.lores)
      hires.show(!this.state.lores && this.state.page1)
      hires2.show(!this.state.lores && !this.state.page1)
      tty.splitScreen(tty.getScreenSize().height - (this.state.full ? 0 : 4))
    } else {
      lores.show(false)
      hires.show(false)
      hires2.show(false)
      tty.splitScreen(0)
    }
  },
}

const orig = tty.writeChar
const b = new Bell()
tty.writeChar = function (c) {
  if (c.charCodeAt(0) === 7) b.play()
  else orig(c)
}

const pdl = [0, 0, 0, 0]

// TODO: Expose a RESPONSIVE |---+--------| FAST slider in the UI
// Number of steps to execute before yielding execution
// (Use a prime to minimize risk of phasing with loops)
const NUM_SYNCHRONOUS_STEPS = 37

function driver() {
  let state = basic.STATE_RUNNING
  let statements = NUM_SYNCHRONOUS_STEPS

  while (!stopped && state === basic.STATE_RUNNING && statements > 0) {
    try {
      state = program.step(driver)
    } catch (err) {
      alert(err)
      stopped = true
      // updateUI()
      return
    }

    statements -= 1
  }

  if (state === basic.STATE_STOPPED || stopped) {
    stopped = true
    // updateUI()
  } else if (state === basic.STATE_BLOCKED) {
    // Fall out
  } else {
    // state === basic.STATE_RUNNING
    setTimeout(driver, 0) // Keep going
    // requestAnimationFrame(driver)
  }
}

let program
let stopped
function run(source) {
  dos.reset()
  tty.reset()

  lores.show(false)
  hires.show(false)
  hires2.show(false)
  tty.clearScreen()
  tty.splitScreen(0)

  stopped = true
  tty.autoScroll = true

  try {
    program = basic.compile(source)
  } catch (err) {
    if (err instanceof basic.ParseError) {
      // editor.setCursor({ line: e.line - 1, ch: e.column - 1 });
      console.log(
        err.message +
          " (source line:" +
          err.line +
          ", column:" +
          err.column +
          ")"
      )
    }

    return
  }

  stopped = false

  program.init({
    tty,
    hires,
    hires2,
    lores,
    display,
    paddle(n) {
      return pdl[n]
    },
  })
  setTimeout(driver, 0)
}

export default run
