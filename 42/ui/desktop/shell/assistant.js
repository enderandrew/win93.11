// Desktop assistant. Each session picks one at random (Clippy, Projecta,
// Tacky, Stapleton, Sprig, Floppy, Sudo, C.A.R.O.L., DOS Ghost or Synergy) to hand out tips about Windows 93.11's
// less obvious features, plus sarcasm and remarks about the apps you open.
//
// - click: a new tip
// - right-click: change assistant, how chatty they are, or send them away
// - drag: move them
// - Start > Settings > Desktop Assistant brings them back
//
// Settings live in localStorage ("w93.assistant"), the session's pick in
// sessionStorage. Themes can restyle .ui-assistant(__figure|__bubble|__text|__buttons).

import { notifications } from "../../../api/os/notifications.js"
import { recordNotification } from "../../../api/os/diagnostics.js"
import { menu } from "../../layout/menu.js"
import { CHARACTERS, TIPS, QUIPS, REACTIONS, APP_LINES, RIVAL_APPS, copilotLine } from "./assistantLines.js"
import { activeEdition, editionReaction } from "./editions.js"
import { visibleInterval } from "./visibleInterval.js"
import { popIn, popOut, swoosh, burst } from "./juice.js"

const STORE = "w93.assistant"
const SESSION = "w93.assistant.who"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"
const LINUX_URL = "https://enderandrew.com/linux/"

// minutes between unprompted tips, and the share of window events they react to
const CHATTINESS = {
  quiet: { label: "Quiet (only when clicked)", every: 0, react: 0 },
  normal: { label: "Normal", every: 4, react: 0.35 },
  chatty: { label: "Chatty (it never stops)", every: 1.5, react: 0.8 },
}

const CSS = /* css */ `
.ui-assistant {
  position: fixed;
  right: 16px;
  bottom: 52px;
  z-index: 90000; /* above windows (10000+), below menus and toasts */
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  max-width: min(300px, 70vw);
  pointer-events: none;
  font: 12px/1.35 Tahoma, Arial, sans-serif;
  color: #000;
}
.ui-assistant[hidden] { display: none; }
.ui-assistant > * { pointer-events: auto; }
.ui-assistant__bubble {
  position: relative;
  padding: 8px 10px;
  background: #ffffe1;
  border: 1px solid #000;
  border-radius: 8px;
  box-shadow: 2px 2px 0 rgb(0 0 0 / 0.35);
  animation: ui-assistant-pop 0.2s ease-out;
}
.ui-assistant__bubble[hidden] { display: none; }
.ui-assistant__bubble::after {
  content: "";
  position: absolute;
  right: 28px;
  bottom: -9px;
  border: 8px solid transparent;
  border-bottom: 0;
  border-top-color: #000;
}
.ui-assistant__bubble::before {
  content: "";
  position: absolute;
  right: 29px;
  bottom: -7px;
  z-index: 1;
  border: 7px solid transparent;
  border-bottom: 0;
  border-top-color: #ffffe1;
}
.ui-assistant__name { font-weight: bold; margin-bottom: 2px; }
.ui-assistant__buttons { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; margin-top: 6px; }
.ui-assistant__buttons button { font: inherit; padding: 1px 8px; }
.ui-assistant__figure {
  width: 72px;
  height: 72px;
  display: grid;
  place-items: center;
  cursor: grab;
  user-select: none;
  touch-action: none;
  filter: drop-shadow(2px 3px 0 rgb(0 0 0 / 0.35));
  animation: ui-assistant-bob 2.4s ease-in-out infinite;
}
.ui-assistant__figure:active { cursor: grabbing; }
.ui-assistant__figure svg { width: 100%; height: 100%; overflow: visible; }
.ui-assistant__figure .pupil { transition: transform 0.08s linear; }
.ui-assistant__figure .ua-emoji { font-size: 54px; line-height: 1; display: block; transform: rotate(-12deg); }
.ui-assistant--talk .ua-part { animation: ui-assistant-talk 0.35s ease-in-out 3; transform-box: fill-box; transform-origin: 50% 100%; }
.ui-assistant--talk .ua-emoji { animation: ui-assistant-wiggle 0.35s ease-in-out 3; }
.ui-assistant--party .ui-assistant__figure { animation: ui-assistant-party 0.6s ease-in-out 4; }
@keyframes ui-assistant-pop { from { transform: translateY(8px); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes ui-assistant-bob { 50% { transform: translateY(-3px) } }
@keyframes ui-assistant-talk { 50% { transform: rotate(-8deg) translateY(-2px) } }
@keyframes ui-assistant-wiggle { 50% { transform: rotate(8deg) } }
@keyframes ui-assistant-party { 25% { transform: rotate(-20deg) scale(1.15) } 75% { transform: rotate(20deg) scale(1.15) } }
@media (prefers-reduced-motion: reduce) {
  .ui-assistant__figure, .ui-assistant--talk .ua-part, .ui-assistant--talk .ua-emoji, .ui-assistant--party .ui-assistant__figure, .ui-assistant__bubble { animation: none; }
}
`

