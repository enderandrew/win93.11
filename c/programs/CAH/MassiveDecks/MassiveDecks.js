// Massive Decks for Windows 93.11
// Plays https://enderandrew.com/CAH/ in a window. The game is on the same site as Windows 93.11, so the menu bar can
// reach into the page: move between screens, open the chat and send messages, copy the invite link.

// Same origin as Windows 93.11 when it's served from enderandrew.com (www or not), so the page can be scripted.
const APP_URL = location.hostname.endsWith("enderandrew.com")
  ? `${location.origin}/CAH/`
  : "https://enderandrew.com/CAH/"
const GENERATOR_URL = "https://enderandrew.com/CAH-Generator/"
const RANDO_URL = "https://enderandrew.com/rando/"
// The command of the CAH-Generator app, if it's installed: "Make Your Own Cards" opens it in a window.
const GENERATOR_COMMAND = "cah-generator"

const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]

const PARODY_BLACK_CARDS = [
  "Why is my Windows 93.11 desktop running at 100% CPU?",
  "During the river crossing in Oregon Trail, my wagon lost 2 oxen, 400 lbs of bacon, and _.",
  "Dr. Marburg scanned my hard drive and found _ in the temporary directory.",
  "What is secretly powering the Omaha Sandhills Bunker?",
  "I was fired from my corporate job after Clippy suggested _.",
  "Instead of defragmenting Drive C:, Scandisk uncovered _.",
  "Before dying of dysentery, my pioneer party consumed _.",
  "What is the real reason Internet Explorer 6 crashes on launch?",
  "Dr. Marburg assured me that _ was totally safe.",
  "Polybius was a CIA experiment to test for _.",
  "While waiting for Half Life 3, I spend my time focused on _.",
  "What if I told you, _?",
  "It is dangerous to go alone. Take _.",
  "My fortune cookie made a vague reference to _.",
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

// Lines for the Chat > Say menu.
const QUICK_CHAT = [
  "gg",
  "Rando Cardrissian is cheating and I can prove it.",
  "Have you tried turning the Card Czar off and on again?",
  "My hand is so bad Clippy offered to help.",
  "This black card just gave me a Blue Screen of Death.",
  "Who played that? Seek help. Then teach me.",
  "Brb, defragmenting my sense of shame.",
  "I'd like to thank the Czar, my mom, and Windows 93.11.",
]

// Chat > Say Something Random: for when you have nothing to say but must say it.
const RANDOM_CHAT = [
  "It looks like you're losing a card game. Would you like help? 📎",
  "Your hand has performed an illegal operation and will be shut down.",
  "Please wait while Windows 93.11 configures your sense of humor… 12%",
  "Achievement unlocked: played a card nobody understood.",
  "Fun fact: this game is running in an iframe, inside a fake OS, inside a browser. Like a turducken.",
  "I'm not saying the Czar is biased, I'm saying the Czar has a type.",
  "C:\\> deltree /y MY_DIGNITY",
  "Insert Disk 2 of 47 to continue being funny.",
  "Loading Awesome Points… ████████░░ (estimated: 93 years)",
  "You have been visited by the Bonzi Buddy of good cards. Play well and he won't install a toolbar.",
]

const HOUSE_RULES = [
  "Happy Ending: The game ends immediately when everyone hates each other.",
  "Rando Cardrissian: Every round, a random card from the top of the deck is played. If Rando wins, all players must reboot Windows 93.11 in shame.",
  "Meritocracy: The Card Czar is replaced by an unhandled Promise rejection.",
  "Survival of the Fittest: If you play a blank card, you must defend it in a rapier duel.",
  "The God Emperor: Winner of the previous hand gets to format the loser's RAM.",
  "Y2K Compliance: Any card mentioning a year must be played as if it were 1999.",
  "Plug and Pray: New players may only join after three reboots and a driver disk.",
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function dialogs() {
  try {
    return await import("/42/ui/layout/dialog.js")
  } catch {
    return null
  }
}

async function alert(message, label = "Massive Decks") {
  const dialog = await dialogs()
  if (dialog) await dialog.alert(message, { label })
  else window.alert(message)
}

async function prompt(message, label = "Massive Decks", value = "") {
  const dialog = await dialogs()
  if (dialog) return dialog.prompt(message, { label, value })
  return window.prompt(message, value) ?? undefined
}

/**
 * @param {import("/42/api/os/App.js").App} app
 */
export function renderApp(app) {
  let iframe
  let titleTimer

  /** The game's window, if it has loaded and is on our site (otherwise it can't be scripted). */
  function getWin() {
    try {
      if (iframe?.contentWindow?.document) return iframe.contentWindow
    } catch {}
    return null
  }

  const getDoc = () => getWin()?.document ?? null

  /** Where the game is: { code, section } inside a game, or null on the start page. */
  function current() {
    const win = getWin()
    if (!win) return null
    const match = win.location.pathname.match(/\/games\/([^/]+)(?:\/([^/]+))?/)
    return match ? { code: decodeURIComponent(match[1]), section: match[2] } : null
  }

  function go(path) {
    const url = APP_URL + path
    const win = getWin()
    if (win) win.location.href = url
    else if (iframe) iframe.src = url
  }

  /** Run something that needs to be in a game, or explain why it can't. */
  function inGame(action) {
    const game = current()
    if (game) return action(game)
    alert("You need to be in a game for that.\n\nGame > New Game, or Game > Join Game…", "No Game")
  }

  function click(selector) {
    const el = getDoc()?.querySelector(selector)
    if (!el) return false
    el.click()
    return true
  }

  function isChatOpen() {
    return Boolean(getDoc()?.querySelector("#chat.open"))
  }

  function toggleChat() {
    if (click("#chat-button button")) return true
    alert("There's no chat here.\n\nThe host may have turned it off (Settings > Privacy > Chat).", "Chat")
    return false
  }

  /**
   * Say something in the game's chat, by typing it into the chat box and sending it, as a person would.
   * The game reads the box on "input" (that's how its own typing works), then sends on submit.
   */
  function say(text) {
    inGame(() => {
      const win = getWin()
      const doc = win.document
      const input = doc.getElementById("chat-input")
      const form = doc.querySelector("#chat .chat-form")
      if (!input || !form) {
        alert("There's no chat here.\n\nThe host may have turned it off (Settings > Privacy > Chat).", "Chat")
        return
      }
      if (input.disabled) {
        alert("A host has muted you in the chat.\n\nPerhaps it's for the best.", "Muted")
        return
      }
      input.value = text.slice(0, 300)
      input.dispatchEvent(new win.Event("input", { bubbles: true }))
      if (typeof form.requestSubmit === "function") form.requestSubmit()
      else form.dispatchEvent(new win.Event("submit", { bubbles: true, cancelable: true }))
      if (!isChatOpen()) toggleChat()
    })
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }

  async function openGenerator() {
    try {
      const { exec } = await import("/42/api/os/exec.js")
      await exec(GENERATOR_COMMAND)
    } catch {
      window.open(GENERATOR_URL, "_blank", "noopener")
    }
  }

  // The window's title follows the game's (its name, code, and unread chat count).
  function syncTitle() {
    if (!iframe?.isConnected) {
      clearInterval(titleTimer)
      return
    }
    const title = getDoc()?.title
    if (title && title !== syncTitle.last) {
      syncTitle.last = title
      try {
        app.setTitle?.(title === "Massive Decks" ? "" : title)
      } catch {}
    }
  }

  function wireUp() {
    const win = getWin()
    if (!win) return // Not on our site (a link led elsewhere): nothing to wire up.

    // Konami code: a sound, an alert, and a confession in the chat if there is one.
    let seq = 0
    win.addEventListener(
      "keydown",
      (e) => {
        const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key
        seq = k === KONAMI[seq] ? seq + 1 : k === KONAMI[0] ? 1 : 0
        if (seq < KONAMI.length) return
        seq = 0
        new Audio(KONAMI_SOUND).play().catch(() => {})
        const chatty = current() && getDoc()?.getElementById("chat-input") && !getDoc().getElementById("chat-input").disabled
        if (chatty) say("↑↑↓↓←→←→BA — I just gave myself 30 Awesome Points. (The server disagrees.)")
        alert(
          "CHEAT CODE ACTIVATED!\n\n+30 Awesome Points have been added to your score.\n\n" +
            "…the server has reviewed your request and removed them again. Nice try.",
          "Czar Privilege",
        )
      },
      true,
    )
  }

  app.menubar = [
    {
      label: "Game",
      content: [
        { label: "New Game", action: () => go("#new") },
        {
          label: "Join Game…",
          action: async () => {
            const code = (await prompt("Game code:", "Join Game"))?.trim().toUpperCase()
            if (code) go("games/" + encodeURIComponent(code))
          },
        },
        { label: "Find Public Games", action: () => go("#find") },
        "---",
        {
          label: "Copy Invite Link",
          action: () =>
            inGame(async ({ code }) => {
              const link = `${APP_URL}games/${code}`
              if (await copy(link)) alert(`Copied:\n\n${link}\n\nPaste it to your friends. They'll thank you. Probably.`, "Invite")
              else alert(`Send your friends this link:\n\n${link}`, "Invite")
            }),
        },
        {
          label: "Show Invite (QR Code)…",
          action: () =>
            inGame(({ code }) => {
              // The invite button is on the game's setup screen.
              if (!click(".configure .joining .ui-icon-button")) {
                alert(`The invite QR code is on the setup screen, between games.\n\nThe game code is ${code}.`, "Invite")
              }
            }),
        },
        "---",
        { label: "Back to the Game", action: () => inGame(({ code }) => go(`games/${code}`)) },
        { label: "Watch as Spectator", action: () => inGame(({ code }) => go(`games/${code}/spectate`)) },
        { label: "TV Mode (Shared Screen)", action: () => inGame(({ code }) => go(`games/${code}/tv`)) },
        "---",
        {
          label: "Reload",
          action: () => {
            const win = getWin()
            if (win) win.location.reload()
            else if (iframe) iframe.src = APP_URL
          },
        },
        {
          label: "Open in Browser",
          action: () => window.open(getWin()?.location.href ?? APP_URL, "_blank", "noopener"),
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Chat",
      content: [
        { label: "Open / Close Chat", action: () => inGame(() => toggleChat()) },
        "---",
        ...QUICK_CHAT.map((line) => ({ label: `Say "${line}"`, action: () => say(line) })),
        "---",
        { label: "Say Something Random", action: () => say(pick(RANDOM_CHAT)) },
        { label: "Suggest a W93 White Card", action: () => say(`Someone should really play: "${pick(PARODY_WHITE_CARDS)}"`) },
        {
          label: "Say…",
          action: () =>
            inGame(async () => {
              const text = await prompt("Message:", "Chat")
              if (text?.trim()) say(text.trim())
            }),
        },
        "---",
        {
          label: "Rage Quit…",
          action: () =>
            inGame(async () => {
              say("I am rage quitting. (I am not rage quitting. Windows 93.11 won't let me.)")
              await alert(
                "Rage Quit failed.\n\nThe process 'shame.exe' is not responding. Your seat at the table has been preserved for you.",
                "Task Manager",
              )
            }),
        },
      ],
    },
    {
      label: "Cards",
      content: [
        { label: "Make Your Own Cards…", action: () => openGenerator() },
        { label: "Visit Rando…", action: () => window.open(RANDO_URL, "_blank", "noopener") },
        "---",
        { label: "Draw a W93 Black Card", action: () => alert(pick(PARODY_BLACK_CARDS).replace(/_/g, "________"), "Black Card") },
        { label: "Draw a W93 White Card", action: () => alert(pick(PARODY_WHITE_CARDS), "White Card") },
        {
          label: "Draw Both (Instant Comedy)",
          action: () => {
            const answer = pick(PARODY_WHITE_CARDS).replace(/\.$/, "")
            const call = pick(PARODY_BLACK_CARDS)
            alert(call.includes("_") ? call.replace("_", answer) : `${call}\n\n${answer}.`, "Instant Comedy")
          },
        },
        "---",
        {
          label: "Shuffle Deck with Scandisk…",
          action: () =>
            alert(
              "SCANDISK\n\nChecking deck for lost clusters… found 3 cards about Bonzi Buddy.\n" +
                "Checking for cross-linked jokes… 47 jokes were funnier the first time.\n\n" +
                "The deck has been shuffled. Probably.",
              "Scandisk",
            ),
        },
      ],
    },
    {
      label: "House Rules",
      content: [
        { label: "Consult Official House Rule…", action: () => alert(pick(HOUSE_RULES), "House Rule Enacted") },
        {
          label: "Real House Rules (Game Settings)",
          action: () =>
            inGame(({ code }) => {
              go(`games/${code}/configure`)
            }),
        },
        "---",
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
        {
          label: "Appeal the Czar's Decision…",
          action: () =>
            alert(
              "Your appeal has been filed with the Supreme Court of Windows 93.11.\n\nEstimated wait time: 93 years.\nPlease keep this window open.",
              "Court of Appeals",
            ),
        },
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "How to Play…",
          action: () =>
            alert(
              "1. Game > New Game (or Join Game… with a friend's code).\n" +
                "2. Game > Copy Invite Link and send it to your friends.\n" +
                "3. Each round, one player is the Card Czar and reads the black card.\n" +
                "4. Everyone else plays their funniest white card(s).\n" +
                "5. The Czar picks a winner, who gets an Awesome Point.\n\n" +
                "Chat > Say… lets you heckle without leaving the menu bar.",
              "How to Play",
            ),
        },
        {
          label: "About Massive Decks…",
          action: () =>
            alert(
              "Massive Decks for Windows 93.11\n\n" +
                "A comedy party game, played in your browser with friends.\n" +
                "Based on Massive Decks by Reread Games; this fork lives at github.com/enderandrew/massivedecks.\n\n" +
                "Maintained by T. J. Brumfield (enderandrew).",
              "About Massive Decks",
            ),
        },
      ],
    },
  ]

  return {
    tag: "iframe",
    src: APP_URL,
    allow: "autoplay; fullscreen; clipboard-write; clipboard-read",
    style: "width:100%; height:100%; border:0; display:block; background:#0f0f12;",
    created(el) {
      iframe = el
      el.addEventListener("load", wireUp)
      titleTimer = setInterval(syncTitle, 1000)
    },
  }
}
