// Cards Against Humanity Generator for Windows 93.11
// Embeds https://enderandrew.com/CAH-Generator/ and ties into generator form controls & W93 satire.

const APP_URL = "https://enderandrew.com/CAH-Generator/"
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]

// Windows 93.11 themed prompt/response card ideas
const PARODY_BLACK_CARDS = [
  "Why is my Windows 93.11 desktop running at 100% CPU?",
  "During the river crossing in Oregon Trail, my wagon lost 2 oxen, 400 lbs of bacon, and _.",
  "Dr. Marburg scanned my hard drive and found _ in the temporary directory.",
  "What is secretly powering the Omaha Sandhills Bunker?",
  "I was fired from my corporate job after Clippy suggested _.",
  "Instead of defragmenting Drive C:, Scandisk uncovered _.",
  "Before dying of dysentery, my pioneer party consumed _.",
  "What is the real reason Internet Explorer 6 crashes on launch?",
  "Dr. Marburg assued me that _ was totally safe.",
  "Polybius was a CIA experiment to test for _.",
  "While waiting for Half Life 3, I spend my time focused on _.",
  "What if I told you, _?",
  "It is dangerous to go alone. Take _.",
  "My fortune cookie made a vauge reference to _.",
  "My Chess960 strategy was inspired by _.",
  "I am not sure what is going on in EmojiRPG but I think it is about _.",
]

const PARODY_WHITE_CARDS = [
  "30 duodecillion fake conspiracy theories.",
  "A self-aware dinosaur having an existential crisis.",
  "Hydra, Crazy Error and Corglitch running at once.",
  "A sentient paperclip with attachment issues.",
  "Fording the river and drowning immediately.",
  "Unlicensed nuclear accelerator cooling rods.",
  "A Roomba programmed with the Communist Manifesto.",
  "Accidentally running format c:",
  "A 1.44MB floppy disk filled with uncompressed regret.",
  "Diddy's missing freak-off guest registry.",
  "A 33rd-degree Freemason secret recipe for meatloaf.",
  "Stapleton's rage after someone moved his desk.",
  "Hovering over a Wingdings font until you go blind.",
  "Watching Progress Quest idle for 93 years.",
  "Pony Hawk Pro Skater",
  "A sentient AI who may or may not want to kill you.",
  "A penguin who isn't angry, just disappointed.",
  "The goodest of good boys",
  "Bonzi Buddy",
  "1000 hours of AOL",
]

