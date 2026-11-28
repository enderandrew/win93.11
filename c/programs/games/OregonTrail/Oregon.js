// Oregon Trail for Windows 93.11: a window onto the live game at
// enderandrew.com/oregon-trail, so updates to the site show up here too.

const GAME_URL = "https://enderandrew.com/oregon-trail/"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

const DEATHS = [
  "dysentery",
  "cholera",
  "Bieber Fever",
  "a snakebite",
  "typhoid",
  "measles",
  "exhaustion",
  "a broken arm",
  "drowning while fording the river",
  "a Windows 93.11 update",
  "reading the Terms of Service",
  "Clippy's advice",
]
// The game keeps its own trophies (AchievementManager, saved in localStorage
// as "oregon_achievements"); each one is passed on to Windows 93.11 as
// "oregon.<id>" (the list is in 42/api/os/achievements/catalog.js).
const STORAGE_KEY = "oregon_achievements"
const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)

function savedUnlocks(storage) {
  try {
    return JSON.parse(storage.getItem(STORAGE_KEY))?.unlocked ?? []
  } catch {
    return []
  }
}

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "Oregon Trail") {
  try {
    const dialog = await import("/42/ui/layout/dialog.js")
    await dialog.alert(message, { label })
  } catch {
    window.alert(message)
  }
}

/**
 * @param {import("/42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  let insured = false
  const known = new Set() // game trophies already passed on

  // announce: false for trophies earned before (or outside) Windows 93.11
  async function passOn(ids, announce) {
    const achievements = await achievementsReady
    if (!achievements) return
    for (const id of ids) {
      if (known.has(id)) continue
      known.add(id)
      achievements.unlock("oregon." + id, announce ? {} : { quiet: true })
    }
  }

  // Same origin, so the game's localStorage is ours too: catch trophies even if
  // the game can't be reached directly (and the ones from before this update).
  passOn(savedUnlocks(localStorage), false)
  window.addEventListener(
    "storage",
    (e) => {
      if (e.key === STORAGE_KEY) passOn(savedUnlocks(localStorage), true)
    },
    { signal: app.signal },
  )

  // Hook the game's AchievementManager: Windows 93.11 shows the toast and
  // plays the sound, so the game's own popup steps aside.
  async function bridgeAchievements(win) {
    let manager
    try {
      manager = win.eval("typeof AchievementManager === 'object' ? AchievementManager : null")
    } catch {}
    if (!manager || manager.__w93) return
    manager.__w93 = true
    passOn(manager.data?.unlocked ?? [], false)
    if (!(await achievementsReady)) return // no W93 achievements: leave the game as it is
    const unlock = manager.unlock
    manager.unlock = function (id, title) {
      const isNew = !this.data.unlocked.includes(id)
      const result = unlock.call(this, id, title)
      if (isNew) passOn([id], true)
      return result
    }
    manager.notify = () => {}
  }

  // Same origin, so the game page can be wired up from here without editing
  // it: load W93's core so its mixer hears the game, and listen for Konami.
  function wireUp() {
    let win
    let doc
    try {
      win = iframe.contentWindow
      doc = iframe.contentDocument
    } catch {
      return // not same origin (moved?): the game still plays, just unmixed
    }
    if (!doc) return

    bridgeAchievements(win)

    if (!doc.querySelector('script[src="/42/core.js"]')) {
      const script = doc.createElement("script")
      script.src = "/42/core.js"
      doc.head.append(script)
    }

    let seq = 0
    win.addEventListener(
      "keydown",
      (e) => {
        const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
        seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
        if (seq < KONAMI.length) return
        seq = 0
        new Audio(KONAMI_SOUND).play().catch(() => {})
        alert("KONAMI CODE!\n\n+30 lives. Your party may now die of dysentery 30 additional times.", "Cheat Activated")
      },
      true,
    )
  }

  const reload = () => iframe && (iframe.src = GAME_URL)

  app.menubar = [
    {
      label: "Game",
      content: [
        { label: "Reload", action: reload },
        { label: "Open in New Tab", action: () => window.open(GAME_URL, "_blank", "noopener") },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Trail",
      content: [
        {
          label: "Check Party Health…",
          action: () => alert(`Your party has died of ${pick(DEATHS)}.\n\nThey were fine a minute ago. That's the trail for you.`),
        },
        {
          label: "Ford the River (Windows Edition)…",
          action: () =>
            alert(
              "You attempt to ford the river.\n\nYour wagon has performed an illegal operation and will be shut down.\n\nLost: 2 oxen, 1 axle, 600 lbs of bacon, and your unsaved progress.",
              "River Crossing",
            ),
        },
        {
          tag: "checkbox",
          label: "Dysentery Insurance ($9.99/month)",
          value: () => insured,
          action: (e, target) => {
            insured = target.checked
            alert(
              insured
                ? "Thank you for enrolling in Dysentery Insurance!\n\nCoverage begins after your party dies of dysentery. Claims take 6–8 months by covered wagon."
                : "Dysentery Insurance cancelled. A cancellation fee of 1 ox has been charged.",
              "Pioneer Mutual",
            )
          },
        },
        {
          label: "Hunt for Food…",
          action: () => alert("You shot 2,000 lbs of buffalo.\n\nYou can carry 100 lbs back to the wagon. The rest is now a screen saver."),
        },
        "---",
        {
          label: "Write a Tombstone…",
          action: async () => {
            let text
            try {
              const { prompt } = await import("/42/ui/layout/dialog.js")
              text = await prompt("Epitaph:", { label: "Here Lies…", value: "pepperoni and cheese" })
            } catch {
              text = window.prompt("Epitaph:", "pepperoni and cheese")
            }
            if (text) alert(`Here lies a pioneer.\n\n"${text}"\n\nDied of ${pick(DEATHS)}.`, "Tombstone")
          },
        },
      ],
    },
    {
      label: "Help",
      content: [app.menus.about()],
    },
  ]

  return {
    tag: "iframe",
    src: GAME_URL,
    allow: "autoplay; fullscreen; gamepad",
    style: "width:100%; height:100%; border:0; display:block; background:#000",
    created(el) {
      iframe = el
      // every load, including Reload
      el.addEventListener("load", wireUp)
    },
  }
}