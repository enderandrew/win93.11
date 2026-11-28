/*
  Chocolate Doom for Windows 93.11: Doom, Heretic and Hexen.

  The engines are Cloudflare's doom-wasm (Chocolate Doom 3, GPL-2.0) plus
  Chocolate Heretic and Chocolate Hexen from the same source tree, rebuilt
  with a small bridge (w93.c) so this window can read the game state, run
  cheats, swap game text and pause it. Each run happens in doom.html inside an
  iframe; restarting reloads that page. The IWAD's contents pick the engine.

  WADs come from /c/users/windows93/roms/prBoom/ (and any .wad you open from
  Explorer). Saves and settings are copied to ~/saves/chocolate-doom/ and
  ~/config/chocolate-doom/ so they survive a reload.
*/

import { fs } from "../../../../42/api/fs.js"
import { fileIndex } from "../../../../42/api/fileIndex.js"
import { normalizeDirname, normalizeFilename } from "../../../../42/api/fs/normalizeFilename.js"
import { encodePath } from "../../../../42/api/encodePath.js"
import { alert, confirm } from "../../../../42/ui/layout/dialog.js"
import { ORIGINAL } from "./lib/original.js"
import { PACKS } from "./lib/packs.js"
import { TIPS, pick, fill } from "./lib/clippy.js"
import { defaultCfgText, extraCfgText, setCfg } from "./lib/config.js"
import { CSS } from "./lib/style.js"

const NAME = "Chocolate Doom"
const ROM_DIR = "/c/users/windows93/roms/prBoom/"
const SAVE_ROOT = "~/saves/chocolate-doom/"
const CFG_DIR = "~/config/chocolate-doom/"
const SHOT_DIR = "~/pictures/"
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]

const IWAD_PREFERENCE = [
  "doom2.wad", "plutonia.wad", "tnt.wad", "doom.wad", "doomu.wad", "doom1.wad",
  "freedoom2.wad", "freedoom1.wad", "freedm.wad",
  "heretic.wad", "heretic1.wad", "blasphem.wad", "hexen.wad",
]

// IWAD file names each engine recognises. Others are mounted under one of these.
const KNOWN_IWADS = {
  doom: ["doom2.wad", "plutonia.wad", "tnt.wad", "doom.wad", "doom1.wad", "doom2f.wad", "chex.wad", "hacx.wad", "freedoom2.wad", "freedoom1.wad", "freedm.wad"],
  heretic: ["heretic.wad", "heretic1.wad"],
  hexen: ["hexen.wad"],
}

const GAMES = {
  doom: {
    label: "Doom",
    cfg: "default.cfg",
    extra: "chocolate-doom.cfg",
    saves: /\.dsg$/i,
    hero: "DOOMGUY",
    skills: [
      [1, "I'm too young to die (Safe Mode)"],
      [2, "Hey, not too rough (Home Edition)"],
      [3, "Hurt me plenty (Professional)"],
      [4, "Ultra-Violence (Enterprise)"],
      [5, "Nightmare! (Windows ME)"],
    ],
    episodes: { 1: "Knee-Deep in the Dead", 2: "The Shores of Hell", 3: "Inferno", 4: "Thy Flesh Consumed" },
    cheats: ["God Mode", "Very Happy Ammo", "No Clipping", "Computer Map", "Berserk", "Invisibility", "Full Health"],
  },
  heretic: {
    label: "Heretic",
    cfg: "heretic.cfg",
    extra: "chocolate-heretic.cfg",
    saves: /\.hsg$/i,
    hero: "CORVUS",
    skills: [
      [1, "Thou needeth a wet-nurse (Safe Mode)"],
      [2, "Yellowbellies-r-us (Home Edition)"],
      [3, "Bringest them oneth (Professional)"],
      [4, "Thou art a smite-meister (Enterprise)"],
      [5, "Black plague possesses thee (Windows ME)"],
    ],
    episodes: { 1: "City of the Damned", 2: "Hell's Maw", 3: "The Dome of D'Sparil", 4: "The Ossuary", 5: "The Stagnant Demesne" },
    cheats: ["God Mode (Quicken)", "All Weapons and Keys (Rambo)", "No Clipping (Kitty)", "Map Scroll (Ravmap)", "Tome of Power", "Shadowsphere", "Full Health (Ponce)"],
  },
  hexen: {
    label: "Hexen",
    cfg: "hexen.cfg",
    extra: "chocolate-hexen.cfg",
    saves: /\.hxs$/i,
    hero: "BARATUS",
    skills: [
      [1, "Squire / Altar Boy / Apprentice (Safe Mode)"],
      [2, "Knight / Acolyte / Enchanter (Home Edition)"],
      [3, "Warrior / Priest / Sorcerer (Professional)"],
      [4, "Berserker / Cardinal / Warlock (Enterprise)"],
      [5, "Titan / Pope / Archimage (Windows ME)"],
    ],
    classes: [
      [0, "Fighter (Baratus, hits things)"],
      [1, "Cleric (Parias, hits things holily)"],
      [2, "Mage (Daedolon, hits things from far away)"],
    ],
    heroes: ["BARATUS", "PARIAS", "DAEDOLON"],
    episodes: {},
    cheats: ["God Mode (Satan)", "All Weapons and Keys (Nra)", "No Clipping (Casper)", "Map of the Realm (Mapsco)", "Boots of Speed", "Icon of the Defender", "Full Health (Clubmed)"],
  },
}

const FILTERS = {
  none: { label: "None", css: "" },
  crt: { label: "CRT Monitor", css: "contrast(1.15) saturate(1.2) brightness(1.05)", overlay: "crt" },
  green: { label: "Green Phosphor", css: "grayscale(1) sepia(1) hue-rotate(70deg) saturate(4) brightness(.9)", overlay: "crt" },
  amber: { label: "Amber Terminal", css: "grayscale(1) sepia(1) hue-rotate(-15deg) saturate(3) brightness(.95)", overlay: "crt" },
  gameboy: { label: "Game Boy (4 shades of pea soup)", css: "grayscale(1) contrast(1.6) sepia(1) hue-rotate(40deg) saturate(1.6) brightness(.85)" },
  sepia: { label: "1993 Nostalgia (Sepia)", css: "sepia(.85) contrast(1.1)" },
  potato: { label: "Potato (240p over dial-up)", css: "blur(1.2px) saturate(.6) contrast(.85)", potato: true },
  invert: { label: "Dark Mode (Inverted)", css: "invert(1) hue-rotate(180deg)" },
  australia: { label: "Australia Mode (upside down)", transform: "rotate(180deg)" },
  mirror: { label: "Mirror Universe", transform: "scaleX(-1)" },
}

const ACHIEVEMENTS = {
  first_blood: ["First Blood", "Killed your first demon. It had a family. (It didn't.)"],
  died: ["Ouch.exe", "Died for the first time."],
  died10: ["Persistence of Vision", "Died 10 times. Doom Guy's dental plan is suing."],
  secret: ["Easter Egg Hunter", "Found a secret area."],
  level: ["Exit Strategy", "Finished a level."],
  full_kills: ["Pest Control", "Killed 100% of the monsters on a level."],
  pacifist: ["Conscientious Objector", "Finished a level without killing anyone."],
  close_call: ["Close Call", "Survived with less than 10% health."],
  cheater: ["iddqd", "Used a cheat. We're not mad, just disappointed."],
  konami: ["30 Lives", "Entered the Konami code. In Doom. Respect."],
  screenshot: ["Pics or It Didn't Happen", "Took a screenshot."],
  clippy: ["Paperclip Whisperer", "Accepted help from Clippy."],
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const basename = (p) => p.replace(/\/+$/, "").split("/").pop()
const stem = (p) => basename(p).replace(/\.[^.]+$/, "")
const enc = new TextEncoder()

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue
    if (k === "class") el.className = v
    else if (k === "style") el.style.cssText = v
    else if (k === "text") el.textContent = v
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v)
    else if (k in el && typeof v !== "string") el[k] = v
    else el.setAttribute(k, v === true ? "" : v)
  }
  for (const c of children.flat(Infinity)) {
    if (c === undefined || c === null || c === false) continue
    el.append(c instanceof Node ? c : String(c))
  }
  return el
}

