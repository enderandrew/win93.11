import { untilIframeEditable } from "../../../../42/lib/timing/untilIframeEditable.js"
import { alert, form } from "../../../../42/ui/layout/dialog.js"
import { achievements } from "../../../../42/api/os/achievements.js"

// Keep in sync with SHAPES in engine.js
const SHAPES = {
  classic: "Classic",
  hexagons: "Hexagons",
  triangles: "Triangles (12 neighbours)",
  cross: "Cross",
  diamond: "Diamond",
  donut: "Donut",
  heart: "Heart",
}

const PLAY_MODES = {
  troll: "Troll (every choice is wrong)",
  normal: "Normal",
  autopilot: "Autopilot (does the obvious for you)",
  mindless: "Mindless (only the obvious, ever)",
}

const DIFFICULTIES = ["Beginner", "Intermediate", "Expert"]

// Keep in sync with PALETTES in skin.js
const PALETTES = {
  w93: "Windows 93",
  classic: "Classic (Windows 95)",
  system: "Follow the Windows theme",
  dark: "Dark",
  hotdog: "Hot Dog Stand",
  gameboy: "Game Boy",
  vaporwave: "Vaporwave",
  contrast: "High Contrast",
}

/**
 * Command line (all optional):
 *   minesweeper --mode=Expert             Beginner, Intermediate, Expert
 *   minesweeper --rows=16 --cols=30 --mines=99
 *   minesweeper --gamemode=normal         troll (default), normal, autopilot, mindless
 *                                         (not --play: Windows 93 keeps that one for itself)
 *   minesweeper --shape=hexagons          see SHAPES
 *   minesweeper --noguess=false --punish  board options
 *   minesweeper --troll=false             same as --play=normal
 *
 * @param {import("42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  const win = () => iframe?.contentWindow
  let difficulty = "Beginner"

  app.on("ready", async () => {
    iframe = app.el.querySelector("iframe")
    await untilIframeEditable(iframe)

    // the game asks for a window that fits its board; not while maximized
    iframe.contentWindow.resizeTo = (w, h) => {
      if (app.dialogEl?.maximized) return
      app.resize(w, h)
    }
    // the daily board puts its date in the title bar
    iframe.contentWindow.onGameTitle = (title) => (title ? app.setTitle(title) : app.setTitle())

    let n = 0
    while (!iframe.contentWindow.init) {
      await new Promise((r) => setTimeout(r, 100))
      if (n++ > 20) break
    }
    const game = win()
    game.achievements = achievements // Windows 93.11's trophies (script.js reports wins and such)

    if (app.config.troll === false) game.setPlayMode("normal")
    if (app.config.gamemode in PLAY_MODES) game.setPlayMode(app.config.gamemode)
    if (app.config.shape in SHAPES) game.setShape(app.config.shape)
    if (app.config.noguess !== undefined) game.setOption("noGuess", app.config.noguess !== false)
    if (app.config.punish !== undefined) game.setOption("guessPunish", app.config.punish !== false)
    if (app.config.particles === false) game.particles = false
    if (app.config.roasts === false) game.roasts = false

    // The Konami code also works when the window (its menu bar, say) has the keyboard rather than the board
    app.el.addEventListener("keydown", (e) => {
      if (e.target instanceof Node && iframe.contains(e.target)) return
      game.onKonamiKey?.(e)
    })
    let { rows, cols, mines } = app.config
    let mode = app.config.mode ?? "Beginner"
    if (rows || cols || mines) {
      mode = "Custom"
      rows ??= 9
      cols ??= 9
      mines ??= 10
    }
    difficulty = mode
    game.init(mode, rows, cols, mines)
  })

  const start = (mode, ...args) => {
    difficulty = mode
    win().init(mode, ...args)
  }

  const option = (label, name) => ({
    label,
    tag: "checkbox",
    value: () => Boolean(win()?.getOption(name)),
    on: {
      change(e, target) {
        win().setOption(name, target.checked)
      },
    },
  })

  app.menubar = [
    {
      label: "Game",
      content: [
        {
          label: "New",
          shortcut: "F2",
          action: () => win().newGame(),
        },
        {
          label: "Daily Board",
          tag: "radio",
          name: "difficulty",
          value: "Daily",
          checked: () => Boolean(win()?.isDaily()),
          onchange: () => {
            difficulty = "Daily"
            win().playDaily()
          },
        },
        "---",
        ...DIFFICULTIES.map((label) => ({
          label,
          tag: "radio",
          name: "difficulty",
          value: label,
          checked: () => difficulty === label && !win()?.isDaily(),
          onchange: () => start(label),
        })),
        {
          label: "Custom…",
          tag: "radio",
          name: "difficulty",
          value: "Custom",
          checked: () => difficulty === "Custom" && !win()?.isDaily(),
          onchange: async () => {
            const res = await form(
              [
                { tag: "number", name: "rows", value: 9, min: 8, max: 24 },
                { tag: "number", name: "cols", value: 9, min: 8, max: 32 },
                { tag: "number", name: "mines", value: 10 },
              ],
              { label: "Custom" },
            )

            if (!res) return

            start("Custom", res.rows, res.cols, res.mines)
          },
        },
        "---",
        {
          label: "Mode",
          content: Object.entries(PLAY_MODES).map(([name, label]) => ({
            label,
            tag: "radio",
            name: "play",
            value: name,
            checked: () => win()?.getPlayMode() === name,
            onchange: () => win().setPlayMode(name),
          })),
        },
        {
          label: "Shape",
          content: Object.entries(SHAPES).map(([name, label]) => ({
            label,
            tag: "radio",
            name: "shape",
            value: name,
            checked: () => win()?.getShape() === name,
            onchange: () => win().setShape(name),
          })),
        },
        {
          label: "Options",
          content: [
            option("No-guess boards (always solvable by logic)", "noGuess"),
            option("Guess punishment", "guessPunish"),
            option("Marks (?)", "marks"),
            "---",
            {
              label: "Explosions and animations",
              tag: "checkbox",
              value: () => win()?.particles,
              on: {
                change(e, target) {
                  win().particles = target.checked
                },
              },
            },
            {
              label: "Roast me when I lose",
              tag: "checkbox",
              value: () => win()?.roasts,
              on: {
                change(e, target) {
                  win().roasts = target.checked
                },
              },
            },
          ],
        },
        "---",
        {
          label: "Hint",
          shortcut: "H",
          action: () => win().hint(),
        },
        {
          label: "Best Times…",
          action: () => alert(win().bestTimesText(), { label: "Best Times", icon: "info" }),
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "View",
      content: [
        ...[1, 1.5, 2, 3].map((z) => ({
          label: `Zoom ${z * 100}%`,
          tag: "radio",
          name: "zoom",
          value: String(z),
          checked: () => win()?.getZoom() === z,
          onchange: () => {
            if (app.dialogEl?.maximized) app.dialogEl.restore?.()
            win().setZoom(z)
          },
        })),
        "---",
        {
          label: "Palette",
          content: Object.entries(PALETTES).map(([name, label]) => ({
            label,
            tag: "radio",
            name: "palette",
            value: name,
            checked: () => win()?.getPalette() === name,
            onchange: () => win().setPalette(name),
          })),
        },
        "---",
        app.menus.fullscreen?.() ?? {
          label: "Maximize",
          action: () => app.dialogEl?.toggleMaximize?.(),
        },
      ],
    },
    app.menus.HelpMenu(),
  ]
}
