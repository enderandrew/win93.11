/*
  MediaPlayer FX: the audio chain between the player and the mixer.

    player amp ─► karaoke ─► mono ─► balance ─► preamp ─► 10-band EQ ─► 8-bit
      ─► tape ─► neighbor's party ─► on hold ─► reverb ─► fader ─► output ─► os.mixer
                            vinyl crackle / tape hiss ──────────────┘

  Stages that are off aren't connected at all (except balance and the EQ,
  which are free when flat). The fader does track fades and the sleep timer.
*/

export const EQ_BANDS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
export const EQ_LABELS = ["31", "62", "125", "250", "500", "1K", "2K", "4K", "8K", "16K"]

const workletReady = new WeakMap() // AudioContext -> Promise<boolean>

function loadBitcrusher(context) {
  if (!workletReady.has(context)) {
    const url = new URL("./bitcrusher.worklet.js", import.meta.url)
    workletReady.set(
      context,
      context.audioWorklet
        ? context.audioWorklet.addModule(url).then(
            () => true,
            () => false,
          )
        : Promise.resolve(false),
    )
  }
  return workletReady.get(context)
}

function noiseBuffer(context, seconds, fill) {
  const buffer = context.createBuffer(2, Math.floor(context.sampleRate * seconds), context.sampleRate)
  for (let ch = 0; ch < 2; ch++) fill(buffer.getChannelData(ch), context.sampleRate, ch)
  return buffer
}

// pops, clicks and a little surface noise
function crackle(data, rate) {
  let lp = 0
  for (let i = 0; i < data.length; i++) {
    lp = lp * 0.97 + (Math.random() * 2 - 1) * 0.03
    data[i] = lp * 0.08
  }
  let i = 0
  while (i < data.length) {
    i += Math.floor(rate * (0.02 + Math.random() * 0.18))
    const amp = Math.random() < 0.1 ? 0.5 + Math.random() * 0.4 : 0.05 + Math.random() * 0.2
    const len = Math.floor(rate * (0.0005 + Math.random() * 0.002))
    for (let k = 0; k < len && i + k < data.length; k++) {
      data[i + k] += (Math.random() * 2 - 1) * amp * (1 - k / len)
    }
  }
}

function hiss(data) {
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1
    data[i] = (white - last * 0.6) * 0.03 // tilted toward treble, like tape
    last = white
  }
}

function impulse(context, seconds = 2.8, decay = 2.5) {
  return noiseBuffer(context, seconds, (data, rate) => {
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** decay
    }
  })
}

function softClip(amount = 3) {
  const curve = new Float32Array(1024)
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount)
  }
  return curve
}

function stepCurve(bits = 5) {
  const curve = new Float32Array(4096)
  const step = 2 / 2 ** bits
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1
    curve[i] = step * Math.round(x / step)
  }
  return curve
}

const biquad = (context, type, frequency, opts = {}) => new BiquadFilterNode(context, { type, frequency, ...opts })

