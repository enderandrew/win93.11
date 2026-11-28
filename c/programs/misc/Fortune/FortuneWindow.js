// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)
const achieve = (method, ...args) => achievementsReady.then((a) => a?.[method]?.(...args)).catch(() => {})

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_FORTUNE =
  "A secret fortune, for those who know the code:\n\nYou will live a long life with 30 extra lives.\n\nLucky numbers: ↑ ↑ ↓ ↓ ← → ← → B A"

// Change Luck: it only ever goes one way
const LUCK = [
  "Luck changed. It is now worse.",
  "Luck changed. A butterfly in Brazil flapped its wings. You will now miss every bus for a week.",
  "Your wish has been granted by a monkey's paw. You are now luckier. One finger curls. Your socks will always be slightly damp.",
  "Luck redistributed. Everyone else on Earth just got a little luckier. Everyone.",
  "Your D&D character's Luck stat has gone down by 2. Your Dungeon Master is laughing.",
  "Luck changed from 'bad' to 'bad, but with more paperwork.'",
  "You broke a mirror trying to change your luck. That's seven more years.",
  "Your luck has been upgraded to Luck 2.0. It has more features and crashes more often.",
  "Your four-leaf clover has been recalled by the manufacturer.",
  "Luck changed. Somewhere, a black cat just crossed your path on purpose.",
  "Your luck is now perfect. Unfortunately, it only applies to Tuesdays in leap years.",
  "Luck change request denied. Please try again after a full moon, a meteor shower and a nap.",
]

const REPORTS = [
  "Your complaint has been forwarded to the cookie. The cookie has crumbled under the pressure.",
  "Thank you for your feedback. The fortune stands by its prediction.",
  "Report filed. A team of trained fortune tellers will get back to you. They already know what you'll say.",
  "Inaccurate? Give it time. Fortunes are like fine wine and bad decisions.",
]

const PREMIUM = [
  "Fortune+ Premium: $9.93/month.\n\n• Ad-free destiny\n• Fortunes delivered 4 minutes before they come true\n• Lucky numbers that are actually lucky (not guaranteed)\n\nYou cannot afford this. Your previous fortune could have told you that.",
]

// Fortune Endings: added to the end of every fortune. Pick one.
const ENDINGS = [
  ["", "No Ending"],
  ["in bed", "…in Bed"],
  ["except in bed", "…except in Bed"],
  ["allegedly", "…Allegedly"],
  ["in Minecraft", "…in Minecraft"],
  ["according to Wikipedia", "…According to Wikipedia"],
  ["in accordance with local regulations", "…in Accordance with Local Regulations"],
  ["but not on Mondays", "…but Not on Mondays"],
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

// Windows 93.11's own alert box, or the browser's if that can't load
async function alert(message) {
  try {
    const dialog = await import("/42/ui/layout/dialog.js")
    await dialog.alert({ tag: "div", style: "white-space: pre-wrap; line-height: 1.45", content: message }, { label: "Fortune 93" })
  } catch {
    window.alert(message)
  }
}

/**
 * @param {import("42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  app.on("ready", () => {
    iframe = app.el.querySelector("iframe")
    iframe?.addEventListener("load", wireUp)
    wireUp()
  })

  // the cookie page is on the same site: count its cookies, listen for Konami
  function wireUp() {
    let win
    try {
      win = iframe?.contentWindow
      if (!win || win.__w93) return
      win.__w93 = true
    } catch {
      return
    }
    const wrap = (name, after) => {
      const fortune = win.fortune
      if (typeof fortune?.[name] !== "function") return
      const original = fortune[name]
      fortune[name] = function (...args) {
        const result = original.apply(this, args)
        after()
        return result
      }
    }
    wrap("oldCookie", () => achieve("unlock", "fortune.old"))
    wrap("setEnding", () => {
      const ending = win.fortune?.ending?.() ?? ""
      if (ending) achieve("collect", "fortune.endings", ending)
    })
    let seq = 0
    win.addEventListener(
      "keydown",
      (e) => {
        const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
        seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
        if (seq < KONAMI.length) return
        seq = 0
        achieve("unlock", "fortune.konami")
        new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg").play().catch(() => {})
        alert(KONAMI_FORTUNE)
      },
      true,
    )
  }

  // every cookie the page opens is saved in "fortune.seen" (same origin, so a
  // storage event reaches this window)
  let seenBefore = seenCount()
  function seenCount() {
    try {
      return (JSON.parse(localStorage.getItem("fortune.seen")) || []).length
    } catch {
      return 0
    }
  }
  window.addEventListener(
    "storage",
    (e) => {
      if (e.key !== "fortune.seen") return
      const now = seenCount()
      if (now > seenBefore || now === 1) achieve("increment", "fortune.cookies")
      seenBefore = now
    },
    { signal: app.signal },
  )

  // the cookie page (index.html) and its controls
  const cookie = () => iframe?.contentWindow?.fortune

  app.menubar = [
    {
      label: "File",
      content: [
        app.registerAction({
          label: "New Cookie",
          shortcut: "F2",
          action: () => cookie()?.newCookie(),
        }),
        {
          label: "Old Cookie",
          action: () => cookie()?.oldCookie(),
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Fortune 93",
      content: [
        {
          tag: "checkbox",
          name: "sound",
          label: "Sound",
          value: () => cookie()?.sound() ?? true,
          action: (e, target) => cookie()?.setSound(target.checked),
        },
        {
          label: "Fortune Endings",
          content: ENDINGS.map(([value, label]) => ({
            tag: "radio",
            name: "ending",
            value: value || "none",
            label,
            checked: () => (cookie()?.ending() ?? "") === value,
            onchange: () => cookie()?.setEnding(value),
          })),
        },
        "---",
        {
          label: "Change Luck",
          action: () => {
            achieve("increment", "fortune.luck")
            alert(pick(LUCK))
          },
        },
        {
          label: "Read Fortune Aloud",
          action: () => {
            const text = cookie()?.currentText()
            if (!text) return alert("Open a cookie first. Even a psychic needs something to read.")
            achieve("unlock", "fortune.aloud")
            if (!("speechSynthesis" in window)) return alert(text)
            const voice = new SpeechSynthesisUtterance(text)
            voice.rate = 0.85
            voice.pitch = 0.8
            speechSynthesis.cancel()
            speechSynthesis.speak(voice)
          },
        },
        {
          label: "Report Inaccurate Fortune…",
          action: () => {
            achieve("unlock", "fortune.report")
            alert(pick(REPORTS))
          },
        },
        {
          label: "Upgrade to Fortune+ Premium…",
          action: () => {
            achieve("unlock", "fortune.premium")
            alert(pick(PREMIUM))
          },
        },
      ],
    },
    {
      label: "Help",
      content: [app.menus.about()],
    },
  ]
}
