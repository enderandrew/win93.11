// Tile World for Windows 93.11: Chip's Challenge, Lynx and MS rules.
//
// The game is Tile World Online (github.com/joshua-bone/tworld, GPL-2.0),
// built into ./app/ with BASE_PATH=/c/programs/games/TileWorld/app/. This
// window shows it in a frame, opens .dat/.ccl level sets from the W93 file
// system, plugs it into the W93 mixer, and adds a Konami code and some menus.

const APP_URL = new URL("./app/index.html", import.meta.url).href
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "Tile World") {
  try {
    const dialog = await import("/42/ui/layout/dialog.js")
    await dialog.alert(message, { label })
  } catch {
    window.alert(message)
  }
}

async function notify(message, label = "Tile World") {
  try {
    const { toast } = await import("/42/ui/layout/toast.js")
    toast({ label, message })
  } catch {}
}

/* ---------------- level sets from the W93 file system ---------------- */

// Tile World Online opens a level set passed in the URL:
//   ?slot=<name>&ruleset=<Lynx|MS>#dat=<base64url(gzip(bytes))>
async function datURL(bytes, name, ruleset) {
  const gz = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer())
  let binary = ""
  for (let i = 0; i < gz.length; i += 0x8000) binary += String.fromCharCode(...gz.subarray(i, i + 0x8000))
  const b64 = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
  const params = new URLSearchParams({ slot: name, ruleset, level: "1" })
  return `${APP_URL}?${params}#dat=${b64}`
}

// A Chip's Challenge level set starts with 0xAAAC0002 (MS) or 0xAAAC0102 (Lynx)
const isLevelSet = (bytes) => bytes.length > 6 && bytes[0] === 0xac && bytes[1] === 0xaa && (bytes[3] === 0 || bytes[3] === 1)

/**
 * @param {import("/42/api/os/App.js").App} app
 */