export class FXGraph {
  /** @param {AudioContext} context */
  constructor(context) {
    const c = (this.context = context)
    this.input = new GainNode(c)
    this.output = new GainNode(c)
    this.fader = new GainNode(c)
    this.fader.connect(this.output)
    this.links = []
    this.enabled = new Set()

    /* karaoke: left minus right cancels whatever is in the middle (usually the voice) */
    {
      // explicit stereo: a mono file becomes L = R, which cancels completely
      const inp = new GainNode(c, { channelCount: 2, channelCountMode: "explicit", channelInterpretation: "speakers" })
      const out = new GainNode(c)
      const split = new ChannelSplitterNode(c, { numberOfOutputs: 2 })
      const left = new GainNode(c, { gain: 1 })
      const right = new GainNode(c, { gain: -1 })
      const side = new GainNode(c, { gain: 1, channelCount: 1, channelCountMode: "explicit" })
      const bass = biquad(c, "lowpass", 160) // kick and bass are in the middle too: keep them
      inp.connect(split)
      split.connect(left, 0)
      split.connect(right, 1)
      left.connect(side)
      right.connect(side)
      side.connect(out)
      inp.connect(bass).connect(out)
      this.karaoke = { in: inp, out }
    }

    this.mono = (() => {
      const g = new GainNode(c, { channelCount: 1, channelCountMode: "explicit", channelInterpretation: "speakers" })
      return { in: g, out: g }
    })()

    this.panner = new StereoPannerNode(c)
    this.preamp = new GainNode(c)
    this.eq = EQ_BANDS.map((frequency, i) =>
      biquad(c, i === 0 ? "lowshelf" : i === EQ_BANDS.length - 1 ? "highshelf" : "peaking", frequency, {
        Q: 1.4,
        gain: 0,
      }),
    )
    this.panner.connect(this.preamp)
    let prev = this.preamp
    for (const band of this.eq) prev = prev.connect(band)
    this.eqStage = { in: this.panner, out: this.eq.at(-1) }

    /* 8-bit */
    this.crush = { in: new GainNode(c), out: new GainNode(c), node: null }
    {
      const fallback = new WaveShaperNode(c, { curve: stepCurve(5) })
      this.crush.in.connect(fallback).connect(this.crush.out)
      this.crush.fallback = fallback
      loadBitcrusher(c).then((ok) => {
        if (!ok) return
        try {
          const node = new AudioWorkletNode(c, "w93-bitcrusher", { outputChannelCount: [2] })
          this.crush.in.disconnect(fallback)
          fallback.disconnect()
          this.crush.in.connect(node).connect(this.crush.out)
          this.crush.node = node
        } catch {}
      })
    }

    /* tape: wow (slow pitch drift) and flutter (fast), a little treble loss */
    {
      const inp = new GainNode(c)
      const delay = new DelayNode(c, { delayTime: 0.012, maxDelayTime: 0.1 })
      const wow = new OscillatorNode(c, { frequency: 0.55 })
      const wowDepth = new GainNode(c, { gain: 0.0012 })
      const flutter = new OscillatorNode(c, { frequency: 7.3 })
      const flutterDepth = new GainNode(c, { gain: 0.00012 })
      const dull = biquad(c, "highshelf", 5000, { gain: -6 })
      const dropout = new GainNode(c)
      wow.connect(wowDepth).connect(delay.delayTime)
      flutter.connect(flutterDepth).connect(delay.delayTime)
      wow.start()
      flutter.start()
      inp.connect(delay).connect(dull).connect(dropout)
      this.tape = { in: inp, out: dropout, wowDepth, flutterDepth, dull, dropout, worn: false }
    }

    /* neighbor's party: through a wall, the bass gets through and nothing else */
    {
      const inp = new GainNode(c)
      const wall = biquad(c, "lowpass", 320, { Q: 0.5 })
      const boom = biquad(c, "lowshelf", 90, { gain: 9 })
      const room = new ConvolverNode(c, { buffer: impulse(c, 0.6, 4) })
      const roomGain = new GainNode(c, { gain: 0.25 })
      const out = new GainNode(c, { gain: 0.75 })
      inp.connect(wall).connect(boom).connect(out)
      boom.connect(room).connect(roomGain).connect(out)
      this.neighbor = { in: inp, out }
    }

    /* on hold: a telephone line, 300-3400 Hz, mono, slightly crunchy */
    {
      const inp = new GainNode(c, { channelCount: 1, channelCountMode: "explicit" })
      const hp = biquad(c, "highpass", 380, { Q: 0.9 })
      const lp = biquad(c, "lowpass", 3200, { Q: 0.9 })
      const mid = biquad(c, "peaking", 1600, { gain: 6, Q: 1 })
      const clip = new WaveShaperNode(c, { curve: softClip(4), oversample: "2x" })
      const out = new GainNode(c, { gain: 0.7 })
      inp.connect(hp).connect(lp).connect(mid).connect(clip).connect(out)
      this.phone = { in: inp, out }
    }

    /* reverb (for Vaporwave and Slowed + Reverb) */
    {
      const inp = new GainNode(c)
      const out = new GainNode(c)
      const dry = new GainNode(c, { gain: 0.75 })
      const conv = new ConvolverNode(c, { buffer: impulse(c) })
      const wet = new GainNode(c, { gain: 0.55 })
      inp.connect(dry).connect(out)
      inp.connect(conv).connect(wet).connect(out)
      this.reverb = { in: inp, out, wet }
    }

    /* noises, mixed in after the effects */
    this.noise = new GainNode(c)
    this.noise.connect(this.fader)
    this.crackleGain = new GainNode(c, { gain: 0 })
    this.hissGain = new GainNode(c, { gain: 0 })
    for (const [gain, fill, secs] of [
      [this.crackleGain, crackle, 5],
      [this.hissGain, hiss, 3],
    ]) {
      const src = new AudioBufferSourceNode(c, { buffer: noiseBuffer(c, secs, fill), loop: true })
      src.connect(gain).connect(this.noise)
      src.start()
    }

    /* sound effects (the intro jingle, the neighbor's knock) skip the fader */
    this.sfx = new GainNode(c, { gain: 0.5 })
    this.sfx.connect(this.output)

    /* is anything playing? (noises only play along with music) */
    this.meter = new AnalyserNode(c, { fftSize: 512 })
    this.input.connect(this.meter)
    this.meterData = new Float32Array(512)
    this.playing = false
    this.timer = setInterval(() => this.#tick(), 200)

    this.rebuild()
  }

  #tick() {
    this.meter.getFloatTimeDomainData(this.meterData)
    let peak = 0
    for (const v of this.meterData) peak = Math.max(peak, Math.abs(v))
    const playing = peak > 0.0005
    if (playing !== this.playing) {
      this.playing = playing
      this.#updateNoise()
    }
    // a worn-out tape drops out now and then
    if (this.tape.worn && this.enabled.has("tape") && playing && Math.random() < 0.02) {
      const t = this.context.currentTime
      const g = this.tape.dropout.gain
      g.cancelScheduledValues(t)
      g.setTargetAtTime(0.15 + Math.random() * 0.3, t, 0.02)
      g.setTargetAtTime(1, t + 0.08 + Math.random() * 0.25, 0.04)
    }
  }

