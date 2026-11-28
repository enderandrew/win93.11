// Screen savers: after a few idle minutes the screen fills with one of the
// savers in screensavers.js. Moving the mouse or pressing a key brings the
// desktop back (with an optional, very secure, password).
//
// - Start > Settings > Screen Saver… (or right-click the desktop) picks one,
//   sets the wait and previews it in a little monitor.
// - os.shell.screensaver.start("starfield") shows one right now.
//
// Activity inside app windows counts too: same-origin frames are watched.
// Settings live in localStorage ("w93.screensaver").

import { dialog } from "../../layout/dialog.js"
import { SAVERS } from "./screensavers.js"
import { watchDisconnect } from "./visibleInterval.js"
import { watchFrameDocuments } from "./frames.js"

const STORE = "w93.screensaver"
const DEFAULTS = { id: "random", minutes: 5, password: false, text: "Windows 93.11", skipMedia: true }
const WAITS = [1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 0] // 0 = never

let settings = readSettings()
let idleTimer
let overlay
let stopSaver
let waking = false
let session
let lastPointer

function readSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORE)) }
  } catch {
    return { ...DEFAULTS }
  }
}
function writeSettings() {
  try {
    localStorage.setItem(STORE, JSON.stringify(settings))
  } catch {}
}

let os
const getOs = async () => (os ??= (await import("../../../api/os.js")).os)

// Savers that are separate pages only appear when the page is installed
function available() {
  const fileIndex = os?.fileIndex
  return Object.entries(SAVERS).filter(([, s]) => !s.file || !fileIndex || fileIndex.has(s.file))
}

const pickRandom = () => {
  const list = available().filter(([id]) => id !== "blank")
  return list[Math.floor(Math.random() * list.length)]?.[0] ?? "starfield"
}

/* ---------------- idle detection ---------------- */

// Something is playing? Then nobody is idle, they're watching.
function mediaPlaying(doc = document) {
  try {
    for (const m of doc.querySelectorAll("video, audio")) if (!m.paused && !m.muted && m.readyState > 2) return true
    for (const f of doc.querySelectorAll("iframe")) if (f.contentDocument && mediaPlaying(f.contentDocument)) return true
  } catch {}
  return false
}

// Trackers, synths and games don't use <audio>: they go through the mixer.
// Listen to its main output for a moment to know if anything is sounding.
let analyser
let analyserData
let analyserSource
async function mixerPlaying(isCurrent) {
  try {
    const mixer = (await getOs()).mixer
    // no app has plugged anything in: don't start an AudioContext just to ask
    if (!mixer || mixer.tracks.size === 0) return false
    const { context } = mixer
    if (context.state !== "running") return false
    if (!analyser || analyser.context !== context) {
      if (analyser && analyserSource) {
        try { AudioNode.prototype.disconnect.call(analyserSource, analyser) } catch {}
      }
      analyser = new AnalyserNode(context, { fftSize: 256 })
      analyserData = new Uint8Array(analyser.fftSize)
      // the native connect: the mixer doesn't need to know about this tap
      analyserSource = mixer.mainTrack
      AudioNode.prototype.connect.call(analyserSource, analyser)
    }
    // a few looks over a second, so a rest between two notes isn't "silence"
    for (let i = 0; i < 8; i++) {
      await new Promise((resolve) => setTimeout(resolve, 150))
      if (!isCurrent()) return false
      analyser.getByteTimeDomainData(analyserData)
      if (analyserData.some((v) => Math.abs(v - 128) > 1)) return true
    }
  } catch {}
  return false
}