const pick = (list) => list[Math.floor(Math.random() * list.length)]
// names can end in a period (C.A.R.O.L.), so "I'm {name}." mustn't end in ".."
const fill = (text, vars) =>
  String(text)
    .replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
    .replace(/(?<!\.)\.\.(?!\.)/g, ".")

function readSettings() {
  try {
    return { chattiness: "normal", off: false, ...JSON.parse(localStorage.getItem(STORE)) }
  } catch {
    return { chattiness: "normal", off: false }
  }
}
function writeSettings(settings) {
  try {
    localStorage.setItem(STORE, JSON.stringify(settings))
  } catch {}
}
function sessionGet(key) {
  try {
    return sessionStorage.getItem(key)
  } catch {}
}
function sessionSet(key, value) {
  try {
    if (value === undefined) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, value)
  } catch {}
}

let os
const getOs = async () => (os ??= (await import("../../../api/os.js")).os)

function extra(fn, ...args) {
  if (typeof fn === "function") return fn(...args)
  say("That feature isn't installed on this desktop. I'm as surprised as you are.")
}

// What a tip's button does
const ACTIONS = {
  ...Object.fromEntries(['gadgets','accessibility','startup','session','layouts','desktops','wallpaper','themes','display','taskbar','windows'].map(key=>['settings-'+key,async()=>{try{const os=await getOs();await (await import('./featureLinks.js')).openSettings(os,key)}catch(error){console.warn(error);say('That settings page could not be opened.')}}])),
  taskview:async()=> (await import('./windowTools.js')).showTaskView(),
  ...Object.fromEntries(["eventvwr", "devmangler", "perfmon", "winsat", "storageinspect", "actioncenter", "wifi93", "winupdate93", "achievements", "controlpanel93", "restore93", "regedit93", "taskschd93", "useraccounts93", "crashreport93", "psr93", "fx", "editions93", "help93", "welcome93", "clipboard93", "snapshot93"].map(command => [command, async () => {
    try {
      const os = await getOs()
      await os.apps?.ready
      if (os.apps?.getManifest?.(command)) return await os.exec(command)
      say("That utility has not been registered yet. Ask your system administrator. Or yourself.")
    } catch (error) {
      console.warn("Assistant utility launch failed", error)
      say("I attempted to open the utility. The utility had other plans.")
    }
  }])),
  run: async () => (await getOs()).shell?.showRunDialog?.(),
  find: async () => (await getOs()).showCommandPalette?.(),
  appearance: async () => (await getOs()).exec("appearance"),
  terminal: async () => (await getOs()).exec("terminal"),
  screensaver: async () => (await getOs()).shell?.screensaver?.settings(),
  // Sudo's favourite subject, in Cat Explorer
  linux: async () => (await import("../../../api/os/exec.js")).openURL(LINUX_URL),
  favorites: async () => {
    const os = await getOs()
    const dir = `${os.env.HOME}/bookmarks/`
    if (!os.fileIndex.isDir(dir)) await os.fs.writeDir(dir)
    os.explorer(dir)
  },
  // the shell extras (they may be missing: then the button says so)
  showdesktop: async () => extra((await getOs()).shell?.showDesktop),
  taskmanager: async () => extra((await getOs()).shell?.showTaskManager),
  activate: async () => extra((await getOs()).shell?.showActivationDialog),
  shutdown: async () => extra((await getOs()).shell?.showShutDownDialog),
  cleanup: async () => extra((await getOs()).shell?.showCleanupWizard),
  desktop2: async () => extra((await getOs()).shell?.desktops?.switchTo, 2),
  desktop4: async () => extra((await getOs()).shell?.desktops?.switchTo, 4),
  quicklaunch: async () => {
    const os = await getOs()
    os.explorer(`${os.env.HOME}/quicklaunch/`)
  },
  start: () => document.querySelector("#start")?.click(),
  // snap the frontmost window to the left half, as a demonstration
  "snap-left": async () => {
    const os = await getOs()
    const dialogs = [...document.querySelectorAll("ui-dialog")].filter((d) => !d.minimized && d.isConnected)
    const top = dialogs.sort((a, b) => (Number(b.style.zIndex) || 0) - (Number(a.style.zIndex) || 0))[0]
    if (top && os.shell?.snap) return os.shell.snap(top, "left")
    say("Open a window first, then I'll snap it. I can't snap thin air. Believe me, I've tried.")
  },
}

