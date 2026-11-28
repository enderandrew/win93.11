const GAME_URL = "https://tennis.sixfingerpunch.com/"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

const EXCUSES = [
  "The ball clipped through my paddle due to cosmic rays flipping a bit in RAM.",
  "My mouse ball has lint on the vertical roller.",
  "The AI is clearly screen-peeking.",
  "Input lag caused by a 56k handshake on the other line.",
  "I wasn't ready, I was adjusting my virtual CRT tracking.",
  "Physics engine bias: square balls are inherently aerodynamic nightmares.",
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "Atari Legal Department") {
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
  let crtMode = false
  let odysseyMode = false
  let coins = 1

  function updateFilters() {
    if (!iframe) return
    const filters = []
    if (crtMode) {
      // Simulates an aging 1972 monochrome/phosphor green monitor
      filters.push("sepia(100%)", "hue-rotate(70deg)", "saturate(300%)", "contrast(135%)", "brightness(90%)")
    }
    if (odysseyMode) {
      // Simulates taping a colored plastic overlay to a TV screen
      filters.push("invert(100%)", "hue-rotate(180deg)")
    }
    iframe.style.filter = filters.length ? filters.join(" ") : "none"
  }

  // Listen for Konami code on the parent window when focused
  let seq = 0
  const onKeyDown = (e) => {
    if (!app.dialog?.active) return
    const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
    seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
    if (seq < KONAMI.length) return
    seq = 0
    new Audio(KONAMI_SOUND).play().catch(() => {})
    alert(
      "1972 SECRET UNLOCKED!\n\nYou have been awarded +30 square balls.\n(Note: Hardware limitations prevent rendering more than one at a time.)",
      "Nolan Bushnell's Ghost",
    )
  }
  window.addEventListener("keydown", onKeyDown)

  app.on("close", () => {
    window.removeEventListener("keydown", onKeyDown)
  })

  app.menubar = [
    {
      label: "Cabinet",
      content: [
        {
          label: "Insert Quarter ($0.25)",
          action: () => {
            coins++
            alert(
              `CLINK!\n\nCredits: ${coins}\n\nThank you for supporting 1972 arcade technology. Your quarter has been jammed into the coin return slot.`,
              "Coin Mech",
            )
          },
        },
        {
          label: "Kick Coin Door",
          action: () =>
            alert(
              "THUD!\n\nYou kicked the coin door. An arcade attendant with a mullet is slowly walking toward your terminal.",
              "Tilt Sensor",
            ),
        },
        "---",
        {
          label: "Reset Cabinet (Reload)",
          action: () => {
            if (iframe) iframe.src = GAME_URL
          },
        },
        {
          label: "Open in CatExplorer",
          action: () => window.open(GAME_URL, "_blank", "noopener"),
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Display",
      content: [
        {
          tag: "checkbox",
          label: "1972 Green Phosphor CRT",
          value: () => crtMode,
          action: (e, target) => {
            crtMode = target.checked
            updateFilters()
          },
        },
        {
          tag: "checkbox",
          label: "Magnavox Static Cling Overlay",
          value: () => odysseyMode,
          action: (e, target) => {
            odysseyMode = target.checked
            updateFilters()
          },
        },
        "---",
        {
          label: "Degauss Monitor",
          action: () => {
            if (!iframe) return
            const prev = iframe.style.filter
            iframe.style.transition = "filter 0.15s ease"
            iframe.style.filter = "hue-rotate(180deg) saturate(500%) blur(2px)"
            setTimeout(() => {
              iframe.style.filter = "invert(100%)"
              setTimeout(() => {
                iframe.style.filter = prev || "none"
              }, 150)
            }, 150)
          },
        },
      ],
    },
    {
      label: "Rules & Legal",
      content: [
        {
          label: "Generate Excuse for Losing…",
          action: () => alert(`OFFICIAL EXCUSE:\n\n"${pick(EXCUSES)}"`, "Sportsmanship Subroutine"),
        },
        {
          label: "Check Ball Geometry…",
          action: () =>
            alert(
              "DIAGNOSTIC REPORT:\n\nExpected Shape: Sphere\nActual Shape: Rectangle\nVertices: 4\nBounce Physics: Questionable\n\nConclusion: Working as intended.",
              "Physics Engine",
            ),
        },
        {
          label: "Check Magnavox Patent Lawsuit…",
          action: () =>
            alert(
              "CEASE AND DESIST:\n\nRalph Baer would like a word regarding your unauthorized simulation of a white dot bouncing between two vertical lines.",
              "Sanders Associates Legal",
            ),
        },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "Instructions",
          action: () =>
            alert(
              "AVOID MISSING BALL FOR HIGH SCORE.\n\n1. Move paddle up.\n2. Move paddle down.\n3. Experience raw, unfiltered 1970s adrenaline.",
              "Cabinet Bezel",
            ),
        },
      ],
    },
  ]

  return {
    tag: "iframe",
    src: GAME_URL,
    allow: "autoplay; fullscreen; gamepad",
    style: "width:100%; height:100%; border:0; display:block; background:#000;",
    created(el) {
      iframe = el
    },
  }
}