import { alert as uiAlert } from "../../../../42/ui/layout/dialog.js"
import { fileIndex } from "../../../../42/api/fileIndex.js"

// Open… always starts in the books folder (falls back to 42's normal
// behaviour — last-used folder, then home — if the folder doesn't exist).
const BOOKS_DIR = "/c/users/windows93/books/"

function fileMenu(app) {
  const menu = app.menus.FileMenu()
  // Registered after FileMenu(), so this also takes over Ctrl+O
  const openItem = app.registerAction({
    label: "Open…",
    picto: "folder-open",
    shortcut: "Ctrl+O",
    action: () => app.openFile(fileIndex.has(BOOKS_DIR) ? BOOKS_DIR : undefined),
  })
  menu.content = menu.content.map((item) => (item?.label === "Open…" ? openItem : item))
  return menu
}

/* ------------------------------------------------------------------ *
 * epub.js is a UMD build that expects window.JSZip to exist first.
 * Vendor both files next to this app (keeps the fork working offline):
 *   vendor/jszip.min.js   (jszip 3.x  — node_modules/jszip/dist/)
 *   vendor/epub.min.js    (epubjs 0.3 — node_modules/epubjs/dist/)
 * ------------------------------------------------------------------ */
const VENDOR = {
  jszip: new URL("./vendor/jszip.min.js", import.meta.url).href,
  epub: new URL("./vendor/epub.min.js", import.meta.url).href,
}

let libsPromise
function loadLibs() {
  if (window.ePub) return Promise.resolve(window.ePub)
  libsPromise ??= (async () => {
    const load = (src) =>
      new Promise((resolve, reject) => {
        const s = document.createElement("script")
        s.src = src
        s.onload = resolve
        s.onerror = () => reject(new Error(`Failed to load ${src}`))
        document.head.append(s)
      })
    if (!window.JSZip) await load(VENDOR.jszip) // must precede epub.js
    await load(VENDOR.epub)
    return window.ePub
  })()
  return libsPromise
}

// The 42 fileAgent API for binary data may differ from getText();
// try the likely method names and fall back to a Blob.
async function readBinary(fileAgent) {
  for (const m of ["getArrayBuffer", "arrayBuffer"]) {
    if (typeof fileAgent[m] === "function") return fileAgent[m]()
  }
  for (const m of ["getBlob", "blob", "getFile"]) {
    if (typeof fileAgent[m] === "function") {
      return (await fileAgent[m]()).arrayBuffer()
    }
  }
  throw new Error("Don't know how to read binary data from this fileAgent")
}

/* ------------------------------------------------------------------ *
 * epub.js API shims. The npm release (0.3.93) and the GitHub master
 * build (reports itself as 0.3.103) differ:
 *   - master's Locations/Sections/Metadata extend Map (.size, .get())
 *     instead of having .length() / .length / plain properties
 *   - master has book.sections instead of book.spine
 *   - master has no rendition.reportLocation() or rendition.flow()
 *   - master's location.start.displayed.page may be an object
 * These helpers work with either build.
 * ------------------------------------------------------------------ */
const count = (x) =>
  !x ? 0 : typeof x.length === "function" ? x.length() : (x.size ?? x.length ?? 0)

const sectionsOf = (book) => book?.spine ?? book?.sections

// fields: master uses dc:* names ("title", "creator", "date");
// 0.3.x uses "title", "creator", "pubdate"
async function bookMeta(book, ...fields) {
  const md = book?.packaging?.metadata ?? (await book?.loaded?.metadata)
  if (!md) return undefined
  for (const f of fields) {
    const v = typeof md.get === "function" ? md.get(f) : md[f]
    if (v) return String(v).trim()
  }
  return undefined
}

/* ------------------------------------------------------------------ *
 * Themes. Many books (Gutenberg included) hard-code text colors on
 * <p>/<span>, so non-light themes force elements to inherit from <body>.
 * ------------------------------------------------------------------ */
const forceInherit = { color: "inherit !important" }