let rootEl, figureEl, bubbleEl, textEl, nameEl, buttonsEl
let who // current character id
let settings
let hideTimer, stopTips, idleTimer, partyTimer
let saverActive = false
const canReact = () => rootEl && !rootEl.hidden && !document.hidden && !saverActive && !settings.off && sessionGet("w93.assistant.hidden") !== "1"
let lastSpoke = 0
let tipBag = []
let started = false
let hideToken = 0

const character = () => CHARACTERS[who] ?? CHARACTERS.clippy
const vars = (extra) => ({ name: character().name, ...extra })

/* ---------------- speaking ---------------- */

function say(text, { buttons = [], timeout = 14_000, force = true, action } = {}) {
  if (!rootEl || rootEl.hidden) return false
  if (!force && (!canReact() || Date.now() - lastSpoke < 25_000)) return false
  lastSpoke = Date.now()
  const message = fill(text, vars())
  recordNotification("Assistant", character().name, message, { simulated: true, action })
  if (!force && !notifications.shouldPresent("Assistant", "info")) return false
  nameEl.textContent = character().name
  textEl.textContent = message
  buttonsEl.replaceChildren(
    ...buttons.map(([label, fn]) => {
      const b = document.createElement("button")
      b.textContent = label
      b.addEventListener("click", () => {
        hideBubble()
        fn?.()
      })
      return b
    }),
  )
  bubbleEl.hidden = false
  rootEl.classList.remove("ui-assistant--talk")
  void rootEl.offsetWidth
  rootEl.classList.add("ui-assistant--talk")
  clearTimeout(hideTimer)
  if (timeout) hideTimer = setTimeout(hideBubble, timeout)
  return true
}

function hideBubble() {
  if (bubbleEl) bubbleEl.hidden = true
  clearTimeout(hideTimer)
}

// tips come out of a shuffled bag, so you see them all before repeats;
// the character's own lines and the quips are mixed in
const isCopilotTheme = () => document.documentElement.classList.contains("theme--windows12")
function nextTip() {
  if (isCopilotTheme() && Math.random() < 0.65) return { text: copilotLine(who) }
  if (tipBag.length === 0) {
    tipBag = [
      ...TIPS.map(line => Array.isArray(line) ? {text:line[0],button:line[1]} : {text:line}),
      // a line can be plain text, or [text, [label, action]] for a button
      ...character().lines.map((line) => (Array.isArray(line) ? { text: line[0], button: line[1] } : { text: line })),
      ...QUIPS.slice()
        .sort(() => Math.random() - 0.5)
        .slice(0, 6)
        .map((text) => ({ text })),
    ].sort(() => Math.random() - 0.5)
  }
  return tipBag.pop()
}

function tellTip({ force = true } = {}) {
  const tip = nextTip()
  const buttons = []
  if (tip.button) buttons.push([tip.button[0], ACTIONS[tip.button[1]]])
  buttons.push(["Another one", () => tellTip()], ["OK", null])
  return say(tip.text, { buttons, force, action: tip.button?.[1] })
}

/* ---------------- choosing and dismissing ---------------- */

function setCharacter(id, { announce = true } = {}) {
  const old = who && who !== id ? character().name : undefined
  who = CHARACTERS[id] ? id : "clippy"
  sessionSet(SESSION, who)
  tipBag = []
  figureEl.innerHTML = character().art
  figureEl.title = character().title
  figureEl.setAttribute("aria-label", `${character().title}, your desktop assistant. Click for a tip, right-click for options.`)
  if (announce && old && !rootEl.hidden) {
    swoosh({ x: figureEl.getBoundingClientRect().left, rate: 1.3, volume: 0.35 })
    burst(figureEl, "confetti", 24)
  }
  if (announce) {
    const greet = isCopilotTheme() ? copilotLine(who) : old ? fill(pick(REACTIONS.meet), { old, name: character().name }) : pick(character().greet)
    say(greet, { buttons: [["Show me a tip", () => tellTip()], ["Go away", () => dismiss()]] })
  }
}