const HOUSE_RULES = [
  "Happy Ending: The game ends immediately when everyone hates each other.",
  "Rando Cardrissian: Every round, a random card from the top of the deck is played. If Rando wins, all players must reboot Windows 93.11 in shame.",
  "Meritocracy: The Card Czar is replaced by an unhandled Promise rejection.",
  "Survival of the Fittest: If you play a blank card, you must defend it in a rapier duel.",
  "The God Emperor: Winner of the previous hand gets to format the loser's RAM.",
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "Cards Against Humanity") {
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

    // Konami code inside iframe
    let seq = 0
    iWindow.addEventListener(
      "keydown",
      (e) => {
        const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
        seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
        if (seq < KONAMI.length) return
        seq = 0
        new Audio(KONAMI_SOUND).play().catch(() => {})
        
        // Auto-populate an easter egg black card
        setFormValues({
          color: "black",
          text: "What did the Konami code unlock in the secret basement of Drive C:? _.",
          icon: "absurd",
          mechanic: "none",
        })

        alert(
          "CHEAT CODE ACTIVATED!\n\n+30 Awesome Points. A special Black Card template has been slotted into your deck.",
          "Czar Privilege",
        )
      },
      true,
    )
  }

  // Helper to programmatically configure the web form fields[cite: 22, 24]
  function setFormValues({ text, color, icon, mechanic, prefix } = {}) {
    const win = getWin()
    if (!win) return
    const doc = win.document

    if (text !== undefined) {
      const txt = doc.getElementById("card-text") //
      if (txt) {
        txt.value = text
        txt.dispatchEvent(new win.Event("input", { bubbles: true }))
      }
    }

    if (color !== undefined) {
      const radio = doc.getElementById(`card-color-${color}`) //[cite: 22]
      if (radio) {
        radio.checked = true
        radio.dispatchEvent(new win.Event("change", { bubbles: true })) //[cite: 24]
      }
    }

    if (icon !== undefined) {
      const sel = doc.getElementById("icon") //[cite: 22]
      if (sel) {
        sel.value = icon
        sel.dispatchEvent(new win.Event("change", { bubbles: true })) //[cite: 24]
      }
    }

    if (mechanic !== undefined) {
      const mechRadio = doc.getElementById(`mechanic-${mechanic}`) //[cite: 22]
      if (mechRadio && !mechRadio.disabled) { //[cite: 24]
        mechRadio.checked = true
        mechRadio.dispatchEvent(new win.Event("change", { bubbles: true }))
      }
    }

    if (prefix !== undefined) {
      const pfx = doc.getElementById("img-file-prefix") //[cite: 22]
      if (pfx) pfx.value = prefix
    }
  }

  function downloadPreset(filename) {
    const url = `https://enderandrew.com/CAH-Generator/img/sets/${filename}` //[cite: 22]
    window.open(url, "_blank")
  }

  app.menubar = [
    {
      label: "Deck",
      content: [
        {
          label: "Generate Deck Now (Submit)",
          action: () => {
            const win = getWin()
            const form = win?.document?.getElementById("generator") //[cite: 22]
            if (form) {
              if (typeof form.requestSubmit === "function") {
                form.requestSubmit() //[cite: 24]
              } else {
                form.dispatchEvent(new win.Event("submit", { cancelable: true, bubbles: true }))
              }
            } else {
              alert("Generator form could not be submitted.", "Form Error")
            }
          },
        },
        {
          label: "Clear All Card Text",
          action: () => setFormValues({ text: "" }),
        },
        "---",
        {
          label: "Insert Blank Prompt (Underline)",
          action: () => {
            const win = getWin()
            const txt = win?.document?.getElementById("card-text") //[cite: 22]
            if (txt) {
              txt.value += (txt.value ? "\n" : "") + "The next Windows 93.11 update will finally include _."
            }
          },
        },
        {
          label: "Switch to White Card Mode",
          action: () => setFormValues({ color: "white" }),
        },
        {
          label: "Switch to Black Card Mode",
          action: () => setFormValues({ color: "black" }),
        },
        "---",
        {
          label: "Reload Page",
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
      label: "Inspiration",
      content: [
        {
          label: "Fill with W93 Black Card Prompts",
          action: () => {
            setFormValues({
              color: "black",
              icon: "absurd", //[cite: 22]
              mechanic: "none", //[cite: 22]
              prefix: "w93_prompts",
              text: PARODY_BLACK_CARDS.join("\n"),
            })
          },
        },
        {
          label: "Fill with W93 White Card Answers",
          action: () => {
            setFormValues({
              color: "white",
              icon: "geek", //[cite: 22]
              prefix: "w93_answers",
              text: PARODY_WHITE_CARDS.join("\n"),
            })
          },
        },
        {
          label: "Add Pick 2 Question (Double Underline)",
          action: () => {
            setFormValues({
              color: "black",
              mechanic: "p2", //[cite: 22]
              text: "For my next trick, I will combine _ and _ inside a Windows 93.11 iframe.",
            })
          },
        },
        {
          label: "Add Draw 2, Pick 3 Mechanic Card",
          action: () => {
            setFormValues({
              color: "black",
              mechanic: "d2p3", //[cite: 22]
              text: "In a world corrupted by _, only _ and _ can save humanity.",
            })
          },
        },
      ],
    },
    {
      label: "Pre-Made Sets",
      content: [
        {
          label: "Download Brumfield 4 (310 Cards)", //[cite: 22]
          action: () => downloadPreset("Brumfield4.zip"), //[cite: 22]
        },
        {
          label: "Download Cards Against Star Wars (620 Cards)", //[cite: 22]
          action: () => downloadPreset("StarWars.zip"), //[cite: 22]
        },
        {
          label: "Download Disney Will Sue a Bitch (230 Cards)", //[cite: 22]
          action: () => downloadPreset("Disney.zip"), //[cite: 22]
        },
        {
          label: "Download Cards Against Muggles (1,340 Cards)", //[cite: 22]
          action: () => downloadPreset("Muggles.zip"), //[cite: 22]
        },
        {
          label: "Download Mass Effect (115 Cards)", //[cite: 22]
          action: () => downloadPreset("MassEffect.zip"), //[cite: 22]
        },
        {
          label: "Download Gallifrey (Doctor Who - 283 Cards)", //[cite: 22]
          action: () => downloadPreset("Gallifrey.zip"), //[cite: 22]
        },
        {
          label: "Download Ferengi Rules of Acquisition (112 Cards)", //[cite: 22]
          action: () => downloadPreset("Ferengi.zip"), //[cite: 22]
        },
      ],
    },
    {
      label: "House Rules",
      content: [
        {
          label: "Consult Official House Rule…",
          action: () => alert(pick(HOUSE_RULES), "House Rule Enacted"),
        },
        {
          label: "Bribe the Card Czar…",
          action: () =>
            alert(
              "BRIBE REJECTED:\n\nThe Card Czar refuses your offer of 2 floppy disks and a stale Pop-Tart.\nYour submission has been placed in the Recycle Bin.",
              "Corrupt Czar",
            ),
        },
        {
          label: "Declare Card Legally Offensive…",
          action: () =>
            alert(
              "MORAL WARNING:\n\nThis card violates Section 42 of the Decency in Telecommunications Act of 1996.\nProceeding anyway because it was hilarious.",
              "FCC Advisory",
            ),
        },
        "---",
        {
          label: "Print at 1200 DPI (Destroy Printer)…",
          action: () =>
            alert(
              "SPOOLING 1200 DPI ARTWORK…\n\nYour inkjet printer has caught fire.\nPlease insert 310 GSM linen cardstock into Tray 1.",
              "Hardware Alarm",
            ),
        },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "About CAH Generator…",
          action: () =>
            alert(
              "Cards Against Humanity - Card Generator for Windows 93.11\n\n" +
              "Produces 1200 DPI print-ready linen cards with authentic typography.\n" +
              "Includes expansion icons, mechanics, and classic CAH styling.\n\n" +
              "Maintained by T. J. Brumfield (enderandrew).",
              "About Generator",
            ),
        },
      ],
    },
  ]

  return {
    tag: "iframe",
    src: APP_URL,
    allow: "autoplay; fullscreen; clipboard-write; clipboard-read",
    style: "width:100%; height:100%; border:0; display:block; background:#fff;",
    created(el) {
      iframe = el
      el.addEventListener("load", wireUp)
    },
  }
}