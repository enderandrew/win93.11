// Piece sets — keep in sync with THEMES in script.js
const THEMES = [
  "alpha", "california", "celtic", "chess24", "dilena", "eyes", "fantasy",
  "freak", "leipzig", "mario", "metro", "pixel", "prmi", "skulls", "spatial",
  "symbol", "uscf", "wikipedia",
]

const THEME_LABELS = {
  chess24: "Chess24",
  prmi: "PRMI",
  uscf: "USCF",
}

// Board colors — keep in sync with BOARDS in script.js
const BOARDS = {
  w93: "Windows 93.11",
  tournament: "Tournament Green",
  wood: "Wood",
  newspaper: "Newspaper",
  blueprint: "Blueprint",
  vaporwave: "Vaporwave",
  hotdog: "Hot Dog Stand",
  minesweeper: "Minesweeper",
  gameboy: "Game Boy",
}

// Variants — keep in sync with VARIANTS in script.js
const VARIANTS = {
  standard: "Standard",
  antichess: "Losing Chess",
  atomic: "Atomic",
  threeCheck: "Three-Check",
  kingOfTheHill: "King of the Hill",
  horde: "Horde",
}

const DIFFICULTY_LABELS = { 0: "0 (Generous)" }

const themeLabel = (name) =>
  THEME_LABELS[name] ?? name[0].toUpperCase() + name.slice(1)

// For the Save dialog's file-type filter
const PGN_TYPES = [
  {
    description: "Chess game (PGN)",
    accept: { "application/x-chess-pgn": [".pgn"] },
  },
]