function show({ greet = true } = {}) {
  if (!rootEl || globalThis.sys42?.safeMode) return
  settings.off = false
  writeSettings(settings)
  sessionSet("w93.assistant.hidden")
  const wasHidden = rootEl.hidden || rootEl.style.visibility === "hidden"
  rootEl.style.removeProperty("visibility") // no longer waiting to arrive
  hideToken++
  for (const anim of rootEl.getAnimations()) anim.cancel()
  rootEl.hidden = false
  if (wasHidden) popIn(rootEl)
  if (greet) say(isCopilotTheme() ? copilotLine(who) : pick(character().greet), { buttons: [["Show me a tip", () => tellTip()], ["OK", null]] })
  schedule()
}

// for this session, or for good
function dismiss({ forever = false } = {}) {
  if (!rootEl) return
  hideBubble()
  stopTips?.()
  stopTips = undefined
  if (!rootEl.hidden) {
    const token = ++hideToken
    popOut(rootEl).finally(() => {
      if (token !== hideToken) return // brought back meanwhile
      rootEl.hidden = true
      for (const anim of rootEl.getAnimations()) anim.cancel()
    })
  }
  if (forever) {
    settings.off = true
    writeSettings(settings)
  } else sessionSet("w93.assistant.hidden", "1")
  getOs().then((os) =>
    os.toast?.(
      `%md ${character().name} has left. Bring them back from **Start > Settings > Desktop Assistant**.`,
      { timeout: 6000 },
    ),
  ).catch(() => {})
}

function schedule() {
  stopTips?.()
  stopTips = undefined
  const { every } = CHATTINESS[settings.chattiness] ?? CHATTINESS.normal
  if (every > 0) {
    let next = Date.now() + every * 60_000
    stopTips = visibleInterval(() => {
      if (canReact() && Date.now() >= next) {
        next = Date.now() + every * 60_000
        tellTip({ force: false })
      }
    }, every * 60_000, { active: () => rootEl.isConnected })
  }
}

function contextMenu(e) {
  e.preventDefault()
  e.stopPropagation()
  menu(
    [
      { label: "Tell me something", picto: "help", action: () => tellTip() },
      { label: "Explore desktop features", content: async()=>{const os=await getOs();const {SETTINGS_LINKS,settingsItem}=await import('./featureLinks.js');return Object.keys(SETTINGS_LINKS).map(key=>settingsItem(os,key))} },
      { label: "Animate!", picto: "magic", action: () => party() },
      "---",
      {
        label: "Choose Assistant",
        picto: "smiley",
        content: Object.entries(CHARACTERS).map(([id, c]) => ({
          tag: "radio",
          name: "ui-assistant-who",
          label: c.title,
          checked: id === who,
          action: () => setCharacter(id),
        })),
      },
      { label: "Surprise Me", action: () => setCharacter(pick(Object.keys(CHARACTERS).filter((id) => id !== who))) },
      {
        label: "Chattiness",
        content: Object.entries(CHATTINESS).map(([id, c]) => ({
          tag: "radio",
          name: "ui-assistant-chat",
          label: c.label,
          checked: settings.chattiness === id,
          action: () => {
            settings.chattiness = id
            writeSettings(settings)
            schedule()
          },
        })),
      },
      "---",
      { label: `Hide ${character().name}`, picto: "minimize", action: () => dismiss() },
      { label: "Don't Show Assistants Again", picto: "close", action: () => dismiss({ forever: true }) },
    ],
    { opener: figureEl, of: e },
  )
}

function party() {
  rootEl.classList.remove("ui-assistant--party")
  void rootEl.offsetWidth
  rootEl.classList.add("ui-assistant--party")
  clearTimeout(partyTimer)
  partyTimer = setTimeout(() => rootEl.classList.remove("ui-assistant--party"), 2600)
}

/* ---------------- dragging and eyes ---------------- */

function initDrag() {
  let start
  let moved = false
  figureEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return
    const r = rootEl.getBoundingClientRect()
    start = { x: e.clientX, y: e.clientY, right: innerWidth - r.right, bottom: innerHeight - r.bottom }
    moved = false
    figureEl.setPointerCapture(e.pointerId)
  })
  figureEl.addEventListener("pointermove", (e) => {
    if (!start) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (!moved && Math.hypot(dx, dy) < 4) return
    moved = true
    const right = Math.min(Math.max(0, start.right - dx), innerWidth - 80)
    const bottom = Math.min(Math.max(0, start.bottom - dy), innerHeight - 80)
    rootEl.style.right = `${right}px`
    rootEl.style.bottom = `${bottom}px`
  })
  figureEl.addEventListener("pointerup", () => {
    if (!start) return
    start = undefined
    if (moved) {
      settings.position = { right: rootEl.style.right, bottom: rootEl.style.bottom }
      writeSettings(settings)
    } else if (!bubbleEl.hidden) hideBubble()
    else if (Math.random() < 0.15) say(pick(REACTIONS.poke), { buttons: [["Tip, please", () => tellTip()]] })
    else tellTip()
  })
}