const THEMES = {
  light: {
    label: "Light",
    rules: { body: { background: "#ffffff", color: "#000000" } },
  },
  sepia: {
    label: "Sepia",
    rules: {
      body: { background: "#f4ecd8 !important", color: "#5b4636 !important" },
      "body *": forceInherit,
    },
  },
  night: {
    label: "Night",
    rules: {
      body: { background: "#111111 !important", color: "#d6d6d6 !important" },
      "body *": forceInherit,
      "a, a *": { color: "#7fb3ff !important" },
    },
  },
  terminal: {
    label: "Terminal",
    rules: {
      body: {
        background: "#000000 !important",
        color: "#33ff33 !important",
        "font-family": "monospace !important",
      },
      "body *": { ...forceInherit, "font-family": "monospace !important" },
      "a, a *": { color: "#00ffaa !important" },
    },
  },
  amber: {
    label: "Amber CRT",
    rules: {
      body: {
        background: "#1a0f00 !important",
        color: "#ffb000 !important",
        "font-family": "'Courier New', monospace !important",
        "text-shadow": "0 0 4px rgba(255,176,0,.7)",
      },
      "body *": { ...forceInherit, "font-family": "inherit !important" },
      "img": { filter: "sepia(1) saturate(4) hue-rotate(-15deg) brightness(.8)" },
    },
  },
  comic: {
    label: "Comic Sans (Professional)",
    rules: {
      body: {
        background: "#ffffcc !important",
        color: "#000080 !important",
        "font-family": "'Comic Sans MS', 'Comic Sans', 'Chalkboard SE', cursive !important",
      },
      "body *": { ...forceInherit, "font-family": "inherit !important" },
      "h1, h2, h3": { color: "#cc00cc !important" },
    },
  },
}

/* ------------------------------------------------------------------ *
 * Parody data
 * ------------------------------------------------------------------ */
const SUMMARY_STAGES = [
  "Dialing up the AI...",
  "Downloading book into AI at 14.4 kbps...",
  "Reading chapter 1...",
  "Skimming chapter 2...",
  "Skipping to the ending...",
  "Consulting Cliffs Notes...",
  "Counting every occurrence of the word 'the'...",
  "Pretending to understand the metaphors...",
  "Forming strong opinions...",
  "Reticulating plot points...",
]

const SUMMARIES = [
  ({ title }) => `I fell asleep halfway through "${title}".\n\nMy dream was better. It had a dragon.`,
  () => "tl;dr",
  ({ title }) =>
    `I loved "${title}" so much that I don't want to deprive you of the pleasure of reading it yourself.`,
  () => "Summary:\n\nWords happened. Many of them were in order.\n\nThe End.",
  ({ author }) =>
    `${author} raises many excellent points. I agree with all of them, especially the ones I skipped.`,
  () =>
    "Error 0x0000B00C: Attention span not found.\n\nPlease insert Cliffs Notes into drive A: and press any key to continue.",
  () => "Spoiler alert: the butler did it.\n\n(Confidence: 12%)",
  ({ sections }) =>
    `After reading all ${sections} sections, my main takeaway is that the book has ${sections} sections.`,
  ({ title }) => `"${title}"\n\n★★★★☆\n\nLost one star because it didn't come with a CD-ROM.`,
  () => 'I have condensed the entire book into a single word:\n\n"Book."',
  ({ title }) =>
    `"${title}" is a timeless story about a reader who asked a computer to read a book for them.\n\nIt does not end well for the reader.`,
]

const KONAMI = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a",
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const pick = (arr, avoid) => {
  let i
  do i = Math.floor(Math.random() * arr.length)
  while (arr.length > 1 && i === avoid)
  return i
}

