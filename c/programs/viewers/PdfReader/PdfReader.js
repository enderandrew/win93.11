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
 * PdfReader 93
 *
 * No PDF library: the file is turned into a Blob URL and shown in an
 * <iframe>, so the browser's own viewer (Chrome/Edge PDFium viewer,
 * Firefox's built-in pdf.js, Safari's PDFKit) does all the rendering.
 *
 * Things the host page can and can't do with a native viewer:
 *   ✔ choose page / zoom / toolbar on load via "open parameters"
 *     in the URL fragment (#page=3&zoom=150&toolbar=0)
 *   ✔ print, download, open in a new tab
 *   ✘ read the current page, page count, search, etc. The viewer
 *     is a browser-internal frame with no JS API.
 *
 * Do NOT add a sandbox attribute to the iframe: Chrome refuses to
 * render PDFs inside sandboxed frames.
 * ------------------------------------------------------------------ */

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

// Best-effort page count without a PDF parser: the page tree root has
// "/Type /Pages ... /Count N". This fails on PDFs that keep their page
// tree inside compressed object streams (common since PDF 1.5); then
// we simply don't show a count.
function guessPageCount(bytes) {
  const text = new TextDecoder("latin1").decode(bytes)
  let max = 0
  for (const m of text.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)) {
    max = Math.max(max, Number(m[1] ?? m[2]))
  }
  return max || null
}

const isPdf = (bytes) =>
  new TextDecoder("latin1").decode(bytes.slice(0, 1024)).includes("%PDF-")

// navigator.pdfViewerEnabled: Chrome 94+, Firefox 99+, Safari 16.4+.
// Android Chrome reports false (it downloads PDFs instead of showing them).
const nativeViewer = () => navigator.pdfViewerEnabled !== false

const ZOOMS = [50, 75, 100, 125, 150, 200]