function schedule() {
  clearTimeout(idleTimer)
  idleTimer = undefined
  if (overlay || !settings.minutes || document.hidden) return
  const timer = setTimeout(async () => {
    if (document.hidden || idleTimer !== timer) return
    if (document.fullscreenElement) return schedule()
    if (settings.skipMedia && (mediaPlaying() || (await mixerPlaying(() => idleTimer === timer && !document.hidden)))) {
      // someone may have moved while we were listening: they re-armed it
      if (idleTimer === timer) schedule()
      return
    }
    if (idleTimer !== timer || overlay || document.hidden) return
    start()
  }, settings.minutes * 60_000)
  idleTimer = timer
}

function activity(e) {
  if (overlay) return
  if (e?.type === "pointermove") {
    // ignore the sub-pixel jitter some mice send
    const p = [e.screenX, e.screenY]
    if (lastPointer && Math.hypot(p[0] - lastPointer[0], p[1] - lastPointer[1]) < 3) return
    lastPointer = p
  }
  schedule()
}

const ACTIVITY = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"]
// Called again each time a frame gets a new document (it navigated or
// reloaded, and the old listeners went with it). Adding the same listener
// twice to a window is a no-op, so this is safe to repeat.
function watch(win) {
  try {
    if (!win) return
    for (const type of ACTIVITY) win.addEventListener(type, activity, { capture: true, passive: true })
  } catch {} // another origin: can't watch it, it'll count as idle
}

/* ---------------- showing one ---------------- */

