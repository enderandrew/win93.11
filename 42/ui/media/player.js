import "./picto.js"
import { Component } from "../../api/gui/Component.js"
import { BasicPlayerComponent } from "./basicPlayer.js"
import { findCodec } from "./player/findCodec.js"
import { ensureURL } from "../../api/os/ensureURL.js"
import { clamp } from "../../lib/type/number/math.js"

const FADE_OUT = 0.07
const FADE_IN = 0.14

let ChiptuneNode

// Formats the browser's own media pipeline can't open: these go straight to
// FFmpeg 93 (c/libs/ffmpeg/transcode.js) instead of failing first. Anything
// else is tried natively, and only converted if the browser gives up on it.
const CONVERT_FIRST = new Set([
  "ac3", "eac3", "dts", "amr", "awb", "wma", "wmv", "asf", "ra", "rm", "rmvb", "ram",
  "voc", "au", "aif", "aiff", "aifc", "ape", "mpc", "tta", "wv", "shn", "caf", "8svx", "iff",
  "avi", "divx", "xvid", "flv", "f4v", "mpg", "mpeg", "m1v", "m2v", "vob", "mts", "m2ts",
  "3gp", "3g2", "dv", "ogv", "nut",
])

const extOf = (path) => (/\.([a-z0-9]+)$/i.exec(String(path))?.[1] ?? "").toLowerCase()

async function initChipPlayerCodec(player, type, url) {
  ChiptuneNode ??= (
    await import("../../../c/libs/chip-player-js/ChiptuneNode.js")
  ).ChiptuneNode

  const { audioContext, amp } = player

  await ChiptuneNode.load(audioContext)
  // player.soundfont (MIDI only) is an ad-hoc property callers can set
  // before load() -- lets the core start with the right soundfont already
  // loaded instead of the fallback + a swap moments later.
  const codec = new ChiptuneNode(audioContext, {
    type,
    soundfont: player.soundfont,
  })
  codec.connect(amp)

  const { signal } = player
  codec.on("ended", { signal }, () => player.stop({ ended: true }))

  await codec.loadTrack(url)
  return codec
}

async function initCodec(player, type, moduleName, url) {
  const { audioContext, amp } = player

  const { init } = await import(`../../../c/libs/codecs/${moduleName}.js`)
  const codec = await init({ audioContext })
  codec.type = type

  codec.audioNode.disconnect()
  codec.audioNode.connect(amp)

  const { signal } = player
  codec.on("ended", { signal }, () => player.stop({ ended: true }))

  await codec.loadTrack(url)

  return codec
}

export class PlayerComponent extends BasicPlayerComponent {
  static plan = {
    tag: "ui-player",
    props: {
      src: true,
      autoplay: true,
    },
  }

  /** @type {MediaElementAudioSourceNode} */
  #mediaSource

  /** @type {AudioContext} */
  #audioContext
  get audioContext() {
    this.#audioContext ??= new AudioContext()
    return this.#audioContext
  }
  set audioContext(audioContext) {
    this.#audioContext = audioContext
  }

  /** @type {GainNode} */
  #amp
  get amp() {
    if (!this.#amp) {
      const { audioContext } = this
      this.#amp = new GainNode(audioContext)
      this.#amp.connect(audioContext.destination)
    }
    return this.#amp
  }

