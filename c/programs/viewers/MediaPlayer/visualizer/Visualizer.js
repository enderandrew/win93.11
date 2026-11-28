import { takePending } from "./bridge.js"
import { VISUALIZATIONS, DEFAULT_VIZ, vizById } from "./list.js"

/**
 * Bananamp Visualizer: the window MediaPlayer's VIS button opens. The picture lives in index.html (host.js); this file is
 * the window around it: the menubar, switching, cycling, and closing along with
 * the MediaPlayer that opened it.
 *
 * Switching reloads the page, so each visualization starts from a clean slate
 * (several of the v2 ones define globals like THREE or canvas()).
 */

const PREF = "w93.bananamp.viz"
const readPref = () => {
  try {
    return localStorage.getItem(PREF)
  } catch {
    return null
  }
}
const writePref = (id) => {
  try {
    localStorage.setItem(PREF, id)
  } catch {}
}

/** @param {import("42/api/os/App.js").App} app */
export function renderApp(app) {
  const launch = takePending() ?? {}
  const bridge = launch.bridge ?? null
  let current = vizById(launch.viz)?.id ?? vizById(readPref())?.id ?? DEFAULT_VIZ
  let cycleTimer = null
  let iframe = null

  const host = () => iframe?.contentWindow?.bananampHost

  const controller = {
    next: () => step(1),
    prev: () => step(-1),
    random,
    maximize: () => app.maximize?.() ?? app.el?.closest?.("ui-dialog")?.maximize?.(),
  }

  function show(id) {
    const viz = vizById(id)
    if (!viz) return
    current = viz.id
    writePref(current)
    app.setTitle?.(`Bananamp Visualizer - ${viz.title}`)
    if (!iframe) return
    // the page re-hooks itself on load (see hook())
    const url = new URL(iframe.src || "index.html", location.href)
    url.searchParams.set("viz", current)
    iframe.src = url.href
  }

  function step(dir) {
    const i = VISUALIZATIONS.findIndex((v) => v.id === current)
    show(VISUALIZATIONS[(i + dir + VISUALIZATIONS.length) % VISUALIZATIONS.length].id)
  }

  function random() {
    const others = VISUALIZATIONS.filter((v) => v.id !== current)
    show(others[Math.floor(Math.random() * others.length)].id)
  }

  function setCycle(on) {
    clearInterval(cycleTimer)
    cycleTimer = on ? setInterval(random, 30_000) : null
  }

  const close = () => (app.close ? app.close() : app.destroy?.())

  // let MediaPlayer switch, focus and close this window
  if (bridge) {
    bridge.window = {
      show,
      close,
      focus: () => (app.activate ?? app.focus)?.call(app),
    }
  }

  // MediaPlayer closed: so do we
  bridge?.signal?.addEventListener("abort", close, { once: true })
  app.signal?.addEventListener?.(
    "abort",
    () => {
      setCycle(false)
      host()?.stop()
      if (bridge?.window?.show === show) {
        bridge.window = null
        bridge.onWindowClosed?.()
      }
    },
    { once: true },
  )

  app.on("ready", () => {
    iframe = app.el.querySelector("iframe")
    if (!iframe) return
    iframe.setAttribute("allow", "fullscreen; autoplay")
    iframe.setAttribute("allowfullscreen", "")
    const hook = () => {
      const h = host()
      if (!h) return false
      h.start({ bridge, viz: current, controller })
      if (!bridge) h.showOSD("Not connected to MediaPlayer: playing imaginary music", 4000)
      return true
    }
    iframe.addEventListener("load", () => {
      if (!hook()) iframe.contentWindow?.addEventListener("bananamp-ready", hook, { once: true })
    })
    // load the chosen one (with the fullscreen permission now in place)
    show(current)
  })

  const vizItems = (from) =>
    VISUALIZATIONS.filter((v) => v.from === from).map((v) => ({
      tag: "radio",
      name: `${app.id}__viz`,
      value: v.id,
      label: v.title,
      checked: () => current === v.id,
      action: () => show(v.id),
    }))

  app.menubar = [
    {
      label: "Visualization",
      content: [
        ...vizItems("v2"),
        "---",
        ...vizItems("v3"),
        "---",
        app.registerAction({ label: "Next", shortcut: "Alt+Right", action: () => step(1) }),
        app.registerAction({ label: "Previous", shortcut: "Alt+Left", action: () => step(-1) }),
        app.registerAction({ label: "Random", shortcut: "Alt+R", action: random }),
        {
          tag: "checkbox",
          label: "Change Every 30 Seconds",
          checked: () => Boolean(cycleTimer),
          action: (e, target) => setCycle(target?.checked ?? !cycleTimer),
        },
        "---",
        app.registerAction({ label: "Full Screen", shortcut: "F11", action: () => host()?.toggleFullscreen() }),
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Help",
      content: [
        {
          label: "Keyboard Shortcuts",
          action: () =>
            host()?.showOSD("← → change · R random · F or double-click full screen · Esc leave full screen", 5000),
        },
        "---",
        app.menus.about(),
      ],
    },
  ]
}