export function start(id = settings.id, { test = false, text = settings.text, password = settings.password } = {}) {
  if (overlay) return
  clearTimeout(idleTimer)
  idleTimer = undefined
  const saverId = id === "random" || !SAVERS[id] ? pickRandom() : id
  overlay = document.createElement("div")
  overlay.className = "ui-screensaver"
  overlay.setAttribute("aria-label", `Screen saver: ${SAVERS[saverId].label}. Move the mouse or press a key to return.`)
  overlay.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:#000;cursor:none;overflow:hidden;contain:strict"
  const owner = overlay
  const controller = new AbortController()
  const state = session = { owner, controller, password, previousFocus: document.activeElement, inert: new Map() }
  owner.tabIndex = -1
  owner.setAttribute("role", "dialog")
  owner.setAttribute("aria-modal", "true")
  document.body.append(owner)
  // Prevent focused desktop windows (including iframes) from receiving input.
  const isolate = () => {
    const siblings = [...document.body.children, ...document.documentElement.children]
    for (const [el, inert] of state.inert) {
      if (!siblings.includes(el)) { el.inert = inert; state.inert.delete(el) }
    }
    for (const el of siblings) {
      if (el === owner || el === document.body || el === document.head || state.inert.has(el)) continue
      state.inert.set(el, el.inert)
      el.inert = true
    }
  }
  isolate()
  state.observer = new MutationObserver(isolate)
  state.observer.observe(document.body, { childList: true })
  state.observer.observe(document.documentElement, { childList: true })
  owner.focus({ preventScroll: true })
  window.dispatchEvent(new CustomEvent("ui:screensaver.start", { detail: { id: saverId, test } }))
  if (session !== state) return
  try {
    stopSaver = SAVERS[saverId].start(owner, { preview: false, text })
  } catch (err) {
    console.warn("Screen saver failed:", err)
    stopSaver = undefined
    stop()
    return
  }
  window.dispatchEvent(new CustomEvent("ui:screensaver.started", { detail: { id: saverId, test } }))
  if (session !== state) return
  waking = false
  const armAt = Date.now() + (test ? 800 : 400) // the click/keypress that started it doesn't count
  let origin
  const wake = (e) => {
    // the password box is up: its keys and clicks are its own
    if (session !== state) return
    if (waking) {
      if ((e.type === "keydown" || e.type === "pointerdown") && !(e.target?.nodeType && state.prompt?.contains(e.target))) {
        e.preventDefault()
        e.stopImmediatePropagation()
        state.prompt?.querySelector("input")?.focus()
      }
      return
    }
    if (Date.now() < armAt) {
      if (e.type === "keydown" || e.type === "pointerdown") {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
      return
    }
    if (e.type === "pointermove") {
      origin ??= [e.screenX, e.screenY]
      if (Math.hypot(e.screenX - origin[0], e.screenY - origin[1]) < 12) return
    }
    if (e.type === "keydown" || e.type === "pointerdown") {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    wakeUp(state)
  }
  const options = { capture: true, signal: controller.signal }
  for (const type of ACTIVITY) window.addEventListener(type, wake, options)
  // Also cover same-origin frame-based savers and subsequent navigations.
  for (const f of owner.querySelectorAll("iframe")) {
    const watch = () => {
      try {
        for (const type of ACTIVITY) f.contentWindow.addEventListener(type, wake, options)
      } catch {}
    }
    f.addEventListener("load", watch, { signal: controller.signal })
    watch()
  }
}

async function wakeUp(state) {
  if (session !== state || waking) return
  if (state.password) {
    waking = true
    state.owner.style.cursor = "default"
    const ok = await askPassword(state)
    if (session !== state) return
    waking = false
    if (!ok) {
      state.owner.style.cursor = "none"
      state.owner.focus({ preventScroll: true })
      return
    }
  }
  stop()
}

export function stop() {
  if (!session) return
  const state = session
  session = undefined
  overlay = undefined
  waking = false
  state.controller.abort()
  state.observer.disconnect()
  try { stopSaver?.() } catch {}
  stopSaver = undefined
  state.owner.remove()
  for (const [el, inert] of state.inert) el.inert = inert
  state.inert.clear()
  if (state.previousFocus?.isConnected) state.previousFocus.focus?.({ preventScroll: true })
  lastPointer = undefined
  schedule()
  window.dispatchEvent(new CustomEvent("ui:screensaver.stop"))
}

// "Password protected": any password works. Security through confidence.
function askPassword(state) {
  return new Promise((resolve) => {
    const box = document.createElement("form")
    box.style.cssText = "position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;background:#c0c0c0;color:#000;border:2px outset #fff;padding:12px 14px;font:12px Tahoma,Arial,sans-serif;width:300px;box-shadow:4px 4px 0 rgb(0 0 0/.5);cursor:default"
    box.innerHTML = `
      <div style="background:#000080;color:#fff;font-weight:bold;margin:-12px -14px 10px;padding:3px 6px">Windows Screen Saver</div>
      <p style="margin:0 0 8px">The screen saver is password protected. You must type in the screen saver password to turn off the screen saver.</p>
      <label style="display:flex;gap:6px;align-items:center">Password: <input type="password" style="flex:1" autocomplete="off"></label>
      <p class="hint" style="margin:6px 0 0;min-height:1.3em;color:#600"></p>
      <div style="display:flex;gap:6px;justify-content:flex-end;margin-top:8px"><button type="submit">OK</button><button type="button" class="cancel">Cancel</button></div>`
    state.prompt = box
    const input = box.querySelector("input")
    const hint = box.querySelector(".hint")
    let settled = false
    let acceptTimer, focusTimer
    const signal = state.controller.signal
    const abort = () => done(false)
    const done = (ok) => {
      if (settled) return
      settled = true
      clearTimeout(acceptTimer)
      clearTimeout(focusTimer)
      signal.removeEventListener("abort", abort)
      box.remove()
      state.prompt = undefined
      resolve(ok)
    }
    if (signal.aborted) return done(false)
    signal.addEventListener("abort", abort, { once: true })
    box.addEventListener("submit", (e) => {
      e.preventDefault()
      if (settled || acceptTimer !== undefined) return
      if (!input.value) {
        hint.textContent = "Hint: it's not blank. Try literally anything."
        return
      }
      hint.textContent = pick(["Password accepted. (We never checked.)", "Correct! It was that all along.", `"${"*".repeat(input.value.length)}"? Bold choice. Welcome back.`])
      acceptTimer = setTimeout(() => done(true), 900)
    })
    box.querySelector(".cancel").addEventListener("click", () => done(false))
    // keys typed here are for the password, not for waking up
    box.addEventListener("keydown", (e) => {
      e.stopPropagation()
      if (e.key === "Escape") { e.preventDefault(); done(false) }
    })
    box.addEventListener("pointerdown", (e) => e.stopPropagation())
    box.addEventListener("pointermove", (e) => e.stopPropagation())
    state.owner.append(box)
    focusTimer = setTimeout(() => input.focus(), 30)
  })
}

const pick = (list) => list[Math.floor(Math.random() * list.length)]

/* ---------------- settings ---------------- */

let settingsDialog

let pendingSettings
export function showSettings() {
  return pendingSettings ??= openSettings().finally(() => { pendingSettings = undefined })
}

async function openSettings() {
  if (settingsDialog?.isConnected) {
    settingsDialog.activate?.()
    return
  }
  await getOs()
  const draft = { ...settings }
  let stopPreview
  let monitorScreen
  let previewFrame
  let disposed = false

  const preview = () => {
    stopPreview?.()
    stopPreview = undefined
    if (disposed || !monitorScreen?.isConnected || document.hidden || overlay || settingsDialog?.minimized) return
    monitorScreen.replaceChildren()
    const id = draft.id === "random" ? pickRandom() : draft.id
    if (!SAVERS[id]) return
    try {
      stopPreview = SAVERS[id].start(monitorScreen, { preview: true, text: draft.text })
    } catch {}
  }

  const build = (el) => {
    el.innerHTML = `
      <div style="display:grid;place-items:center;padding:6px 0 10px">
        <div style="width:204px;padding:10px 10px 18px;background:#c0c0c0;border:2px outset #fff;border-radius:6px 6px 2px 2px;position:relative">
          <div class="ss-screen" style="position:relative;width:180px;height:130px;background:#000;border:2px inset #fff;overflow:hidden"></div>
          <div style="position:absolute;bottom:5px;right:12px;width:6px;height:6px;border-radius:50%;background:#3c3"></div>
        </div>
        <div style="width:90px;height:8px;background:#a0a0a0;border:1px solid #666;border-top:0"></div>
      </div>
      <fieldset style="margin:0 0 8px">
        <legend>Screen Saver</legend>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <select class="ss-id" style="flex:1;min-width:180px"></select>
          <button type="button" class="ss-preview">Preview</button>
        </div>
        <label class="ss-text-row" style="display:flex;gap:6px;align-items:center;margin-top:6px">Text: <input class="ss-text" style="flex:1" maxlength="60"></label>
        <div style="display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap">
          <label>Wait: <select class="ss-wait"></select></label>
          <label style="display:flex;gap:4px;align-items:center"><input type="checkbox" class="ss-pass"> Password protected</label>
        </div>
        <label style="display:flex;gap:4px;align-items:center;margin-top:6px"><input type="checkbox" class="ss-media"> Not while music or video is playing</label>
      </fieldset>
      <div style="display:flex;gap:6px;justify-content:flex-end">
        <button type="button" class="ss-ok">OK</button><button type="button" class="ss-cancel">Cancel</button><button type="button" class="ss-apply">Apply</button>
      </div>`
    monitorScreen = el.querySelector(".ss-screen")
    const idSel = el.querySelector(".ss-id")
    const random = new Option("(Random, a different one each time)", "random")
    idSel.append(random)
    for (const group of ["Classic", "Parody"]) {
      const og = document.createElement("optgroup")
      og.label = group === "Classic" ? "Classic" : "Parody"
      for (const [id, s] of available()) if (s.group === group) og.append(new Option(s.label, id))
      idSel.append(og)
    }
    idSel.value = draft.id
    if (idSel.value !== draft.id) idSel.value = "random"
    const waitSel = el.querySelector(".ss-wait")
    for (const m of WAITS) waitSel.append(new Option(m ? `${m} minute${m === 1 ? "" : "s"}` : "Never", String(m)))
    waitSel.value = String(draft.minutes)
    const textIn = el.querySelector(".ss-text")
    textIn.value = draft.text
    const textRow = el.querySelector(".ss-text-row")
    const syncText = () => (textRow.style.display = SAVERS[draft.id]?.usesText || draft.id === "random" ? "flex" : "none")
    syncText()
    el.querySelector(".ss-pass").checked = draft.password
    el.querySelector(".ss-media").checked = draft.skipMedia

    idSel.addEventListener("change", () => {
      draft.id = idSel.value
      syncText()
      preview()
    })
    waitSel.addEventListener("change", () => (draft.minutes = Number(waitSel.value)))
    textIn.addEventListener("change", () => {
      draft.text = textIn.value.trim() || "Windows 93.11"
      preview()
    })
    el.querySelector(".ss-pass").addEventListener("change", (e) => (draft.password = e.target.checked))
    el.querySelector(".ss-media").addEventListener("change", (e) => (draft.skipMedia = e.target.checked))
    const apply = () => {
      Object.assign(settings, draft)
      writeSettings()
      schedule()
      window.dispatchEvent(new CustomEvent("ui:screensaver.change", { detail: { ...settings } }))
    }
    el.querySelector(".ss-preview").addEventListener("click", () => {
      start(draft.id, { test: true, text: draft.text, password: draft.password })
    })
    el.querySelector(".ss-apply").addEventListener("click", apply)
    el.querySelector(".ss-ok").addEventListener("click", () => {
      apply()
      settingsDialog?.close()
    })
    el.querySelector(".ss-cancel").addEventListener("click", () => settingsDialog?.close())
    previewFrame = requestAnimationFrame(preview)
  }

  settingsDialog = await dialog({
    label: "Screen Saver",
    picto: "monitor",
    width: 360,
    maximizable: false,
    minimizable: false,
    resizable: false,
    content: {
      tag: "div.pa",
      created: build,
    },
  })
  const owner = settingsDialog
  const stopPreviewNow = () => { stopPreview?.(); stopPreview = undefined }
  const syncPreview = () => { if (!disposed) preview() }
  let unwatch = () => {}
  unwatch = watchDisconnect(owner, () => {
    disposed = true
    cancelAnimationFrame(previewFrame)
    stopPreviewNow()
    unwatch()
    document.removeEventListener("visibilitychange", syncPreview)
    window.removeEventListener("ui:screensaver.start", syncPreview)
    window.removeEventListener("ui:screensaver.stop", syncPreview)
    owner.removeEventListener("ui:dialog.minimize", syncPreview)
    owner.removeEventListener("ui:dialog.unminimize", syncPreview)
    if (settingsDialog === owner) settingsDialog = undefined
  })
  if (disposed) return
  document.addEventListener("visibilitychange", syncPreview)
  window.addEventListener("ui:screensaver.start", syncPreview)
  window.addEventListener("ui:screensaver.stop", syncPreview)
  owner.addEventListener("ui:dialog.minimize", syncPreview)
  owner.addEventListener("ui:dialog.unminimize", syncPreview)
  cancelAnimationFrame(previewFrame)
  syncPreview()
}

/* ---------------- start ---------------- */

let started = false
export function initScreensaver() {
  if (started) return
  started = true
  settings = readSettings()
  getOs().catch(() => {})
  watch(window)
  // app windows are iframes: their events don't reach us, so listen in them too
  watchFrameDocuments(watch)
  document.addEventListener("visibilitychange", schedule)
  schedule()
}

export const screensaver = {
  start: (id) => start(id, { test: true }),
  stop: () => stop(),
  settings: () => showSettings(),
  get list() {
    return Object.fromEntries(available().map(([id, s]) => [id, s.label]))
  },
  get active() {
    return Boolean(overlay)
  },
}
