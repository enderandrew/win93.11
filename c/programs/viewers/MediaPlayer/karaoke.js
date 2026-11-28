import { dialog } from "../../../../42/ui/layout/dialog.js"
import { appendCSS } from "../../../../42/lib/dom/appendCSS.js"
import { loadArrayBuffer } from "../../../../42/api/load/loadArrayBuffer.js"
import { MIDIFile } from "../../../../42/formats/midi/MIDIFile.js"

const BREAKS = new Set(["\r", "\n", "/", "\\"])
const ICON = "/c/programs/video/Karaoke/icons/16x16/icon.png"
// The window decides the text size: the longest line of the song is scaled
// to span the window's width, so resizing the window resizes the text both
// ways. MIN_FIT_ZOOM floors the automatic shrink -- a song with one runaway
// line would otherwise make every other line tiny; past it the long lines
// run off the window instead. The wheel multiplies that fit rather than
// replacing it, which is what keeps this stable when the dialog sizes
// itself to its own content.
const MIN_FIT_ZOOM = 0.6
const MAX_FIT_ZOOM = 6

appendCSS(
  `.karaoke-wrap {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    flex: 1 1 auto;
    min-block-size: 0;
    overflow: hidden;
    background: var(--screen-bg);
    color: var(--screen-fg);
  }

  ui-dialog.clear .karaoke-wrap {
    border: 0;
    background: none;
    box-shadow: none;
  }

  .karaoke {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.15em;
    padding: 0.5em 1em;
    text-align: center;
    font-family: var(--font-sans);
    font-size: calc(var(--font-sans-fs) * 2);
    line-height: 1;
    white-space: nowrap;
    user-select: none;
  }

  ui-dialog.clear .karaoke {
    cursor: move;
    text-shadow:
      1px 1px 0 #000, -1px 1px 0 #000, 1px -1px 0 #000, -1px -1px 0 #000,
      0 3px 8px #000c;
  }

  .karaoke__toolbar {
    position: absolute;
    inset-block-start: 2px;
    inset-inline-start: 2px;
    z-index: 1;
    opacity: 0;
    transition: opacity 0.15s;
  }

  .karaoke-wrap:hover .karaoke__toolbar,
  .karaoke__toolbar:focus-within {
    opacity: 1;
  }

  .karaoke__measure {
    position: absolute;
    inset-block-start: 0;
    inset-inline-start: 0;
    visibility: hidden;
    pointer-events: none;
    white-space: nowrap;
  }

  .karaoke__current,
  .karaoke__next {
    pointer-events: none;
    color: #888;
  }

  .karaoke__current b {
    color: var(--highlight-bg, #ffe14d);
    font-weight: inherit;
  }`,
  { id: "mediaplayer-karaoke" },
)

function decodeText(bytes) {
  const data = new Uint8Array(bytes)
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(data)
  } catch {
    return new TextDecoder("windows-1252").decode(data)
  }
}

export async function extractLyrics(path) {
  let events

  try {
    const buffer = await loadArrayBuffer(path)
    events = new MIDIFile(buffer).getLyrics()
  } catch {
    return null
  }

  if (!events?.length) return null

  const lines = []
  let words = []

  const flush = () => {
    if (words.length === 0) return
    lines.push({ time: words[0].time, words })
    words = []
  }

  for (const event of events) {
    let text = decodeText(event.data)
    if (!text) continue

    let breakBefore = false
    while (text.length > 0 && BREAKS.has(text[0])) {
      breakBefore = true
      text = text.slice(1)
    }

    let breakAfter = false
    while (text.length > 0 && BREAKS.has(text.at(-1))) {
      breakAfter = true
      text = text.slice(0, -1)
    }

    if (breakBefore) flush()
    if (text) words.push({ time: event.playTime, text })
    if (breakAfter) flush()
  }

  flush()

  return lines.length > 1 ? lines : null
}