  #volume = 1
  get volume() {
    return this.#volume
  }
  set volume(value) {
    value = clamp(value, 0, 1)
    this.amp.gain.cancelScheduledValues(0)
    this.amp.gain.setTargetAtTime(value, 0, 0.015)
    this.#volume = value
    this.codec?.setMidiVolume?.(this.#muted ? 0 : value)
  }

  #muted = false
  get muted() {
    return this.#muted
  }
  set muted(bool) {
    this.#muted = Boolean(bool)
    this.amp.gain.cancelScheduledValues(0)
    if (this.#muted) {
      this.muteEl.ariaLabel = "Unmute"
      this.mutePictoEl.value = "volume-off"
      this.amp.gain.setTargetAtTime(0, 0, 0.015)
      this.codec?.setMidiVolume?.(0)
    } else {
      this.muteEl.ariaLabel = "Mute"
      this.mutePictoEl.value = "volume"
      this.amp.gain.setTargetAtTime(this.#volume, 0, 0.015)
      this.codec?.setMidiVolume?.(this.#volume)
    }
  }

  // `force` skips the same-type reuse (loadTrack() on the existing codec)
  // and always destroys/recreates instead -- for recovering from a codec
  // that's crashed/corrupted rather than just switching tracks (see
  // MediaPlayer.js's "crashed" handling).
  // Track changes used to cut the outgoing track dead at full volume,
  // sit in silence for however long the new one took to fetch/decode (plus
  // a soundfont load for MIDI), then start the new one just as abruptly --
  // audible as a jolt on every drop/next/prev. Ramping the amp down before
  // the teardown and back up once playback has actually started turns that
  // into a dip. Not a crossfade: one codec at a time, so the gap itself
  // stays, it just no longer has hard edges.
  #rampAmp(to, duration) {
    const { gain } = this.amp
    const now = this.audioContext.currentTime
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(gain.value, now)
    gain.linearRampToValueAtTime(to, now + duration)
    return new Promise((resolve) => setTimeout(resolve, duration * 1000))
  }

  async load(path, { force = false } = {}) {
    const ampTarget = this.#muted ? 0 : this.#volume
    await this.#rampAmp(0, FADE_OUT)
    try {
      return await this.#loadInner(path, { force })
    } finally {
      this.#rampAmp(ampTarget, FADE_IN)
    }
  }

  async #loadInner(path, { force }) {
    // a newer load wins over a conversion still running for an older one
    const token = ++this.#loadToken
    this.#cancelConvert?.abort()
    this.converted = null

    const res = await findCodec(path)

    if (res.codec) {
      const { codec, arrayBuffer } = res
      const type = codec.name
      try {
        this.unload()
        if (!force && this.codec.type === type) {
          await this.codec.loadTrack(path, arrayBuffer)
        } else {
          this.codec.destroy?.()
          this.codec =
            codec.kind === "chip-player"
              ? await initChipPlayerCodec(this, type, path)
              : await initCodec(this, type, codec.module ?? type, path)
        }
        this.loaded()
        // player.beforePlay is an ad-hoc async hook callers can set before
        // load() -- awaited here, once the codec exists but before
        // playback actually starts, so a track doesn't start rendering
        // through a not-yet-correctly-configured engine (e.g. a moment of
        // audible FluidLite before a persisted MIDI Device choice finishes
        // applying, or native playback starting at 1x before a persisted
        // Speed setting catches up).
        if (this.beforePlay) await this.beforePlay()
        if (this.autoplay) this.play()
      } catch (err) {
        this.disable(err)
        return false
      }
      return
    }

    if (this.codec !== this.mediaEl) {
      try {
        this.codec.destroy?.()
      } catch {}
    }

    this.codec = this.mediaEl
    if (!this.#mediaSource) {
      this.#mediaSource = this.audioContext.createMediaElementSource(
        this.mediaEl,
      )
      this.#mediaSource.connect(this.amp)
    }

    const url = await ensureURL(path)
    const ext = extOf(path)

    if (!CONVERT_FIRST.has(ext)) {
      // try the browser first, quietly: if it fails, FFmpeg 93 gets a turn
      this.#tryingNative = true
      let res
      try {
        res = await super.load(url)
      } finally {
        this.#tryingNative = false
      }
      if (res !== false || token !== this.#loadToken) return res
    }
    return await this.#convertAndLoad(path, url, ext, token)
  }

  #loadToken = 0
  #tryingNative = false
  #nativeError = null
  /** @type {AbortController} */
  #cancelConvert = null

  // ad-hoc: MediaPlayer sets this while skipping through a playlist, so a
  // file that can't be played doesn't pop up an error on its way past
  quietErrors = false
  lastError = null

  disable(err) {
    if (err && this.#tryingNative) {
      this.#nativeError = err
      return super.disable()
    }
    if (err) this.lastError = err
    if (err && this.quietErrors) return super.disable()
    super.disable(err)
  }

  #status(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }))
  }

  async #convertAndLoad(path, url, ext, token) {
    const name = path.split("/").pop()
    const cancel = new AbortController()
    this.#cancelConvert = cancel
    this.disable()
    this.#status("ui:player.converting", { name, progress: 0 })
    try {
      const { transcode } = await import("../../../c/libs/ffmpeg/transcode.js")
      const out = await transcode(url, {
        ext,
        signal: cancel.signal,
        onProgress: (progress) => {
          if (token === this.#loadToken) this.#status("ui:player.converting", { name, progress })
        },
      })
      if (token !== this.#loadToken) return "superseded"
      this.converted = out
      this.#status("ui:player.converted", { name, ...out })
      return super.load(out.url)
    } catch (err) {
      if (token !== this.#loadToken || err?.name === "AbortError") return "superseded"
      this.#status("ui:player.converted", { name, error: err })
      const why = this.#nativeError?.message
      const error = new Error(`Can't play ${name}. ${err?.message ?? err}${why ? `\n(The browser said: ${why})` : ""}`)
      this.disable(error)
      return false
    } finally {
      this.#nativeError = null
      if (this.#cancelConvert === cancel) this.#cancelConvert = null
    }
  }

  destroyed() {
    this.#cancelConvert?.abort()
    // Closing the app otherwise leaves whatever's currently ringing on a
    // real MIDI Device stuck on -- stop() triggers the same all-notes-off
    // panic() the Stop button does, this just makes sure it also happens on
    // close, not only when the user explicitly hits Stop first.
    this.codec?.stop?.()
    this.codec?.destroy?.()
    this.amp?.disconnect?.()
  }
}

export const player = Component.define(PlayerComponent)