  #updateNoise() {
    const t = this.context.currentTime
    const on = (name) => (this.playing && this.enabled.has(name) ? 1 : 0)
    this.crackleGain.gain.setTargetAtTime(on("vinyl") * 0.9, t, 0.05)
    this.hissGain.gain.setTargetAtTime(on("tape") * (this.tape.worn ? 1 : 0.35), t, 0.05)
  }

  /** reconnect the chain with only the stages that are on */
  rebuild() {
    for (const [a, b] of this.links) {
      try {
        a.disconnect(b)
      } catch {}
    }
    this.links = []
    const order = [
      ["karaoke", this.karaoke],
      ["mono", this.mono],
      ["eq", this.eqStage],
      ["crush", this.crush],
      ["tape", this.tape],
      ["neighbor", this.neighbor],
      ["phone", this.phone],
      ["reverb", this.reverb],
    ]
    let prev = this.input
    for (const [name, stage] of order) {
      if (name !== "eq" && !this.enabled.has(name)) continue
      prev.connect(stage.in)
      this.links.push([prev, stage.in])
      prev = stage.out
    }
    prev.connect(this.fader)
    this.links.push([prev, this.fader])
    this.#updateNoise()
  }

  set(name, on) {
    if (on) this.enabled.add(name)
    else this.enabled.delete(name)
    this.rebuild()
  }

  has(name) {
    return this.enabled.has(name)
  }

  setTapeMode(mode) {
    // "off" | "fresh" | "worn"
    const t = this.context.currentTime
    this.tape.worn = mode === "worn"
    this.tape.wowDepth.gain.setValueAtTime(mode === "worn" ? 0.0035 : 0.0011, t)
    this.tape.flutterDepth.gain.setValueAtTime(mode === "worn" ? 0.0004 : 0.0001, t)
    this.tape.dull.gain.setValueAtTime(mode === "worn" ? -14 : -5, t)
    this.set("tape", mode !== "off")
  }

  setReverb(wet) {
    this.reverb.wet.gain.setValueAtTime(wet, this.context.currentTime)
    this.set("reverb", wet > 0)
  }

  /** @param {number[]} gains dB per band, @param {number} preamp dB */
  setEQ(gains, preamp = 0) {
    const t = this.context.currentTime
    this.eq.forEach((band, i) => band.gain.setTargetAtTime(gains[i] ?? 0, t, 0.02))
    this.preamp.gain.setTargetAtTime(10 ** (preamp / 20), t, 0.02)
  }

  setBalance(value) {
    this.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, value)), this.context.currentTime, 0.02)
  }

  /** fade the music (not the sound effects) to `value` over `seconds` */
  fadeTo(value, seconds = 0) {
    const g = this.fader.gain
    const t = this.context.currentTime
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    if (seconds > 0) g.linearRampToValueAtTime(value, t + seconds)
    else g.setValueAtTime(value, t)
  }

  /** a short tone through the sound-effects bus */
  tone(frequency, start, duration, { type = "square", gain = 0.3, slideTo } = {}) {
    const c = this.context
    const t = c.currentTime + start
    const osc = new OscillatorNode(c, { type, frequency })
    const env = new GainNode(c, { gain: 0 })
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(gain, t + 0.01)
    env.gain.setTargetAtTime(0, t + duration * 0.7, duration * 0.15)
    osc.connect(env).connect(this.sfx)
    osc.start(t)
    osc.stop(t + duration + 0.3)
  }

  dispose() {
    clearInterval(this.timer)
    try {
      this.input.disconnect()
      this.output.disconnect()
    } catch {}
  }
}
