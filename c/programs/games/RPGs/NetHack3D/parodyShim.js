// parodyShim.js
// Runtime string & MEMFS shim for NetHack 3.6.7, NetHack 5.0, and SLASH'EM in NetHack 3D.
// Preserves upstream WASM binaries and save compatibility by translating only at the C -> JS UI boundary.

export const PARODY_DICTIONARY = {
  // 1. ROLES / CLASSES (NetHack 3.6.7, NetHack 5.0 & SLASH'EM)
  roles: [
    [/\bArcheologists?\b/g, (m) => (m.endsWith("s") ? "Digital Hoarders" : "Digital Hoarder")],
    [/\bBarbarians?\b/g, (m) => (m.endsWith("s") ? "Keyboard Warriors" : "Keyboard Warrior")],
    [/\bCavemen\b/g, "Legacy Sysadmins"],
    [/\bCaveman\b/g, "Legacy Sysadmin"],
    [/\bCavewomen\b/g, "Legacy Sysadmins"],
    [/\bCavewoman\b/g, "Legacy Sysadmin"],
    [/\bHealers?\b/g, (m) => (m.endsWith("s") ? "Helpdesk Techs" : "Helpdesk Tech")],
    [/\bKnights?\b/g, (m) => (m.endsWith("s") ? "White Knights" : "White Knight")],
    [/\bMonks?\b/g, (m) => (m.endsWith("s") ? "Arch Linux Users" : "Arch Linux User")],
    [/\bPriests?\b/g, (m) => (m.endsWith("s") ? "Tech Evangelists" : "Tech Evangelist")],
    [/\bPriestess(?:es)?\b/g, "Tech Evangelist"],
    [/\bRangers?\b/g, (m) => (m.endsWith("s") ? "Script Kiddies" : "Script Kiddie")],
    [/\bRogues?\b/g, (m) => (m.endsWith("s") ? "Crypto Bros" : "Crypto Bro")],
    [/\bSamurai\b/g, "Mall Ninja"],
    [/\bTourists?\b/g, (m) => (m.endsWith("s") ? "Windows 93 Tourists" : "Windows 93 Tourist")],
    [/\bValkyries?\b/g, (m) => (m.endsWith("s") ? "HR Managers" : "HR Manager")],
    [/\bWizards?\b/g, (m) => (m.endsWith("s") ? "10x Principal Engineers" : "10x Principal Engineer")],
    // SLASH'EM-specific roles
    [/\bFlame Mages?\b/g, (m) => (m.endsWith("s") ? "Reply Guys" : "Reply Guy")],
    [/\bIce Mages?\b/g, (m) => (m.endsWith("s") ? "Cold Emailers" : "Cold Emailer")],
    [/\bNecromancers?\b/g, (m) => (m.endsWith("s") ? "Legacy Code Maintainers" : "Legacy Code Maintainer")],
    [/\bUndead Slayers?\b/g, (m) => (m.endsWith("s") ? "Zombie Process Killers" : "Zombie Process Killer")],
    [/\bYeomen\b/g, "Middle Managers"],
    [/\bYeoman\b/g, "Middle Manager"],
    [/\bConvicts?\b/g, (m) => (m.endsWith("s") ? "Banned Users" : "Banned User")],
  ],

  // 2. RACES & DEMONYMS (NetHack + SLASH'EM)
  races: [
    [/\bHumans?\b/g, (m) => (m.endsWith("s") ? "NPCs" : "NPC")],
    [/\bhuman\b/g, "NPC"],
    [/\bElves\b/g, "Influencers"],
    [/\bElf\b/g, "Influencer"],
    [/\belf\b/g, "influencer"],
    [/\belven\b/gi, "artisanal"],
    [/\bDwarves\b/g, "Neckbeards"],
    [/\bDwarf\b/g, "Neckbeard"],
    [/\bdwarf\b/g, "neckbeard"],
    [/\bdwarvish\b/gi, "open-source"],
    [/\bGnomes?\b/g, (m) => (m.endsWith("s") ? "Internet Trolls" : "Internet Troll")],
    [/\bgnome\b/g, "internet troll"],
    [/\bgnomish\b/gi, "shitpost"],
    [/\bOrcs?\b/g, (m) => (m.endsWith("s") ? "Subreddit Mods" : "Subreddit Mod")],
    [/\borc\b/g, "subreddit mod"],
    [/\borcish\b/gi, "power-tripping"],
    // SLASH'EM-specific races
    [/\bDrow\b/gi, "Dark-Mode User"],
    [/\bHobbits?\b/gi, "Basement Dwellers"],
    [/\bVampires?\b/gi, "VC Parasite"],
    [/\bLycanthropes?\b/gi, "Furry"],
    [/\bDoppelgangers?\b/gi, "Deepfake"],
  ],

  // 3. MONSTERS (NetHack + SLASH'EM)
  monsters: [
    [/\bnewts?\b/gi, "unreproducible bug"],
    [/\bjackals?\b/gi, "spam bot"],
    [/\bkobolds?\b/gi, "junior dev"],
    [/\bgoblins?\b/gi, "cookie banner"],
    [/\bgrid bugs?\b/gi, "unhandled Promise rejection"],
    [/\bfloating eyes?\b/gi, "Smart TV telemetry camera"],
    [/\bgelatinous cubes?\b/gi, "node_modules folder"],
    [/\bacid blobs?\b/gi, "memory leak"],
    [/\bblue jell(?:y|ies)\b/gi, "Windows 95 BSOD"],
    [/\bspotted jell(?:y|ies)\b/gi, "kernel panic"],
    [/\bochre jell(?:y|ies)\b/gi, "segmentation fault"],
    [/\bcockatrices?\b/gi, "Blue Screen of Death"],
    [/\bchickatrices?\b/gi, "Registry Corruption Error"],
    [/\bmind flayers?\b/gi, "Agile Scrum Master"],
    [/\bmaster mind flayers?\b/gi, "SAFe Agile Consultant"],
    [/\brust monsters?\b/gi, "bit-rot daemon"],
    [/\bdisenchanters?\b/gi, "forced SaaS migration"],
    [/\bnymphs?\b/gi, "crypto phishing DM"],
    [/\bleprechauns?\b/gi, "IRS auditor"],
    [/\bKeystone Kops?\b/gi, "DMCA Takedown Bot"],
    [/\bshopkeepers?\b/gi, "scalper"],
    [/\bguards?\b/gi, "automod"],
    [/\bOracle\b/g, "StackOverflow Moderator"],
    [/\bWizard of Yendor\b/g, "The Algorithm"],
    [/\bDeath\b/g, "rm -rf /"],
    [/\bFamine\b/g, "Bandwidth Throttling"],
    [/\bPestilence\b/g, "Ransomware"],
    // SLASH'EM monsters
    [/\bgyps(?:y|ies)\b/gi, "NFT grifter"],
    [/\bdeep ones?\b/gi, "4chan lurker"],
    [/\bshoggoths?\b/gi, "monolithic PHP legacy app"],
    [/\bGrund's Stronghold\b/gi, "The Omaha Bunker"],
  ],

  // 4. OBJECTS & ITEMS (NetHack + SLASH'EM)
  objects: [
    [/\bfood rations?\b/gi, "microwave burrito"],
    [/\bC-rations?\b/gi, "expired MRE"],
    [/\bK-rations?\b/gi, "gas station sushi"],
    [/\blembas wafers?\b/gi, "Soylent bottle"],
    [/\bcramp?ons?\b/gi, "Crocs in sport mode"],
    [/\btin of ([a-z ]+) meat\b/gi, "can of Mystery Meat ($1)"],
    [/\bscroll of identify\b/gi, "StackOverflow accepted answer"],
    [/\bscroll of amnesia\b/gi, "Windows Update restart"],
    [/\bscroll of genocide\b/gi, "sudo rm -rf --no-preserve-root /"],
    [/\bscroll of teleportation\b/gi, "Alt+Tab"],
    [/\bscroll of create monster\b/gi, "npm install"],
    [/\bscroll of blank paper\b/gi, "Terms of Service"],
    [/\bpotion of healing\b/gi, "Mountain Dew Code Red"],
    [/\bpotion of extra healing\b/gi, "Baja Blast"],
    [/\bpotion of full healing\b/gi, "4 shots of espresso"],
    [/\bpotion of hallucination\b/gi, "unfiltered AI training data"],
    [/\bpotion of booze\b/gi, "gas station energy drink"],
    [/\bpotion of paralysis\b/gi, "mandatory Zoom all-hands"],
    [/\bwand of wishing\b/gi, "root shell"],
    [/\bwand of death\b/gi, "SIGKILL (-9)"],
    [/\bwand of digging\b/gi, "hex editor"],
    [/\bwand of cancellation\b/gi, "Twitter mob"],
    [/\bring of conflict\b/gi, "reply-all email thread"],
    [/\bring of invisibility\b/gi, "Incognito Mode"],
    [/\bring of levitation\b/gi, "VPN tunnel"],
    [/\bamulet of life saving\b/gi, "Ctrl+Z"],
    [/\bAmulet of Yendor\b/g, "Blue Checkmark"],
    [/\bcheap plastic imitation of the Amulet of Yendor\b/gi, "Twitter Blue subscription"],
    [/\bElbereth\b/g, "sudo"],
    [/\bzorkmids?\b/gi, "Dogecoins"],
    [/\bcredit cards?\b/gi, "stolen corporate Amex"],
    [/\bskeleton keys?\b/gi, "admin/admin credentials"],
    [/\btowel\b/gi, "ergonomic wrist rest"],
    [/\bExcalibur\b/g, "ThinkPad T480"],
    [/\bGrayswandir\b/g, "Model M Mechanical Keyboard"],
    [/\bMjollnir\b/g, "Ban Hammer"],
  ],

  // 5. RUMORS & FORTUNE COOKIES (Rewrites well-known vanilla rumors & adds custom ones)
  rumors: [
    [/They say that ([A-Z][^.!?]+[.!?])/g, (_, body) => `They say on Reddit that ${body}`],
    [/You hear that ([^.!?]+[.!?])/g, (_, body) => `A leaked Discord screenshot claims that ${body}`],
    [/Never trust a shopkeeper\./gi, "Never trust a SaaS vendor offering 'unlimited' seats."],
    [/Praying to your god may help in times of trouble\./gi, "Submitting a Jira ticket may help in times of trouble."],
    [/The DevTeam thinks of everything\./gi, "The DevTeam closed this issue as 'won't fix'."],
  ],

  // 6. ORACLE CONSULTATIONS
  oracles: [
    [/The Oracle (says|replies|intones):/gi, "ChatGPT-4o (hallucinating) replies:"],
    [/A major consultation costs/gi, "An Enterprise API tier consultation costs"],
    [/A minor consultation costs/gi, "A Free-tier rate-limited prompt costs"],
  ],

  // 7. EPITAPHS & GRAVESTONES (Engravings on dungeon headstones & dump logs)
  epitaphs: [
    [/Here lies ([^,.\n]+)/gi, "404 Not Found: $1"],
    [/Rest in [Pp]eace/g, "Process Terminated (Exit Code 137)"],
    [/Died of starvation/gi, "Died waiting for apt-get upgrade"],
    [/Killed by a system shock/gi, "Killed by a kernel panic in production"],
    [/Fell into a pit/gi, "Fell into a dependency hellhole"],
    [/Choked on ([^.\n]+)/gi, "Buffer overflowed while parsing $1"],
  ],
}

const EXTRA_MEMFS_RUMORS = [
  "They say that engraving 'sudo' in the dust scares away even the Wizard of Yendor.",
  "You hear that Windows 93 stores the Amulet of Yendor inside C:\\WINDOWS\\SYSTEM32.",
  "They say that dipping a 3.5-inch floppy disk into a fountain summons Dr. Marburg.",
  "Never run 'npm audit fix --force' on an unaligned altar!",
  "They say that the Dungeons of Doom are hosted on a Debian VPS in Omaha.",
]

function buildRuleList() {
  return [
    ...PARODY_DICTIONARY.roles,
    ...PARODY_DICTIONARY.races,
    ...PARODY_DICTIONARY.monsters,
    ...PARODY_DICTIONARY.objects,
    ...PARODY_DICTIONARY.rumors,
    ...PARODY_DICTIONARY.oracles,
    ...PARODY_DICTIONARY.epitaphs,
  ]
}

const ALL_RULES = buildRuleList()

export function transformParodyText(str) {
  if (typeof str !== "string" || !str) return str
  let result = str
  for (let i = 0; i < ALL_RULES.length; i++) {
    const [pattern, replacement] = ALL_RULES[i]
    result = result.replace(pattern, replacement)
  }
  return result
}

/**
 * Installs the runtime parody shim inside the NetHack 3D iframe window.
 * Safe to call on every iframe load; survives upstream WASM updates.
 */
export function installNetHackParodyShim(win, options = {}) {
  if (!win || win.__NH3D_PARODY_SHIM_INSTALLED__) return
  win.__NH3D_PARODY_SHIM_INSTALLED__ = true
  win.__NH3D_PARODY_ENABLED__ = options.enabled !== false

  const translate = (val) => (win.__NH3D_PARODY_ENABLED__ ? transformParodyText(val) : val)

  // Deep-transform strings inside arrays/objects passed to shim UI callbacks
  function translatePayload(item, depth = 0) {
    if (!win.__NH3D_PARODY_ENABLED__ || depth > 4 || item == null) return item
    if (typeof item === "string") return transformParodyText(item)
    if (Array.isArray(item)) {
      for (let i = 0; i < item.length; i++) {
        item[i] = translatePayload(item[i], depth + 1)
      }
      return item
    }
    if (typeof item === "object") {
      // Only mutate plain objects / menu descriptors, never typed arrays or DOM nodes
      if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer || item.nodeType) return item
      for (const key of Object.keys(item)) {
        if (typeof item[key] === "string") {
          // Avoid altering internal file paths, IDs, or CSS/icon identifiers
          if (!/^(id|path|url|src|icon|tile|glyph|ch|color|key)$/i.test(key)) {
            item[key] = transformParodyText(item[key])
          }
        } else if (typeof item[key] === "object") {
          translatePayload(item[key], depth + 1)
        }
      }
    }
    return item
  }

  // 1. Intercept the Emscripten C -> JS graphics/UI callback registered on globalThis/window
  // In NetHack 3.6.7, NetHack 5.0, and SLASH'EM, local_callback invokes globalThis[cbName](shimName, ...args)
  const wrappedCallbacks = new WeakSet()

  function wrapShimCallback(fn) {
    if (typeof fn !== "function" || wrappedCallbacks.has(fn)) return fn
    const wrapped = function (shimName, ...args) {
      if (win.__NH3D_PARODY_ENABLED__ && typeof shimName === "string") {
        // Transform all outgoing display strings (menus, prompts, messages, status, inventory, tombstones)
        for (let i = 0; i < args.length; i++) {
          args[i] = translatePayload(args[i])
        }
      }
      return fn.apply(this, [shimName, ...args])
    }
    wrappedCallbacks.add(wrapped)
    return wrapped
  }

  // Watch for React's NetHack graphics bridge attaching its callback function to window
  const originalDefineProperty = Object.defineProperty
  Object.defineProperty = function (target, prop, descriptor) {
    if (
      target === win &&
      typeof prop === "string" &&
      /nh|nethack|slashem|shim|callback/i.test(prop) &&
      descriptor &&
      typeof descriptor.value === "function"
    ) {
      descriptor = { ...descriptor, value: wrapShimCallback(descriptor.value) }
    }
    return originalDefineProperty.call(this, target, prop, descriptor)
  }

  // Also periodically check any newly assigned global callback properties on window
  const scanGlobals = () => {
    for (const key of Object.keys(win)) {
      if (/nh|nethack|slashem|shim|callback/i.test(key) && typeof win[key] === "function") {
        const current = win[key]
        if (!wrappedCallbacks.has(current)) {
          try {
            win[key] = wrapShimCallback(current)
          } catch {}
        }
      }
    }
  }
  const scanTimer = win.setInterval(scanGlobals, 250)
  win.addEventListener("unload", () => win.clearInterval(scanTimer), { once: true })

  // 2. Intercept Emscripten MEMFS data files (rumors.tru, rumors.fal, oracles, epitaphs)
  // Hooks Module.FS.createDataFile when the WASM runtime initializes
  const hookFS = (fsObj) => {
    if (!fsObj || fsObj.__parodyHooked) return
    fsObj.__parodyHooked = true
    const origCreateDataFile = fsObj.createDataFile.bind(fsObj)
    fsObj.createDataFile = function (parent, name, data, canRead, canWrite, canOwn) {
      const fullPath = `${parent || ""}/${name || ""}`
      if (
        win.__NH3D_PARODY_ENABLED__ &&
        /(rumors|oracles|epitaph|engrave|help|history)/i.test(fullPath) &&
        data
      ) {
        try {
          const decoder = new TextDecoder("utf-8")
          const encoder = new TextEncoder()
          const rawBytes = data instanceof Uint8Array ? data : new Uint8Array(data)
          let text = decoder.decode(rawBytes)
          text = transformParodyText(text)
          if (/rumors/i.test(fullPath)) {
            text += "\n" + EXTRA_MEMFS_RUMORS.join("\n") + "\n"
          }
          data = encoder.encode(text)
        } catch {}
      }
      return origCreateDataFile(parent, name, data, canRead, canWrite, canOwn)
    }
  }

  // Watch for Emscripten Module / FS objects across NetHack 3.6.7, 5.0, and SLASH'EM
  const watchInterval = win.setInterval(() => {
    if (win.FS) hookFS(win.FS)
    if (win.Module?.FS) hookFS(win.Module.FS)
    if (win.nethackGlobal?.FS) hookFS(win.nethackGlobal.FS)
  }, 200)
  win.addEventListener("unload", () => win.clearInterval(watchInterval), { once: true })

  // 3. Intercept React Startup UI & Character Creator DOM text nodes
  // Covers role/race dropdowns and descriptions rendered in React before WASM starts
  const originalTextMap = new WeakMap()

  function processTextNode(node) {
    if (!node || node.nodeType !== 3) return
    const parentTag = node.parentElement?.tagName
    if (parentTag === "SCRIPT" || parentTag === "STYLE" || parentTag === "TEXTAREA") return

    if (!originalTextMap.has(node)) {
      originalTextMap.set(node, node.nodeValue)
    }
    const orig = originalTextMap.get(node)
    const desired = win.__NH3D_PARODY_ENABLED__ ? transformParodyText(orig) : orig
    if (node.nodeValue !== desired) {
      node.nodeValue = desired
    }
  }

  function walkAndTranslate(root) {
    if (!root) return
    const walker = win.document.createTreeWalker(root, win.NodeFilter.SHOW_TEXT, null)
    let n
    while ((n = walker.nextNode())) {
      processTextNode(n)
    }
  }

  const startObserver = () => {
    if (!win.document?.body) return
    walkAndTranslate(win.document.body)
    const observer = new win.MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") {
          processTextNode(m.target)
        } else if (m.type === "childList") {
          for (const added of m.addedNodes) {
            if (added.nodeType === 3) processTextNode(added)
            else if (added.nodeType === 1) walkAndTranslate(added)
          }
        }
      }
    })
    observer.observe(win.document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    })
    win.__NH3D_REFRESH_PARODY_DOM__ = () => walkAndTranslate(win.document.body)
  }

  if (win.document.readyState === "loading") {
    win.document.addEventListener("DOMContentLoaded", startObserver, { once: true })
  } else {
    startObserver()
  }
}