// Hands MediaPlayer's audio over to the visualizer window it opens.
// Kept on globalThis rather than in a module variable, in case the app
// loader gives MediaPlayer and the visualizer their own copies of this module.
const KEY = "__bananampPending"

/** MediaPlayer: what the window it's about to launch should show ({ bridge, viz }) */
export function setPending(launch) {
  globalThis[KEY] = launch
}

/** Visualizer window: take what it was launched with (null if opened on its own) */
export function takePending() {
  const launch = globalThis[KEY] ?? null
  globalThis[KEY] = null
  return launch
}

/**
 * Build the bridge for a player: an analyser on its output, plus what the
 * visualizations ask about the track ($player.infos, $player.color).
 * @param {{ context: AudioContext, source: AudioNode, getTitle: () => string, getCover: () => string | null, setColor?: (color: string) => void, signal: AbortSignal }} options
 */
export function createBridge({ context, source, getTitle, getCover, setColor, signal }) {
  const analyser = context.createAnalyser()
  analyser.fftSize = 1024
  analyser.smoothingTimeConstant = 0.8
  source.connect(analyser)

  let color = "#00ff88"
  const bridge = {
    context,
    source,
    analyser,
    signal,
    get title() {
      return getTitle() || "Windows 93"
    },
    get cover() {
      return getCover() || null
    },
    get color() {
      return color
    },
    set color(value) {
      if (typeof value !== "string" || !value) return
      color = value
      setColor?.(value)
    },
    /** extra analysers some visualizations make ($player.createAnalyser) */
    createAnalyser({ fftSize = 2048, maxDecibels = -30, minDecibels = -100, smoothingTimeConstant = 0.8 } = {}) {
      const a = context.createAnalyser()
      a.fftSize = fftSize
      a.maxDecibels = maxDecibels
      a.minDecibels = minDecibels
      a.smoothingTimeConstant = smoothingTimeConstant
      source.connect(a)
      return a
    },
    release(a) {
      try {
        source.disconnect(a)
      } catch {}
    },
    dispose() {
      bridge.release(analyser)
    },
  }
  signal?.addEventListener("abort", () => bridge.dispose(), { once: true })
  return bridge
}