// the pupils follow the pointer
function initEyes() {
  let raf
  window.addEventListener(
    "pointermove",
    (e) => {
      if (raf || !canReact()) return
      raf = requestAnimationFrame(() => {
        raf = undefined
        if (!canReact()) return
        const r = figureEl.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height / 2)
        const d = Math.hypot(dx, dy) || 1
        const k = Math.min(1.6, d / 60)
        const t = `translate(${((dx / d) * k).toFixed(2)}px, ${((dy / d) * k).toFixed(2)}px)`
        for (const p of figureEl.querySelectorAll(".pupil")) p.style.transform = t
      })
    },
    { passive: true },
  )
}

/* ---------------- reacting to the desktop ---------------- */

const react = (lines, extra) => {
  if (!canReact()) return
  const { react: chance } = CHATTINESS[settings.chattiness] ?? CHATTINESS.normal
  if (!chance || Math.random() > chance) return
  say(fill(isCopilotTheme() && Math.random() < 0.5 ? copilotLine(who) : pick(lines), extra), { force: false, buttons: [["Ha", null], ["Another tip", () => tellTip()]] })
}

function initReactions() {
  let lastCount = 0
  window.addEventListener("ui:dialog.open", ({ target }) => {
    const command = target?.app?.manifest?.command ?? target?.app?.command
    if (!canReact()) return
    // let the window finish opening before talking over it
    setTimeout(() => {
      if (command && RIVAL_APPS.has(command) && Math.random() < 0.5) react(REACTIONS.rival)
      else if (command && APP_LINES[command]) {
        const themed = editionReaction(activeEdition().key, command)
        react(themed ? [...APP_LINES[command], themed] : APP_LINES[command])
      }
      const count = document.querySelectorAll("ui-dialog").length
      if (count >= 8 && lastCount < 8) react(REACTIONS.manyWindows, { count })
      lastCount = count
    }, 900)
  })
  window.addEventListener("ui:dialog.close", () => {
    if (!canReact()) return
    setTimeout(() => (lastCount = document.querySelectorAll("ui-dialog").length), 500)
  })
  window.addEventListener("ui:dialog.snap", () => react(REACTIONS.snap))
  window.addEventListener("ui:desktop.switch", (e) => {
    if (REACTIONS.desktopSwitch && Math.random() < 0.4) react(REACTIONS.desktopSwitch, { desktop: e.detail?.desktop ?? "?" })
  })
  window.addEventListener("ui:dialog.maximize", () => Math.random() < 0.3 && react(REACTIONS.maximize))

  // idle: one remark after five quiet minutes
  const poke = () => {
    clearTimeout(idleTimer)
    if (canReact()) idleTimer = setTimeout(() => react(REACTIONS.idle), 5 * 60_000)
  }
  for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, poke, { passive: true })
  document.addEventListener("visibilitychange", poke)
  window.addEventListener("ui:screensaver.start", () => clearTimeout(idleTimer))
  window.addEventListener("ui:screensaver.stop", () => { saverActive = false; poke() })
  poke()

  // the Konami code typed on the desktop itself
  let seq = 0
  window.addEventListener("keydown", (e) => {
    const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
    seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
    if (seq < KONAMI.length) return
    seq = 0
    if (rootEl.hidden) return
    try {
      new Audio(KONAMI_SOUND).play().catch(() => {})
    } catch {}
    party()
    say(pick(REACTIONS.konami), { buttons: [["Nice", null]] })
  })
}

