// NetHack 3D for Windows 93
// Embeds https://enderandrew.com/nethack3d/ and bridges the W93 menubar to the React 18 UI & NetHack engine.

import { installNetHackParodyShim } from "./parodyShim.js"

const APP_URL = "https://enderandrew.com/nethack3d/"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

const YASD_REASONS = [
  "killed by a system shock while trying to configure XFree86",
  "choked on a tin of uncursed Mystery Meat from the Omaha bunker",
  "petrified by touching a cockatrice corpse without gloves (again)",
  "killed by an exploding wand of wishing (0:0)",
  "turned to slime by a green slime while reading the Terms of Service",
  "killed by the Wrath of Clippy while praying on a chaotic altar",
  "crushed by a falling drawbridge in Sokoban",
  "killed by kicking a sink until a black pudding spawned",
  "drowned in a moat by a giant eel while overburdened with 47 uncursed daggers",
]

const RUMORS = [
  "They say that if you dip a floppy disk into a fountain, Dr. Marburg appears!",
  "You hear that the Wizard of Yendor actually runs his tower on Debian 13.",
  "They say that reading a scroll of amnesia while confused deletes System32.",
  "Oracle consultation (50 zorkmids): 'Never type format c: at an aligned altar.'",
  "They say that Shopkeepers accept neither Bitcoin nor Hawk Tuah coins.",
  "You hear that the Amulet of Yendor is just a 3.5-inch write-protect tab.",
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "NetHack 3D") {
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

  function getWin() {
    try {
      if (iframe && iframe.contentWindow && iframe.contentDocument) {
        return iframe.contentWindow
      }
    } catch {}
    return null
  }

  // Trigger a React-compatible change on a <select> or <input> element
  function setReactInputValue(el, value) {
    const win = getWin()
    if (!win || !el) return false
    const proto =
      el.tagName === "SELECT"
        ? win.HTMLSelectElement.prototype
        : win.HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set
    if (setter) {
      setter.call(el, value)
    } else {
      el.value = value
    }
    el.dispatchEvent(new win.Event("input", { bubbles: true }))
    el.dispatchEvent(new win.Event("change", { bubbles: true }))
    return true
  }

  // Find and click a button/tab/label inside the React DOM by visible text or aria-label
  function clickByText(patterns, rootSelector = "body") {
    const win = getWin()
    if (!win) return false
    const doc = win.document
    const root = doc.querySelector(rootSelector) || doc.body
    const regexes = (Array.isArray(patterns) ? patterns : [patterns]).map((p) =>
      p instanceof RegExp ? p : new RegExp(`^\\s*${p}\\s*$`, "i")
    )

    const candidates = [
      ...root.querySelectorAll("button, [role='button'], [role='tab'], label, summary, a"),
    ]

    for (const rx of regexes) {
      const match = candidates.find((el) => {
        const text = (el.textContent || "").trim()
        const aria = el.getAttribute("aria-label") || ""
        const title = el.getAttribute("title") || ""
        return rx.test(text) || rx.test(aria) || rx.test(title)
      })
      if (match) {
        match.click()
        return true
      }
    }
    return false
  }

  // Dispatch a synthetic keystroke directly into the NetHack runtime listener
  function sendKey(key, code = key, opts = {}) {
    const win = getWin()
    if (!win) return
    const doc = win.document
    const target = doc.querySelector("canvas") || doc.activeElement || doc.body
    const eventInit = {
      key,
      code,
      keyCode: opts.keyCode || key.charCodeAt(0),
      which: opts.keyCode || key.charCodeAt(0),
      ctrlKey: Boolean(opts.ctrlKey),
      altKey: Boolean(opts.altKey),
      shiftKey: Boolean(opts.shiftKey),
      bubbles: true,
      cancelable: true,
    }
    target.focus?.()
    target.dispatchEvent(new win.KeyboardEvent("keydown", eventInit))
    target.dispatchEvent(new win.KeyboardEvent("keypress", eventInit))
    target.dispatchEvent(new win.KeyboardEvent("keyup", eventInit))
  }

  // Ensure the startup menu or pause menu is reachable, then select a variant
  async function selectVariant(variantPattern, startMode = null) {
    const win = getWin()
    if (!win) return
    const doc = win.document

    // Helper to find the variant <select> or radio/button on the startup screen
    const applyVariant = () => {
      // Check all <select> elements for matching option text/value
      for (const sel of doc.querySelectorAll("select")) {
        for (const opt of sel.options) {
          if (variantPattern.test(opt.textContent) || variantPattern.test(opt.value)) {
            setReactInputValue(sel, opt.value)
            if (startMode === "random") {
              setTimeout(() => clickByText([/Random character/i, /Start game/i]), 120)
            } else if (startMode === "create") {
              setTimeout(() => clickByText([/Create character/i]), 120)
            }
            return true
          }
        }
      }
      // Fallback: check buttons/cards matching the variant name
      if (clickByText(variantPattern)) {
        if (startMode === "random") {
          setTimeout(() => clickByText([/Random character/i]), 120)
        } else if (startMode === "create") {
          setTimeout(() => clickByText([/Create character/i]), 120)
        }
        return true
      }
      return false
    }

    if (applyVariant()) return

    // If an active game is running, open the Pause Menu and click "Exit to main menu"
    sendKey("Escape", "Escape", { keyCode: 27 })
    setTimeout(() => {
      if (clickByText([/Exit to main menu/i, /Return to main menu/i])) {
        setTimeout(() => applyVariant(), 350)
      } else {
        // Reload to reach the clean startup menu and apply once mounted
        iframe.addEventListener(
          "load",
          () => setTimeout(() => applyVariant(), 600),
          { once: true }
        )
        iframe.src = APP_URL
      }
    }, 150)
  }

  // Open NetHack 3D Client Options (works from both Startup Menu and In-Game Pause Menu)
  function openClientOptions(afterOpen) {
    const win = getWin()
    if (!win) return
    const doc = win.document

    const alreadyOpen = [...doc.querySelectorAll("h1, h2, h3, [role='dialog']")].some((el) =>
      /NetHack 3D Client Options/i.test(el.textContent || "")
    )

    if (alreadyOpen) {
      afterOpen?.(doc)
      return
    }

    if (clickByText([/NetHack 3D Options/i, /^Options$/i])) {
      setTimeout(() => afterOpen?.(doc), 180)
      return
    }

    // If in active gameplay, press Escape to open Pause Menu, then click Options
    sendKey("Escape", "Escape", { keyCode: 27 })
    setTimeout(() => {
      if (clickByText([/^Options$/i, /NetHack 3D Options/i])) {
        setTimeout(() => afterOpen?.(doc), 180)
      }
    }, 150)
  }

  // Change Display Mode (ascii | tiles | terminal) or toggle First-Person Mode
  function setDisplayOption(modeOrToggle) {
    openClientOptions((doc) => {
      clickByText([/^Display$/i])
      setTimeout(() => {
        if (modeOrToggle === "fps") {
          // Toggle First-person mode checkbox/switch
          for (const label of doc.querySelectorAll("label")) {
            if (/First-person mode/i.test(label.textContent || "")) {
              const input =
                label.querySelector("input[type='checkbox']") ||
                doc.getElementById(label.getAttribute("for"))
              if (input) {
                input.click()
                return
              }
              label.click()
              return
            }
          }
          return
        }

        // Otherwise set Display mode: ascii, tiles, or terminal
        for (const sel of doc.querySelectorAll("select")) {
          const hasDisplayOpts = [...sel.options].some((o) =>
            /^(ascii|tiles|terminal)$/i.test(o.value)
          )
          if (hasDisplayOpts) {
            setReactInputValue(sel, modeOrToggle)
            return
          }
        }
        // Fallback if rendered as segmented buttons
        const labelMap = {
          ascii: /^ASCII$/i,
          tiles: /^Tiles$/i,
          terminal: /^Terminal$/i,
        }
        if (labelMap[modeOrToggle]) clickByText(labelMap[modeOrToggle])
      }, 120)
    })
  }

  // Open the Manage Tile Sets dialog or pick a built-in tileset
  function openTilesetManager(tilesetPattern = null) {
    openClientOptions((doc) => {
      clickByText([/^Display$/i])
      setTimeout(() => {
        if (tilesetPattern) {
          for (const sel of doc.querySelectorAll("select")) {
            const match = [...sel.options].find(
              (o) => tilesetPattern.test(o.textContent) || tilesetPattern.test(o.value)
            )
            if (match) {
              setReactInputValue(sel, match.value)
              return
            }
          }
        }
        clickByText([/Manage Tile Sets/i])
      }, 120)
    })
  }

  function wireUp() {
    const win = getWin()
    if (!win) return
    const doc = win.document
    if (!doc) return

    // Install the persistent runtime parody shim for NetHack 3.6.7, 5.0, and SLASH'EM
    installNetHackParodyShim(win, { enabled: true })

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
        alert(
          "WIZARD OF YENDOR OVERRIDE!\n\n" +
            "You hear a booming voice: 'SO, THOU HAST TYPED THE KONAMI CODE!'\n\n" +
            "A blessed greased fixed +3 Grayswandir and 3 wishes have been accredited to your astral ledger.",
          "The Gods Are Pleased",
        )
      },
      true,
    )
  }

  app.menubar = [
    {
      label: "Game",
      content: [
        {
          label: "New Game: NetHack 5.0 (Random)…",
          action: () => selectVariant(/5\.0|NetHack 5/i, "random"),
        },
        {
          label: "New Game: NetHack 5.0 (Custom)…",
          action: () => selectVariant(/5\.0|NetHack 5/i, "create"),
        },
        "---",
        {
          label: "New Game: NetHack 3.6.7…",
          action: () => selectVariant(/3\.6\.7/i, "create"),
        },
        {
          label: "New Game: SLASH'EM…",
          action: () => selectVariant(/slash'?em/i, "create"),
        },
        {
          label: "New Game: NetHack 3.4.3…",
          action: () => selectVariant(/3\.4\.3/i, "create"),
        },
        "---",
        {
          label: "Load Saved Game…",
          action: () => clickByText([/Load game/i, /Load Existing Save/i]),
        },
        {
          label: "Top Scores Ledger…",
          action: () => clickByText([/Top Scores/i]),
        },
        {
          label: "Pause / Main Menu (ESC)",
          action: () => sendKey("Escape", "Escape", { keyCode: 27 }),
        },
        "---",
        {
          label: "Reload Engine",
          action: () => {
            if (iframe) iframe.src = APP_URL
          },
        },
        {
          label: "Open in CatExplorer",
          action: () => window.open(APP_URL, "_blank", "noopener"),
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Options & Tilesets",
      content: [
        {
          label: "Open NetHack 3D Options…",
          action: () => openClientOptions(),
        },
        {
          label: "Manage / Upload Tile Sets…",
          action: () => openTilesetManager(),
        },
        "---",
        {
          label: "Display: 3D Graphical Tiles",
          action: () => setDisplayOption("tiles"),
        },
        {
          label: "Display: 3D ASCII Blocks",
          action: () => setDisplayOption("ascii"),
        },
        {
          label: "Display: Classic TTY Terminal",
          action: () => setDisplayOption("terminal"),
        },
        {
          label: "Toggle First-Person (FPS) Mode",
          action: () => setDisplayOption("fps"),
        },
        "---",
        {
          label: "Options Tab: Controls & Gamepad…",
          action: () => openClientOptions(() => clickByText([/^Controls$/i])),
        },
        {
          label: "Options Tab: Sound & BGM Packs…",
          action: () => openClientOptions(() => clickByText([/^Sound$/i])),
        },
        {
          label: "Options Tab: Combat & Blood…",
          action: () => openClientOptions(() => clickByText([/^Combat$/i])),
        },
        {
          label: "Options Tab: Compatibility…",
          action: () => openClientOptions(() => clickByText([/^Compatibility$/i])),
        },
      ],
    },
    {
      label: "Commands",
      content: [
        {
          label: "Open Inventory (i)",
          action: () => {
            if (!clickByText([/^Inventory$/i])) sendKey("i", "KeyI")
          },
        },
        {
          label: "Character Sheet",
          action: () => {
            if (!clickByText([/^Character$/i, /Character Sheet/i])) {
              sendKey("x", "KeyX", { ctrlKey: true })
            }
          },
        },
        {
          label: "Extended Commands Menu",
          action: () => {
            if (!clickByText([/Extended Commands/i, /^Extended$/i, /^Actions$/i])) {
              sendKey("#", "Digit3", { shiftKey: true })
            }
          },
        },
        "---",
        {
          label: "Search Adjacent Squares (s)",
          action: () => sendKey("s", "KeyS"),
        },
        {
          label: "Rest One Turn (.)",
          action: () => sendKey(".", "Period"),
        },
        {
          label: "Descend Stairs (>)",
          action: () => sendKey(">", "Period", { shiftKey: true }),
        },
        {
          label: "Ascend Stairs (<)",
          action: () => sendKey("<", "Comma", { shiftKey: true }),
        },
        {
          label: "Toggle Debug Console Logging",
          action: () => {
            const win = getWin()
            if (win) {
              win.__NH3D_LOGGING_ENABLED__ = !win.__NH3D_LOGGING_ENABLED__
              alert(
                `NetHack 3D console logging is now ${
                  win.__NH3D_LOGGING_ENABLED__ ? "ENABLED" : "DISABLED"
                }.`,
                "Debug Telemetry",
              )
            }
          },
        },
      ],
    },
    {
      label: "Yendor",
      content: [
        {
          label: "Toggle Parody Mode (Roles/Monsters/Items)",
          action: () => {
            const win = getWin()
            if (!win) return
            win.__NH3D_PARODY_ENABLED__ = !win.__NH3D_PARODY_ENABLED__
            win.__NH3D_REFRESH_PARODY_DOM__?.()
            alert(
              `Parody Mode is now ${win.__NH3D_PARODY_ENABLED__ ? "ENABLED" : "DISABLED"}.`,
              "Yendor Reality Filter",
            )
          },
        },
        {
          label: "Engrave 'Elbereth' in the Dust…",
          action: () =>
            alert(
              "You engrave \"Elbereth\" in the dust with your mouse cursor.\n\n" +
                "Most monsters recoil in terror, except Clippy, who does not respect the Lady of the Stars.",
              "Engrave",
            ),
        },
        {
          label: "Pray to the DevTeam (#pray)…",
          action: () =>
            alert(
              "You begin praying to the DevTeam.\n\n" +
                "A booming voice thunders: 'THOU HAST PRAYED TOO RECENTLY! HAVE A FLOATING EYE INSTEAD.'",
              "Altar of Moloch",
            ),
        },
        {
          label: "Rub Magic Lamp for a Wish…",
          action: async () => {
            let wish
            try {
              const { prompt } = await import("/42/ui/layout/dialog.js")
              wish = await prompt("For what do you wish?", {
                label: "Djinni of the Lamp",
                value: "2 blessed greased fixed +2 gray dragon scale mails",
              })
            } catch {
              wish = window.prompt(
                "For what do you wish?",
                "2 blessed greased fixed +2 gray dragon scale mails"
              )
            }
            if (wish) {
              alert(
                `You wished for: "${wish}"\n\n` +
                  "The djinni sighs: 'Best I can do is a cursedrusty -2 orcish dagger and a tin of spinach.'",
                "Wish Granted",
              )
            }
          },
        },
        {
          label: "Crack Open a Fortune Cookie…",
          action: () => alert(`The scrap of paper inside reads:\n\n"${pick(RUMORS)}"`, "Fortune Cookie"),
        },
        "---",
        {
          label: "Simulate Yet Another Stupid Death (YASD)…",
          action: () =>
            alert(
              "           ----------\n" +
                "          /   REST   \\\n" +
                "         /     IN     \\\n" +
                "        /    PEACE     \\\n" +
                "       /                \\\n" +
                "       |  enderandrew   |\n" +
                "       |    12 Au       |\n" +
                `       | ${pick(YASD_REASONS).slice(0, 14).padEnd(14)} |\n` +
                "      *|   *  *  *      | *\n" +
                "_____)/\\\\_//(\\/(/\\)/\\//\\/|_)_______\n\n" +
                `Goodbye enderandrew the Tourist...\nYou were ${pick(YASD_REASONS)} on Dungeon Level 1.\n\nDo you want your possessions identified? [ynq]`,
              "Dump Log",
            ),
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
    src: APP_URL,
    allow: "autoplay; fullscreen; gamepad; xr-spatial-tracking; clipboard-write; clipboard-read",
    style: "width:100%; height:100%; border:0; display:block; background:#000;",
    created(el) {
      iframe = el
      el.addEventListener("load", wireUp)
    },
  }
}