const setVisible = (el, v, display = "") => {
  el.style.display = v ? display : "none"
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * @param {import("42/api/os/App.js").App} app
 */
export async function renderApp(app) {
  let rootEl, stageEl, frameEl, placeholderEl, statusEl
  let blobUrl = null
  let fileName = "document.pdf"
  let pageCount = null

  const alertModal = async (message, options = {}) => {
    const fn = uiAlert || window.sys42?.alert
    if (fn) {
      await fn(message, {
        label: options.label ?? "PdfReader",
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
    zoom: null, // null = viewer default
    toolbar: true,
    page: 1,
  })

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
      close() {
        if (api.closed) return
        api.closed = true
        shade.remove()
      },
      button(label, fn) {
        const b = document.createElement("button")
        b.textContent = label
        b.style.minWidth = "70px"
        b.onclick = () => fn(api)
        buttons.append(b)
        return b
      },
      // returns setProgress(pct, label?)
      progress() {
        const label = document.createElement("div")
        const bar = document.createElement("div")
        bar.style.cssText = "height:18px;border:2px inset #fff;background:#fff;padding:1px"
        const fill = document.createElement("div")
        fill.style.cssText =
          "height:100%;width:0;background:repeating-linear-gradient(90deg,#000080 0 9px,transparent 9px 11px)"
        bar.append(fill)
        const pct = document.createElement("div")
        pct.style.cssText = "font-size:11px;color:#333"
        body.append(label, bar, pct)
        return (p, text) => {
          fill.style.width = `${p}%`
          pct.textContent = `${Math.floor(p)}% complete`
          if (text !== undefined) label.textContent = text
        }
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

  // Fill a progress bar in uneven 90s-style steps. Resolves false if cancelled.
  async function crawl(box, setProgress, stages, { from = 0, to = 100, speed = 1 } = {}) {
    for (let p = from; p < to; ) {
      if (box.closed) return false
      const stage = stages[Math.min(stages.length - 1, Math.floor(((p - from) / (to - from)) * stages.length))]
      setProgress(p, stage)
      await sleep((70 + Math.random() * (Math.random() < 0.1 ? 700 : 110)) / speed)
      p = Math.min(to, p + Math.random() * 5)
    }
    if (box.closed) return false
    setProgress(to)
    return true
  }

  /* ---------------- document lifecycle ---------------- */

  function closeDocument() {
    if (frameEl) frameEl.src = "about:blank"
    if (blobUrl) URL.revokeObjectURL(blobUrl)
    blobUrl = null
    pageCount = null
  }

  // PDF "open parameters" in the URL fragment. Chrome and Firefox both
  // understand page and numeric zoom; Chrome also honours toolbar=0.
  // Safari ignores most of them.
  function fragment(page = state.page) {
    const p = new URLSearchParams()
    if (page > 1) p.set("page", page)
    if (state.zoom) p.set("zoom", state.zoom)
    if (!state.toolbar) p.set("toolbar", "0")
    const s = p.toString()
    return s ? `#${s}` : ""
  }

  function show(page = 1) {
    if (!blobUrl) return
    state.page = page
    if (!nativeViewer()) return updateStatus() // fallback screen; nothing to reload
    // Swap in a brand-new iframe so the viewer re-reads the open
    // parameters. Viewers ignore a fragment-only change on the same URL,
    // and bouncing one iframe through about:blank races in Chrome.
    const fresh = frameEl.cloneNode(false)
    fresh.src = blobUrl + fragment(page)
    setVisible(fresh, true)
    frameEl.replaceWith(fresh)
    frameEl = fresh
    updateStatus()
  }

  function updateStatus() {
    const parts = [fileName]
    if (pageCount) parts.push(`${pageCount} page${pageCount === 1 ? "" : "s"}`)
    if (state.zoom) parts.push(`${state.zoom}%`)
    statusEl.textContent = parts.join(" · ")
  }

  async function openDocument(buffer, name) {
    const bytes = new Uint8Array(buffer)
    if (!isPdf(bytes)) throw new Error("This file doesn't look like a PDF.")
    closeDocument()
    fileName = name || "document.pdf"
    pageCount = guessPageCount(bytes)
    blobUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }))
    setVisible(placeholderEl, false)

    if (!nativeViewer()) {
      showFallback()
      return
    }
    setVisible(frameEl, true)
    show(1)
  }

  // Shown when the browser can't display PDFs inline (e.g. Android).
  function showFallback() {
    setVisible(frameEl, false)
    setVisible(placeholderEl, true, "grid")
    placeholderEl.replaceChildren()
    const msg = document.createElement("div")
    msg.style.cssText = "text-align:center;display:flex;flex-direction:column;gap:8px"
    msg.append(
      "This browser can't display PDFs inside a window.",
      Object.assign(document.createElement("button"), {
        textContent: "Open in New Tab",
        onclick: openInNewTab,
      }),
      Object.assign(document.createElement("button"), {
        textContent: "Download a Copy",
        onclick: download,
      }),
    )
    placeholderEl.append(msg)
    updateStatus()
  }

  /* ---------------- actions ---------------- */

  async function requireDoc() {
    if (blobUrl) return true
    await alertModal("Please open a PDF first.", { icon: "warning" })
    return false
  }

  async function print() {
    if (!(await requireDoc())) return
    try {
      frameEl.contentWindow.focus()
      frameEl.contentWindow.print()
    } catch {
      // Some viewers block scripted printing; fall back to a new tab
      openInNewTab()
    }
  }

  async function openInNewTab() {
    if (!(await requireDoc())) return
    window.open(blobUrl + fragment(), "_blank", "noopener")
  }

  async function download() {
    if (!(await requireDoc())) return
    const a = Object.assign(document.createElement("a"), { href: blobUrl, download: fileName })
    document.body.append(a)
    a.click()
    a.remove()
  }

  async function goToPage() {
    if (!(await requireDoc())) return
    const box = win95Box("Go to Page", { width: 260 })
    const row = document.createElement("label")
    row.style.cssText = "display:flex;align-items:center;gap:6px"
    const input = Object.assign(document.createElement("input"), {
      type: "number",
      min: 1,
      value: state.page,
    })
    if (pageCount) input.max = pageCount
    input.style.width = "70px"
    row.append("Page:", input, pageCount ? `of ${pageCount}` : "")
    box.body.append(row)
    const go = (b) => {
      let n = Math.max(1, parseInt(input.value, 10) || 1)
      if (pageCount) n = Math.min(n, pageCount)
      b.close()
      show(n)
    }
    input.addEventListener("keydown", (e) => e.key === "Enter" && go(box))
    box.button("Go", go)
    box.button("Cancel", (b) => b.close())
    setTimeout(() => input.select(), 0)
  }

  function setZoom(z) {
    state.zoom = z
    show(state.page)
  }

  /* ---------------- parody: Acrobat 93 ---------------- */

  async function checkForUpdates() {
    const box = win95Box("Acrobat Reader 93 Updater", { width: 340 })
    const setProgress = box.progress()
    box.button("Cancel", (b) => b.close())

    if (!(await crawl(box, setProgress, ["Connecting to update server...", "Checking for updates..."]))) return
    box.close()
    await alertModal(
      "A new version of Acrobat Reader 93 is available!\n\nSize: 412 MB (287 floppy disks)\n\nThe update will now be installed. You may not continue reading.",
      { label: "Acrobat Reader 93 Updater", icon: "warning", width: 360 },
    )

    const box2 = win95Box("Installing Update", { width: 340 })
    const setProgress2 = box2.progress()
    box2.button("Cancel", (b) => b.close())
    for (let i = 1; i <= 3; i++) {
      const ok = await crawl(box2, setProgress2, [
        `Installing update ${i} of 37...`,
        "Installing toolbar you didn't ask for...",
        "Changing your default browser...",
        "Updating the updater...",
      ], { speed: 2 })
      if (!ok) {
        return alertModal("Update cancelled.\n\nWe'll remind you again in 4 minutes.", {
          label: "Acrobat Reader 93 Updater",
          icon: "info",
        })
      }
    }
    box2.close()
    await alertModal(
      "Acrobat Reader 93 is now up to date.\n\nA new update is available.",
      { label: "Acrobat Reader 93 Updater", icon: "info" },
    )
  }

  async function convertToWord() {
    if (!(await requireDoc())) return
    const box = win95Box("PDF to Word 6.0 Converter", { width: 340 })
    const setProgress = box.progress()
    box.button("Cancel", (b) => b.close())
    const ok = await crawl(box, setProgress, [
      "Reading PDF...",
      "Extracting text...",
      "Placing every line in its own text box...",
      "Converting tables into tabs and hope...",
      "Replacing fonts with Times New Roman...",
      "Moving images to random pages...",
    ])
    box.close()
    if (!ok) return
    await alertModal(
      `Conversion complete!\n\n${fileName.replace(/\.pdf$/i, "")}.DOC is ready.\n\n` +
        "• Every line is now its own text box\n• Headers are on page 47\n• It looks nothing like the original\n\n" +
        "Just like a real PDF converter.",
      { label: "PDF to Word 6.0 Converter", icon: "info", width: 360 },
    )
  }

  async function faxDocument() {
    if (!(await requireDoc())) return
    const box = win95Box("WinFax PRO 93", { width: 320 })
    const setProgress = box.progress()
    box.button("Hang Up", (b) => b.close())
    const number = `1-${Math.floor(200 + Math.random() * 800)}-555-${String(Math.floor(Math.random() * 10000)).padStart(4, "0")}`
    const ok = await crawl(box, setProgress, [
      `ATDT ${number}`,
      "BEEEEEEEP... krrrrrrrrr...",
      "Handshaking (please hold the phone very still)...",
      `Sending ${pageCount ?? "some"} page${pageCount === 1 ? "" : "s"} at 9600 baud...`,
      "Out of paper on remote fax. Sending anyway...",
    ], { speed: 0.8 })
    box.close()
    if (!ok) return
    await alertModal(
      `Fax sent to ${number}.\n\nThe recipient was confused, but appreciated the thermal paper.`,
      { label: "WinFax PRO 93", icon: "info" },
    )
  }

  async function upgradeToPro() {
    await alertModal(
      "Upgrade to Acrobat PRO 93 to unlock:\n\n• Removing the watermark you didn't notice\n" +
        "• Highlighting in a second color\n• Saving\n\nOnly $449.99 + $85 shipping (14 floppy disks).",
      { label: "Acrobat PRO 93", icon: "question", width: 360 },
    )
  }

  /* ---------------- file I/O ---------------- */

  app.on("decode", async (fileAgent) => {
    try {
      const name =
        fileAgent.name ??
        fileAgent.filename ??
        (typeof app.file === "string" ? app.file.split("/").pop() : app.file?.name)
      await openDocument(await readBinary(fileAgent), name)
    } catch (err) {
      if (!blobUrl) setVisible(placeholderEl, true, "grid") // keep any open document
      await alertModal(`Could not open this PDF:\n\n${err.message}`, { icon: "error" })
    }
  })
  // No "encode" handler: read-only viewer.

  app.signal?.addEventListener("abort", closeDocument)

  /* ---------------- menubar ---------------- */

  app.menubar = [
    fileMenu(app),
    {
      label: "Go",
      content: [
        { label: "First Page", action: () => blobUrl && show(1) },
        { label: "Go to Page...", action: goToPage },
        {
          label: "Last Page",
          action: () => {
            if (!blobUrl) return
            if (pageCount) return show(pageCount)
            alertModal("I can't tell how many pages this PDF has.\n\nTry scrolling. It builds character.", {
              icon: "warning",
            })
          },
        },
      ],
    },
    {
      label: "View",
      content: [
        app.menus.fullscreen(),
        { label: "Open in New Tab", action: openInNewTab },
        "---",
        {
          tag: "radio",
          name: "pdf-zoom",
          label: "Default Zoom",
          value: () => !state.zoom,
          action: () => setZoom(null),
        },
        ...ZOOMS.map((z) => ({
          tag: "radio",
          name: "pdf-zoom",
          label: `${z}%`,
          value: () => state.zoom === z,
          action: () => setZoom(z),
        })),
        "---",
        {
          tag: "checkbox",
          label: "Viewer Toolbar",
          value: () => state.toolbar,
          action: (e, target) => {
            state.toolbar = target.checked
            show(state.page)
          },
        },
      ],
    },
    {
      label: "Tools",
      content: [
        { label: "Print...", action: print },
        { label: "Download a Copy", action: download },
      ],
    },
    {
      label: "Acrobat 93",
      content: [
        { label: "Check for Updates...", action: checkForUpdates },
        { label: "Convert to Word...", action: convertToWord },
        { label: "Fax This Document...", action: faxDocument },
        "---",
        { label: "Upgrade to PRO...", action: upgradeToPro },
      ],
    },
    app.menus.HelpMenu(),
  ]

  /* ---------------- DOM ---------------- */

  return {
    tag: "div",
    id: `${app.id}__pdf`,
    created(el) {
      rootEl = el
      el.style.cssText = "display:flex;flex-direction:column;height:100%;min-height:0"

      stageEl = document.createElement("div")
      stageEl.style.cssText = "flex:1;min-height:0;position:relative;display:flex"

      // Same classes catExplorer uses for its sunken browser frame
      frameEl = document.createElement("iframe")
      frameEl.className = "inset panel"
      frameEl.title = "PDF document"
      frameEl.style.cssText = "flex:1;min-width:0;border:0;background:#525659;display:none"

      placeholderEl = document.createElement("div")
      placeholderEl.textContent = "File → Open… to load a .pdf"
      placeholderEl.style.cssText =
        "position:absolute;inset:0;place-items:center;opacity:.6"
      placeholderEl.style.display = "grid"

      stageEl.append(frameEl, placeholderEl)

      statusEl = document.createElement("div")
      statusEl.style.cssText = "padding:2px 6px;font-size:11px;min-height:16px"

      el.append(stageEl, statusEl)
    },
  }
}