/* ---------------- loading ---------------- */

// The engines are fetched here, in parallel with the WADs and the game page,
// and handed to doom.html (Emscripten's wasmBinary), then kept for the next
// run so Restart and New Game don't fetch them again.
const engines = new Map() // game -> Promise<{ js, wasm }>
function loadEngine(game) {
  if (!engines.has(game)) {
    const base = new URL(`./engine/websockets-${game}`, import.meta.url).href
    const p = Promise.all([
      fetch(`${base}.js`).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`)))),
      fetch(`${base}.wasm`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`)))),
    ]).then(([js, wasm]) => ({ js, wasm }))
    p.catch(() => engines.delete(game)) // let doom.html try on its own
    engines.set(game, p)
  }
  return engines.get(game).catch(() => ({}))
}

// The WADs of the last run, kept for restarts (the engine gets a copy).
let wadBytes = new Map() // path -> { stamp, data }
async function readWad(path) {
  const stamp = wadStamp(path)
  const hit = wadBytes.get(path)
  if (hit && hit.stamp === stamp) return hit.data
  const data = new Uint8Array(await (await fs.open(path)).arrayBuffer())
  wadBytes.set(path, { stamp, data })
  return data
}
function keepWads(paths) {
  wadBytes = new Map([...wadBytes].filter(([p]) => paths.includes(p)))
}

/* ---------------- WADs ---------------- */

// Read a WAD's header and lump directory (not the lumps) to find out which
// game it is for and how its maps are named.
//
// Files that live on the web server (everything shipped with the site, which
// the file index marks with 0, or a link to a URL) are read with HTTP Range
// requests: the 12-byte header, then the directory at the end of the file.
// That's a few KB per WAD instead of the whole thing; fs.open() would
// download every WAD in full (60 MB for a modest ROM folder) just to look at
// its first bytes. Files stored in the browser (IndexedDB, OPFS) are already
// local, so slicing their Blob costs nothing.

const wadInfoCache = new Map() // path -> { stamp, info }

// Changes when the file does: stored files carry an id and a modification
// time; server files only change when the site is redeployed (a page reload).
function wadStamp(path) {
  const inode = fileIndex.get(path)
  if (Array.isArray(inode)) return `${inode[0]}:${inode[1]}:${inode[2]?.m ?? ""}`
  return String(inode)
}

function remoteURL(path) {
  const inode = fileIndex.get(path)
  if (inode === 0) return encodePath(path)
  if (typeof inode === "string") {
    if (/^(https?:)?\/\//.test(inode)) return inode
    if (inode !== path && fileIndex.has(inode)) return remoteURL(inode)
  }
  return undefined
}

// Reads bytes [start, end) of a URL. Resolves to { bytes, size } or
// undefined when the server won't do ranges past the start of the file.
async function fetchRange(url, start, end) {
  const res = await fetch(url, { headers: { Range: `bytes=${start}-${end - 1}` } })
  if (res.status === 206) {
    const size = Number(/\/(\d+)\s*$/.exec(res.headers.get("content-range") ?? "")?.[1]) || undefined
    return { bytes: new Uint8Array(await res.arrayBuffer()), size }
  }
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
  // The server sent the whole file. Fine for the header: read what we need
  // and hang up. Not for the directory at the far end.
  const size = Number(res.headers.get("content-length")) || undefined
  if (start > 0) {
    res.body.cancel().catch(() => {})
    return { bytes: undefined, size }
  }
  const reader = res.body.getReader()
  const out = new Uint8Array(end)
  let got = 0
  while (got < end) {
    const { done, value } = await reader.read()
    if (done) break
    out.set(value.subarray(0, end - got), got)
    got += Math.min(value.length, end - got)
  }
  reader.cancel().catch(() => {})
  return { bytes: out.subarray(0, got), size }
}

// A small reader that hides where the bytes come from.
async function wadReader(path) {
  const url = remoteURL(path)
  if (url) {
    let rangesWork = true
    let size
    const read = async (start, end) => {
      if (rangesWork) {
        try {
          const r = await fetchRange(url, start, end)
          size ??= r.size
          if (r.bytes) return r.bytes
        } catch {}
        rangesWork = false
      }
      // last resort: the whole file (the browser's HTTP cache keeps it)
      const blob = await fs.open(path)
      size = blob.size
      return new Uint8Array(await blob.slice(start, end).arrayBuffer())
    }
    return { read, size: () => size }
  }
  const blob = await fs.open(path)
  return {
    read: async (start, end) => new Uint8Array(await blob.slice(start, end).arrayBuffer()),
    size: () => blob.size,
  }
}

// What we learned is also kept between sessions, so a server that ignores
// Range (or a service worker that drops the header) costs one full download
// per WAD, once. Server files are re-checked by size with a HEAD request.
const WAD_INFO_KEY = "chocolate-doom.wadinfo.v1"
let savedInfo
function loadSavedInfo() {
  if (savedInfo) return savedInfo
  try {
    savedInfo = JSON.parse(localStorage.getItem(WAD_INFO_KEY) ?? "{}") ?? {}
  } catch {
    savedInfo = {}
  }
  return savedInfo
}
let saveTimer
function rememberInfo(path, entry) {
  const all = loadSavedInfo()
  if (entry) all[path] = entry
  else delete all[path]
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(WAD_INFO_KEY, JSON.stringify(all))
    } catch {}
  }, 500)
}

async function remoteSize(url) {
  try {
    const res = await fetch(url, { method: "HEAD" })
    if (res.ok) return Number(res.headers.get("content-length")) || undefined
  } catch {}
  return undefined
}

async function savedWadKind(path, stamp) {
  const entry = loadSavedInfo()[path]
  if (!entry || entry.stamp !== stamp) return undefined
  const url = remoteURL(path)
  if (url) {
    const size = await remoteSize(url)
    if (size && entry.info?.size && size !== entry.info.size) return undefined
  }
  return entry
}

async function wadKind(path) {
  const stamp = wadStamp(path)
  const hit = wadInfoCache.get(path)
  if (hit && hit.stamp === stamp) return hit.info
  const saved = await savedWadKind(path, stamp)
  if (saved) {
    wadInfoCache.set(path, saved)
    return saved.info
  }
  let info
  try {
    const r = await wadReader(path)
    const headBytes = await r.read(0, 12)
    if (headBytes.length >= 12) {
      const head = new DataView(headBytes.buffer, headBytes.byteOffset, 12)
      const magic = String.fromCharCode(...headBytes.subarray(0, 4))
      if (magic === "IWAD" || magic === "PWAD") {
        const dir = await wadDirectory(r, head)
        info = { kind: magic, size: r.size(), ...dir }
      }
    }
  } catch {}
  wadInfoCache.set(path, { stamp, info })
  rememberInfo(path, info ? { stamp, info } : undefined)
  return info
}

async function wadDirectory(r, head) {
  const count = head.getInt32(4, true)
  const offset = head.getInt32(8, true)
  const lumps = new Set()
  const size = r.size()
  if (count > 0 && count < 100_000 && offset > 0 && (size === undefined || offset + count * 16 <= size)) {
    const dir = await r.read(offset, offset + count * 16)
    const n = Math.floor(dir.length / 16)
    for (let i = 0; i < n; i++) {
      let name = ""
      for (let j = 8; j < 16; j++) {
        const c = dir[i * 16 + j]
        if (!c) break
        name += String.fromCharCode(c)
      }
      lumps.add(name.toUpperCase())
    }
  }
  const has = (n) => lumps.has(n)
  const maps = [...lumps].filter((n) => /^(MAP\d\d|E\dM\d)$/.test(n))
  const format = maps.some((n) => n.startsWith("MAP")) ? "map" : maps.length ? "exmy" : ""
  const episodes = [1, 2, 3, 4, 5, 6].filter((e) => maps.some((n) => n.startsWith(`E${e}M`)))
  let game = "doom"
  if (has("BEHAVIOR") || (has("MAPINFO") && has("STARTUP"))) game = "hexen"
  else if (has("FONTA01") || has("ADVISOR") || episodes.some((e) => e >= 5)) game = "heretic"
  return { game, format, episodes, mapCount: maps.length }
}

