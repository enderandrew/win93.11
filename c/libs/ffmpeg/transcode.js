// FFmpeg 93: plays what the browser can't, by converting it first.
//
// Chrome's own media pipeline (its built-in FFmpeg) handles MP3, AAC, Ogg,
// FLAC, WAV, WebM and MP4. Everything else (WMA, AC-3, AMR, RealAudio, AIFF,
// AVI, FLV, WMV, MPEG-1/2…) goes through ffmpeg.wasm here and comes back as
// something it can play: WAV for audio, MP4 (H.264 + AAC) for video.
//
// Uses the single-threaded @ffmpeg/core, so it works without
// SharedArrayBuffer / cross-origin isolation. The ~32 MB core is only
// downloaded the first time a file needs converting.
//
// @ffmpeg/ffmpeg + @ffmpeg/core 0.12 (MIT / GPL-2.0-or-later, it bundles x264).

const BASE = new URL("./", import.meta.url)
const CORE_URL = new URL("core/ffmpeg-core.js", BASE).href
const WASM_URL = new URL("core/ffmpeg-core.wasm", BASE).href

let ffmpegPromise = null
let logLines = []

async function getFFmpeg() {
  ffmpegPromise ??= (async () => {
    const { FFmpeg } = await import("./ffmpeg/index.js")
    const ffmpeg = new FFmpeg()
    ffmpeg.on("log", ({ message }) => {
      logLines.push(message)
      if (logLines.length > 400) logLines.splice(0, 200)
    })
    await ffmpeg.load({ coreURL: CORE_URL, wasmURL: WASM_URL })
    return ffmpeg
  })()
  try {
    return await ffmpegPromise
  } catch (err) {
    ffmpegPromise = null
    throw err
  }
}

/** Throw away the worker (after a cancel or a crash); the next call starts a fresh one. */
export function resetFFmpeg() {
  const p = ffmpegPromise
  ffmpegPromise = null
  p?.then((ffmpeg) => ffmpeg.terminate()).catch(() => {})
}

// what's in the file, from FFmpeg's own description of it
function describe(lines) {
  const streams = { video: null, audio: null, duration: null, plain420: false }
  for (const line of lines) {
    const dur = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(line)
    if (dur && streams.duration === null) streams.duration = Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3])
    const m = /Stream #\d+:\d+.*?: (Video|Audio): ([a-z0-9_]+)/i.exec(line)
    if (!m) continue
    const kind = m[1].toLowerCase()
    // a cover picture in an audio file isn't a video
    if (kind === "video" && /attached pic/i.test(line)) continue
    if (streams[kind]) continue
    streams[kind] = m[2].toLowerCase()
    // 8-bit 4:2:0 is the picture format every browser decoder handles
    if (kind === "video") streams.plain420 = /\byuvj?420p\b/.test(line)
  }
  return streams
}

// codecs Chrome plays inside MP4
const MP4_VIDEO = new Set(["h264", "av1", "vp9", "hevc"])
const MP4_AUDIO = new Set(["aac", "mp3", "opus", "flac"])

const cache = new Map() // source URL -> result (the last few, so Previous/Next don't convert again)

/**
 * Convert a media file into something the browser plays.
 * @param {string} url the file (a /c/… path URL or a blob: URL)
 * @param {{ ext?: string, onProgress?: (fraction: number) => void, signal?: AbortSignal }} [options]
 * @returns {Promise<{ url: string, kind: "audio" | "video", from: string }>}
 */
export async function transcode(url, { ext = "bin", onProgress, signal } = {}) {
  const hit = cache.get(url)
  if (hit) {
    cache.delete(url)
    cache.set(url, hit)
    return hit
  }

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Couldn't read the file (${res.status}).`)
  const data = new Uint8Array(await res.arrayBuffer())
  if (signal?.aborted) throw new DOMException("Cancelled", "AbortError")

  onProgress?.(0)
  const ffmpeg = await getFFmpeg()
  const onAbort = () => resetFFmpeg()
  signal?.addEventListener("abort", onAbort, { once: true })
  const progress = ({ progress }) => onProgress?.(Math.max(0, Math.min(1, progress)))
  ffmpeg.on("progress", progress)

  const input = `in.${String(ext).replace(/[^a-z0-9]/gi, "") || "bin"}`
  const files = [input]
  try {
    await ffmpeg.writeFile(input, data)

    // ask FFmpeg what this is (it "fails" because there's no output; the log is the answer)
    logLines = []
    await ffmpeg.exec(["-hide_banner", "-i", input])
    const info = describe(logLines)
    if (!info.audio && !info.video) {
      throw new Error("FFmpeg doesn't recognize it either. It may not be a media file at all.")
    }

    let out
    let kind
    let ret
    if (!info.video) {
      // audio: plain WAV is the fastest thing to make and everything plays it
      kind = "audio"
      out = "out.wav"
      files.push(out)
      ret = await ffmpeg.exec(["-hide_banner", "-i", input, "-vn", "-sn", "-c:a", "pcm_s16le", out])
    } else {
      kind = "video"
      out = "out.mp4"
      files.push(out)
      const audio = !info.audio ? ["-an"] : MP4_AUDIO.has(info.audio) ? ["-c:a", "copy"] : ["-c:a", "aac", "-b:a", "160k"]
      // remux when the video is already something Chrome plays; re-encode otherwise
      if (MP4_VIDEO.has(info.video) && info.plain420) {
        ret = await ffmpeg.exec(["-hide_banner", "-i", input, "-map", "0:v:0", "-map", "0:a:0?", "-c:v", "copy", ...audio, "-movflags", "+faststart", out])
      }
      if (ret !== 0) {
        ret = await ffmpeg.exec([
          "-hide_banner", "-i", input, "-map", "0:v:0", "-map", "0:a:0?",
          "-c:v", "libx264", "-preset", "ultrafast", "-crf", "23", "-pix_fmt", "yuv420p",
          "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
          ...(info.audio ? ["-c:a", "aac", "-b:a", "160k"] : ["-an"]),
          "-movflags", "+faststart", out,
        ])
      }
    }
    if (ret !== 0) {
      const why = logLines.filter((l) => /error|invalid|not supported|unknown/i.test(l)).slice(-2).join(" ")
      throw new Error(`FFmpeg couldn't convert it.${why ? ` (${why})` : ""}`)
    }

    const bytes = await ffmpeg.readFile(out)
    const blob = new Blob([bytes], { type: kind === "audio" ? "audio/wav" : "video/mp4" })
    const result = { url: URL.createObjectURL(blob), kind, from: [info.video, info.audio].filter(Boolean).join(" + ") }
    cache.set(url, result)
    while (cache.size > 4) {
      const [oldest, old] = cache.entries().next().value
      cache.delete(oldest)
      URL.revokeObjectURL(old.url)
    }
    onProgress?.(1)
    return result
  } catch (err) {
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError")
    // a crashed core (out of memory on a huge file, say) is no good for the next one
    if (!/recognize|convert/.test(err?.message ?? "")) resetFFmpeg()
    throw err
  } finally {
    signal?.removeEventListener("abort", onAbort)
    try {
      ffmpeg.off("progress", progress)
      for (const f of files) await ffmpeg.deleteFile(f).catch(() => {})
    } catch {}
  }
}
