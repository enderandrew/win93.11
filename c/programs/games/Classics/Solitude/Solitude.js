// Game types — keep in sync with VARIANTS in script.js
const KLONDIKE = [
  ["klondike-1", "Draw 1"],
  ["klondike-3", "Draw 3"],
  ["klondike-4", "Draw 4 Wild"],
]
const SPIDER = [
  ["spider-1", "1 Suit"],
  ["spider-2", "2 Suits"],
  ["spider-4", "4 Suits"],
  "---",
  ["spider-three", "Three-Piece Suit"],
  ["spider-birthday", "Birthday Suit"],
  ["spider-lawsuit", "Class-Action Lawsuit"],
]
const FREECELL = [
  ["freecell", "Classic"],
  "---",
  ["freecell-ads", "Free-with-Ads Cell"],
  ["freecell-jail", "Jail Cell"],
]
const PYRAMID = [
  ["pyramid", "Classic"],
  "---",
  ["pyramid-show", "The $10,000 Pyramid"],
  ["pyramid-scheme", "Pyramid Scheme"],
]
const TRIPEAKS = [
  ["tripeaks", "Classic"],
  "---",
  ["tripeaks-again", "Try-Try-and-Try-Again Peaks"],
  ["tripeaks-twin", "Twin Peaks"],
]

// Card backs — keep in sync with CARD_BACKS in script.js.
// "Classic" is the back in cards.png; the others are ./backs/<name>.png
const CARD_BACKS = [
  "Classic", "Apple", "AOL", "Blue", "Clippy", "Dino", "Doge", "Error", "Fantasy", "Flowers", "Gafa",
  "Red", "RickRoll", "Tux", "w93", "Abstract", "Alchemy", "Aztec", "Simple", "Space", "Swords",
  "Triangle", "YinYang",
]

