// Command & Conquer: Red Alert for Windows 93
// Embeds https://enderandrew.com/red-alert/ with canvas focus & CRT display filters.

const APP_URL =
  window.location.hostname === "enderandrew.com"
    ? "/red-alert/"
    : "https://enderandrew.com/red-alert/"

const DISPLAY_FILTERS = {
  none: {
    label: "Standard (Full Color)",
    css: "none",
  },
  soviet: {
    label: "Soviet Red Alert Tint",
    css: "sepia(1) hue-rotate(-38deg) saturate(3.2) contrast(1.15)",
  },
  chronosphere: {
    label: "Chronosphere Blue Shift",
    css: "sepia(1) hue-rotate(175deg) saturate(3.0) contrast(1.15)",
  },
  green: {
    label: "CRT Green Phosphor (P1)",
    css: "grayscale(1) sepia(1) hue-rotate(70deg) saturate(4.5) brightness(0.95) contrast(1.25)",
  },
  amber: {
    label: "CRT Amber Monochrome (P3)",
    css: "grayscale(1) sepia(1) hue-rotate(-12deg) saturate(5) brightness(0.95) contrast(1.25)",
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
              z-index: 99999;
              background: repeating-linear-gradient(
                to bottom,
                rgba(0,0,0,0) 0px,
                rgba(0,0,0,0) 2px,
                rgba(0,0,0,0.32) 3px,
                rgba(0,0,0,0.32) 4px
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
      const canvas = win.document?.querySelector("canvas")
      if (canvas) {
        if (!canvas.hasAttribute("tabindex")) canvas.setAttribute("tabindex", "0")
        canvas.focus()
      }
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
          label: "Reload Red Alert",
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
    allow: "fullscreen; autoplay; gamepad; pointer-lock",
    style:
      "width:100%; height:100%; border:0; display:block; background:#000; transition:filter 0.15s ease;",
    created(el) {
      iframe = el
      el.addEventListener("load", () => {
        applyFilter(currentFilter)
        setScanlines(scanlinesEnabled)
        focusAndResizeGame()
        setTimeout(focusAndResizeGame, 250)
        setTimeout(focusAndResizeGame, 750)
      })
    },
  }
}