// Achievements for Windows 93.11.
//
// Any app, in any window, can do:
//
//   import { achievements } from "/42/api/os/achievements.js"
//   achievements.unlock("minesweeper.win")
//   achievements.increment("minesweeper.chords")        // goal-based ones
//   achievements.collect("minesweeper.shapes", "hexagons") // "one of each"
//
// or, from a plain script in an app's iframe, the same calls on
// top.sys42.achievements. Ids are "<app>.<name>"; the list of known ones is
// in ./achievements/catalog.js, and apps can add their own with define().
//
// The desktop keeps the score (in ~/config/achievements.json5) and announces
// each new one with a toast. Calls made in an app's window are passed on to
// the desktop, so there's only ever one copy of the score.
//
// Every unlock also fires "ui:achievement.unlock" on the desktop window, with
// the achievement as event.detail.

import { getDesktopRealm } from "../env/realm/getDesktopRealm.js"

const STORE = "~/config/achievements.json5"
const TROPHY = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M8 4h16v3h5v4c0 4-3 7-7 7h-.5A8 8 0 0 1 18 21v3h3v2h2v3H9v-3h2v-2h3v-3a8 8 0 0 1-3.5-3H10c-4 0-7-3-7-7V7h5zm-2 6v1c0 2 1.5 4 4 4h.2A11 11 0 0 1 8 10zm20 0h-2c0 2-.6 3.7-2.2 5h.2c2.5 0 4-2 4-4z" fill="#000"/><path d="M9 5h14v5c0 5-3 9-7 9s-7-4-7-9zM4 8h4v2c0 1.8.5 3.6 1.4 4.8C6.5 14.5 4 13 4 11zm20 0h4v3c0 2-2.5 3.5-5.4 3.8.9-1.2 1.4-3 1.4-4.8zM15 20h2v5h-2zm-3 5h8v1h2v2H10v-2h2z" fill="#f8c81c"/><path d="M11 6h3v8c-1.5-1-3-3-3-6z" fill="#fff6b0"/><path d="M21 6h2v4c0 4-2 7.5-5 8.6 2-2 3-5 3-8.6z" fill="#c88a00"/></svg>`,
)}`

const isDesktop = () => {
  try {
    return getDesktopRealm() === globalThis.window || globalThis.window === undefined
  } catch {
    return true
  }
}

/* ---------------- in an app's window: pass calls on to the desktop ---------------- */

async function desktopAchievements() {
  // the desktop may still be starting: give it a few seconds
  for (let i = 0; i < 40; i++) {
    try {
      const found = getDesktopRealm().sys42?.achievements
      if (found) return found
    } catch {
      return null // a page that isn't Windows 93.11
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  return null
}

const forward =
  (name, fallback) =>
  async (...args) => {
    const desktop = await desktopAchievements()
    return desktop ? desktop[name](...args) : fallback
  }

/* ---------------- on the desktop: the real thing ---------------- */

let state // { unlocked: { id: time }, progress: { track: number | string[] } }
let statePromise
const catalog = new Map() // id → entry
const groups = {} // app → { label, icon }
let catalogLoaded

async function loadCatalog() {
  catalogLoaded ??= import("./achievements/catalog.js").then(({ CATALOG, GROUPS }) => {
    Object.assign(groups, GROUPS, groups)
    for (const entry of CATALOG) if (!catalog.has(entry.id)) catalog.set(entry.id, entry)
  })
  return catalogLoaded
}

async function ready() {
  statePromise ??= (async () => {
    await loadCatalog()
    const empty = { unlocked: {}, progress: {} }
    try {
      const { keep } = await import("../keep.js")
      state = await keep(STORE, empty)
    } catch {
      state = empty // no storage: achievements last the session
    }
    state.unlocked ??= {}
    state.progress ??= {}
    return state
  })()
  return statePromise
}

const groupOf = (id) => String(id).split(".")[0]
const trackOf = (entry) => entry.track ?? entry.id
const countOf = (value) => (Array.isArray(value) ? value.length : Number(value) || 0)

function describe(id) {
  const entry = catalog.get(id) ?? { id, title: id.split(".").slice(1).join(".") || id, description: "" }
  const unlocked = state?.unlocked[id] ?? null
  const value = countOf(state?.progress[trackOf(entry)])
  return {
    id,
    group: groupOf(id),
    title: entry.title,
    description: entry.description ?? "",
    points: entry.points ?? 0,
    secret: Boolean(entry.secret),
    icon: entry.icon,
    goal: entry.goal ?? null,
    progress: entry.goal ? Math.min(value, entry.goal) : null,
    unlocked,
  }
}

let toastQueue = Promise.resolve()

function announce(info) {
  // one at a time, so a burst of unlocks doesn't pile up in a heap
  toastQueue = toastQueue.then(async () => {
    try {
      const { toast } = await import("../../ui/layout/toast.js")
      const points = info.points ? ` · ${info.points} points` : ""
      // (a bare array would be taken for the options: it goes in "message")
      const el = await toast({
        message: {
          // the class picks the theme's Achievement sound (api/os/systemSounds.js)
          class: "ui-toast--achievement",
          content: [
            { tag: "strong", content: info.title },
            { tag: "div", content: info.description + points },
          ],
        },
        label: "Achievement unlocked",
        notificationSource: "Achievements",
        notificationAction: "achievements",
        notificationPassive: true,
        icon: info.icon ?? TROPHY,
        timeout: 6000,
      })
      // a click on the toast (not its close button) opens the Achievements app
      el?.addEventListener?.("click", (e) => {
        if (e.target.closest?.("button")) return
        el.close?.()
        import("./exec.js").then(({ exec }) => exec("achievements")).catch(() => {})
      })
      await new Promise((resolve) => setTimeout(resolve, 700))
    } catch (err) {
      console.log("Achievement unlocked:", info.title, err)
    }
  })
}

// silent: announce it after the next start; quiet: never announce it (for
// trophies an app earned before it reported them here, say)
async function unlockNow(id, { silent = false, quiet = false } = {}) {
  await ready()
  if (state.unlocked[id]) return false
  state.unlocked[id] = Date.now()
  const info = describe(id)
  // silent: announced after the next start (a restart is under way, say)
  if (silent) state.pending = [...(state.pending ?? []), id]
  else if (!quiet) announce(info)
  try {
    globalThis.dispatchEvent(new CustomEvent("ui:achievement.unlock", { detail: info }))
  } catch {}
  checkComplete(info.group)
  return true
}

// Each group's "complete" achievement (system.complete, say): everything else
// in the group unlocked
function checkComplete(group) {
  const completeId = `${group}.complete`
  if (!catalog.has(completeId) || state.unlocked[completeId]) return
  for (const id of catalog.keys()) {
    if (id !== completeId && groupOf(id) === group && !state.unlocked[id]) return
  }
  unlockNow(completeId)
}

// After a counter changes: unlock what its goals now allow
async function checkTrack(track) {
  const value = countOf(state.progress[track])
  const unlocked = []
  for (const entry of catalog.values()) {
    if (trackOf(entry) === track && entry.goal && value >= entry.goal) {
      if (await unlockNow(entry.id)) unlocked.push(entry.id)
    }
  }
  return unlocked
}

const local = {
  /** Unlock an achievement. Resolves to true if it's new. Options: { quiet } for no pop-up. */
  async unlock(id, options) {
    return unlockNow(String(id), options)
  },

  /** Add to a counter (an achievement id, or a shared track). */
  async increment(track, by = 1) {
    await ready()
    track = String(track)
    const old = state.progress[track]
    state.progress[track] = countOf(old) + by
    return checkTrack(track)
  },

  /** Set a counter, keeping the best value so far. */
  async progress(track, value) {
    await ready()
    track = String(track)
    state.progress[track] = Math.max(countOf(state.progress[track]), Number(value) || 0)
    return checkTrack(track)
  },

  /** Count something once per kind: collect("minesweeper.shapes", "hexagons"). */
  async collect(track, key) {
    await ready()
    track = String(track)
    const list = Array.isArray(state.progress[track]) ? state.progress[track] : []
    key = String(key)
    if (list.includes(key)) return []
    state.progress[track] = [...list, key]
    return checkTrack(track)
  },

  async has(id) {
    await ready()
    return Boolean(state.unlocked[id])
  },

  /** Every known achievement, unlocked or not, with its progress. */
  async list() {
    await ready()
    const ids = new Set([...catalog.keys(), ...Object.keys(state.unlocked)])
    return [...ids].map(describe)
  },

  /** The groups (one per app): { minesweeper: { label, icon } } */
  async groups() {
    await loadCatalog()
    return { ...groups }
  },

  /**
   * Add achievements an app brings with it (same fields as catalog.js), and
   * optionally its group's name, icon and category ("editors", "games"…).
   */
  async define(entries, group) {
    await ready()
    for (const entry of [entries].flat()) if (entry?.id) catalog.set(entry.id, entry)
    if (group?.id) groups[group.id] = { label: group.label ?? group.id, icon: group.icon, category: group.category }
  },

  /** Forget one achievement (and its counter), a whole group ("minesweeper"), or everything. */
  async reset(what) {
    await ready()
    const match = (id) => what === undefined || id === what || groupOf(id) === what
    for (const id of Object.keys(state.unlocked)) if (match(id)) delete state.unlocked[id]
    for (const track of Object.keys(state.progress)) if (match(track)) delete state.progress[track]
  },

  /** The trophy picture, for apps that want it. */
  icon: TROPHY,
}

export const achievements = isDesktop()
  ? local
  : {
      unlock: forward("unlock", false),
      increment: forward("increment", []),
      progress: forward("progress", []),
      collect: forward("collect", []),
      has: forward("has", false),
      list: forward("list", []),
      groups: forward("groups", {}),
      define: forward("define"),
      reset: forward("reset"),
      icon: TROPHY,
    }

/* ---------------- Windows 93.11's own achievements ---------------- */

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]

const APP_ACHIEVEMENTS = {
  taskmgr: "system.taskmgr",
  terminal: "system.terminal",
  achievements: "system.meta",
  eventvwr: "system.eventvwr",
  devmangler: "system.devices",
  perfmon: "system.perfmon",
  actioncenter: "system.actioncenter",
  winupdate93: "system.updatecenter",
  controlpanel93: "system.controlpanel",
  regedit93: "system.regedit",
  editions93: "system.editionExplorer",
}

const FEATURE_UTILITIES = new Set(["eventvwr", "devmangler", "perfmon", "winsat", "storageinspect", "actioncenter", "wifi93", "winupdate93", "controlpanel93", "restore93", "regedit93", "taskschd93", "useraccounts93", "crashreport93", "psr93", "editions93"])

let started = false

/**
 * Started once by the shell (ui/desktop/shell.js). Everything here listens
 * to events the desktop already sends, so no other module needs to know
 * about achievements.
 */
export async function initAchievements() {
  if (started || !isDesktop()) return
  started = true

  // so app windows (and plain scripts) can reach it as sys42.achievements
  try {
    const { os } = await import("../os.js")
    os.achievements = achievements
  } catch {}
  if (globalThis.sys42 && !globalThis.sys42.achievements) globalThis.sys42.achievements = achievements

  await ready()
  // the ones unlocked on the way out last time
  for (const id of state.pending ?? []) announce(describe(id))
  state.pending = []
  local.unlock("system.hello")
  // Credit utility launches already recorded by earlier feature releases.
  if (Array.isArray(state.progress["system.apps"])) {
    for (const command of state.progress["system.apps"]) {
      if (FEATURE_UTILITIES.has(command)) await local.collect("system.featureTour", command)
    }
  }

  const on = (type, fn) => globalThis.addEventListener(type, fn)

  on("ui:dialog.open", ({ target }) => {
    const command = target?.app?.manifest?.command ?? target?.app?.command
    if (command) {
      local.collect("system.apps", command)
      if (FEATURE_UTILITIES.has(command)) local.collect("system.featureTour", command)
      if (APP_ACHIEVEMENTS[command]) local.unlock(APP_ACHIEVEMENTS[command])
    }
    // let it finish opening before counting
    setTimeout(() => {
      if (document.querySelectorAll("ui-dialog").length >= 15) local.unlock("system.windows")
    }, 300)
  })
  on("ui:dialog.snap", () => local.unlock("system.snap"))
  on("ui:dialog.pin-change", ({ detail }) => { if(detail?.value) local.unlock("system.topWindow") })
  on("ui:dialog.shade-change", ({ detail }) => { if(detail?.value) local.unlock("system.windowShade") })
  on("ui:window-tools.action", ({ detail }) => { if(detail?.kind === "taskview") local.unlock("system.taskView") })
  on("ui:dialog.maximize", () => local.unlock("system.maximize"))
  on("ui:desktop.switch", () => local.unlock("system.desktops"))
  on("ui:trash.empty", () => local.unlock("system.trash"))
  on("ui:desktop.reboot", () => local.unlock("system.reboot", { silent: true }))
  on("ui:dialog.throw", () => local.unlock("system.throw"))
  on("ui:juice.barrel-roll", () => local.unlock("system.barrelroll"))
  on("ui:juice.change", ({ detail }) => {
    // turned something on: a drag effect, juicy animations, or a checkbox
    const v = detail?.value
    if (v === true || (typeof v === "string" && v !== "off" && v !== "classic")) local.unlock("system.juice")
  })
  on("ui:screensaver.change", ({ detail }) => {
    if (detail?.minutes > 0) local.unlock("system.screensaver")
  })
  on("ui:visual.effect", ({ detail }) => {
    const ids = {incineration: "system.incineration", crt: "system.crt", meltdown: "system.gpumeltdown", solitaire: "system.solitaireShutdown"}
    if (Object.hasOwn(ids, detail?.id)) local.unlock(ids[detail.id])
  })
  on("ui:screensaver.started", ({ detail }) => {
    if (detail?.id === "fishtank") local.unlock("system.fishtank")
    if (detail?.id === "updates93") local.unlock("system.updatesSaver")
  })
  on("ui:screensaver.start", ({ detail }) => {
    if (!detail?.test) local.unlock("system.afk")
  })

  // every desktop assistant, seen on screen (right-click one to swap)
  try {
    const { assistant } = await import("../../ui/desktop/shell/assistant.js")
    const entry = catalog.get("system.assistants")
    if (entry && assistant.characters?.length) entry.goal = assistant.characters.length
    const seen = () => {
      if (assistant.visible && assistant.current) local.collect("system.assistants", assistant.current)
    }
    const rootEl = document.querySelector(".ui-assistant")
    if (rootEl) {
      new MutationObserver(seen).observe(rootEl, { subtree: true, attributes: true, attributeFilter: ["hidden", "title"] })
    }
    seen()
  } catch {}

  // themes: the html element carries a theme--<name> class
  const noteTheme = () => {
    if (document.documentElement.classList.contains("w93-crimewire-theme")) return
    for (const c of document.documentElement.classList) {
      if (c.startsWith("theme--")) local.collect("system.themes", c.slice(7))
    }
  }
  new MutationObserver(noteTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  noteTheme()

  // the Konami code typed on the desktop itself
  let seq = 0
  on("keydown", (e) => {
    const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
    seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
    if (seq < KONAMI.length) return
    seq = 0
    local.unlock("system.konami")
  })

  // night owl, checked whenever you come back to the computer
  const night = () => {
    const h = new Date().getHours()
    if (h >= 2 && h < 5) local.unlock("system.night")
  }
  night()
  let lastCheck = Date.now()
  on("pointerdown", () => {
    if (Date.now() - lastCheck < 60_000) return
    lastCheck = Date.now()
    night()
  })

  setTimeout(() => local.unlock("system.uptime"), 60 * 60_000)
}
