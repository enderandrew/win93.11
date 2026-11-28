// InfoMax Truth Wars - Random Conspiracy Generator for Windows 93.11
// Embeds https://enderandrew.com/conspiracy-generator/ and binds internal bunker functions to the W93 menubar.

const APP_URL = "https://enderandrew.com/conspiracy-generator/"
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]

const SURVEILLANCE_AGENTS = [
  "Agent 42 (Pigeon Surveillance Division)",
  "The 97th-Degree Omaha Poobah",
  "A sentient Smart Fridge running on port 8080",
  "The Denver Airport Baggage Troll",
  "Director of Unlicensed Nuclear Accelerators",
  "The Discontinued Taco Bell Gordita Mascot",
  "A Roomba that only maps panic rooms",
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "InfoMax Broadcast") {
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
  let iWindow = null

  function getWin() {
    try {
      if (iframe && iframe.contentWindow && iframe.contentDocument) {
        return iframe.contentWindow
      }
    } catch {}
    return null
  }

  function wireUp() {
    iWindow = getWin()
    if (!iWindow) return

    const doc = iWindow.document
    if (!doc) return

    // Inject W93 core if needed
    if (!doc.querySelector('script[src="/42/core.js"]')) {
      const script = doc.createElement("script")
      script.src = "/42/core.js"
      doc.head.append(script)
    }

    // Listen for desktop-level Konami bypass within the iframe
    let seq = 0
    iWindow.addEventListener(
      "keydown",
      (e) => {
        const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
        seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
        if (seq < KONAMI.length) return
        seq = 0
        new Audio(KONAMI_SOUND).play().catch(() => {})
        alert(
          "⚠️ OMAHA NODE BYPASS CONFIRMED ⚠️\n\n+30 duodecillion truthiness points granted.\nThe smart fridge has been neutralized for now.",
          "Classified Clearance Granted",
        )
      },
      true,
    )
  }

  app.menubar = [
    {
      label: "Bunker",
      content: [
        {
          label: "Scour Dark Web (New Theories)",
          action: () => {
            const win = getWin()
            const btn = win?.document?.getElementById("new-seed-btn")
            if (btn) {
              btn.click()
            } else if (iframe) {
              iframe.src = APP_URL
            }
          },
        },
        {
          label: "Smuggle Signal (Copy Link)",
          action: () => {
            const win = getWin()
            const copyBtn = win?.document?.getElementById("copy-link-btn")
            if (copyBtn) {
              copyBtn.click()
            } else if (win) {
              navigator.clipboard?.writeText(win.location.href)
              alert("Signal smuggled to clipboard.", "Terminal")
            }
          },
        },
        {
          label: "Re-roll Story 1",
          action: () => {
            const win = getWin()
            if (win && typeof win.rerollStory === "function") win.rerollStory(1)
          },
        },
        {
          label: "Re-roll Story 2",
          action: () => {
            const win = getWin()
            if (win && typeof win.rerollStory === "function") win.rerollStory(2)
          },
        },
        {
          label: "Re-roll Story 3",
          action: () => {
            const win = getWin()
            if (win && typeof win.rerollStory === "function") win.rerollStory(3)
          },
        },
        "---",
        {
          label: "Toggle Red Pill Mode",
          action: () => {
            const win = getWin()
            if (win && typeof win.toggleRedPill === "function") {
              win.toggleRedPill()
            } else {
              alert("The Red Pill dispenser is jammed with 5G dust.", "Dispenser Fault")
            }
          },
        },
        {
          label: "Vent Nuclear Core",
          action: () => {
            const win = getWin()
            if (win && typeof win.ventNuclearCore === "function") {
              win.ventNuclearCore()
            } else {
              alert("Coolant rods already at nominal temperature (35.0°C).", "Core Stable")
            }
          },
        },
        "---",
        {
          label: "Download Leaked Evidence (.txt)",
          action: () => {
            const win = getWin()
            if (win && typeof win.downloadRedactedEvidence === "function") {
              win.downloadRedactedEvidence()
            }
          },
        },
        "---",
        {
          label: "Reload Bunker Feed",
          action: () => iframe && (iframe.src = APP_URL),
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
      label: "Narrative",
      content: [
        {
          label: "Read Story 1 Aloud (Speech Synth)",
          action: () => {
            const win = getWin()
            if (win && typeof win.readStory === "function") {
              win.readStory(1)
            } else {
              alert("Speech synthesizer is being jammed by local weather control.", "Audio Blocked")
            }
          },
        },
        {
          label: "Read Story 2 Aloud",
          action: () => {
            const win = getWin()
            if (win && typeof win.readStory === "function") win.readStory(2)
          },
        },
        {
          label: "Read Story 3 Aloud",
          action: () => {
            const win = getWin()
            if (win && typeof win.readStory === "function") win.readStory(3)
          },
        },
        "---",
        {
          label: "Silence Orator",
          action: () => {
            const win = getWin()
            if (win && win.speechSynthesis) win.speechSynthesis.cancel()
          },
        },
        {
          label: "Recalculate Threat Gauge",
          action: () => {
            const win = getWin()
            if (win && typeof win.updatePanicMeter === "function") {
              win.updatePanicMeter()
              alert("DEFCON sensor recalibrated against satellite interference.", "Panic Subsystem")
            }
          },
        },
      ],
    },
    {
      label: "Counter-Psyops",
      content: [
        {
          label: "Inspect Nearest Watcher…",
          action: () =>
            alert(
              `ACTIVE SURVEILLANCE DETECTED:\n\n${pick(SURVEILLANCE_AGENTS)} is currently monitoring your mouse coordinates.\nDo not look directly at the webcam.`,
              "Intercepted Telemetry",
            ),
        },
        {
          label: "Order Bone Broth Rations…",
          action: () =>
            alert(
              "OUT OF STOCK:\n\nThe Deep State has purchased all 50-gallon barrels of Tactical Bone Broth.\nSubstitute with raw tap water and prayer.",
              "Infomax Apothecary",
            ),
        },
        {
          label: "Report Suspicious Pigeon…",
          action: () =>
            alert(
              "INCIDENT LOGGED:\n\nAvian drone dispatched for disassembly.\nRemember: If it flies, it snoops on your files.",
              "Ministry of Birds",
            ),
        },
        "---",
        {
          label: "Reticulate Splines Manually…",
          action: async () => {
            let answer
            try {
              const { prompt } = await import("/42/ui/layout/dialog.js")
              answer = await prompt("Enter Spline Curvature (0-100%):", {
                label: "Manual Spline Tuner",
                value: "93",
              })
            } catch {
              answer = window.prompt("Enter Spline Curvature (0-100%):", "93")
            }
            if (answer) {
              alert(
                `Splines reticulated to ${answer}%.\nReality distortion stabilized. The holographic sun will remain lit until further notice.`,
                "Bunker Maintenance",
              )
            }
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
    src: APP_URL,
    allow: "autoplay; fullscreen; microphone; clipboard-write; clipboard-read",
    style: "width:100%; height:100%; border:0; display:block; background:#161514;",
    created(el) {
      iframe = el
      el.addEventListener("load", wireUp)
    },
  }
}