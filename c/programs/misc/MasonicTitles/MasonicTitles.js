// Masonic Titles for Windows 93
// Wired directly to enderandrew.com/masonic-titles/ DOM IDs & highness.min.js functions.

const APP_URL =
  window.location.hostname === "enderandrew.com"
    ? "/masonic-titles/"
    : "https://enderandrew.com/masonic-titles/"

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

const EASTER_SEEDS = [
  { label: "0xDEADBEEF (Classic)", seed: "deadbeef000000000000000000000000" },
  { label: "0xC0FFEE (Refreshments)", seed: "c0ffee00000000000000000000000000" },
  { label: "0xBAADF00D (Green Beans)", seed: "baadf00d000000000000000000000000" },
  { label: "0xG005E (Silly Goose)", seed: "g005e000000000000000000000000000" },
  { label: "0xCA55E77E (Mixtape)", seed: "ca55e77e000000000000000000000000" },
  { label: "0x7E1ECA57 (Telecast)", seed: "7e1eca57000000000000000000000000" },
]

const MASONIC_SECRETS = [
  "If you join, you get a silly hat—and if you stay long enough, they give you a slightly different colored silly hat.",
  "Be sure to drink your Ovaltine. (Decoded via the 33rd Degree Royal Arch Cipher.)",
  "The true Lost Word is actually the Wi-Fi password taped to the bottom of the Secretary's router.",
  "There is no secret world government—we can't even agree on whether to serve green beans or corn at the stated dinner.",
  "The Goat is real, he is unionized, and he refuses to work past 8:30 PM without alfalfa.",
  "Every Past Master is issued a pocket-sized rulebook containing only the phrases 'In my year…' and 'That's not how we did it in '98.'",
  "The All-Seeing Eye is mostly just watching to see who sneaks out before helping stack the folding chairs.",
  "The true secret of Freemasonry is learning how to turn a 10-minute agenda into a 2-hour committee debate.",
  "If you say 'Albert Pike' three times in front of a mirror, a Scottish Rite Valley mails you a dusty copy of Morals & Dogma.",
  "Our treasure is buried on Oak Island, right underneath three decades of unfiled minutes and a broken coffee urn.",
]

const ABSURD_PREFIXES = [
  "Most Worshipful, Right Eminent, Thrice Illustrious, Sovereign Grand",
  "Puissant, Most Excellent, Sublime & Supreme Past",
  "Illustrious, Right Worshipful, Grand High Chief Custodian of the",
]

const ABSURD_SUFFIXES = [
  "33°, K.T., K.Y.C.H., G.C., P.G.M., P.H.P., P.I.M., P.C., M.S.-D.O.S., B.Y.O.B.",
  "P.M., P.Z., P.T.I.M., K.R.C., A.A.S.R., Y.R., A.M.D., R.T.F.M., L.O.L.",
  "32° K.C.C.H., Sovereign Grand Inspector of the Pancake Breakfast, Esq.",
]

// The site's Vault of Rarities (saved as "masonicUnlockedThemes" in
// localStorage, which this window shares with it) is passed on to Windows
// 93.11's achievements as "masonictitles.<theme>" (see 42/api/os/achievements/catalog.js).
const VAULT_KEY = "masonicUnlockedThemes"
const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)