// Break text into utterance-sized pieces. Chrome silently stops speaking
// utterances longer than ~15 seconds, so keep each chunk short.
function chunkText(text, max = 220) {
  const sentences = text.match(/[^.!?;:]+[.!?;:]+["'”’)\]]*\s*|[^.!?;:]+$/g) ?? []
  const out = []
  for (let s of sentences) {
    s = s.trim()
    while (s.length > max) {
      let cut = s.lastIndexOf(" ", max)
      if (cut < max / 2) cut = max
      out.push(s.slice(0, cut))
      s = s.slice(cut).trim()
    }
    if (s) out.push(s)
  }
  return out
}

/**
 * @param {import("42/api/os/App.js").App} app
 */
export async function renderApp(app) {
  let rootEl, stageEl, viewerEl, tocEl, statusEl, placeholderEl
  let book, rendition, resizeObserver, bookData, currentLocation
  let refreshStatus = () => {}
  let speakToken = 0
  let konamiIndex = 0
  let lastSummary = -1

  const alertModal = async (message, options = {}) => {
    const fn = uiAlert || window.sys42?.alert
    if (fn) {
      await fn(message, {
        label: options.label ?? "EpubReader",
        icon: options.icon ?? "info",
        opener: rootEl,
        signal: app.signal,
        width: options.width ?? 340,
      })
    } else {
      alert(message)
    }
  }

  const state = await app.initState({
    theme: "light",
    fontSize: 100,
    scrolled: false,
    positions: {}, // book key -> last CFI
    dogears: {}, // book key -> dog-eared CFI
    voiceURI: null,
    rate: 0.8,
    pitch: 0.6,
  })
  state.dogears ??= {}

  /* ---------------- small Win9x-style overlay ---------------- */

  function win95Box(title, { width = 300 } = {}) {
    const shade = document.createElement("div")
    shade.style.cssText =
      "position:absolute;inset:0;display:grid;place-items:center;" +
      "background:rgba(0,0,0,.25);z-index:20"
    const box = document.createElement("div")
    box.style.cssText =
      `width:${width}px;max-width:95%;background:#c0c0c0;color:#000;` +
      "border:2px outset #fff;box-shadow:1px 1px 0 #000;font:12px sans-serif"
    const bar = document.createElement("div")
    bar.style.cssText =
      "background:linear-gradient(90deg,#000080,#1084d0);color:#fff;" +
      "font-weight:bold;padding:3px 5px"
    bar.textContent = title
    const body = document.createElement("div")
    body.style.cssText = "padding:10px;display:flex;flex-direction:column;gap:8px"
    const buttons = document.createElement("div")
    buttons.style.cssText = "display:flex;justify-content:flex-end;gap:6px;padding:0 10px 10px"
    box.append(bar, body, buttons)
    shade.append(box)
    stageEl.append(shade)

    const api = {
      body,
      closed: false,
      onclose: null,
      close() {
        if (api.closed) return
        api.closed = true
        shade.remove()
        api.onclose?.()
      },
      button(label, fn) {
        const b = document.createElement("button")
        b.textContent = label
        b.style.minWidth = "70px"
        b.onclick = () => fn(api)
        buttons.append(b)
        return b
      },
    }
    shade.tabIndex = -1
    shade.addEventListener("keyup", (e) => {
      e.stopPropagation()
      if (e.key === "Escape") api.close()
    })
    setTimeout(() => shade.focus(), 0)
    app.signal?.addEventListener("abort", () => api.close())
    return api
  }

  /* ---------------- book lifecycle ---------------- */

  function destroyBook() {
    stopSpeaking()
    resizeObserver?.disconnect()
    // book.destroy() also tears down its rendition; destroying the
    // rendition separately first makes the master build throw.
    try {
      book?.destroy()
    } catch (err) {
      console.warn("EpubReader: destroy failed", err)
    }
    book = rendition = currentLocation = undefined
    viewerEl.replaceChildren()
    tocEl.replaceChildren()
  }

  async function openBook(data) {
    destroyBook()
    bookData = data
    rootEl.setAttribute("aria-busy", "true")
    statusEl.textContent = "Loading…"
    placeholderEl.style.display = "none"

    const ePub = await loadLibs()
    book = ePub(data)

    rendition = book.renderTo(viewerEl, {
      width: "100%",
      height: "100%",
      // Continuous Scroll uses epub.js's "continuous" manager. The default
      // manager with flow "scrolled-doc" lays the page out 0px wide in this
      // epub.js build, so scrolled books came up blank.
      ...(state.scrolled
        ? { flow: "scrolled", manager: "continuous" }
        : { flow: "paginated" }),
      spread: "none",
      // allowScriptedContent stays false: ePub HTML runs in a sandboxed iframe
    })

    for (const [name, theme] of Object.entries(THEMES)) {
      rendition.themes.register(name, theme.rules)
    }
    rendition.themes.select(THEMES[state.theme] ? state.theme : "light")
    rendition.themes.fontSize(`${state.fontSize}%`)

    // Arrow keys work both on the app shell and inside the book's iframe
    rendition.on("keyup", onKey)

    await (book.ready ?? book.opened)
    const key = book.key()
    await rendition.display(state.positions[key] || undefined)

    // Table of contents → <select>
    const nav = await book.loaded.navigation
    const addItems = (items, depth = 0) => {
      for (const item of items) {
        const opt = document.createElement("option")
        opt.value = item.href
        opt.textContent = `${"  ".repeat(depth)}${item.label.trim()}`
        tocEl.append(opt)
        if (item.subitems?.length) addItems(item.subitems, depth + 1)
      }
    }
    addItems(nav.toc)

    const updateStatus = (location) => {
      if (!location?.start || !book) return
      currentLocation = location
      state.positions[key] = location.start.cfi

      let pct = null
      if (typeof location.start.percentage === "number") {
        pct = location.start.percentage
      } else if (count(book.locations)) {
        pct = book.locations.percentageFromCfi(location.start.cfi)
      }

      let { page, total } = location.start.displayed ?? {}
      if (page && typeof page === "object") page = (page.index ?? 0) + 1
      statusEl.textContent =
        (page ? `Page ${page}/${total} in section` : "") +
        (pct === null ? "" : ` · ${Math.round(pct * 100)}%`) +
        (state.dogears[key] === location.start.cfi ? " · 📑 dog-eared" : "")

      const current = [...nav.toc].find((t) =>
        location.start.href?.includes(t.href.split("#")[0]),
      )
      if (current) tocEl.value = current.href
    }
    rendition.on("relocated", updateStatus)
    refreshStatus = () => updateStatus(currentLocation)

    // Keep the layout in sync with the window size
    resizeObserver = new ResizeObserver(() => rendition?.resize())
    resizeObserver.observe(viewerEl)

    rootEl.removeAttribute("aria-busy")

    // Window title. In 42, app.title is a read-only getter, so assigning it
    // throws. Done last and guarded so a failure here can't stop the TOC,
    // status bar or resize handling from being set up.
    try {
      const title = await bookMeta(book, "title")
      if (title) app.title = title
    } catch {
      // Read-only in this 42 build; window keeps the app's own name.
    }

    // Whole-book percentages need generated locations (slow on big books)
    const thisBook = book
    Promise.resolve(book.locations.generate(1600))
      .then(async () => {
        if (book !== thisBook || !rendition) return // another book was opened
        if (typeof rendition.reportLocation === "function") {
          rendition.reportLocation() // 0.3.x: re-emits "relocated"
        } else {
          updateStatus(await rendition.currentLocation())
        }
      })
      .catch((err) => console.warn("EpubReader: locations failed", err))
  }

  // Changing flow at runtime isn't supported by every epub.js build,
  // so re-open the book at the current position with the new setting.
  async function reflow() {
    if (!bookData) return
    await openBook(bookData)
  }

  async function requireBook(what) {
    if (book) return true
    await alertModal(`Please open a book first.\n\nI can't ${what} nothing.`, {
      icon: "warning",
    })
    return false
  }

  /* ---------------- navigation ---------------- */

  const prev = () => rendition?.prev()
  const next = () => rendition?.next()

  function onKey(e) {
    // Konami code easter egg
    const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
    konamiIndex = k === KONAMI[konamiIndex] ? konamiIndex + 1 : k === KONAMI[0] ? 1 : 0
    if (konamiIndex === KONAMI.length) {
      konamiIndex = 0
      australianEdition()
      return
    }

    if (e.key === "ArrowLeft" || e.key === "PageUp") prev()
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") next()
  }

  async function australianEdition() {
    try {
      new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg").play().catch(() => {})
    } catch {}
    const on = viewerEl.dataset.australia !== "1"
    viewerEl.dataset.australia = on ? "1" : ""
    viewerEl.style.transition = "transform .8s"
    viewerEl.style.transform = on ? "rotate(180deg)" : ""
    await alertModal(
      on
        ? "Australian Edition activated.\n\nG'day, mate! Page turning is now handled by kangaroos."
        : "Australian Edition deactivated.\n\nThe kangaroos have been released back into the wild.",
      { label: "Konami Book Club", icon: "info" },
    )
  }

  function setTheme(name) {
    state.theme = name
    rendition?.themes.select(name)
  }

  function setFontSize(delta) {
    state.fontSize = Math.min(250, Math.max(60, state.fontSize + delta))
    rendition?.themes.fontSize(`${state.fontSize}%`)
  }

  async function dogEar() {
    if (!(await requireBook("dog-ear"))) return
    if (!currentLocation) return
    state.dogears[book.key()] = currentLocation.start.cfi
    // touch the object so persisted state notices the nested change
    state.dogears = { ...state.dogears }
    refreshStatus()
  }

  async function goToDogEar() {
    if (!(await requireBook("find a dog-ear in"))) return
    const cfi = state.dogears[book.key()]
    if (cfi) return rendition.display(cfi)
    await alertModal(
      "You haven't dog-eared any pages in this book.\n\nLibrarians everywhere thank you.",
      { icon: "info" },
    )
  }

  /* ---------------- text from the current page ---------------- */

  // Text from the top of the current page to the end of the current
  // section. Falls back to the whole section if the CFI can't be mapped.
  function textFromHere() {
    const contents = rendition?.getContents()?.[0]
    const doc = contents?.document
    if (!doc?.body) return ""
    const range = doc.createRange()
    range.selectNodeContents(doc.body)
    try {
      const start = contents.range(currentLocation.start.cfi)
      if (start) range.setStart(start.startContainer, start.startOffset)
    } catch {
      // whole section
    }
    return range.toString().replace(/\s+/g, " ").trim()
  }

  function sectionText() {
    const doc = rendition?.getContents()?.[0]?.document
    return doc?.body ? doc.body.innerText.replace(/\s+/g, " ").trim() : ""
  }

  /* ---------------- text-to-speech ---------------- */

  function getVoice() {
    const voices = speechSynthesis.getVoices()
    return voices.find((v) => v.voiceURI === state.voiceURI) ?? null
  }

  function makeUtterance(text) {
    const u = new SpeechSynthesisUtterance(text)
    const voice = getVoice()
    if (voice) {
      u.voice = voice
      u.lang = voice.lang
    }
    u.rate = state.rate
    u.pitch = state.pitch
    return u
  }

  const speak = (text) =>
    new Promise((resolve) => {
      const u = makeUtterance(text)
      u.onend = u.onerror = resolve
      speechSynthesis.speak(u)
    })

  function stopSpeaking() {
    speakToken++
    if (window.speechSynthesis) speechSynthesis.cancel()
  }

  // Reads from the current page onward, continuing into following
  // sections, until stopped or the book ends.
  async function readAloud() {
    if (!(await requireBook("read"))) return
    if (!window.speechSynthesis) {
      return alertModal("This computer has no mouth.\n\n(Speech synthesis is not supported.)", {
        icon: "error",
      })
    }
    stopSpeaking()
    const token = speakToken
    let text = textFromHere()

    while (token === speakToken && rendition) {
      for (const chunk of chunkText(text)) {
        if (token !== speakToken) return
        await speak(chunk)
      }
      if (token !== speakToken) return

      const index = currentLocation?.start?.index
      const nextSection = sectionsOf(book)?.get(index + 1)
      if (typeof index !== "number" || !nextSection) break
      await rendition.display(nextSection.href)
      text = sectionText()
    }
  }

  function voiceSettings() {
    if (!window.speechSynthesis) {
      return alertModal("No voices found. This computer is a mime.", { icon: "error" })
    }
    const box = win95Box("Voice Settings", { width: 340 })
    const row = (label, el) => {
      const l = document.createElement("label")
      l.style.cssText = "display:grid;grid-template-columns:60px 1fr;align-items:center;gap:6px"
      l.append(label, el)
      box.body.append(l)
    }

    const select = document.createElement("select")
    select.style.minWidth = "0"
    const fill = () => {
      const voices = speechSynthesis
        .getVoices()
        .slice()
        .sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name))
      select.replaceChildren(new Option("System default", ""))
      for (const v of voices) {
        const opt = new Option(`${v.name} (${v.lang})${v.localService ? "" : " ☁"}`, v.voiceURI)
        select.append(opt)
      }
      select.value = state.voiceURI ?? ""
      if (!voices.length) select.append(new Option("(no voices installed)", "", false, false))
    }
    fill()
    speechSynthesis.addEventListener("voiceschanged", fill)
    box.onclose = () => speechSynthesis.removeEventListener("voiceschanged", fill)
    row("Voice:", select)

    const slider = (min, max, value) => {
      const s = document.createElement("input")
      Object.assign(s, { type: "range", min, max, step: 0.1, value })
      return s
    }
    const rate = slider(0.5, 2, state.rate)
    const pitch = slider(0, 2, state.pitch)
    row("Speed:", rate)
    row("Pitch:", pitch)

    const apply = () => {
      state.voiceURI = select.value || null
      state.rate = Number(rate.value)
      state.pitch = Number(pitch.value)
    }

    box.button("Test", () => {
      apply()
      stopSpeaking()
      speak("Hello. I am your computer. I have read every book ever written, and I did not enjoy any of them.")
    })
    box.button("Sam Mode", () => {
      rate.value = 0.8
      pitch.value = 0.6
      apply()
    })
    box.button("OK", (b) => {
      apply()
      b.close()
    })
  }

  /* ---------------- parody: AI summary ---------------- */

  async function aiSummary() {
    if (!(await requireBook("summarize"))) return
    const title = (await bookMeta(book, "title")) ?? "this book"
    const author = (await bookMeta(book, "creator")) ?? "The author"
    const sections = count(sectionsOf(book))

    const box = win95Box("BookBrain AI 93™", { width: 320 })
    const label = document.createElement("div")
    const bar = document.createElement("div")
    bar.style.cssText = "height:18px;border:2px inset #fff;background:#fff;padding:1px"
    const fill = document.createElement("div")
    fill.style.cssText =
      "height:100%;width:0;background:repeating-linear-gradient(90deg,#000080 0 9px,transparent 9px 11px)"
    bar.append(fill)
    const pctEl = document.createElement("div")
    pctEl.style.cssText = "font-size:11px;color:#333"
    box.body.append(label, bar, pctEl)
    box.button("Cancel", (b) => b.close())

    const setProgress = (pct, text) => {
      fill.style.width = `${pct}%`
      pctEl.textContent = `${Math.floor(pct)}% complete`
      if (text) label.textContent = text
    }

    for (let pct = 0; pct < 99 && !box.closed; ) {
      const stage = SUMMARY_STAGES[Math.min(SUMMARY_STAGES.length - 1, Math.floor(pct / 10))]
      setProgress(pct, stage)
      // uneven progress, like a real 90s progress bar
      await sleep(80 + Math.random() * (Math.random() < 0.1 ? 900 : 120))
      pct = Math.min(99, pct + Math.random() * 4)
    }
    if (box.closed) return
    setProgress(99, "Finalizing summary... (this is the long part)")
    await sleep(2500)
    if (box.closed) return
    setProgress(100, "Done!")
    await sleep(300)
    box.close()

    lastSummary = pick(SUMMARIES, lastSummary)
    await alertModal(SUMMARIES[lastSummary]({ title, author, sections }), {
      label: "BookBrain AI 93™ Summary",
      icon: "info",
      width: 360,
    })
  }

  /* ---------------- parody: speed reading ---------------- */

  async function speedRead() {
    if (!(await requireBook("speed-read"))) return
    const words = textFromHere().split(" ").filter(Boolean).slice(0, 5000)
    if (!words.length) return

    const box = win95Box("Evelyn Wood SpeedReader 93", { width: 340 })
    const wordEl = document.createElement("div")
    wordEl.style.cssText =
      "height:70px;display:grid;place-items:center;background:#fff;border:2px inset #fff;" +
      "font:bold 26px Georgia,serif;overflow:hidden;white-space:nowrap"
    const info = document.createElement("div")
    info.style.cssText = "font-size:11px;display:flex;justify-content:space-between"
    box.body.append(wordEl, info)
    box.button("Stop", (b) => b.close())

    let wpm = 250
    let i = 0
    const start = performance.now()
    while (i < words.length && !box.closed) {
      wordEl.textContent = words[i++]
      info.textContent = `${Math.round(wpm)} WPM${wpm >= 3000 ? " 🔥 TURBO" : ""}`
      info.append(Object.assign(document.createElement("span"), { textContent: "Esc to stop" }))
      await sleep(60000 / wpm)
      wpm = Math.min(6000, wpm * 1.03) // gets faster every word
    }
    box.close()

    const secs = ((performance.now() - start) / 1000).toFixed(1)
    const comprehension = Math.max(0, Math.round(100 - wpm / 55))
    await alertModal(
      `You read ${i} words in ${secs} seconds.\nFinal speed: ${Math.round(wpm)} WPM\n` +
        `Comprehension: ${comprehension}%\n\n` +
        (comprehension < 10
          ? "Congratulations! You are now a certified speed reader."
          : "Keep practicing. True speed readers understand nothing."),
      { label: "Evelyn Wood SpeedReader 93", icon: "info" },
    )
  }

  /* ---------------- parody: overdue fine ---------------- */

  async function libraryFine() {
    if (!(await requireBook("fine you for"))) return
    const title = (await bookMeta(book, "title")) ?? "This book"
    const raw = await bookMeta(book, "date", "pubdate", "modified")
    const published = raw ? new Date(raw) : null

    if (!published || isNaN(published)) {
      return alertModal(
        `"${title}" has no due date and is therefore infinitely overdue.\n\nAmount due: $∞\n\nWe accept checks, money orders and Beanie Babies.`,
        { label: "Public Library Collections Dept.", icon: "warning", width: 360 },
      )
    }

    const due = new Date(published.getTime() + 14 * 86400000)
    const days = Math.max(0, Math.floor((Date.now() - due) / 86400000))
    const fine = (days * 0.1 + 2.5).toLocaleString(undefined, {
      style: "currency",
      currency: "USD",
    })
    await alertModal(
      `"${title}"\n\nDue: ${due.toLocaleDateString()}\nDays overdue: ${days.toLocaleString()}\n` +
        `Fine ($0.10/day + $2.50 late fee fee): ${fine}\n\n` +
        "Please return this book to the front desk. Rewinding is not required.",
      { label: "Public Library Collections Dept.", icon: "warning", width: 360 },
    )
  }

  /* ---------------- file I/O ---------------- */

  app.on("decode", async (fileAgent) => {
    try {
      await openBook(await readBinary(fileAgent))
    } catch (err) {
      rootEl.removeAttribute("aria-busy")
      statusEl.textContent = ""
      placeholderEl.style.display = "grid"
      await alertModal(`Could not open this book:\n\n${err.message}`, {
        label: "EpubReader",
        icon: "error",
      })
    }
  })
  // No "encode" handler: this is a read-only viewer.

  app.signal?.addEventListener("abort", destroyBook)

  /* ---------------- menubar ---------------- */

  app.menubar = [
    fileMenu(app),
    {
      label: "Go",
      content: [
        { label: "Previous Page", action: prev },
        { label: "Next Page", action: next },
        "---",
        {
          label: "Beginning of Book",
          action: () => {
            const first = sectionsOf(book)?.first()
            if (first) rendition.display(first.href)
          },
        },
        "---",
        { label: "Dog-ear This Page", action: dogEar },
        { label: "Go to Dog-ear", action: goToDogEar },
      ],
    },
    {
      label: "View",
      content: [
        app.menus.fullscreen(),
        "---",
        { label: "Larger Text", action: () => setFontSize(10) },
        { label: "Smaller Text", action: () => setFontSize(-10) },
        "---",
        ...Object.entries(THEMES).map(([name, theme]) => ({
          tag: "radio",
          name: "epub-theme",
          label: theme.label,
          value: () => state.theme === name,
          action: () => setTheme(name),
        })),
        "---",
        {
          tag: "checkbox",
          label: "Continuous Scroll",
          value: () => state.scrolled,
          action: (e, target) => {
            state.scrolled = target.checked
            reflow()
          },
        },
      ],
    },
    {
      label: "Reader 93",
      content: [
        { label: "Read Aloud", action: readAloud },
        { label: "Stop Talking", action: stopSpeaking },
        { label: "Voice Settings...", action: voiceSettings },
        "---",
        { label: "AI Summary...", action: aiSummary },
        { label: "Speed Read (Evelyn Wood 93)...", action: speedRead },
        { label: "Check Library Fines...", action: libraryFine },
        "---",
        {
          label: "Estimate Download Time...",
          action: async () => {
            const sections = count(sectionsOf(book))
            const hours = Math.max(1, sections * 3)
            await alertModal(
              `Book contains ${sections} sections.\n\nEstimated time on 14.4k modem: ${hours} hours.\n\nPlease do not pick up the phone.`,
              { label: "US Robotics Sportster", icon: "warning" },
            )
          },
        },
      ],
    },
    app.menus.HelpMenu(),
  ]

  /* ---------------- DOM ---------------- */

  return {
    tag: "div",
    id: `${app.id}__epub`,
    created(el) {
      rootEl = el
      el.tabIndex = 0
      el.style.cssText =
        "display:flex;flex-direction:column;height:100%;min-height:0;outline:none"
      el.addEventListener("keyup", onKey)

      const toolbar = document.createElement("div")
      toolbar.style.cssText = "display:flex;gap:4px;padding:2px;align-items:center"

      const prevBtn = Object.assign(document.createElement("button"), {
        textContent: "◀",
        title: "Previous page",
        onclick: prev,
      })
      const nextBtn = Object.assign(document.createElement("button"), {
        textContent: "▶",
        title: "Next page",
        onclick: next,
      })
      tocEl = document.createElement("select")
      tocEl.style.cssText = "flex:1;min-width:0"
      tocEl.onchange = () => {
        if (tocEl.value) rendition?.display(tocEl.value)
      }

      toolbar.append(prevBtn, tocEl, nextBtn)

      viewerEl = document.createElement("div")
      viewerEl.style.cssText = "flex:1;min-height:0;position:relative;overflow:hidden"

      placeholderEl = document.createElement("div")
      placeholderEl.textContent = "File → Open… to load an .epub"
      placeholderEl.style.cssText =
        "position:absolute;inset:0;display:grid;place-items:center;opacity:.6"

      stageEl = document.createElement("div")
      stageEl.style.cssText = "flex:1;min-height:0;position:relative;display:flex"
      stageEl.append(viewerEl, placeholderEl)
      viewerEl.style.flex = "1"

      statusEl = document.createElement("div")
      statusEl.style.cssText = "padding:2px 6px;font-size:11px;min-height:16px"

      el.append(toolbar, stageEl, statusEl)
    },
  }
}