export async function openKaraoke(initialLines, { getTime, onClose, signal } = {}) {
  let lines = initialLines
  let transparent = false
  let dialogEl
  let currentEl
  let nextEl
  let measureEl

  const setTransparent = (value) => {
    transparent = value
    dialogEl?.classList.toggle("clear", transparent)
    if (dialogEl?.movable) {
      dialogEl.movable.config.handlerSelector = transparent
        ? ".karaoke"
        : ".ui-dialog__header"
    }
  }

  const el = await dialog({
    label: "Karaoke",
    picto: ICON,
    pivot: "bottom-left",
    style: { minInlineSize: "320px" },
    content: {
      tag: ".karaoke-wrap.inset",
      content: [
        {
          tag: "ui-toolbar.karaoke__toolbar",
          content: [
            {
              picto: "cog",
              content: [
                {
                  tag: "radio",
                  name: "karaoke-background",
                  label: "Window",
                  value: "window",
                  checked: () => !transparent,
                  action: () => setTransparent(false),
                },
                {
                  tag: "radio",
                  name: "karaoke-background",
                  label: "Transparent",
                  value: "transparent",
                  checked: () => transparent,
                  action: () => setTransparent(true),
                },
              ],
            },
          ],
        },
        {
          tag: ".karaoke",
          content: [
            { tag: ".karaoke__current", created: (node) => (currentEl = node) },
            { tag: ".karaoke__next", created: (node) => (nextEl = node) },
            { tag: ".karaoke__measure", created: (node) => (measureEl = node) },
          ],
        },
      ],
    },
  })

  dialogEl = el
  setTransparent(transparent)

  signal?.addEventListener("abort", () => el.close(false))

  const karaokeEl = el.querySelector(".karaoke")
  const wrapEl = el.querySelector(".karaoke-wrap")
  let zoom = 1

  // Width of the longest line in the whole song, at zoom 1, measured once
  // when the lyrics arrive. Capping the zoom on that one number means the
  // text is sized once and then holds still for the entire song -- sizing
  // per displayed line instead made it breathe on every line change, which
  // is unreadable.
  let widest = 0

  const measureWidest = () => {
    const previous = karaokeEl.style.zoom
    karaokeEl.style.zoom = 1
    widest = 0
    for (const line of lines) {
      measureEl.textContent = line.words.map((word) => word.text).join("")
      widest = Math.max(widest, measureEl.offsetWidth)
    }
    measureEl.textContent = ""
    karaokeEl.style.zoom = previous
  }

  const applyFit = () => {
    const avail = wrapEl.clientWidth
    if (avail <= 0 || widest <= 0) return
    const style = getComputedStyle(karaokeEl)
    const padding =
      Number.parseFloat(style.paddingLeft) +
      Number.parseFloat(style.paddingRight)
    const next = Math.min(
      MAX_FIT_ZOOM,
      Math.max(MIN_FIT_ZOOM, (avail / (widest + padding)) * zoom),
    )
    const applied = Number.parseFloat(karaokeEl.style.zoom) || 1
    if (Math.abs(next - applied) < 0.005) return
    karaokeEl.style.zoom = next
  }

  const applyZoom = () => {
    const before = el.getBoundingClientRect()
    applyFit()
    const after = el.getBoundingClientRect()

    const [x = 0, y = 0] = (el.style.translate || "")
      .split(" ")
      .map((value) => Number.parseFloat(value) || 0)

    el.style.translate = `${x - (after.width - before.width) / 2}px ${
      y - (after.height - before.height) / 2
    }px`
  }

  measureWidest()
  applyFit()

  const fitObserver = new ResizeObserver(() => applyFit())
  fitObserver.observe(wrapEl)

  karaokeEl.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault()
      zoom = Math.min(6, Math.max(0.5, zoom - Math.sign(e.deltaY) * 0.2))
      applyZoom()
    },
    { passive: false },
  )

  const { signal: dialogSignal } = el
  let index = -1
  let frame

  const renderLine = (i, time) => {
    const line = lines[i]
    currentEl.replaceChildren()

    if (line) {
      for (const word of line.words) {
        const node = document.createElement(time >= word.time ? "b" : "span")
        node.textContent = word.text
        currentEl.append(node)
      }
    }

    nextEl.textContent = lines[i + 1]?.words.map((w) => w.text).join("") ?? ""
  }

  const loop = () => {
    frame = requestAnimationFrame(loop)
    const time = getTime?.() ?? 0

    let next = -1
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].time <= time) next = i
      else break
    }

    if (next !== index) index = next
    renderLine(index, time)
  }

  const setLines = (value) => {
    lines = value
    index = -1
    renderLine(-1, 0)
    measureWidest()
    applyFit()
  }

  frame = requestAnimationFrame(loop)

  dialogSignal.addEventListener("abort", () => {
    cancelAnimationFrame(frame)
    fitObserver.disconnect()
    onClose?.()
  })

  return {
    el,
    setLines,
    close: () => el.close(false),
  }
}