/**
 * @param {import("42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  let win

  const game = () => win?.solitude

  // The game page also listens for these keys itself (see below), so the
  // same key may arrive twice. Ignore the repeat.
  const lastRun = new Map()
  const once = (key, fn) => () => {
    const now = performance.now()
    if (now - (lastRun.get(key) ?? -1e9) < 150) return
    lastRun.set(key, now)
    fn()
  }

  const deal = once("deal", () => game()?.newGame())
  const retry = once("retry", () => game()?.retry())
  const undo = once("undo", () => game()?.undo())
  const hint = once("hint", () => game()?.hint())
  const boss = once("boss", () => game()?.bossKey())
  const instantWin = once("win", () => game()?.instantWin())
  const abortRetryIgnore = once("ari", () => game()?.abortRetryIgnore())

  // Grow (or, when switching games, fit) the window to the game's layout
  function fit(width, height, exact) {
    const dialog = app.dialogEl
    if (!iframe || typeof dialog?.resize !== "function") return
    const dw = exact ? width - iframe.clientWidth : Math.max(0, width - iframe.clientWidth)
    const dh = exact ? height - iframe.clientHeight : Math.max(0, height - iframe.clientHeight)
    if (!dw && !dh) return
    const rect = dialog.getBoundingClientRect()
    try {
      dialog.resize(Math.round(rect.width + dw), Math.round(rect.height + dh))
    } catch {}
  }

  const showInfo = (info) => app.setTitle(info.title)

  app.on("ready", () => {
    iframe = app.el.querySelector("iframe")

    const hook = () => {
      win = iframe.contentWindow
      if (!win?.solitude) return
      listenForShortcuts(win.document)
      win.onGameInfo = showInfo
      win.onLayoutSize = fit
      showInfo(win.solitude.info())
      fit(...win.solitude.size(), false)
    }
    // the game script may already have run
    hook()
    iframe.addEventListener("load", hook)
  })

  // Shortcuts pressed while the cards have focus
  const SHORTCUTS = {
    "F2": deal,
    "F3": retry,
    "Ctrl+Z": undo,
    "Ctrl+H": hint,
    "Ctrl+B": boss,
    "Alt+Shift+2": instantWin,
    "Ctrl+Shift+F10": abortRetryIgnore,
  }
  const hooked = new WeakSet()
  function listenForShortcuts(doc) {
    if (!doc || hooked.has(doc)) return
    hooked.add(doc)
    doc.addEventListener("keydown", (e) => {
      const mods =
        (e.ctrlKey || e.metaKey ? "Ctrl+" : "") + (e.altKey ? "Alt+" : "") + (e.shiftKey ? "Shift+" : "")
      // Shift+2 types "@", so use the physical key for digits
      const key = e.code.startsWith("Digit") ? e.code.slice(5) : e.key.length === 1 ? e.key.toUpperCase() : e.key
      const fn = SHORTCUTS[mods + key]
      if (!fn || e.repeat) return
      e.preventDefault() // no browser Help / Find
      fn()
    })
  }

  const radio = (item) => (item === "---" ? item : gameRadio(item))
  const gameRadio = ([value, label]) => ({
    tag: "radio",
    name: "game",
    value,
    label,
    checked: () => game()?.variant() === value,
    onchange: () => {
      if (game()?.variant() !== value) game()?.setVariant(value)
    },
  })

  app.menubar = [
    {
      label: "Game",
      content: [
        app.registerAction({
          label: "Deal",
          shortcut: "F2",
          action: deal,
        }),
        app.registerAction({
          label: "Retry this deck",
          shortcut: "F3",
          action: retry,
        }),
        {
          label: "Daily Challenges…",
          action: () => game()?.showDaily(),
        },
        app.registerAction({
          label: "Undo",
          shortcut: "Ctrl+Z",
          action: undo,
        }),
        "---",
        {
          label: "Select FreeCell Game…",
          action: () => game()?.chooseGame(),
        },
        "---",
        {
          label: "F#*k it!",
          action: () => win?.mrdoob(),
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Variant",
      content: [
        { label: "Klondike", content: KLONDIKE.map(radio) },
        { label: "Spider", content: SPIDER.map(radio) },
        { label: "FreeCell", content: FREECELL.map(radio) },
        { label: "Pyramid", content: PYRAMID.map(radio) },
        { label: "TriPeaks", content: TRIPEAKS.map(radio) },
        "---",
        {
          label: "How to Play This Variant…",
          action: () => game()?.showHelp(),
        },
        {
          label: "How Daily Challenges Work…",
          action: () => game()?.showDailyHelp(),
        },
      ],
    },
    {
      label: "Solitude 93",
      content: [
        {
          label: "Play with a Friend…",
          action: () => game()?.playWithFriend(),
        },
        "---",
        app.registerAction({
          label: "Ask for a Hint",
          shortcut: "Ctrl+H",
          action: hint,
        }),
        {
          tag: "checkbox",
          label: "Vegas Scoring",
          value: () => Boolean(game()?.vegas()),
          action: (e, target) => game()?.setVegas(target.checked),
        },
        app.registerAction({
          label: "Boss Key",
          shortcut: "Ctrl+B",
          action: boss,
        }),
        {
          tag: "checkbox",
          label: "Animations",
          value: () => game()?.animations() ?? true,
          action: (e, target) => game()?.setAnimations(target.checked),
        },
        {
          label: "Card Backs",
          content: CARD_BACKS.map((name) => ({
            tag: "radio",
            name: "back",
            value: name,
            label: name,
            checked: () => game()?.cardBack() === name,
            onchange: () => game()?.setCardBack(name),
          })),
        },
        "---",
        {
          label: "Cheats",
          content: [
            app.registerAction({
              label: "Instant Win",
              shortcut: "Alt+Shift+2",
              action: instantWin,
            }),
            app.registerAction({
              label: "Abort, Retry, Ignore?",
              shortcut: "Ctrl+Shift+F10",
              action: abortRetryIgnore,
            }),
          ],
        },
      ],
    },
    app.menus.HelpMenu(),
  ]
}
