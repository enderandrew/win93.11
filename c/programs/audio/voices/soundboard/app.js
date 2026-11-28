import { render } from "/42/api/gui/render.js"
import { appendCSS } from "/42/lib/dom/appendCSS.js"
import { os } from "/42/api/os.js"
import { mixer } from "/42/lib/audio/mixer.js"
import { transferable } from "/42/api/gui/trait/transferable.js"
import { gamepads } from "/42/api/env/device/gamepads.js"
import { getBasename } from "/42/lib/syntax/path/getBasename.js"
import { getDirname } from "/42/lib/syntax/path/getDirname.js"
import { getStemname } from "/42/lib/syntax/path/getStemname.js"

const DEFAULT_DIR = "/c/users/windows93/sounds/samples/"
const PRESET_FILE = "soundboard.json5"
const RELEASE = 0.02
const KEY_COLOR = "#94df6d"
const PAD_COLOR = "#71d6fb"

const TYPING_TARGETS = [
  "input",
  "textarea",
  "select",
  "[contenteditable]:not([contenteditable='false'])",
  "[role='textbox']",
  "ui-pathpicker",
  "ui-terminal",
  "ui-code",
  "ui-menu",
  "ui-menubar",
].join(", ")

appendCSS(
  `.app__soundboard {
    --sb-key: ${KEY_COLOR};
    --sb-pad: ${PAD_COLOR};
  }

  .app__soundboard button.sound:has(.sound__key:not([hidden])) {
    background: var(--sb-key);
  }

  .app__soundboard button.sound:has(.sound__button:not([hidden])) {
    background: var(--sb-pad);
  }

  .app__soundboard
    button.sound:has(.sound__key:not([hidden])):has(
      .sound__button:not([hidden])
    ) {
    background: linear-gradient(90deg, var(--sb-key) 50%, var(--sb-pad) 50%);
  }

  .app__soundboard .learn-keyboard {
    background: var(--sb-key);
  }

  .app__soundboard .learn-gamepad {
    background: var(--sb-pad);
  }

  .app__soundboard kbd {
    display: none;
  }

  .app__soundboard .grid-auto {
    gap: 0;
  }`,
  { id: "soundboard-style" },
)

const EXTENSIONS = [
  "wav",
  "mp3",
  "mp2",
  "ogg",
  "oga",
  "opus",
  "weba",
  "webm",
  "m4a",
  "mp4a",
  "aac",
  "adts",
  "flac",
  "aif",
  "aiff",
  "aifc",
]

const RESERVED_KEYS = new Set([
  "Tab",
  "Escape",
  "Enter",
  " ",
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "CapsLock",
  "Dead",
])

function normalizeDir(path) {
  path = String(path ?? "").trim()
  if (!path) return ""
  return path.endsWith("/") ? path : `${path}/`
}

function normalizeKey(key) {
  return key.length === 1 ? key.toLowerCase() : key
}

function displayKey(key) {
  return key.length === 1 ? key.toUpperCase() : key
}

function displayButton(id) {
  return id.replace(/^BUTTON_/, "B").replace(/^DPAD_/, "D-")
}

function listSounds(dir) {
  return os.fileIndex.glob(
    EXTENSIONS.map((ext) => `${dir}*.${ext}`),
    "i",
  )
}

/**
 * @param {import("42/api/os/App.js").App} app
 */
