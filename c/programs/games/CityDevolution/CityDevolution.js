// City Devolution for Windows 93.11: a window onto the live game at
// enderandrew.com/city-evolution (LinCity-NG / City Evolution, compiled to
// WebAssembly), so updates to the site show up here too.
//
// Achievements: the game is C++, so it can't report anything itself. But it's
// on the same site, so this window can read what the game saves: its saves
// (and autosaves) live in IndexedDB ("/home/web_user"), as gzipped XML with the
// city's totals. Every so often we read the newest one and hand out
// "citydevolution.<name>" achievements (see 42/api/os/achievements/catalog.js).

const GAME_URL = location.hostname === "enderandrew.com" ? "/city-evolution/" : "https://enderandrew.com/city-evolution/"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"
const DB_NAME = "/home/web_user"
const DAYS_PER_YEAR = 360 // LinCity's calendar
const POLL_MS = 20000

const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)
const achieve = (method, id, ...args) => achievementsReady.then((a) => a?.[method]?.("citydevolution." + id, ...args)).catch(() => {})

async function alert(message, label = "City Devolution") {
  try {
    const dialog = await import("/42/ui/layout/dialog.js")
    await dialog.alert(message, { label })
  } catch {
    window.alert(message)
  }
}

/* ---------------- reading the saves ---------------- */

// open the game's IndexedDB without creating it if the game never ran
async function openSaves() {
  try {
    if (indexedDB.databases) {
      const list = await indexedDB.databases()
      if (!list.some((d) => d.name === DB_NAME)) return null
    }
  } catch {}
  return new Promise((resolve) => {
    let req
    try {
      req = indexedDB.open(DB_NAME)
    } catch {
      return resolve(null)
    }
    req.onupgradeneeded = () => {
      // it didn't exist: don't leave an empty one behind for the game to trip on
      req.transaction.abort()
    }
    req.onsuccess = () => {
      const db = req.result
      if (!db.objectStoreNames.contains("FILE_DATA")) {
        db.close()
        return resolve(null)
      }
      resolve(db)
    }
    req.onerror = (e) => {
      e.preventDefault?.()
      resolve(null)
    }
  })
}

// the newest saved game (autosave or not): { path, time, bytes }
async function newestSave() {
  const db = await openSaves()
  if (!db) return null
  try {
    return await new Promise((resolve) => {
      const out = []
      const tx = db.transaction("FILE_DATA", "readonly")
      const req = tx.objectStore("FILE_DATA").openCursor()
      req.onsuccess = () => {
        const cur = req.result
        if (!cur) {
          out.sort((a, b) => b.time - a.time)
          return resolve(out[0] ?? null)
        }
        const path = String(cur.key)
        const v = cur.value
        if (/\.scn(\.gz)?$/i.test(path) && v?.contents) {
          out.push({ path, time: +new Date(v.timestamp) || 0, bytes: v.contents })
        }
        cur.continue()
      }
      req.onerror = () => resolve(null)
    })
  } finally {
    db.close()
  }
}

async function readText(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  const gz = u8[0] === 0x1f && u8[1] === 0x8b
  if (!gz) return new TextDecoder().decode(u8)
  const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"))
  return new Response(stream).text()
}

// a number from the save, whether it's stored as <name>42</name> or name="42"
function reader(text) {
  const doc = new DOMParser().parseFromString(text, "application/xml")
  const ok = !doc.querySelector("parsererror")
  return (name) => {
    if (ok) {
      const el = doc.getElementsByTagName(name)[0]
      if (el) {
        const v = el.getAttribute("value") ?? el.textContent
        if (v !== null && v.trim() !== "" && !isNaN(v)) return Number(v)
      }
      const attr = doc.querySelector(`[${CSS.escape(name)}]`)
      if (attr && !isNaN(attr.getAttribute(name))) return Number(attr.getAttribute(name))
    }
    const m = text.match(new RegExp(`<${name}>\\s*(-?[\\d.]+)\\s*<|\\b${name}\\s*=\\s*"(-?[\\d.]+)"`))
    return m ? Number(m[1] ?? m[2]) : undefined
  }
}

let lastSaveTime = 0