function vaultUnlocks() {
  try {
    const list = JSON.parse(localStorage.getItem(VAULT_KEY) || "[]")
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "Masonic Titles") {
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
  const known = new Set()

  async function passOn(ids, announce) {
    const achievements = await achievementsReady
    if (!achievements) return
    for (const id of ids) {
      if (known.has(id)) continue
      known.add(id)
      achievements.unlock("masonictitles." + id, announce ? {} : { quiet: true })
    }
    // the site's own 34th Degree: all 11 vault items
    if (vaultUnlocks().length >= 11 && !known.has("complete")) {
      known.add("complete")
      achievements.unlock("masonictitles.complete", announce ? {} : { quiet: true })
    }
  }
  const achieve = (id) => achievementsReady.then((a) => a?.unlock("masonictitles." + id)).catch(() => {})

  // what was found before (or outside Windows 93.11) counts quietly; anything
  // the page unlocks from now on arrives as a storage event
  passOn(vaultUnlocks(), false)
  window.addEventListener(
    "storage",
    (e) => {
      if (e.key === VAULT_KEY) passOn(vaultUnlocks(), true)
    },
    { signal: app.signal },
  )

  function getWin() {
    try {
      if (iframe && iframe.contentWindow && iframe.contentDocument) {
        return iframe.contentWindow
      }
    } catch {}
    return null
  }

  function clickById(id) {
    const win = getWin()
    if (!win) return false
    const el = win.document.getElementById(id)
    if (!el) return false
    el.click()
    return true
  }

  function getCurrentTitle() {
    const win = getWin()
    if (!win) return ""
    const el = win.document.getElementById("title1")
    return el ? el.textContent.trim() : ""
  }

  function setCustomTitle(newText) {
    const win = getWin()
    if (!win) return false
    const doc = win.document
    const titleEl = doc.getElementById("title1")
    const innerEl = doc.getElementById("title-scroll-inner")
    if (!titleEl) return false
    titleEl.textContent = newText
    if (innerEl) {
      innerEl.classList.add("reveal")
    }
    const frontCard = doc.getElementById("card-front-title")
    if (frontCard) frontCard.textContent = newText
    const duesCard = doc.getElementById("dues-card-title")
    if (duesCard) duesCard.textContent = newText
    return true
  }

  function loadSpecificSeed(hexSeed) {
    const win = getWin()
    if (!win) {
      if (iframe) iframe.src = `${APP_URL}?seed=${encodeURIComponent(hexSeed)}`
      return
    }
    const url = new URL(win.location.href)
    url.searchParams.set("seed", hexSeed)
    win.location.href = url.toString()
  }

  async function copyTitleToClipboard(transformFn = null) {
    let text = getCurrentTitle()
    if (!text) {
      clickById("new-title-btn")
      text = getCurrentTitle()
    }
    if (transformFn && text) {
      text = transformFn(text)
      setCustomTitle(text)
    }
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      alert(`Copied to clipboard:\n\n"${text}"`, "Clandestine Clipboard")
    } catch {
      clickById("copy-title-btn")
      alert(`Title:\n\n"${text}"`, "Masonic Titles")
    }
  }

  function wireUp() {
    const win = getWin()
    if (!win) return
    const doc = win.document
    if (!doc) return

    // Windows 93.11 announces vault unlocks itself, so the page's toast steps aside
    achievementsReady.then((achievements) => {
      if (!achievements) return
      try {
        if (typeof win.showUnlockToast === "function") win.showUnlockToast = () => {}
      } catch {}
    })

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
        achieve("konami")
        new Audio(KONAMI_SOUND).play().catch(() => {})
        const secretTitle =
          "Most Worshipful Sovereign Grand Master of the 94th Degree of the Ancient & Accepted Order of Clippy, 33° (Ret.), K.Y.C.H., F.A.Q., B.S.O.D."
        setCustomTitle(secretTitle)
        alert(
          "CLANDESTINE DEGREE CONFERRED!\n\n" +
            `"${secretTitle}"\n\n` +
            "Your apron has been upgraded to 256-color VGA.",
          "Grand Lodge Override",
        )
      },
      true,
    )
  }

  app.menubar = [
    {
      label: "File",
      content: [
        {
          label: "Copy Title (#copy-title-btn)",
          action: () => {
            if (!clickById("copy-title-btn")) copyTitleToClipboard()
          },
        },
        {
          label: "Copy Seed Permalink (#copy-permalink-btn)",
          action: () => clickById("copy-permalink-btn"),
        },
        {
          label: "Download Business & Dues Cards (#download-card-btn)",
          action: () => clickById("download-card-btn"),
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
      label: "Titles",
      content: [
        {
          label: "🔄 Generate New Title",
          action: () => clickById("new-title-btn"),
        },
        {
          label: "📅 Generate Meeting Agenda",
          action: () => clickById("agenda-btn"),
        },
        {
          label: "🔊 Read Title Aloud (Pompous Voice)",
          action: () => clickById("read-title-btn"),
        },
        "---",
        {
          label: "🎰 Toggle Casino Mode",
          action: () => clickById("casino-toggle-btn"),
        },
        {
          label: "👓 Cycle Font / Secret Cipher",
          action: () => clickById("legibility-toggle-btn"),
        },
        {
          label: "✠ Forge New Crest Motto Only",
          action: () => {
            const win = getWin()
            if (win && typeof win.regenerateCrestMottoOnly === "function") {
              win.regenerateCrestMottoOnly()
            }
          },
        },
        "---",
        {
          label: "Load Easter Egg Seed",
          content: EASTER_SEEDS.map((item) => ({
            label: item.label,
            action: () => loadSpecificSeed(item.seed),
          })),
        },
      ],
    },
    {
      label: "Parody Protocols",
      content: [
        {
          label: "👁️ Reveal Masonic Secrets…",
          action: () => alert(pick(MASONIC_SECRETS), "Supremely Classified Secret"),
        },
        "---",
        {
          label: "Inflate Current Title to 99° Absurdity",
          action: () =>
            copyTitleToClipboard(
              (current) => `${pick(ABSURD_PREFIXES)} ${current}, ${pick(ABSURD_SUFFIXES)}`,
            ),
        },
        {
          label: "Append Alphabet Soup Post-Nominals",
          action: () =>
            copyTitleToClipboard(
              (current) =>
                `${current}, 33°, K.T., K.Y.C.H., A.M.D., S.R.I.C.F., P.G.M., P.H.P., P.I.M., P.C., G.C., R.T.F.M., W.I.N.93`,
            ),
        },
        {
          label: "Read Heraldic Lore Description…",
          action: () => {
            const win = getWin()
            if (win && typeof win.buildHeraldicDescription === "function") {
              alert(win.buildHeraldicDescription(), "Heraldic Description")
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
    allow: "clipboard-write; clipboard-read; fullscreen",
    style: "width:100%; height:100%; border:0; display:block; background:#161514;",
    created(el) {
      iframe = el
      el.addEventListener("load", wireUp)
    },
  }
}