export async function renderApp(app) {
  const state = await app.initState({ dir: DEFAULT_DIR })

  const audioContext = mixer.context
  const gain = new GainNode(audioContext)
  mixer.addTrack(gain, { app })

  const buffers = new Map()
  const pads = new Map()
  const voices = new Map()
  const live = new Set()
  const held = new Map()

  let keys = {}
  let buttons = {}
  let learn = null
  let rootEl
  let pathEl
  let buttonsEl
  const toggles = {}

  async function getBuffer(path) {
    let buffer = buffers.get(path)

    if (!buffer) {
      try {
        const data = await os.load.arrayBuffer(path)
        buffer = await audioContext.decodeAudioData(data)
      } catch {
        return
      }
      buffers.set(path, buffer)
    }

    return buffer
  }

  function fade(voice) {
    live.delete(voice)
    const now = audioContext.currentTime
    const param = voice.gain.gain
    param.cancelScheduledValues(now)
    param.setValueAtTime(param.value, now)
    param.linearRampToValueAtTime(0, now + RELEASE)
    voice.source.stop(now + RELEASE)
  }

  function stop(voiceId) {
    const voice = voices.get(voiceId)
    if (!voice) return
    voices.delete(voiceId)
    fade(voice)
  }

  async function play(path, voiceId) {
    const buffer = await getBuffer(path)
    if (!buffer) return
    if (voiceId !== undefined && !held.has(voiceId)) return

    const voiceGain = new GainNode(audioContext)
    const source = new AudioBufferSourceNode(audioContext, { buffer })
    source.connect(voiceGain)
    voiceGain.connect(gain)
    source.start(0)

    const voice = { source, gain: voiceGain }
    live.add(voice)

    if (voiceId !== undefined) {
      stop(voiceId)
      voices.set(voiceId, voice)
    }

    source.addEventListener("ended", () => {
      live.delete(voice)
      if (voices.get(voiceId) === voice) voices.delete(voiceId)
    })
  }

  function press(filename, voiceId) {
    if (!filename || held.has(voiceId)) return
    held.set(voiceId, filename)
    pads.get(filename)?.classList.add("active")
    play(state.dir + filename, voiceId)
  }

  function release(voiceId) {
    const filename = held.get(voiceId)
    if (filename === undefined) return
    held.delete(voiceId)
    pads.get(filename)?.classList.remove("active")
    stop(voiceId)
  }

  function releaseAll() {
    for (const voiceId of [...held.keys()]) release(voiceId)
  }

  function stopAll() {
    for (const voice of [...live]) fade(voice)
    voices.clear()
    releaseAll()
  }

  function idOf(map, filename) {
    for (const id of Object.keys(map)) {
      if (map[id] === filename) return id
    }
  }

  function paintPad(filename) {
    const padEl = pads.get(filename)
    if (!padEl) return

    const key = idOf(keys, filename)
    const kbdEl = padEl.querySelector(".sound__key")
    kbdEl.textContent = key ? displayKey(key) : ""
    kbdEl.hidden = !key

    const button = idOf(buttons, filename)
    const btnEl = padEl.querySelector(".sound__button")
    btnEl.textContent = button ? displayButton(button) : ""
    btnEl.hidden = !button
  }

  function paintAllPads() {
    for (const filename of pads.keys()) paintPad(filename)
  }

  async function savePreset() {
    const hasKeys = Object.keys(keys).length > 0
    const hasButtons = Object.keys(buttons).length > 0
    if (!hasKeys && !hasButtons) return
    await os.fs.writeJSON5(state.dir + PRESET_FILE, { keys, buttons })
  }

  async function loadPreset(dir) {
    const loadedKeys = {}
    const loadedButtons = {}
    const path = dir + PRESET_FILE

    if (os.fileIndex.has(path)) {
      try {
        const preset = await os.fs.readJSON5(path)
        if (preset?.keys) Object.assign(loadedKeys, preset.keys)
        if (preset?.buttons) Object.assign(loadedButtons, preset.buttons)
      } catch {}
    }

    if (dir !== state.dir) return
    keys = loadedKeys
    buttons = loadedButtons
    paintAllPads()
  }

  function bind(map, id, filename) {
    const previous = idOf(map, filename)
    if (previous) delete map[previous]

    const stolenFrom = map[id]
    map[id] = filename

    if (stolenFrom) paintPad(stolenFrom)
    paintPad(filename)
    savePreset()
  }

  function unbind(filename) {
    let changed = false
    for (const map of [keys, buttons]) {
      const id = idOf(map, filename)
      if (id) {
        delete map[id]
        changed = true
      }
    }
    if (!changed) return
    paintPad(filename)
    savePreset()
  }

  function notify(message) {
    os.toast(message, {
      picto: os.apps.getAppIcon(app.manifest, "32x32"),
      label: "SoundBoard",
      timeout: 2500,
      silent: true,
    })
  }

  function setLearn(mode) {
    const previous = learn
    learn = learn === mode ? null : mode
    toggles.keyboard.ariaPressed = String(learn === "keyboard")
    toggles.gamepad.ariaPressed = String(learn === "gamepad")
    rootEl.classList.toggle("learning", learn !== null)

    const label = mode === "gamepad" ? "Gamepad learn" : "Keyboard learn"
    if (learn === mode) notify(`${label} ON`)
    else if (previous === mode) notify(`${label} OFF`)
  }

  function focusedPad() {
    const padEl = document.activeElement?.closest?.("button.sound")
    return padEl && rootEl.contains(padEl) ? padEl : undefined
  }

  function setDir(dir) {
    dir = normalizeDir(dir)
    if (!dir || !os.fileIndex.isDir(dir)) return false

    const paths = listSounds(dir)
    if (paths.length === 0) return false

    stopAll()
    state.dir = dir
    keys = {}
    buttons = {}
    buffers.clear()
    pads.clear()
    buttonsEl.replaceChildren()

    render(
      paths.map((path) => ({
        tag: "button.sound",
        dataset: { path },
        title: getStemname(path),
        content: [
          { tag: "span.truncate.grow", content: getStemname(path) },
          { tag: "kbd.sound__key", hidden: true },
          { tag: "kbd.sound__button", hidden: true },
        ],
        created: (el) => pads.set(getBasename(path), el),
      })),
      buttonsEl,
    )

    loadPreset(dir)
    return true
  }

  function onKeydown(e) {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.target.closest?.(TYPING_TARGETS)) return

    const inside = rootEl.contains(e.target)

    if (e.key === "Escape" && learn && inside) {
      setLearn(learn)
      return
    }

    const padEl = focusedPad()

    if (learn === "keyboard" && padEl) {
      const filename = getBasename(padEl.dataset.path)

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault()
        unbind(filename)
        return
      }

      if (RESERVED_KEYS.has(e.key)) return

      e.preventDefault()
      const key = normalizeKey(e.key)
      bind(keys, key, filename)
      press(filename, `key:${key}`)
      return
    }

    const key = normalizeKey(e.key)
    if (!keys[key]) return
    if (inside) e.preventDefault()
    press(keys[key], `key:${key}`)
  }

  function onKeyup(e) {
    release(`key:${normalizeKey(e.key)}`)
  }

  function onButtonDown({ label }) {
    const padEl = learn === "gamepad" ? focusedPad() : undefined

    if (padEl) {
      const filename = getBasename(padEl.dataset.path)
      bind(buttons, label, filename)
      press(filename, `btn:${label}`)
      return
    }

    press(buttons[label], `btn:${label}`)
  }

  function onButtonUp({ label }) {
    release(`btn:${label}`)
  }

  function dropDir({ paths }) {
    for (const path of paths ?? []) {
      const asDir = normalizeDir(path)
      const dir = os.fileIndex.isDir(asDir)
        ? asDir
        : normalizeDir(getDirname(path))

      if (dir && setDir(dir)) {
        pathEl.value = dir
        break
      }
    }
    return "revert"
  }

  return {
    tag: "main.rows.gap-xs",
    created: (el) => {
      rootEl = el
      if (!setDir(state.dir)) setDir(DEFAULT_DIR)

      document.addEventListener("keydown", onKeydown, { signal: app.signal })
      document.addEventListener("keyup", onKeyup, { signal: app.signal })
      globalThis.addEventListener("blur", releaseAll, { signal: app.signal })

      gamepads.on("buttondown", { signal: app.signal }, onButtonDown)
      gamepads.on("buttonup", { signal: app.signal }, onButtonUp)

      transferable(el, {
        signal: app.signal,
        items: false,
        accept: { mimetype: "*" },
        effects: ["link", "copy", "move"],
        import: dropDir,
      })
    },

    content: [
      {
        tag: "header.cols.items-center.gap-xxs",
        content: [
          {
            tag: "ui-pathpicker",
            directory: true,
            value: state.dir,
            startIn: DEFAULT_DIR,
            style: { flex: "1 1 auto" },
            created: (el) => (pathEl = el),
            on: {
              "ui:before-picker": (e) => {
                if (!os.fileIndex.isDir(normalizeDir(e.detail.path))) {
                  e.detail.path = state.dir
                  pathEl.value = state.dir
                }
              },
              "change": (e, target) => {
                if (target.value === state.dir) return
                setDir(target.value)
              },
            },
          },
          {
            tag: "button.learn-keyboard",
            title: "Keyboard learn",
            picto: "keyboard",
            aria: { pressed: false },
            created: (el) => (toggles.keyboard = el),
            onclick: () => setLearn("keyboard"),
          },
          {
            tag: "button.learn-gamepad",
            title: "Gamepad learn",
            picto: "gamepad-2",
            aria: { pressed: false },
            created: (el) => (toggles.gamepad = el),
            onclick: () => setLearn("gamepad"),
          },
          {
            tag: "button",
            title: "Stop all sounds",
            picto: "stop",
            onclick: () => stopAll(),
          },
        ],
      },
      {
        tag: ".grid-auto.scroll-y-auto.grow.inset",
        style: { "--cell": "10ch", alignContent: "start" },
        created: (el) => (buttonsEl = el),
      },
    ],

    on: {
      "selector": "button.sound",
      "pointerdown || Enter || Space": (e, target) => play(target.dataset.path),
    },
  }
}
