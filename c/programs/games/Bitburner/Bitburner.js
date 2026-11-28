// Bitburner for Windows 93
// Embeds https://enderandrew.com/bitburner/ using a direct root iframe + terminal filters & Netscript helpers.

const APP_URL =
  window.location.hostname === "enderandrew.com"
    ? "/bitburner/"
    : "https://enderandrew.com/bitburner/"

const DISPLAY_FILTERS = {
  none: {
    label: "Standard (Default Dark)",
    css: "none",
  },
  green: {
    label: "Matrix Green Phosphor (P1)",
    css: "grayscale(1) sepia(1) hue-rotate(70deg) saturate(4.2) brightness(0.95) contrast(1.2)",
  },
  amber: {
    label: "Amber Mainframe (P3)",
    css: "grayscale(1) sepia(1) hue-rotate(-12deg) saturate(4.8) brightness(0.95) contrast(1.2)",
  },
  synthwave: {
    label: "W93 Magenta / Cyberpunk Tint",
    css: "hue-rotate(25deg) saturate(1.35) contrast(1.1)",
  },
  paper: {
    label: "Inverted / Corporate Audit Mode",
    css: "invert(1) hue-rotate(180deg) contrast(1.05)",
  },
}

const EARLY_HACK_SCRIPT = `/** @param {NS} ns */
export async function main(ns) {
  const target = ns.args[0] || "n00dles";
  const moneyThresh = ns.getServerMaxMoney(target) * 0.75;
  const securityThresh = ns.getServerMinSecurityLevel(target) + 5;

  while (true) {
    if (ns.getServerSecurityLevel(target) > securityThresh) {
      await ns.weaken(target);
    } else if (ns.getServerMoneyAvailable(target) < moneyThresh) {
      await ns.grow(target);
    } else {
      await ns.hack(target);
    }
  }
}`

const AUTO_NUKE_SCRIPT = `/** @param {NS} ns */
export async function main(ns) {
  const hosts = ["n00dles", "foodnstuff", "sigma-cosmetics", "joesguns", "hong-fang-tea", "harakiri-sushi", "iron-gym"];
  for (const host of hosts) {
    if (ns.fileExists("BruteSSH.exe", "home")) ns.brutessh(host);
    if (ns.fileExists("FTPCrack.exe", "home")) ns.ftpcrack(host);
    if (ns.getServerNumPortsRequired(host) <= 2 && !ns.hasRootAccess(host)) {
      ns.nuke(host);
      ns.tprint("Rooted: " + host);
    }
  }
}`

const SYNDICATE_MEMOS = [
  "MEMO FROM BITRUNNERS: Stop leaving 'BruteSSH.exe' on unencrypted floppy disks in C:\\TEMP.",
  "JoesGuns HR Dept: We have noticed a 4,200% spike in unauthorized grow() calls against our register. Please cease.",
  "Daedalus Recruitment: You have achieved 2,500 Hacking skill, yet you still haven't cleared your Windows 93 Recycle Bin.",
  "NiteSec Advisory: Running 400 threads of early-hack.js on 'home' with 8 GB RAM is not a valid space heater.",
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

async function alert(message, label = "Bitburner Terminal") {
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
  let currentFilter = "none"
  let scanlinesEnabled = false

  function applyFilter(key) {
    currentFilter = DISPLAY_FILTERS[key] ? key : "none"
    if (iframe) {
      iframe.style.filter = DISPLAY_FILTERS[currentFilter].css
    }
  }

  function setScanlines(enabled) {
    scanlinesEnabled = !!enabled
    try {
      const doc = iframe?.contentDocument
      if (!doc) return
      let styleEl = doc.getElementById("w93-scanlines")
      if (scanlinesEnabled) {
        if (!styleEl) {
          styleEl = doc.createElement("style")
          styleEl.id = "w93-scanlines"
          styleEl.textContent = `
            body::after {
              content: "";
              position: fixed;
              inset: 0;
              pointer-events: none;
              z-index: 99999;
              background: repeating-linear-gradient(
                to bottom,
                rgba(0,0,0,0) 0px,
                rgba(0,0,0,0) 2px,
                rgba(0,0,0,0.3) 3px,
                rgba(0,0,0,0.3) 4px
              );
            }
          `
          doc.head?.appendChild(styleEl)
        }
      } else if (styleEl) {
        styleEl.remove()
      }
    } catch {}
  }

  function focusAndResizeGame() {
    if (!iframe) return
    iframe.focus()
    try {
      const win = iframe.contentWindow
      if (!win) return
      win.focus()
      win.dispatchEvent(new win.Event("resize"))
      const termInput = win.document?.querySelector("input[type='text'], textarea")
      termInput?.focus()
    } catch {}
  }

  async function copySnippet(code, filename) {
    try {
      await navigator.clipboard.writeText(code)
      alert(
        `Copied ${filename} to clipboard!\n\nIn the Bitburner terminal, run:\n  nano ${filename}\n  Ctrl+V, then Ctrl+S to save.`,
        "Netscript Clipboard",
      )
    } catch {
      alert(code, filename)
    }
  }

  app.menubar = [
    {
      label: "File",
      content: [
        {
          label: "Focus Terminal & Refresh",
          action: () => focusAndResizeGame(),
        },
        {
          label: "Reload Bitburner",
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
      label: "Netscript",
      content: [
        {
          label: "Copy early-hack.js (Weaken/Grow/Hack Loop)",
          action: () => copySnippet(EARLY_HACK_SCRIPT, "early-hack.js"),
        },
        {
          label: "Copy auto-nuke.js (Starter Root Script)",
          action: () => copySnippet(AUTO_NUKE_SCRIPT, "auto-nuke.js"),
        },
        "---",
        {
          label: "Intercept Darkweb Transmission…",
          action: () => alert(pick(SYNDICATE_MEMOS), "TOR Router Intercept"),
        },
      ],
    },
    {
      label: "Display",
      content: [
        ...Object.entries(DISPLAY_FILTERS).map(([key, def]) => ({
          label: def.label,
          action: () => applyFilter(key),
        })),
        "---",
        {
          label: "Toggle CRT Scanlines",
          action: () => setScanlines(!scanlinesEnabled),
        },
        {
          label: "Reset Display Defaults",
          action: () => {
            applyFilter("none")
            setScanlines(false)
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
    allow: "clipboard-write; clipboard-read; fullscreen; autoplay",
    style:
      "width:100%; height:100%; border:0; display:block; background:#000; transition:filter 0.15s ease;",
    created(el) {
      iframe = el
      el.addEventListener("load", () => {
        applyFilter(currentFilter)
        setScanlines(scanlinesEnabled)
        focusAndResizeGame()
        setTimeout(focusAndResizeGame, 200)
        setTimeout(focusAndResizeGame, 600)
      })
    },
  }
}