/**
 * @param {import("42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  let win

  function showGameInfo(info) {
    if (info.pawn) return app.setTitle("Pawn Simulator 93")
    const variant = info.variant ?? "standard"
    const parts = []
    if (info.online) {
      parts.push(info.online.opponent ? `Online vs ${info.online.opponent}` : "Online · waiting for a player")
    }
    if (variant !== "standard") parts.push(VARIANTS[variant])
    if (variant !== "horde") {
      if (info.mode !== "classic") {
        parts.push(info.sp === null ? "Custom position" : `#${info.sp}`)
      } else if (variant === "standard") {
        parts.push("Classic")
      }
    }
    parts.push(`${themeLabel(info.theme)} pieces`)
    app.setTitle(parts.join(" · "))
  }

  app.on("ready", () => {
    iframe = app.el.querySelector("iframe")
    win = iframe.contentWindow

    const hook = () => {
      win = iframe.contentWindow
      listenForShortcuts(win.document)
      win.onGameInfo = showGameInfo
      if (win.gameInfo?.theme) showGameInfo(win.gameInfo)
    }
    // the game script may not have run yet
    if (win.gameInfo) hook()
    // also re-hook if the game page ever reloads
    iframe.addEventListener("load", hook)

    // Invite links: enderandrew.com/?chess=CODE runs "chess960 --join=CODE"
    const code = app.config?.join
    if (code !== undefined && code !== true && code !== "") {
      untilGameReady().then(() => win.joinOnline?.(String(code)))
    }
  })

  // PGN files: Game → Save Game… writes what "encode" returns,
  // Game → Open Game… (or opening a .pgn with this app) calls "decode".
  app
    .on("encode", () => win.getPGN())
    .on("decode", async (fileAgent) => {
      const text = await fileAgent.getText()
      await untilGameReady()
      win.loadPGN(text)
    })

  // When launched with a .pgn the game frame may still be loading
  async function untilGameReady() {
    for (let i = 0; i < 200; i++) {
      win ??= app.el?.querySelector("iframe")?.contentWindow
      if (win?.loadPGN && win?.joinOnline) return
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
  }

  // Keyboard shortcuts. 42 normally forwards shortcuts from an app's iframe,
  // but its listener can be injected before the game page loads and get
  // wiped, so keys pressed while the board has focus never arrived.
  // Listen inside the game page ourselves (same origin).
  const SHORTCUTS = {
    F1: () => app.about(),
    F2: () => win.newGame(),
    "Ctrl+Z": () => win.undoMove(),
    "Ctrl+O": () => app.openFile(),
    "Ctrl+S": () => saveGame(),
    "Ctrl+H": () => win.deepBlueHint(),
  }
  const hooked = new WeakSet()
  function listenForShortcuts(doc) {
    if (!doc || hooked.has(doc)) return
    hooked.add(doc)
    doc.addEventListener("keydown", (e) => {
      const ctrl = e.ctrlKey || e.metaKey ? "Ctrl+" : ""
      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key
      const fn = SHORTCUTS[ctrl + key]
      if (!fn || e.repeat) return
      e.preventDefault() // no browser Help / Save / History
      fn()
    })
  }

  const saveGame = () =>
    app.saveFileAs({
      suggestedName: win.suggestedFileName(),
      types: PGN_TYPES,
    })

  app.menubar = [
    {
      label: "Game",
      content: [
        app.registerAction({
          label: "New Game",
          shortcut: "F2",
          action: () => win.newGame(),
        }),
        {
          label: "Choose Position…",
          action: () => win.choosePosition(),
        },
        "---",
        app.registerAction({
          label: "Undo Move",
          shortcut: "Ctrl+Z",
          action: () => win.undoMove(),
        }),
        "---",
        app.registerAction({
          label: "Open Game…",
          picto: "folder-open",
          shortcut: "Ctrl+O",
          action: () => app.openFile(),
        }),
        app.registerAction({
          label: "Save Game…",
          picto: "save",
          shortcut: "Ctrl+S",
          action: saveGame,
        }),
        "---",
        {
          label: "Play As",
          content: [
            {
              tag: "radio",
              name: "player",
              value: "white",
              label: "White",
              checked: () => !win.state.pawnMode && win.state.playerColor === "w",
              onchange: () => win.setPlayerColor("w"),
            },
            {
              tag: "radio",
              name: "player",
              value: "black",
              label: "Black",
              checked: () => !win.state.pawnMode && win.state.playerColor === "b",
              onchange: () => win.setPlayerColor("b"),
            },
            {
              tag: "radio",
              name: "player",
              value: "pawn",
              label: "A Pawn",
              checked: () => Boolean(win.state.pawnMode),
              onchange: () => win.setPlayerColor("p"),
            },
          ],
        },
        {
          label: "Variant",
          content: [
            ...Object.entries(VARIANTS).map(([name, label]) => ({
              tag: "radio",
              name: "variant",
              value: name,
              label,
              checked: () => win.state.variant === name,
              onchange: () => {
                if (win.state.variant !== name) win.setVariant(name)
              },
            })),
            "---",
            {
              label: "How to Play This Variant…",
              action: () => win.showVariantRules(),
            },
          ],
        },
        {
          label: "Mode",
          content: [
            {
              tag: "radio",
              name: "mode",
              value: "classic",
              checked: () => win.state.mode === "classic",
              onchange: () => {
                if (win.state.mode === "classic") return
                win.state.mode = "classic"
                win.newGame()
              },
            },
            {
              tag: "radio",
              name: "mode",
              value: "960",
              checked: () => win.state.mode === "960",
              onchange: () => {
                if (win.state.mode === "960") return
                win.state.mode = "960"
                win.newGame()
              },
            },
          ],
        },
        {
          label: "Difficulty",
          content: [0, 1, 2, 3, 4, 5].map((level) => ({
            tag: "radio",
            name: "level",
            value: String(level),
            label: DIFFICULTY_LABELS[level] ?? String(level),
            checked: () => win.state.difficulty === level,
            onchange: () => win.setDifficulty(level),
          })),
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "View",
      content: [
        {
          label: "Flip Board",
          action: () => win.flipBoard(),
        },
        {
          tag: "checkbox",
          label: "Move List",
          value: () => win.state.showMoves,
          action: (e, target) => win.setMoveList(target.checked),
        },
        "---",
        {
          label: "Board",
          content: Object.entries(BOARDS).map(([name, label]) => ({
            tag: "radio",
            name: "board",
            value: name,
            label,
            checked: () => win.state.board === name,
            onchange: () => win.setBoardTheme(name),
          })),
        },
        {
          label: "Pieces",
          content: [
            {
              tag: "radio",
              name: "pieces",
              value: "random",
              label: "Random (new set each game)",
              checked: () => win.state.theme === "random",
              onchange: () => win.setTheme("random"),
            },
            "---",
            ...THEMES.map((name) => ({
              tag: "radio",
              name: "pieces",
              value: name,
              label: themeLabel(name),
              checked: () => win.state.theme === name,
              onchange: () => win.setTheme(name),
            })),
          ],
        },
        "---",
        {
          label: "Zoom 100%",
          action: () => {
            app.dialogEl.resize(
              app.manifest.dialog.width,
              app.manifest.dialog.height,
            )
          },
        },
        {
          label: "Zoom 200%",
          action: () => {
            app.dialogEl.resize(
              app.manifest.dialog.width * 2,
              app.manifest.dialog.height * 2,
            )
          },
        },
        "---",
        app.menus.fullscreen(),
      ],
    },
    {
      label: "Chess 93",
      content: [
        app.registerAction({
          label: "Ask Deep Blue 93…",
          shortcut: "Ctrl+H",
          action: () => win.deepBlueHint(),
        }),
        {
          label: "Resign with Dignity…",
          action: () => win.resign(),
        },
        "---",
        ...[
          ["commentary", "Commentary"],
          ["clippy", "Clippy"],
          ["announcer", "Microsoft Sam Announcer"],
          "---",
          ["pawnUnion", "Pawn Union"],
          ["chess961", "Chess 961 (Surprise Reshuffle)"],
        ].map((item) =>
          item === "---"
            ? item
            : {
                tag: "checkbox",
                label: item[1],
                value: () => win.parody.settings[item[0]],
                action: (e, target) => win.parody.set(item[0], target.checked),
              },
        ),
      ],
    },
    {
      label: "Online",
      content: [
        {
          label: "Host Online Game…",
          action: () => win.hostOnline(),
        },
        {
          label: "Join Online Game…",
          action: () => win.joinOnline(),
        },
        {
          label: "Show Invite Code…",
          action: () => {
            const info = win.onlineInfo()
            if (info) win.showInvite()
            else win.parody.say("No online game yet. Online → Host to make one.")
          },
        },
        "---",
        {
          label: "Offer Draw",
          action: () => win.offerDraw(),
        },
        {
          label: "Rematch",
          action: () => win.rematch(),
        },
        {
          label: "Send Message…",
          action: () => win.sendChat(),
        },
        "---",
        {
          label: "Your Name…",
          action: () => win.changeName(),
        },
        {
          label: "Leave Online Game",
          action: () => {
            if (win.onlineInfo()) win.leaveOnline()
            else win.parody.say("You're not in an online game.")
          },
        },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "Bobby Fischer Explains Chess960…",
          action: () => win.playFischer(),
        },
        {
          label: "How to Play This Variant…",
          action: () => win.showVariantRules(),
        },
        "---",
        app.menus.about(),
      ],
    },
  ]
}
