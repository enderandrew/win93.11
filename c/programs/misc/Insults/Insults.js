// Shakespeare Insult Generator for Windows 93.11
// Loads https://enderandrew.com/insults and binds internal controls to the W93 native menubar.

const APP_URL = "https://enderandrew.com/insults"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

const TRAGIC_FATES = [
  "poisoned by an unwashed codpiece",
  "stabbed behind the arras by Polonius",
  "drowned in a butt of malmsey wine",
  "baked into a meat pie and served to Queen Tamora",
  "eaten by a bear while exiting pursued",
  "smothered by a rogue dial-up modem cord",
  "succumbing to melancholy after reading your own code",
  "banished to Coventry for general insolence",
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "The Globe Theatre") {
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

  // Safely retrieve the inner window reference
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

    // Konami Easter Egg
    let seq = 0
    iWindow.addEventListener(
      "keydown",
      (e) => {
        const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
        seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
        if (seq < KONAMI.length) return
        seq = 0
        new Audio(KONAMI_SOUND).play().catch(() => {})
        
        // Generate an insult and proclaim the secret
        if (typeof iWindow.letitrip === "function") iWindow.letitrip()
        alert(
          "FORSOOTH! CHEAT CODE GRANTED!\n\nThou hast unlocked +30 Elizabethan wit.\nThy tongue is now sharper than a serpent's tooth.",
          "Royal Decree",
        )
      },
      true,
    )
  }

  app.menubar = [
    {
      label: "Drama",
      content: [
        {
          label: "Generate New Curse (F5)",
          action: () => {
            const win = getWin()
            if (win && typeof win.letitrip === "function") {
              win.letitrip()
            } else if (iframe) {
              iframe.src = APP_URL
            }
          },
        },
        {
          label: "Recite Aloud (Speech Engine)",
          action: () => {
            const win = getWin()
            if (win && typeof win.speakInsult === "function") {
              win.speakInsult()
            } else {
              alert("The Royal Orator hath lost his voice.", "Voice Failure")
            }
          },
        },
        "---",
        {
          label: "Copy Curse to Clipboard",
          action: async () => {
            const win = getWin()
            const insult = win?.ins || win?.document?.querySelector("#insult")?.innerText
            if (insult) {
              try {
                await navigator.clipboard.writeText(insult)
                alert(`Thy barb hath been copied:\n\n${insult}`, "Scribe")
              } catch {
                alert("The quill failed to set ink to parchment.", "Clipboard Error")
              }
            }
          },
        },
        {
          label: "Copy Seeded Link",
          action: async () => {
            const win = getWin()
            const url = win?.location?.href
            if (url) {
              try {
                await navigator.clipboard.writeText(url)
                alert(`Seeded scroll URL copied to clipboard:\n\n${url}`, "Royal Herald")
              } catch {
                alert(url, "Share URL")
              }
            }
          },
        },
        {
          label: "Open Specific Scroll Seed…",
          action: async () => {
            const win = getWin()
            let seedInput
            try {
              const { prompt } = await import("/42/ui/layout/dialog.js")
              seedInput = await prompt("Enter Scroll Seed # (1 to 841,500):", {
                label: "Divine Archive",
                value: String(win?.currentSeed !== undefined ? win.currentSeed + 1 : "1"),
              })
            } catch {
              seedInput = window.prompt("Enter Scroll Seed # (1 to 841,500):", "1")
            }

            if (seedInput !== undefined && seedInput !== null) {
              const seedNum = parseInt(seedInput, 10) - 1
              if (!isNaN(seedNum) && win && typeof win.letitrip === "function") {
                win.letitrip(seedNum)
              } else {
                alert("Verily, that number exists not in the First Folio.", "Invalid Scroll")
              }
            }
          },
        },
        "---",
        {
          label: "Reload Page",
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
      label: "Tragedy",
      content: [
        {
          label: "Check Mortal Coil Status…",
          action: () =>
            alert(
              `Alas, poor user! Thy character hath died of ${pick(TRAGIC_FATES)}.\n\nExeunt omnes, bearing off the body.`,
              "Tragic Fate",
            ),
        },
        {
          label: "Bite Thumb at Screen…",
          action: () =>
            alert(
              "I do bite my thumb, sir.\nDo you bite your thumb at us, sir?\nI do bite my thumb, sir.\nDo you quarrel, sir?",
              "Romeo & Juliet (Act 1, Scene 1)",
            ),
        },
        {
          label: "Challenge to Rapier Duel…",
          action: () =>
            alert(
              "Thy challenge hath been rejected by Windows 93.11.\n\nError 0x80004005: Out of dueling rapiers in Drive A:.\nPlease insert Scabbard Disk 2.",
              "Honor Subsystem",
            ),
        },
        "---",
        {
          label: "Write an Epitaph…",
          action: async () => {
            let epitaph
            try {
              const { prompt } = await import("/42/ui/layout/dialog.js")
              epitaph = await prompt("Inscribe words for posterity:", {
                label: "Tombstone",
                value: "Villain, I have done thy mother!",
              })
            } catch {
              epitaph = window.prompt("Inscribe words for posterity:", "Villain, I have done thy mother!")
            }
            if (epitaph) {
              alert(
                `Here rests a rogue.\n\n“${epitaph}”\n\nDied of ${pick(TRAGIC_FATES)}.`,
                "Stratford-upon-Avon Graveyard",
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
    allow: "autoplay; fullscreen; gamepad",
    style: "width:100%; height:100%; border:0; display:block; background:#dfcd87;",
    created(el) {
      iframe = el
      el.addEventListener("load", wireUp)
    },
  }
}