async function checkSaves() {
  const save = await newestSave().catch(() => null)
  if (!save || save.time === lastSaveTime) return
  lastSaveTime = save.time
  let text
  try {
    text = await readText(save.bytes)
  } catch {
    return
  }
  const get = reader(text)

  achieve("unlock", "saved")
  if (/autosave/i.test(save.path)) achieve("unlock", "autosave")

  const pop = get("max_pop_ever") ?? get("population")
  const money = get("total_money")
  const days = get("total_time")
  const rockets = get("rockets_launched")
  const goodRockets = get("rockets_launched_success")
  const evacuated = get("total_evacuated")
  const births = get("total_births")
  const starved = get("starve_deaths_total")
  const polluted = get("pollution_deaths_total")

  if (pop !== undefined) achieve("progress", "population", Math.floor(pop))
  if (money !== undefined) {
    achieve("progress", "money", Math.floor(money))
    if (money < 0) achieve("unlock", "debt")
    if (money <= -1000000) achieve("unlock", "megadebt")
  }
  if (days !== undefined) achieve("progress", "years", Math.floor(days / DAYS_PER_YEAR))
  if (births !== undefined) achieve("progress", "births", Math.floor(births))
  if (rockets > 0) achieve("unlock", "rocket")
  if (rockets > (goodRockets ?? 0)) achieve("unlock", "crash")
  if (goodRockets > 0) achieve("unlock", "launch")
  if (evacuated !== undefined) achieve("progress", "evacuated", Math.floor(evacuated))
  if (starved >= 100) achieve("unlock", "famine")
  if (polluted >= 100) achieve("unlock", "smog")
  if (get("sustain_flag") > 0) achieve("unlock", "sustainable")
  // everyone evacuated: the rocket ending
  if (get("game_end") > 0 && evacuated > 0) achieve("unlock", "won")
}

/* ---------------- the app ---------------- */

/**
 * @param {import("/42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  let playStarted = 0
  let playMinutes = 0

  // minutes of actual play (the game started, the window still open)
  const clock = setInterval(() => {
    if (!playStarted || document.hidden) return
    playMinutes++
    achieve("progress", "minutes", playMinutes)
  }, 60000)

  const poll = setInterval(checkSaves, POLL_MS)
  checkSaves() // cities from before (or from the site) count too
  app.signal?.addEventListener("abort", () => {
    clearInterval(clock)
    clearInterval(poll)
    checkSaves()
  })

  function wireUp() {
    let win
    let doc
    try {
      win = iframe.contentWindow
      doc = iframe.contentDocument
    } catch {
      return // not the same site any more: the game still plays, without achievements
    }
    if (!doc || win.__w93) return
    win.__w93 = true

    if (!doc.querySelector('script[src="/42/core.js"]')) {
      const script = doc.createElement("script")
      script.src = "/42/core.js"
      doc.head.append(script)
    }

    doc.getElementById("play")?.addEventListener("click", () => {
      playStarted = Date.now()
      achieve("unlock", "play")
    })

    let seq = 0
    win.addEventListener(
      "keydown",
      (e) => {
        const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
        seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
        if (seq < KONAMI.length) return
        seq = 0
        achieve("unlock", "konami")
        new Audio(KONAMI_SOUND).play().catch(() => {})
        alert(
          "KONAMI CODE!\n\nThe city council has approved a $30,000,000 bailout.\n\nIt was immediately spent on a commemorative statue of the city council.",
          "Emergency Bailout",
        )
      },
      true,
    )
  }

  const reload = () => {
    if (!iframe) return
    playStarted = 0
    iframe.src = GAME_URL
  }

  app.menubar = [
    {
      label: "Game",
      content: [
        { label: "Reload", action: reload },
        { label: "Check Achievements Now", action: () => checkSaves() },
        { label: "Open in New Tab", action: () => window.open(GAME_URL, "_blank", "noopener") },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "About Achievements…",
          action: () =>
            alert(
              "City Devolution can't tell Windows 93.11 what's happening in your city directly.\n\nInstead, Windows 93.11 reads your saved games (including autosaves) every 20 seconds. Save often, devolve often.",
            ),
        },
        app.menus.about(),
      ],
    },
  ]

  return {
    tag: "iframe",
    src: GAME_URL,
    allow: "autoplay; fullscreen; gamepad",
    style: "width:100%; height:100%; border:0; display:block; background:#000",
    created(el) {
      iframe = el
      el.addEventListener("load", wireUp)
    },
  }
}