export async function renderApp(app) {
  const state = await app.initState({ ruleset: "Lynx", clippyHints: 0 })
  let iframe
  let pending

  const load = (url = `${APP_URL}?ruleset=${state.ruleset}`) => {
    if (iframe) iframe.src = url
    else pending = url
  }

  async function openLevelSet(fileAgent) {
    try {
      const blob = await fileAgent.getBlob?.()
      const bytes = new Uint8Array(await (blob ?? (await fetch(await fileAgent.getURL()).then((r) => r.blob()))).arrayBuffer())
      const name = String(fileAgent.path ?? fileAgent.name ?? "levels.dat").split("/").pop()
      if (!isLevelSet(bytes)) return alert(`${name} isn't a Chip's Challenge level set.\n\nTile World opens .dat (and .ccl) files from the original game and from level packs like CCLP1–5.`)
      // a Lynx-format set wants Lynx rules
      const ruleset = bytes[3] === 1 ? "Lynx" : state.ruleset
      load(await datURL(bytes, name, ruleset))
      notify(`Opened ${name} (${ruleset} rules).`)
    } catch (err) {
      alert(`Couldn't open this level set: ${err?.message ?? err}`)
    }
  }
  app.on("decode", (fileAgent) => openLevelSet(fileAgent))

  // Same origin: plug the game into W93's mixer and listen for Konami
  function wireUp() {
    let win
    let doc
    try {
      win = iframe.contentWindow
      doc = iframe.contentDocument
    } catch {
      return
    }
    if (!doc) return
    if (!doc.querySelector('script[src="/42/core.js"]')) {
      const s = doc.createElement("script")
      s.src = "/42/core.js"
      doc.head.append(s)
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
        iframe.animate([{ filter: "invert(1) hue-rotate(180deg)" }, { filter: "none" }], { duration: 700 })
        notify(
          pick([
            "KONAMI CODE! +30 lives. Chip doesn't have lives. He has a bit buster club membership card, and that's enough.",
            "KONAMI CODE! You found 30 extra computer chips. Unfortunately they're all in a socket you can't reach.",
            "KONAMI CODE! Melinda says she's impressed. She's not. But she says it.",
          ]),
          "Cheat Activated",
        )
      },
      true,
    )
  }

  app.menubar = [
    {
      label: "Game",
      content: [
        { label: "Main Screen", action: () => load() },
        {
          label: "Open Level Set…",
          action: () => app.openFile?.(),
        },
        { label: "Reload", action: () => iframe?.contentWindow?.location.reload() },
        { label: "Open in New Tab", action: () => window.open(iframe?.src ?? APP_URL, "_blank", "noopener") },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Rules",
      content: [
        ...[
          ["Lynx", "Atari Lynx (1989)"],
          ["MS", "Microsoft (Windows Entertainment Pack 4)"],
        ].map(([id, label]) => ({
          tag: "radio",
          name: "tw-ruleset",
          label,
          checked: () => state.ruleset === id,
          action: () => {
            state.ruleset = id
            load()
            notify(`Rules set to ${label}. The ruleset can also be switched inside the game.`)
          },
        })),
      ],
    },
    {
      label: "Chip 93",
      content: [
        {
          label: "Ask Clippy for a Hint…",
          action: () => {
            state.clippyHints = (state.clippyHints ?? 0) + 1
            alert(
              pick([
                "It looks like you're trying to collect computer chips. Have you tried collecting them?",
                "Hint: blocks can be pushed. Into water. Where they become dirt. Where you then stand. That's the whole game, really.",
                "Hint: the fire boots protect you from fire. The ice skates protect you from ice. Nothing protects you from the bugs.",
                "Hint: if the gliders are getting you, try not being where the gliders are going.",
                "Hint: the thief takes all your boots. I recommend not walking on the thief. I recommend this about most thieves.",
                "Hint: in the Lynx rules, things are slightly different. In the MS rules, things are slightly different the other way.",
                "Hint: some levels have a password. The password is printed on the screen. Write it down. On a floppy disk.",
              ]) + `\n\n(Hints requested: ${state.clippyHints}. Clippy is keeping count.)`,
              "Clippy",
            )
          },
        },
        {
          label: "Skip This Level…",
          action: () =>
            alert(
              "Level skipping requires:\n\n• 10 failed attempts\n• A notarized statement from Melinda\n• Form CC-93 in triplicate\n\nAlternatively, the level list on the main screen lets you pick any level you've unlocked.",
              "Skip Level",
            ),
        },
        {
          label: "Bit Buster Club Membership Card…",
          action: () =>
            alert(
              "BIT BUSTER CLUB\nOfficial Member Since 1989\n\nName: (you)\nRank: Nerd, Grade 1\nPrivileges: none\nSecret handshake: classified\n\nThis card entitles the bearer to absolutely nothing. Show it to the clubhouse door with pride.",
              "Membership Card",
            ),
        },
        {
          label: "Check for Entertainment Pack Updates…",
          action: () =>
            alert(
              "Checking for updates to Microsoft Entertainment Pack 4…\n\nThe last update was in 1992.\nThe next update is scheduled for never.\n\nYou are up to date. You will always be up to date.",
              "Windows Update 93",
            ),
        },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "Controls",
          action: () =>
            alert(
              "Arrow keys: move Chip\n\nThe main screen has the level packs (CCLP1–5 and more), your progress, and the in-game help for each ruleset.\n\nGame > Open Level Set… opens a .dat or .ccl file from your Windows 93 files, such as the original CHIPS.DAT if you have it.\n\nProgress and scores are saved in this browser.",
              "Tile World Controls",
            ),
        },
        "---",
        app.menus.about(),
      ],
    },
  ]

  return {
    tag: "iframe",
    src: pending ?? `${APP_URL}?ruleset=${state.ruleset}`,
    allow: "autoplay; fullscreen; gamepad",
    style: "width:100%; height:100%; border:0; display:block; background:#000",
    created(el) {
      iframe = el
      el.addEventListener("load", wireUp)
      if (pending) {
        el.src = pending
        pending = undefined
      }
    },
  }
}
