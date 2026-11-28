// ASCII Patrol for Windows 93
// Embeds https://enderandrew.com/ascii-patrol/ with retro CRT / terminal screen filters.

const APP_URL =
  window.location.hostname === "enderandrew.com"
    ? "/ascii-patrol/"
    : "https://enderandrew.com/ascii-patrol/"

const DISPLAY_FILTERS = {
  none: {
    label: "Standard (Full Color)",
    css: "none",
  },
  green: {
    label: "CRT Green Phosphor (P1)",
    css: "grayscale(1) sepia(1) hue-rotate(70deg) saturate(4.5) brightness(0.95) contrast(1.25)",
  },
  amber: {
    label: "CRT Amber Monochrome (P3)",
    css: "grayscale(1) sepia(1) hue-rotate(-12deg) saturate(5) brightness(0.95) contrast(1.25)",
  },
  sepia: {
    label: "Warm Sepia Terminal",
    css: "sepia(0.9) contrast(1.1) brightness(0.95)",
  },
  paper: {
    label: "Inverted / Teletype Paper",
    css: "invert(1) hue-rotate(180deg) contrast(1.1)",
  },
  highcontrast: {
    label: "High-Contrast B&W",
    css: "grayscale(1) contrast(1.6) brightness(1.05)",
  },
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
              z-index: 9999;
              background: repeating-linear-gradient(
                to bottom,
                rgba(0,0,0,0) 0px,
                rgba(0,0,0,0) 2px,
                rgba(0,0,0,0.35) 3px,
                rgba(0,0,0,0.35) 4px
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
      if (typeof win.resize === "function") {
        win.resize(null)
      }
      win.dispatchEvent(new win.Event("resize"))
    } catch {}
  }

  app.menubar = [
    {
      label: "File",
      content: [
        {
          label: "Focus & Refresh Canvas",
          action: () => focusAndResizeGame(),
        },
        {
          label: "Reload Game",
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
    allow: "fullscreen; autoplay",
    style:
      "width:100%; height:100%; border:0; display:block; background:#000; transition:filter 0.15s ease;",
    created(el) {
      iframe = el
      el.addEventListener("load", () => {
        applyFilter(currentFilter)
        setScanlines(scanlinesEnabled)
        focusAndResizeGame()
        setTimeout(focusAndResizeGame, 150)
        setTimeout(focusAndResizeGame, 500)
      })
    },
  }
}