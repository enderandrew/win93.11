// MadMaze (Prodigy, 1989) for Windows 93.11
// Routes through /c/programs/network/MadMaze/proxy.php to keep the iframe same-origin
// and shim legacy 2001 IE document.cookie calls into localStorage.

const APP_URL = "/c/programs/network/MadMaze/index.htm"
const EXTERNAL_URL = "https://www.vintagecomputing.com/madmaze/"
const STORAGE_KEY = "w93_madmaze_cookies"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

const PRODIGY_ADS = [
  "ADVERTISEMENT: Order your 1991 Sears Wish Book online today! Type [JUMP] SEARS.",
  "ADVERTISEMENT: Fly TWA to St. Louis for just $149 round-trip! (Smoking section only).",
  "ADVERTISEMENT: Upgrade to a 2400-baud Hayes Smartmodem for BLAZING Prodigy graphics!",
  "ADVERTISEMENT: Track your stock portfolio with Dow Jones News/Retrieval — only $0.15/minute!",
  "ADVERTISEMENT: New! IBM PS/1 with 286 processor and VGA monitor — see your local Sears store!",
  "ADVERTISEMENT: Send up to 30 free electronic mail messages a month! (Additional messages $0.25 each).",
  "ADVERTISEMENT: Tandy Sensation Multimedia Computer. Only at Radio Shack! And only in 1993!",
  "ADVERTISEMENT: Buy an Apple Newton! Surely this won't be a flop!",
  "ADVERTISEMENT: Myst just released on CD-ROM but you'll be Pyst that you can't solve the puzzles!",
  "ADVERTISEMENT: Hawkins Labratory is hirng interns. It is prefered they don't mind spending time upside-down.",
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "PRODIGY Service") {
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
  let egaScanlines = false

  function getWin() {
    try {
      if (iframe && iframe.contentWindow && iframe.contentDocument) {
        return iframe.contentWindow
      }
    } catch {}
    return null
  }

  function wireUp() {
    const win = getWin()
    if (!win) return
    const doc = win.document
    if (!doc) return

    // Inject W93 core so system shortcuts and audio routing work inside the frame
    if (!doc.querySelector('script[src="/42/core.js"]')) {
      const script = doc.createElement("script")
      script.src = "/42/core.js"
      doc.head.append(script)
    }

    // Listen for Konami code inside the iframe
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
          "PRODIGY SYSOP OVERRIDE!\n\nYou have been granted +30 Golden Keys, the Staff of Power, and unlimited 2400-baud connect hours.",
          "Jump: CHEAT",
        )
      },
      true,
    )
  }

  app.menubar = [
    {
      label: "Prodigy",
      content: [
        {
          label: "[JUMP] MadMaze Entrance",
          action: () => {
            if (iframe) iframe.src = "/c/programs/network/MadMaze/mmSeg0.htm"
          },
        },
        {
          label: "[JUMP] Clear Saved Progress & Restart…",
          action: () => {
            try {
              localStorage.removeItem(STORAGE_KEY)
            } catch {}
            if (iframe) iframe.src = "/c/programs/network/MadMaze/index.htm"
            alert(
              "Your Prodigy member save buffer has been wiped.\nReturning to the MadMaze title screen.",
              "Buffer Cleared",
            )
          },
        },
        {
          label: "[JUMP] Inspect Save Cookie Buffer…",
          action: () => {
            let data = "{}"
            try {
              data = localStorage.getItem(STORAGE_KEY) || "{}"
            } catch {}
            alert(`Current Prodigy LocalStorage Cookie State:\n\n${data}`, "NAPLPS State Buffer")
          },
        },
        "---",
        {
          label: "Reload Current Screen",
          action: () => {
            const win = getWin()
            if (win) win.location.reload()
            else if (iframe) iframe.src = APP_URL
          },
        },
        {
          label: "Open Original in CatExplorer",
          action: () => window.open(EXTERNAL_URL, "_blank", "noopener"),
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Modem",
      content: [
        {
          tag: "checkbox",
          label: "1989 EGA High-Contrast CRT Mode",
          value: () => egaScanlines,
          action: (e, target) => {
            egaScanlines = target.checked
            if (iframe) {
              iframe.style.imageRendering = egaScanlines ? "pixelated" : "auto"
              iframe.style.filter = egaScanlines ? "contrast(125%) saturate(135%)" : "none"
            }
          },
        },
        {
          label: "View Bottom Banner Ad…",
          action: () => alert(pick(PRODIGY_ADS), "Prodigy Commercial Sponsor"),
        },
        {
          label: "Check Monthly Connect Bill…",
          action: () =>
            alert(
              "PRODIGY INTERACTIVE PERSONAL SERVICE\n\n" +
              "Base Membership ( Household ): $9.95\n" +
              "Plus Plan Connect Time (18 hrs @ $3.60/hr): $64.80\n" +
              "Extra E-Mail Messages (12 @ $0.25): $3.00\n\n" +
              "Total Billed to SearsCharge Card: $77.75",
              "Billing Department",
            ),
        },
        {
          label: "Simulate Kitchen Phone Pickup…",
          action: () =>
            alert(
              "ATH0 — NO CARRIER\n\n" +
              "Someone picked up the kitchen extension phone to order a pizza.\n" +
              "Your 2400-baud carrier signal was dropped.",
              "COM2: Hayes Smartmodem",
            ),
        },
      ],
    },
    {
      label: "Help",
      content: [
        app.menus.about(),
      ],
    },
  ]

  return {
    tag: "iframe",
    src: APP_URL,
    allow: "autoplay; fullscreen",
    style: "width:100%; height:100%; border:0; display:block; background:#000;",
    created(el) {
      iframe = el
      el.addEventListener("load", wireUp)
    },
  }
}