// Does a PWAD fit this IWAD? Hexen add-ons only run on Hexen; MAPxx add-ons
// need Doom II (or Final Doom, Freedoom 2); ExMy add-ons need Doom 1 or Heretic.
function fits(iwad, pwad) {
  if (!pwad.format) return true // sounds, graphics, DEHACKED only
  if (pwad.game === "hexen" || iwad.game === "hexen") return pwad.game === iwad.game
  if (pwad.game === "heretic" && iwad.game !== "heretic") return false
  if (pwad.format !== iwad.format) return false
  return pwad.episodes.every((e) => iwad.episodes.includes(e))
}

// Six at a time: each WAD costs two small requests, so a big ROM folder
// is listed in about the time of its slowest round trips.
async function listWads() {
  let paths = []
  try {
    paths = fileIndex.readDir(ROM_DIR, { absolute: true, recursive: true }) ?? []
  } catch {}
  paths = paths.filter((p) => /\.wad$/i.test(p))
  const out = []
  let next = 0
  const worker = async () => {
    while (next < paths.length) {
      const path = paths[next++]
      const info = await wadKind(path)
      if (info) out.push({ path, name: basename(path), ...info })
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, paths.length) }, worker))
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

const byPreference = (a, b) => {
  const rank = (w) => {
    const i = IWAD_PREFERENCE.indexOf(w.name.toLowerCase())
    return i === -1 ? IWAD_PREFERENCE.length : i
  }
  return rank(a) - rank(b) || a.name.localeCompare(b.name)
}

function preferredIwad(wads, wanted) {
  const iwads = wads.filter((w) => w.kind === "IWAD")
  if (wanted && iwads.some((w) => w.path === wanted)) return wanted
  return iwads.sort(byPreference)[0]?.path
}

// IWADs to try, best first, for the chosen IWAD plus add-ons. IWADs that fit
// every add-on come first (the chosen one, then the one that worked last time,
// then the usual preference). The other IWADs of the same family follow as a
// fallback, in case the add-on's maps don't tell the whole story.
function iwadCandidates(wads, chosen, pwads, remembered) {
  const iwads = wads.filter((w) => w.kind === "IWAD")
  const main = iwads.find((w) => w.path === chosen)
  if (!pwads.length) return main ? [main] : []
  const order = (list) =>
    list.sort((a, b) => {
      const score = (w) => (w.path === chosen ? 0 : w.path === remembered ? 1 : w.game === main?.game ? 2 : 3)
      return score(a) - score(b) || byPreference(a, b)
    })
  // add-ons without maps (sounds, graphics, text) stay with the chosen game
  const mapless = pwads.every((p) => !p.format)
  const fitting = order(iwads.filter((w) => pwads.every((p) => fits(w, p)) && (!mapless || !main || w.game === main.game)))
  const needsHexen = pwads.some((p) => p.game === "hexen")
  const needsHeretic = pwads.some((p) => p.game === "heretic")
  const rest = order(
    iwads.filter((w) => {
      if (fitting.includes(w)) return false
      if (needsHexen) return w.game === "hexen"
      if (needsHeretic) return w.game === "heretic"
      return w.game === (main?.game === "heretic" ? "heretic" : "doom")
    }),
  )
  return [...fitting, ...rest]
}

// The name the engine will recognise the IWAD by.
function mountName(w) {
  const name = w.name.toLowerCase()
  if (KNOWN_IWADS[w.game].includes(name)) return name
  if (w.game === "hexen") return "hexen.wad"
  if (w.game === "heretic") return w.episodes.includes(2) ? "heretic.wad" : "heretic1.wad"
  if (w.format === "map") return "doom2.wad"
  return w.episodes.includes(2) ? "doom.wad" : "doom1.wad"
}

/* ---------------- sound ---------------- */

function playKonami() {
  try {
    const audio = new Audio(KONAMI_SOUND)
    audio.volume = 0.8
    audio.play().catch(() => {})
  } catch {}
}