function greeting() {
  if(globalThis.sys42?.protocol42?.snapshot().completedAt) {
    if(who==='floppy')return 'I survived another operating system procedure! WOOF!'
    if(who==='carol')return 'Orientation complete. Host maintenance successful. Keyboard replacement pending.'
    return 'Welcome back, operator. The correct machine has finally restarted. Windows Update remains unimpressed.'
  }
  // Incident 0042: nudges while the case is open. Not every greeting.
  const story = globalThis.sys42?.protocol42?.snapshot()
  if (story?.revealed && Math.random() < 0.5) {
    if (who === 'floppy') return 'WOOF! Holmes says to restart the BIG computer! The one under this one! Save your bones first!'
    if (who === 'carol') return 'Final orientation step pending: Terminal, the exact command Holmes gave you, and saved work. In that order.'
    return "It looks like you're trying to restart a hypervisor. Would you like help? Holmes already gave you the exact command. Type it in Terminal."
  }
  if (story?.started && Math.random() < 0.3) {
    const hints = [
      "It looks like you're investigating Incident 0042. Have you tried reading the documents in /c/users/? Everyone left notes.",
      "Tip: Outlook Excess keeps recovered mail. Some of it is in Junk. Junk is where the good stuff is.",
      "Tip: Event Viewer has a Historical log. It goes back further than you'd think.",
      "Tip: The Terminal knows how long the host has been up. Try uptime.",
      `Holmes has reconciled ${story.reviewed?.length ?? 0} of 6 leads. I've reconciled 0. I'm a ${who === 'floppy' ? 'dog' : 'desktop assistant'}.`,
    ]
    if (who === 'floppy' && story.reviewed?.includes('bob')) hints.push("WOOF! They cleared me in the Bob investigation! I am a GOOD BOY. It's official!")
    return pick(hints)
  }
  const h = new Date().getHours()
  if (h >= 0 && h < 5) return pick(REACTIONS.night)
  if (h >= 5 && h < 9 && Math.random() < 0.5) return pick(REACTIONS.morning)
  return pick(character().greet)
}

/* ---------------- start ---------------- */

export function initAssistant() {
  if (started) return
  started = true
  settings = readSettings()

  const style = document.createElement("style")
  style.id = "ui-assistant-style"
  style.textContent = CSS
  document.head.prepend(style)

  rootEl = document.createElement("div")
  rootEl.className = "ui-assistant"
  rootEl.setAttribute("role", "complementary")
  rootEl.setAttribute("aria-label", "Desktop assistant")
  rootEl.innerHTML = `
    <div class="ui-assistant__bubble" role="status" aria-live="polite" hidden>
      <div class="ui-assistant__name"></div>
      <div class="ui-assistant__text"></div>
      <div class="ui-assistant__buttons"></div>
    </div>
    <div class="ui-assistant__figure" role="button" tabindex="0"></div>`
  bubbleEl = rootEl.querySelector(".ui-assistant__bubble")
  nameEl = rootEl.querySelector(".ui-assistant__name")
  textEl = rootEl.querySelector(".ui-assistant__text")
  buttonsEl = rootEl.querySelector(".ui-assistant__buttons")
  figureEl = rootEl.querySelector(".ui-assistant__figure")
  if (settings.position) {
    rootEl.style.right = settings.position.right
    rootEl.style.bottom = settings.position.bottom
  }
  document.body.append(rootEl)

  // one assistant per session, picked at random
  const saved = sessionGet(SESSION)
  setCharacter(CHARACTERS[saved] ? saved : pick(Object.keys(CHARACTERS)), { announce: false })

  figureEl.addEventListener("contextmenu", contextMenu)
  figureEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      tellTip()
    } else if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) contextMenu(e)
  })
  initDrag()
  initEyes()
  initReactions()
  window.addEventListener("ui:screensaver.start", () => { saverActive = true; hideBubble() })
  window.addEventListener("ui:screensaver.stop", () => { saverActive = false })

  const hidden = settings.off || sessionGet("w93.assistant.hidden") === "1"
  rootEl.hidden = hidden
  if (!hidden) {
    // they arrive with the greeting, not before
    rootEl.style.visibility = "hidden"
    setTimeout(() => {
      // already shown (or sent away) in the meantime
      if (rootEl.hidden || rootEl.style.visibility !== "hidden") return
      rootEl.style.removeProperty("visibility")
      popIn(rootEl)
      say(greeting(), { force: false, buttons: [["Show me a tip", () => tellTip()], ["Not now", null]] })
    }, 3500)
    schedule()
  }
}

export const assistant = {
  show: () => show(),
  hide: () => dismiss(),
  toggle: () => (rootEl?.hidden ? show() : dismiss()),
  say: (text, options) => say(text, options),
  tip: () => tellTip(),
  choose: (id) => setCharacter(id),
  get current() {
    return who
  },
  get visible() {
    return Boolean(rootEl && !rootEl.hidden)
  },
  characters: Object.keys(CHARACTERS),
}
