import { sleep } from "../../lib/timing/sleep.js"
import { MediaNode } from "../../lib/audio/generator/MediaNode.js"
import { mixer } from "../../lib/audio/mixer.js"
import { RecyclePool } from "../../lib/structure/Pool.js"
import { cssVar } from "../../lib/cssom/cssVar.js"

// const activeSounds = new WeakSet()

const pool = new RecyclePool(
  () => {
    const node = new MediaNode(mixer.context, { type: "audio" })
    node.mediaElement.volume = 0.2
    node.connect(mixer.mainTrack)
    node.mediaElement.addEventListener("ended", () => {
      stopSound(node)
    })
    return node
  },
  { max: 5 },
)

const ACHIEVEMENT_SOUND = "/c/users/windows93/interface/themes/windows9x/schemes/Windows%2093/achievement.ogg"

/**
 * @param {string} src
 * @param {{ onError?: (error: Error) => void }} [options]
 */
export function playSound(src, options) {
  const node = pool.get()
  // activeSounds.add(node)
  node.src = src
  node.mediaElement.play().catch((err) => {
    if (err.name === "AbortError") return
    // stopSound(node)
    if (options?.onError) options.onError(err)
    else console.log("system sound", err)
  })
  return node
}

/**
 * Stop playback, including pending loading, and release the sound node.
 * @param {MediaNode} node
 */
export function stopSound(node) {
  // if (!activeSounds.delete(node)) return
  node.pause()
  node.mediaElement.removeAttribute("src")
  node.mediaElement.load()
  pool.recycle(node)
}

export async function playSystemSound(registryName) {
  const val = cssVar.get(`--Sound-${registryName}`)
  if (!val) return

  // Extract path from 'url("path")' or '"path"'
  const match = val.match(/url\(["']?(.*?)["']?\)|["'](.*?)["']/)
  let src = match ? match[1] || match[2] : val
  try {
    src = decodeURIComponent(src)
  } catch {}

  return playSound(src)
}

/** Register desktop and UI sound handlers. */
export function systemSounds(options) {
  if (options?.skipStartupSound !== true) {
    window.addEventListener(
      "ui:desktop.displayed",
      () => {
        if (mixer.context.state === "running") {
          playSystemSound("SystemStart")
        }
      },
      { once: true },
    )
  }

  window.addEventListener("ui:trash.empty", () => {
    playSystemSound("EmptyRecycleBin")
  })

  let rebooting = false
  window.addEventListener("ui:desktop.reboot", async (event) => {
    if (rebooting) return
    rebooting = true
    if (!event.detail?.solitairePlayed) {
      try { await (await import("../../ui/desktop/shell/shutdown.js")).playSolitaireExit() }
      catch (error) { console.warn("Optional restart animation skipped", error) }
    }
    const safe = event.detail?.safeMode === true
    playSystemSound("SystemExit")

    await sleep(500)
    document.querySelector("#desktop ui-folder")?.classList.add("invisible")
    await sleep(500)
    document.querySelector("#taskbar")?.classList.add("hide")
    // TODO: wait for sound to finish
    await sleep(1000) // temp workaround
    const destination = new URL(location.pathname, location.origin)
    if (safe) { destination.searchParams.set("safe-mode", "1"); destination.searchParams.set("sys42-recovery", "1") }
    location.href = destination.href
  })

  window.addEventListener("ui:explorer.navigate", () => {
    playSystemSound("Navigating")
  })

  // MARK: Toasts
  // ------

  window.addEventListener("ui:toast.open", (e) => {
    if (e.target.sound === false || e.target.silent) return

    const { sound } = e.target
    if (sound) {
      playSound(sound)
    } else if (e.target.classList.contains("ui-toast--achievement")) {
      // the theme's own, or the Windows 93 one for themes that don't have one
      playSystemSound("Achievement").then((node) => node ?? playSound(ACHIEVEMENT_SOUND))
    } else if (e.target.classList.contains("ui-toast--error")) {
      playSystemSound("SystemNotification")
    } else {
      playSystemSound("Default")
    }
  })

  // MARK: Menus
  // -----------

  window.addEventListener("ui:menu.open", (e) => {
    if (e.target.openerEl?.id === "start") {
      playSystemSound("SystemStartMenu")
    } else {
      playSystemSound("MenuPopup")
    }
  })

  window.addEventListener("ui:menuitem.activate", () => {
    playSystemSound("MenuCommand")
  })

  // MARK: Dialogs
  // -------------

  window.addEventListener("ui:dialog.maximize", () => {
    playSystemSound("Maximize")
  })

  window.addEventListener("ui:dialog.restore", () => {
    playSystemSound("RestoreDown")
  })

  window.addEventListener("ui:dialog.minimize", () => {
    playSystemSound("Minimize")
  })

  window.addEventListener("ui:dialog.unminimize", () => {
    playSystemSound("RestoreUp")
  })

  window.addEventListener("ui:dialog.close", (e) => {
    if (e.target.app) {
      playSystemSound("Close")
    }
  })

  window.addEventListener("ui:dialog.open", async (e) => {
    if (e.target.sound === false || e.target.silent) return

    await sleep(100)

    const { sound } = e.target
    if (sound) {
      playSound(sound)
    } else if (
      e.target.icon === "error" ||
      e.target.classList.contains("ui-dialog-alert--error")
    ) {
      playSystemSound("SystemHand")
    } else if (
      e.target.icon === "info" ||
      e.target.classList.contains("ui-dialog-about")
    ) {
      playSystemSound("SystemAsterisk")
    } else if (
      e.target.icon === "question" ||
      e.target.classList.contains("ui-dialog-confirm")
    ) {
      playSystemSound("SystemQuestion")
    } else if (
      e.target.icon === "warning" ||
      e.target.classList.contains("ui-dialog-alert")
    ) {
      playSystemSound("SystemExclamation")
    } else if (e.target.app) {
      playSystemSound("Open")
    }
  })
}