// a few seconds of 14.4k modem handshake, synthesized
async function modemNoise(signal) {
  let ctx
  try {
    ctx = new AudioContext()
    const t = ctx.currentTime
    const out = new GainNode(ctx, { gain: 0.08 })
    out.connect(ctx.destination)
    const tone = (type, freq, from, to) => {
      const o = new OscillatorNode(ctx, { type, frequency: freq })
      o.connect(out)
      o.start(t + from)
      o.stop(t + to)
      return o
    }
    tone("sine", 350, 0, 0.6)
    tone("sine", 440, 0, 0.6)
    ;[941, 1336, 697, 1209, 852, 1477].forEach((f, i) => tone("sine", f, 0.8 + i * 0.12, 0.9 + i * 0.12))
    tone("sine", 2100, 1.7, 2.4)
    const sweep = tone("square", 980, 2.5, 3.6)
    sweep.frequency.setValueAtTime(980, t + 2.5)
    sweep.frequency.linearRampToValueAtTime(1650, t + 3.6)
    const noise = ctx.createBuffer(1, ctx.sampleRate * 1.6, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.6
    const src = new AudioBufferSourceNode(ctx, { buffer: noise })
    src.connect(out)
    src.start(t + 3.6)
    signal?.addEventListener("abort", () => ctx.close().catch(() => {}))
    await sleep(5300)
  } catch {
  } finally {
    ctx?.close().catch(() => {})
  }
}

/* ================================================================== */

/** @param {import("42/api/os/App.js").App} app */
export async function renderApp(app) {
  const state = await app.initState({
    iwad: "",
    pwads: [],
    skill: 3,
    hexenClass: 0,
    pwadIwad: {}, // add-on set -> the IWAD it last ran on
    episode: 0, // 0 = title screen
    map: 1,
    fast: false,
    respawn: false,
    nomonsters: false,
    turbo: 100,
    pack: "win93",
    clippy: true,
    bsod: true,
    dialup: false,
    music: true,
    alwaysRun: true,
    pauseInactive: true,
    statusBar: true,
    filter: "none",
    smooth: false,
    deaths: 0,
    achievements: {},
    setupDone: false,
  })

  const signal = app.signal
  const timers = new Set()
  const every = (ms, fn) => {
    const id = setInterval(() => !signal?.aborted && fn(), ms)
    timers.add(id)
    return id
  }
  signal?.addEventListener("abort", () => {
    for (const id of timers) clearInterval(id)
    stopRun()
  })

  let icon
  try {
    icon = app.getIcon()
  } catch {}
  const dlg = (extra = {}) => ({ label: NAME, icon, ...extra })
  const say = (msg, extra) => alert(msg, dlg(extra))
  const ask = (msg, extra) => confirm(msg, dlg(extra))

  // MARK: elements
  let root, stage, frame, overlays, statusEl, clippyEl, bsodEl, setupEl, msgEl
  let M // the running Emscripten module
  let get, cheat, konamiFn, message, setString, pauseFn
  let run = 0 // run counter: stale callbacks check it
  let currentIwad = ""
  let current = { game: "doom", format: "exmy", episodes: [1] } // info of the running IWAD
  let reachedLevel = false
  let pwadKey = ""
  const game = () => GAMES[current.game] ?? GAMES.doom
  let lastSync = new Map()
  let syncTimer
  let ingame = false

  // MARK: status bar
  function mapLabel(ep, map, info = current) {
    return info.format === "map" || info.game === "hexen" ? `MAP${String(map).padStart(2, "0")}` : `E${ep}M${map}`
  }

  function setStatus(text) {
    if (statusEl) statusEl.querySelector(".cd-status-text").textContent = text
  }

  // MARK: game state watcher
  const watch = {
    kills: 0,
    secrets: 0,
    gamestate: -1,
    playerstate: 0,
    lowHealth: false,
    lastKillsTotal: 0,
    levelKills: 0,
    idleSince: 0,
    lastTip: 0,
    level: "",
    paused: false,
  }

  function unlock(id) {
    if (state.achievements?.[id]) return
    state.achievements = { ...(state.achievements ?? {}), [id]: Date.now() }
    const [title, text] = ACHIEVEMENTS[id] ?? [id, ""]
    notify(`🏆 Achievement unlocked: ${title}`, text)
  }

  let toastFn
  async function notify(label, message) {
    try {
      toastFn ??= (await import("../../../../42/ui/layout/toast.js")).toast
      await toastFn({ label, message })
    } catch {}
  }

  function tick() {
    if (!get) return
    let g
    try {
      g = {
        gamestate: get(0),
        health: get(1),
        armor: get(2),
        kills: get(3),
        totalkills: get(4),
        episode: get(5),
        map: get(6),
        paused: get(7),
        menu: get(8),
        leveltime: get(9),
        usergame: get(10),
        god: get(12),
        playerstate: get(13),
        items: get(14),
        totalitems: get(15),
        secrets: get(16),
        totalsecrets: get(17),
        ammo: get(19),
        demo: get(22),
        mana2: get(24),
      }
    } catch {
      return
    }
    ingame = g.gamestate === 0 && g.usergame && !g.demo
    const level = `${g.episode}-${g.map}`

    if (ingame && !reachedLevel) {
      reachedLevel = true
      // remember which IWAD this set of add-ons runs on
      if (pwadKey) state.pwadIwad = { ...(state.pwadIwad ?? {}), [pwadKey]: currentIwad }
    }

    if (ingame) {
      if (level !== watch.level) {
        watch.level = level
        watch.kills = g.kills
        watch.secrets = g.secrets
        watch.lowHealth = false
        tip("start", g)
      }
      if (g.kills > watch.kills) {
        if (g.kills >= 1) unlock("first_blood")
        if (g.kills >= 50 && watch.kills < 50) tip("massacre", g)
        watch.kills = g.kills
        watch.idleSince = Date.now()
      }
      if (g.secrets > watch.secrets) {
        watch.secrets = g.secrets
        unlock("secret")
        tip("secret", g)
      }
      if (g.playerstate === 0 && g.health > 0 && g.health < 25 && !watch.lowHealth) {
        watch.lowHealth = true
        tip("lowhealth", g, { button: ["Yes, save me (IDDQD)", () => doCheat(0)] })
      }
      if (watch.lowHealth && g.health > 0 && g.health < 10) watch.closeCall = true
      if (watch.lowHealth && g.health >= 50) {
        if (watch.closeCall) unlock("close_call")
        watch.lowHealth = false
        watch.closeCall = false
      }
      if (g.playerstate === 1 && watch.playerstate !== 1) onDeath(g)
      if (g.playerstate === 0 && watch.playerstate !== 0) hideBsod()
      watch.playerstate = g.playerstate
      if (Date.now() - watch.idleSince > 90_000 && !g.paused && !g.menu) {
        watch.idleSince = Date.now()
        tip("idle", g)
      }
    } else if (g.playerstate === 0) hideBsod()

    if (g.gamestate === 1 && watch.gamestate !== 1 && g.usergame && !g.demo) {
      unlock("level")
      if (g.totalkills > 0 && g.kills >= g.totalkills) unlock("full_kills")
      if (g.totalkills > 0 && g.kills === 0) unlock("pacifist")
      tip("level", g)
    }
    watch.gamestate = g.gamestate

    if (state.statusBar) {
      const secs = Math.floor(g.leveltime / 35)
      const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`
      const where = g.demo ? "Demo" : g.gamestate === 3 ? "Title screen" : g.gamestate === 1 ? "Intermission" : g.gamestate === 2 ? "Finale" : mapLabel(g.episode, g.map)
      const hexen = current.game === "hexen"
      const body = hexen ? `❤ ${g.health}  🛡 AC ${g.armor}  ·  Mana ${g.ammo}/${g.mana2}  ·  Kills ${g.kills}` : `❤ ${g.health}%  🛡 ${g.armor}%  ·  Kills ${g.kills}/${g.totalkills}  Items ${g.items}/${g.totalitems}  Secrets ${g.secrets}/${g.totalsecrets}`
      setStatus(
        ingame
          ? `${basename(currentIwad)}  ·  ${where}  ·  ${body}  ·  ${time}${g.god ? "  ·  GOD" : ""}${g.paused ? "  ·  PAUSED" : ""}`
          : `${basename(currentIwad) || "No WAD"}  ·  ${where}`,
      )
    }
  }

  // MARK: Clippy
  let clippyTimer
  function tip(kind, g = {}, { button, force } = {}) {
    if (!state.clippy || !clippyEl) return
    if (!force && Date.now() - watch.lastTip < 25_000) return
    watch.lastTip = Date.now()
    const vars = {
      wad: basename(currentIwad),
      game: game().label,
      map: g.episode ? mapLabel(g.episode, g.map) : "this level",
      health: g.health ?? 100,
      kills: g.kills ?? 0,
    }
    const text = fill(pick(TIPS[kind] ?? TIPS.start), vars)
    const bubble = clippyEl.querySelector(".cd-clippy-text")
    const buttons = clippyEl.querySelector(".cd-clippy-buttons")
    bubble.textContent = text
    buttons.replaceChildren(
      ...[
        button
        ? h("button", {
            text: button[0],
            onclick: () => {
              button[1]()
              unlock("clippy")
              hideClippy()
            },
          })
          : undefined,
        h("button", { text: button ? "No thanks" : "OK", onclick: hideClippy }),
      ].filter(Boolean),
    )
    clippyEl.hidden = false
    clearTimeout(clippyTimer)
    clippyTimer = setTimeout(hideClippy, 9000)
  }
  function hideClippy() {
    if (clippyEl) clippyEl.hidden = true
    focusGame()
  }

  // MARK: BSOD on death
  function onDeath(g) {
    state.deaths = (state.deaths ?? 0) + 1
    unlock("died")
    if (state.deaths >= 10) unlock("died10")
    if (state.bsod) {
      const addr = (0x0028 + Math.floor(Math.random() * 0xffff)).toString(16).toUpperCase().padStart(4, "0")
      bsodEl.querySelector(".cd-bsod-body").textContent =
        `A fatal exception 0E has occurred at 0028:C00${addr} in VXD ${heroName()}(01) + ` +
        `000${(g.health ?? 0) & 0xff}. The current marine will be terminated.\n\n` +
        `*  Press ${current.game === "doom" ? "Space" : "E"} or click to respawn.\n` +
        `*  Press CTRL+ALT+DEL again to restart your computer. You will\n` +
        `   lose any unsaved information in all applications.\n\n` +
        `Error: ${mapLabel(g.episode, g.map)} took ${g.kills} lives and yours. Deaths this install: ${state.deaths}.`
      bsodEl.querySelector(".cd-bsod-title span").textContent = game().label.toUpperCase()
      bsodEl.hidden = false
    }
    setTimeout(() => tip("death", g, { force: true }), 1500)
  }
  function heroName() {
    const gm = game()
    return gm.heroes ? gm.heroes[state.hexenClass ?? 0] ?? gm.hero : gm.hero
  }
  function hideBsod() {
    if (bsodEl && !bsodEl.hidden) bsodEl.hidden = true
  }

  // MARK: cheats
  function doCheat(n) {
    if (!cheat) return
    const ok = cheat(n)
    if (!ok) {
      notify(NAME, "Cheats only work during a game.")
      return
    }
    unlock("cheater")
    tip("cheat", {}, {})
    focusGame()
  }

  function doKonami() {
    playKonami()
    let ok = 0
    try {
      ok = konamiFn?.() ?? 0
    } catch {}
    flash()
    if (ok) {
      unlock("konami")
      tip("konami", {}, { force: true })
    } else {
      notify("↑ ↑ ↓ ↓ ← → ← → B A", "Nice try. Start a game first, then enter the code again.")
    }
  }

  function flash() {
    const f = h("div", { class: "cd-flash" })
    overlays.append(f)
    setTimeout(() => f.remove(), 900)
  }

  // MARK: parody text
  function applyPack(packId) {
    if (!setString || current.game !== "doom") return
    const pack = PACKS[packId]?.strings ?? {}
    const all = new Set([...Object.keys(PACKS.win93.strings), ...Object.keys(PACKS.corporate.strings)])
    for (const key of all) {
      const orig = ORIGINAL[key]
      if (orig === undefined) continue
      const repl = pack[key]
      if (Array.isArray(orig)) {
        orig.forEach((o, i) => setString(o, repl?.[i] ?? o))
      } else if (key === "DOSY") {
        // the quit prompt is a format string: "%s\n\n(press y to quit to dos.)"
        setString(`%s\n\n${orig}`, `%s\n\n${repl ?? orig}`)
      } else {
        setString(orig, repl ?? orig)
      }
    }
  }

  // MARK: video filters
  function applyFilter() {
    const f = FILTERS[state.filter] ?? FILTERS.none
    const canvas = frame?.contentDocument?.querySelector("canvas")
    if (canvas) {
      canvas.style.filter = f.css || ""
      canvas.style.transform = f.transform || ""
    }
    frame?.contentDocument?.body?.classList.toggle("smooth", Boolean(state.smooth))
    stage?.classList.toggle("cd-crt", f.overlay === "crt")
    stage?.classList.toggle("cd-potato", Boolean(f.potato))
  }

  // MARK: persistence (MEMFS <-> W93 file system)
  const saveDirFor = (iwad) => `${SAVE_ROOT}${stem(iwad).toLowerCase()}/`
  const cfgFile = (key) => `${CFG_DIR}${game()[key]}`

  async function readFileOrUndefined(path) {
    try {
      if (!fileIndex.has(normalizeFilename(path))) return undefined
      const blob = await fs.open(path)
      return blob ? new Uint8Array(await blob.arrayBuffer()) : undefined
    } catch {
      return undefined
    }
  }

  async function syncOut() {
    if (!M?.FS) return
    const pairs = [
      ["/saves", saveDirFor(currentIwad)],
      ["/cfg", CFG_DIR],
    ]
    for (const [dir, target] of pairs) {
      let names = []
      try {
        names = M.FS.readdir(dir).filter((n) => n !== "." && n !== "..")
      } catch {
        continue
      }
      for (const name of names) {
        const p = `${dir}/${name}`
        try {
          const st = M.FS.stat(p)
          if (!M.FS.isFile(st.mode)) continue
          const key = `${p}:${+st.mtime}:${st.size}`
          if (lastSync.get(p) === key) continue
          lastSync.set(p, key)
          const data = M.FS.readFile(p)
          await fs.write(`${target}${name}`, new Blob([data]))
          // Hexen writes a whole slot of files per save; announce the main one
          if (dir === "/saves" && game().saves.test(name) && !/^hex\d\d\d\.hxs$/i.test(name) && !/^hex6/i.test(name)) notify("💾 Game saved", `Copied ${name} to ${target}`)
        } catch {}
      }
    }
  }

  // MARK: running Doom
  function stopRun() {
    run++
    clearInterval(syncTimer)
    get = cheat = konamiFn = message = setString = pauseFn = undefined
    if (M) syncOut().catch(() => {})
    M = undefined
    ingame = false
  }

  function focusGame() {
    try {
      frame?.contentWindow?.focus()
      frame?.contentDocument?.querySelector("canvas")?.focus()
    } catch {}
  }

  // let go of the mouse so the overlay's buttons can be clicked
  function releaseMouse() {
    try {
      frame?.contentDocument?.exitPointerLock?.()
      document.exitPointerLock?.()
    } catch {}
  }

  function showMessage(html, buttons = []) {
    releaseMouse()
    msgEl.replaceChildren(
      h("div", { class: "cd-msg-box" }, h("div", { class: "cd-msg-text" }, ...[html].flat()), h("div", { class: "cd-msg-buttons" }, ...buttons)),
    )
    msgEl.hidden = false
  }
  const hideMessage = () => (msgEl.hidden = true)

  // start(): pick the IWAD (and, with add-ons, the IWADs to fall back on),
  // then launch. If the engine quits with an error before a level is reached
  // while add-ons are loaded, the next IWAD in line gets a turn.
  async function start() {
    stopRun()
    hideMessage()
    hideBsod()
    setupEl.hidden = true
    const myRun = run

    const wads = await listWads()
    // WADs opened from elsewhere (not in the ROM folder) still count
    for (const p of [state.iwad, ...(state.pwads ?? [])]) {
      if (!p || wads.some((w) => w.path === p) || !fileIndex.has(p)) continue
      const info = await wadKind(p)
      if (info) wads.push({ path: p, name: basename(p), ...info })
    }
    if (myRun !== run) return
    const chosen = preferredIwad(wads, state.iwad)
    if (!chosen) {
      showMessage(
        [
          h("b", { text: "No IWAD found." }),
          h("p", {
            text: `Put doom1.wad, doom.wad, doom2.wad, heretic.wad, hexen.wad (or the free freedoom1.wad / freedoom2.wad) in ${ROM_DIR}, or open a .wad file with ${NAME}.`,
          }),
        ],
        [h("button", { text: "Open ROM Folder", onclick: openRomFolder }), h("button", { text: "Browse for a WAD…", onclick: browseWad })],
      )
      setStatus("No WAD")
      return
    }
    state.iwad = chosen
    const pwads = (state.pwads ?? []).map((p) => wads.find((w) => w.path === p)).filter((w) => w && w.kind === "PWAD")
    const key = pwads.map((w) => w.path).sort().join("|")
    const candidates = iwadCandidates(wads, chosen, pwads, state.pwadIwad?.[key])
    const chosenInfo = wads.find((w) => w.path === chosen)
    if (pwads.length && !pwads.every((p) => fits(chosenInfo, p)) && candidates[0] && candidates[0].path !== chosen) {
      notify(NAME, `${pwads.map((w) => w.name).join(", ")} won't run on ${chosenInfo.name}. Using ${candidates[0].name} instead.`)
    }

    if (state.dialup) {
      showMessage([h("b", { text: "Dialing id Software BBS…" }), h("p", { class: "cd-dialup", text: "ATDT 1-800-DOOM-93\nCONNECT 14400/ARQ/V32/LAPM\nDownloading demons… 3 of 666" })])
      await modemNoise(signal)
      if (myRun !== run) return
      hideMessage()
    }

    const tried = []
    const attempt = async (i, lastError) => {
      const iwad = candidates[i]
      if (!iwad) {
        stopRun()
        showMessage(
          [
            h("b", { text: `Couldn't run ${pwads.map((w) => w.name).join(", ")}.` }),
            h("p", { text: `Tried ${tried.join(", ")}. None of them had what this add-on needs.` }),
            lastError ? h("pre", { text: lastError }) : undefined,
          ],
          [
            h("button", {
              text: "Remove Add-ons",
              onclick: () => {
                state.pwads = []
                start()
              },
            }),
            h("button", { text: "Setup…", onclick: showSetup }),
          ],
        )
        setStatus("Add-on failed")
        return
      }
      tried.push(iwad.name)
      if (i > 0) notify(NAME, `${candidates[i - 1].name} couldn't run ${pwads.map((w) => w.name).join(", ")}. Trying ${iwad.name}…`)
      await launch(iwad, pwads, key, (err) => attempt(i + 1, err))
    }
    await attempt(0)
  }

  async function launch(iwadInfo, pwadInfos, key, fallback) {
    stopRun()
    const myRun = run
    const iwad = iwadInfo.path
    currentIwad = iwad
    current = iwadInfo
    reachedLevel = false
    pwadKey = key
    const gm = game()
    const pwads = pwadInfos.map((w) => w.path)
    setStatus(`Loading ${basename(iwad)}…`)

    // Everything a run needs, fetched at the same time: the game page, the
    // engine, the IWAD and add-ons.
    keepWads([iwad, ...pwads])
    // doom.html says "cd-ready" as soon as bootDoom exists, without waiting
    // for the fonts and theme files that its load event waits for.
    const pageLoaded = new Promise((resolve) => {
      const done = () => {
        frame.removeEventListener("cd-ready", done)
        frame.removeEventListener("load", done)
        resolve()
      }
      frame.addEventListener("cd-ready", done)
      frame.addEventListener("load", done)
      frame.src = `${new URL("./doom.html", import.meta.url).href}?run=${Date.now()}`
    })
    const engineLoaded = loadEngine(current.game)
    const files = []
    const iwadFile = `/wads/${mountName(iwadInfo)}`
    const [iwadData, ...pwadData] = await Promise.all([readWad(iwad), ...pwads.map((p) => readWad(p).catch(() => undefined))])
    files.push({ path: iwadFile, data: iwadData })
    pwads.forEach((p, i) => {
      if (pwadData[i]) files.push({ path: `/wads/pwad/${basename(p)}`, data: pwadData[i] })
    })
    if (myRun !== run) return

    let cfg = new TextDecoder().decode((await readFileOrUndefined(cfgFile("cfg"))) ?? enc.encode(defaultCfgText()))
    let extra = new TextDecoder().decode((await readFileOrUndefined(cfgFile("extra"))) ?? enc.encode(extraCfgText()))
    cfg = setCfg(cfg, "joyb_speed", state.alwaysRun ? 29 : 2) // 29 = always run
    cfg = setCfg(cfg, "snd_musicdevice", state.music ? 3 : 0)
    extra = setCfg(extra, "fullscreen", 0)
    extra = setCfg(extra, "startup_delay", 0)
    extra = setCfg(extra, "force_software_renderer", 0)
    extra = setCfg(extra, "graphical_startup", 0) // Heretic/Hexen startup screens block in a browser
    extra = setCfg(extra, "show_endoom", 0)
    files.push({ path: `/cfg/${gm.cfg}`, data: enc.encode(cfg) })
    files.push({ path: `/cfg/${gm.extra}`, data: enc.encode(extra) })

    // saves
    const saveDir = saveDirFor(iwad)
    try {
      for (const p of fileIndex.readDir(normalizeDirname(saveDir), { absolute: true }) ?? []) {
        if (!gm.saves.test(p)) continue
        const data = await readFileOrUndefined(p)
        if (data) files.push({ path: `/saves/${basename(p)}`, data })
      }
    } catch {}
    if (myRun !== run) return

    const args = ["-iwad", iwadFile, "-config", `/cfg/${gm.cfg}`, "-extraconfig", `/cfg/${gm.extra}`, "-savedir", "/saves", "-window", "-nogui"]
    if (pwads.length) args.push("-file", ...pwads.map((p) => `/wads/pwad/${basename(p)}`))
    if (current.game === "hexen") args.push("-class", String(state.hexenClass ?? 0))
    if (state.episode > 0) {
      args.push("-skill", String(state.skill ?? 3))
      if (current.format === "map" || current.game === "hexen") args.push("-warp", String(state.map ?? 1))
      else {
        const ep = current.episodes.includes(state.episode) ? state.episode : current.episodes[0] ?? 1
        args.push("-warp", String(ep), String(Math.min(9, state.map ?? 1)))
      }
    } else if (state.skill) args.push("-skill", String(state.skill))
    if (state.fast) args.push("-fast")
    if (state.respawn) args.push("-respawn")
    if (state.nomonsters) args.push("-nomonsters")
    if (Number(state.turbo) > 100) args.push("-turbo", String(Math.min(255, Number(state.turbo))))
    if (!state.music) args.push("-nomusic")

    // fresh page for each run (started loading above)
    const [, engineFiles] = await Promise.all([pageLoaded, engineLoaded])
    if (myRun !== run) return

    const win = frame.contentWindow
    applyFilter()

    // Konami code and focus handling inside the game page
    let seq = 0
    win.addEventListener(
      "keydown",
      (e) => {
        const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
        seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
        if (seq === KONAMI.length) {
          seq = 0
          doKonami()
        }
        watch.idleSince = Date.now()
        if (bsodEl && !bsodEl.hidden && (e.key === " " || e.key === "Enter" || e.key === "e")) hideBsod()
      },
      true,
    )
    win.addEventListener("pointerdown", () => {
      hideBsod()
      watch.idleSince = Date.now()
    })

    const errors = []
    win.bootDoom({
      engine: current.game,
      engineJS: engineFiles.js,
      wasmBinary: engineFiles.wasm,
      files,
      args,
      print(text) {
        if (/Running emscripten_set_main_loop/.test(text)) {
          applyPack(state.pack)
          focusGame()
        }
      },
      printErr(text) {
        if (text?.trim()) errors.push(text.trim())
        if (errors.length > 20) errors.shift()
        if (/Error|not found|Bad |>= numlumps/i.test(text)) console.warn(`[${current.game}] ${text}`)
      },
      onReady(mod) {
        if (myRun !== run) return
        M = mod
        get = M.cwrap("w93_get", "number", ["number"])
        cheat = M.cwrap("w93_cheat", "number", ["number"])
        konamiFn = M.cwrap("w93_konami", "number", [])
        message = M.cwrap("w93_message", null, ["string"])
        setString = M.cwrap("w93_set_string", null, ["string", "string"])
        pauseFn = M.cwrap("w93_pause", "number", ["number"])
        lastSync = new Map()
        // files we put in ourselves don't need copying back
        for (const f of files) {
          try {
            const st = M.FS.stat(f.path)
            lastSync.set(f.path, `${f.path}:${+st.mtime}:${st.size}`)
          } catch {}
        }
        syncTimer = setInterval(() => syncOut().catch(() => {}), 3000)
        timers.add(syncTimer)
      },
      onExit(code, why) {
        if (myRun !== run) return
        const failed = code !== 0
        const detail = [why, ...errors.slice(-6)].filter(Boolean).join("\n")
        syncOut()
          .catch(() => {})
          .finally(() => {
            if (myRun !== run) return
            stopRun()
            if (failed && pwads.length && !reachedLevel) return fallback(detail)
            if (failed) {
              showMessage(
                [h("b", { text: `${gm.label} has performed an illegal operation and will be shut down.` }), h("pre", { text: detail })],
                [h("button", { text: "Restart", onclick: start }), h("button", { text: "Setup…", onclick: showSetup }), h("button", { text: "Close", onclick: () => app.dialogEl?.close?.() })],
              )
            } else safeToTurnOff()
          })
      },
    })
    setStatus(`${basename(iwad)}${pwads.length ? ` + ${pwads.map(basename).join(", ")}` : ""}`)
  }

  function safeToTurnOff() {
    msgEl.replaceChildren(
      h(
        "div",
        { class: "cd-safe" },
        h("p", { text: "It's now safe to turn off" }),
        h("p", { text: "your computer." }),
        h("div", { class: "cd-msg-buttons" }, h("button", { text: "Play again", onclick: start }), h("button", { text: "Close", onclick: () => app.dialogEl?.close?.() })),
      ),
    )
    msgEl.hidden = false
  }

  // MARK: actions
  async function openRomFolder() {
    try {
      const { explorer } = await import("../../../../42/ui/desktop/explorer.js")
      await fs.writeDir(ROM_DIR).catch(() => {})
      explorer(ROM_DIR)
    } catch (err) {
      say(`Couldn't open ${ROM_DIR}: ${err?.message ?? err}`)
    }
  }

  async function browseWad() {
    try {
      const { filePickerOpen } = await import("../../../../42/ui/desktop/explorer.js")
      const res = await filePickerOpen(ROM_DIR, { types: [{ description: "Doom WAD", accept: { "application/x-doom": [".wad"] } }] })
      const path = res?.selection?.[0] ?? (Array.isArray(res) ? res[0] : undefined)
      if (typeof path === "string") await openWad(path)
    } catch (err) {
      say(`Couldn't open that file: ${err?.message ?? err}`)
    }
  }

  async function openWad(path) {
    const info = await wadKind(path)
    if (!info) {
      say(`"${basename(path)}" isn't a Doom WAD. It might be a regular file pretending. Files do that.`)
      return
    }
    if (info.kind === "IWAD") {
      state.iwad = path
      state.pwads = []
    } else {
      // a PWAD goes on top of the current IWAD
      state.pwads = [...new Set([...(state.pwads ?? []), path])]
    }
    state.setupDone = true
    start()
  }

  async function screenshot() {
    const canvas = frame?.contentDocument?.querySelector("canvas")
    if (!canvas || !M) return say("Nothing to take a picture of. Start a game first.")
    const win = frame.contentWindow
    // read the WebGL canvas right after Doom draws a frame
    const blob = await new Promise((resolve) => win.requestAnimationFrame(() => canvas.toBlob(resolve, "image/png")))
    if (!blob) return say("The screenshot came out blank. Doom is camera-shy.")
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")
    const path = `${SHOT_DIR}doom-${stamp}.png`
    await fs.write(path, blob)
    unlock("screenshot")
    notify("📷 Screenshot saved", path)
  }

  function togglePause(force) {
    if (!pauseFn) return
    pauseFn(force ? 1 : 0)
  }

  // MARK: setup screen (a parody of Chocolate Doom's setup.exe)
  async function showSetup() {
    const wads = await listWads()
    const iwads = wads.filter((w) => w.kind === "IWAD").sort(byPreference)
    const pwadList = wads.filter((w) => w.kind === "PWAD")
    const infoOf = (path) => iwads.find((w) => w.path === path) ?? { game: "doom", format: "exmy", episodes: [1, 2, 3, 4], mapCount: 9 }

    const field = (label, control) => h("label", { class: "cd-row" }, h("span", { text: label }), control)
    const options = (list, value) => list.map(([v, l]) => h("option", { value: String(v), text: l, selected: String(v) === String(value) }))
    const select = (name, list, value) => h("select", { name }, options(list, value))
    const check = (name, label, checked) => h("label", { class: "cd-check" }, h("input", { type: "checkbox", name, checked: Boolean(checked) }), label)

    const gameName = { doom: "Doom", heretic: "Heretic", hexen: "Hexen" }
    const iwadSel = select(
      "iwad",
      iwads.length ? iwads.map((w) => [w.path, `${w.name}  [${gameName[w.game]}${w.format === "map" && w.game === "doom" ? " II" : ""}, ${(w.size / 1048576).toFixed(1)} MB]`]) : [["", "(none found)"]],
      preferredIwad(wads, state.iwad),
    )

    // rows that depend on the chosen IWAD: skill names, episodes, maps, class
    const skillSel = h("select", { name: "skill" })
    const epSel = h("select", { name: "episode" })
    const mapSel = h("select", { name: "map" })
    const classRow = field("Class", select("hexenClass", GAMES.hexen.classes, state.hexenClass ?? 0))
    const pwadBox = h("div", { class: "cd-pwads" })
    const pwadNote = h("p", { class: "cd-dim" })
    const refresh = () => {
      const info = infoOf(iwadSel.value)
      const gm = GAMES[info.game]
      const mapStyle = info.format === "map" || info.game === "hexen"
      const keep = (sel, fallback) => (sel.value === "" ? fallback : sel.value)
      skillSel.replaceChildren(...options(gm.skills, keep(skillSel, state.skill)))
      const eps = mapStyle ? [[1, "Warp to map…"]] : (info.episodes.length ? info.episodes : [1]).map((e) => [e, `Episode ${e}${gm.episodes[e] ? `: ${gm.episodes[e]}` : ""}`])
      epSel.replaceChildren(...options([[0, "Title screen (no warp)"], ...eps], keep(epSel, state.episode)))
      const maps = mapStyle ? Math.max(info.game === "hexen" ? 40 : 32, 1) : 9
      mapSel.replaceChildren(...options(Array.from({ length: maps }, (_, i) => [i + 1, mapStyle ? `MAP${String(i + 1).padStart(2, "0")}` : `Map ${i + 1}`]), keep(mapSel, state.map)))
      classRow.hidden = info.game !== "hexen"
      // add-ons: show which ones fit this IWAD
      const checked = new Set([...pwadBox.querySelectorAll("input:checked")].map((i) => i.name.slice(5)))
      const first = !pwadBox.childElementCount
      pwadBox.replaceChildren(
        ...pwadList.map((w) => {
          const ok = fits(info, w)
          const label = `${w.name}${w.format ? ` (${w.game === "hexen" ? "Hexen" : w.format === "map" ? "MAPxx" : "ExMy"})` : ""}${ok ? "" : " - needs another IWAD"}`
          return check(`pwad:${w.path}`, label, first ? state.pwads?.includes(w.path) : checked.has(w.path))
        }),
      )
      pwadNote.textContent = pwadList.length ? "Add-ons that need another IWAD switch to one that fits, and fall back to the next if it fails." : `No PWADs in ${ROM_DIR}`
    }
    iwadSel.addEventListener("change", refresh)

    const form = h(
      "form",
      { class: "cd-setup-form" },
      h("h2", { text: "Chocolate Doom 93 Setup" }),
      h("p", { class: "cd-setup-sub", text: "Doom, Heretic and Hexen. Use the mouse. Or don't. We can't stop you." }),
      h("fieldset", {}, h("legend", { text: "Game" }), field("IWAD", iwadSel), classRow, field("Skill", skillSel), field("Start at", epSel), field("Map", mapSel)),
      h("fieldset", {}, h("legend", { text: "Add-ons (PWADs)" }), pwadBox, pwadNote),
      h(
        "fieldset",
        {},
        h("legend", { text: "Gameplay" }),
        check("fast", "Fast monsters (they had coffee)", state.fast),
        check("respawn", "Respawning monsters (they unionized)", state.respawn),
        check("nomonsters", "No monsters (they're on strike)", state.nomonsters),
        check("alwaysRun", "Always run", state.alwaysRun),
        field("Turbo", select("turbo", [[100, "100% (normal)"], [150, "150% (espresso)"], [200, "200% (Mountain Dew)"], [255, "255% (8-bit overflow)"]], state.turbo)),
      ),
      h(
        "fieldset",
        {},
        h("legend", { text: "Windows 93.11 Extras" }),
        field("Game text", select("pack", Object.entries(PACKS).map(([id, p]) => [id, `${p.label}${id === "off" ? "" : " (Doom only)"}`]), state.pack)),
        field("Video filter", select("filter", Object.entries(FILTERS).map(([id, f]) => [id, f.label]), state.filter)),
        check("clippy", "Clippy assistant", state.clippy),
        check("bsod", "Blue screen when you die", state.bsod),
        check("dialup", "Connect via dial-up first (authentic loading)", state.dialup),
        check("music", "Music (OPL3, the good stuff)", state.music),
      ),
      h(
        "div",
        { class: "cd-setup-buttons" },
        h("button", { type: "submit", text: "Launch" }),
        h("button", { type: "button", text: "Browse for WAD…", onclick: browseWad }),
        h("button", { type: "button", text: "Open ROM Folder", onclick: openRomFolder }),
        h("button", { type: "button", text: "Cancel", onclick: () => ((setupEl.hidden = true), focusGame()) }),
      ),
    )
    refresh()

    form.addEventListener("submit", (e) => {
      e.preventDefault()
      const data = new FormData(form)
      state.iwad = data.get("iwad") || state.iwad
      state.skill = Number(data.get("skill"))
      state.episode = Number(data.get("episode"))
      state.map = Number(data.get("map"))
      state.hexenClass = Number(data.get("hexenClass") ?? 0)
      state.turbo = Number(data.get("turbo"))
      state.pack = data.get("pack")
      state.filter = data.get("filter")
      for (const k of ["fast", "respawn", "nomonsters", "alwaysRun", "clippy", "bsod", "dialup", "music"]) state[k] = data.has(k)
      state.pwads = [...data.keys()].filter((k) => k.startsWith("pwad:")).map((k) => k.slice(5))
      state.setupDone = true
      start()
    })

    releaseMouse()
    setupEl.replaceChildren(form)
    setupEl.hidden = false
  }

  // MARK: help
  function controlsHelp() {
    say(
      "%md **Controls**  \n" +
        "Move: **Arrows** or **W A S D** · Turn: **mouse** or **← →**  \n" +
        "Fire: **Space** or **left click** · Open doors: **E** or **right click**  \n" +
        "Run: **Shift** (or Options > Always Run) · Weapons: **1–7**, **Q / R**  \n" +
        "Map: **Tab** · Menu: **Esc** · Save / Load: **F2 / F3** · Quick save: **F6**  \n\n" +
        "**Heretic and Hexen**  \n" +
        "Inventory: **[ ]** to pick, **Enter** to use · Fly up / down: **Page Up / Insert**  \n" +
        "Look up / down: **Page Down / Delete**, **End** to center · Jump (Hexen): **/**  \n\n" +
        "Click the game to capture the mouse, **Esc** to let it go.  \n" +
        "Saves are copied to `~/saves/chocolate-doom/` so they survive a reboot.  \n\n" +
        "_There may or may not be a code. ↑↑↓↓…_",
    )
  }

  function achievementsList() {
    const got = state.achievements ?? {}
    const lines = Object.entries(ACHIEVEMENTS).map(([id, [title, text]]) => `${got[id] ? "🏆" : "🔒"} **${title}**: ${got[id] ? text : "???"}`)
    const n = Object.keys(got).filter((k) => ACHIEVEMENTS[k]).length
    say(`%md **${n} of ${Object.keys(ACHIEVEMENTS).length} achievements**  \nDeaths this install: ${state.deaths ?? 0}\n\n${lines.join("  \n")}`, { label: "Achievements" })
  }

  // MARK: menubar
  const item = (label, action, extra = {}) => app.registerAction({ label, action, ...extra })
  const toggle = (name, label, key, after) => ({
    tag: "checkbox",
    name: `cd-${name}`,
    label,
    checked: () => Boolean(state[key]),
    value: () => Boolean(state[key]),
    action: () => {
      state[key] = !state[key]
      after?.()
    },
  })

  app.menubar = [
    {
      label: "Game",
      content: [
        item("Setup…", showSetup),
        item("Restart", start),
        "---",
        item("Open WAD…", browseWad),
        { label: "Open ROM Folder", action: openRomFolder },
        {
          label: "Remove Add-ons",
          action: () => {
            state.pwads = []
            start()
          },
        },
        "---",
        item("Save Screenshot", screenshot),
        {
          label: "Open Saves Folder",
          action: async () => {
            const { explorer } = await import("../../../../42/ui/desktop/explorer.js")
            explorer(saveDirFor(currentIwad || state.iwad || "doom"))
          },
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Options",
      content: [
        {
          label: "Game Text (Doom)",
          content: () =>
            Object.entries(PACKS).map(([id, p]) => ({
              tag: "radio",
              name: "cd-pack",
              value: id,
              label: p.label,
              checked: () => state.pack === id,
              action: () => {
                state.pack = id
                if (current.game !== "doom" && id !== "off") notify(NAME, `Text packs rewrite Doom's text. ${game().label} keeps its own words for now.`)
                applyPack(id)
                focusGame()
              },
            })),
        },
        {
          label: "Video Filter",
          content: Object.entries(FILTERS).map(([id, f]) => ({
            tag: "radio",
            name: "cd-filter",
            value: id,
            label: f.label,
            checked: () => state.filter === id,
            action: () => {
              state.filter = id
              applyFilter()
              focusGame()
            },
          })),
        },
        toggle("smooth", "Smooth Scaling (blurry, like a VHS)", "smooth", applyFilter),
        "---",
        toggle("clippy", "Clippy Assistant", "clippy", () => !state.clippy && hideClippy()),
        toggle("bsod", "Blue Screen on Death", "bsod"),
        toggle("dialup", "Dial-up Loading", "dialup"),
        toggle("status", "Status Bar", "statusBar", () => (statusEl.hidden = !state.statusBar)),
        toggle("pause", "Pause When Inactive", "pauseInactive"),
        "---",
        toggle("music", "Music (restarts)", "music", start),
        toggle("run", "Always Run (restarts)", "alwaysRun", start),
      ],
    },
    {
      label: "Cheats",
      // labels follow the game that's running
      content: () => [
        ...game().cheats.map((label, n) => ({ label, action: () => doCheat(n) })),
        "---",
        { label: "Ask Clippy for Help", action: () => tip("start", {}, { force: true, button: ["Make me invincible", () => doCheat(0)] }) },
      ],
    },
    {
      label: "Help",
      content: [
        item("Controls", controlsHelp),
        { label: "Achievements…", action: achievementsList },
        "---",
        app.menus.about(),
      ],
    },
  ]

  // MARK: open files from Explorer
  app.on("decode", async (fileAgent) => {
    if (fileAgent?.path) await openWad(fileAgent.path)
  })

  // MARK: build
  function build(el) {
    root = el
    root.append(h("style", { text: CSS }))
    frame = h("iframe", { class: "cd-frame", title: "Doom", allow: "autoplay; fullscreen; gamepad" })
    overlays = h("div", { class: "cd-overlays" })
    clippyEl = h(
      "div",
      { class: "cd-clippy", hidden: true },
      h("div", { class: "cd-clippy-bubble" }, h("div", { class: "cd-clippy-text" }), h("div", { class: "cd-clippy-buttons" })),
      h("div", { class: "cd-clippy-body", "aria-hidden": "true", text: "📎" }),
    )
    bsodEl = h(
      "div",
      { class: "cd-bsod", hidden: true, onclick: () => (hideBsod(), focusGame()) },
      h("div", { class: "cd-bsod-title" }, h("span", { text: "DOOM" })),
      h("pre", { class: "cd-bsod-body" }),
      h("div", { class: "cd-bsod-foot", text: "Press any key to continue _" }),
    )
    msgEl = h("div", { class: "cd-msg", hidden: true })
    setupEl = h("div", { class: "cd-setup", hidden: true })
    stage = h("div", { class: "cd-stage" }, frame, h("div", { class: "cd-scanlines" }), overlays, bsodEl, clippyEl, msgEl, setupEl)
    statusEl = h("div", { class: "cd-status", hidden: !state.statusBar }, h("span", { class: "cd-status-text", text: "" }))
    root.append(stage, statusEl)

    every(250, tick)

    // pause when the window isn't the active one
    const onActive = () => {
      if (state.pauseInactive && watch.autoPaused) {
        watch.autoPaused = false
        togglePause(false)
      }
      focusGame()
    }
    const onInactive = () => {
      if (state.pauseInactive && ingame && !watch.autoPaused && !get?.(7)) {
        watch.autoPaused = true
        togglePause(true)
      }
    }
    const watchActive = () => {
      const dialogEl = app.dialogEl
      if (!dialogEl) return
      let wasActive = dialogEl.hasAttribute("active")
      const mo = new MutationObserver(() => {
        const active = dialogEl.hasAttribute("active")
        if (active === wasActive) return
        wasActive = active
        if (active) onActive()
        else onInactive()
      })
      mo.observe(dialogEl, { attributes: true, attributeFilter: ["active"] })
      signal?.addEventListener("abort", () => mo.disconnect())
    }
    if (app.dialogEl) watchActive()
    else app.once?.("ready", watchActive)
    stage.addEventListener("pointerdown", () => focusGame())

    // first run: show the setup screen, after that go straight to the game
    queueMicrotask(async () => {
      if (!state.setupDone) await showSetup()
      else start()
    })
  }

  return {
    tag: "div",
    class: { "cd-root": true },
    created(el) {
      build(el)
    },
  }
}
