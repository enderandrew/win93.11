// The notifications nobody asked for: Windows Update, low disk space and
// the Desktop Cleanup Wizard. Each shows up once per session, a few minutes
// apart, and only while "Parody Notifications" is on (Start > Settings).

import { notifications } from "../../../api/os/notifications.js"
import { NAG_MESSAGES, getThemeMessage, UPDATES } from "./parodyCatalog.js"
import { editionFor } from "./editions.js"
import { visibleInterval } from "./visibleInterval.js"
import { trayBalloon } from "./balloon.js"
import { getOs, getShellSettings } from "./settings.js"
import { askConfirm } from "./askConfirm.js"

const MINUTE = 60_000

const timers = new Set()
let started = false, saverActive = false
let nextThemeAt = 0, nextNagAt = 0
const seenThemes = new Set()
function later(ms, fn) {
  const id = setTimeout(async () => {
    timers.delete(id)
    try {
      const settings = await getShellSettings()
      if (!settings.nags) return
      if (document.hidden || saverActive) { later(MINUTE, fn); return }
      if (Date.now() < nextNagAt) { later(nextNagAt - Date.now() + 100, fn); return }
      nextNagAt = Date.now() + MINUTE
      await fn()
    } catch (error) { console.warn("Parody notification failed", error) }
  }, ms)
  timers.add(id)
}

// MARK: Windows Update

export function windowsUpdateBalloon() {
  trayBalloon({
    source: "Windows Update", simulated: true, actionCommand: "winupdate93",
    title: "Updates are ready for your computer",
    glyph: "!",
    text: `Windows 93.11 has 93 fictional updates available, including ${UPDATES[0][0]}. Your work will probably be fine.`,
    buttons: [
      {
        label: "Restart now",
        action: async () => {
          const { restartWithUpdates } = await import("./shutdown.js")
          if (await askConfirm("Restart Windows 93.11 after a simulated update? Save your open work first.")) await restartWithUpdates()
        },
      },
      { label: "View updates", action: async () => { const os = await getOs(); if (os.apps?.getManifest?.("winupdate93")) return os.exec("winupdate93") } },
      {
        label: "Remind me later",
        dodge: true, // it would rather you restarted
        action: () => later(10 * MINUTE, windowsUpdateBalloon),
      },
    ],
  })
}

// MARK: Low disk space

const formatBytes = (n) => {
  const units = ["bytes", "KB", "MB", "GB", "TB"]
  let i = 0
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${i === 0 ? n : n.toFixed(1)} ${units[i]}`
}

export async function lowDiskBalloon() {
  // the alarm is fake, the numbers in brackets are the browser's real ones
  let real = ""
  try {
    const { usage, quota } = await navigator.storage.estimate()
    if (usage !== undefined && quota) {
      real = ` (Actually: ${formatBytes(usage)} used of ${formatBytes(quota)}.)`
    }
  } catch {}

  trayBalloon({
    source: "Windows Nags", simulated: true,
    actionCommand: "storageinspect",
    title: "Low Disk Space",
    glyph: "!",
    text: `You are running out of disk space on (C:). 93 bytes free.${real} To free space by deleting old or unnecessary files, click here.`,
    onClick: async () => (await getOs()).explorer("/trash/"),
    buttons: [
      {
        label: "Open Trash",
        action: async () => (await getOs()).explorer("/trash/"),
      },
    ],
  })
}

// MARK: Desktop Cleanup Wizard

export function cleanupBalloon() {
  const open = async () => {
    const { showCleanupWizard } = await import("./cleanupWizard.js")
    showCleanupWizard()
  }
  trayBalloon({
    source: "Windows Nags", simulated: true,
    title: "There are unused icons on your desktop",
    text: "The desktop cleanup wizard can help you clean up your desktop. Click this balloon to start the wizard.",
    onClick: open,
    buttons: [{ label: "Start the wizard", action: open }],
  })
}

export function initNags() {
  if (started) return
  started = true
  window.addEventListener("ui:screensaver.start", () => { saverActive = true })
  window.addEventListener("ui:screensaver.stop", () => { saverActive = false })
  later(3 * MINUTE, windowsUpdateBalloon)
  later(7 * MINUTE, lowDiskBalloon)
  later(12 * MINUTE, cleanupBalloon)
  // A shuffled, bounded selection of additional nags. No endless spam.
  const bag = [...NAG_MESSAGES].sort(() => Math.random() - .5).slice(0, 4)
  bag.forEach(([title, text, command], i) => later((16 + i * 6) * MINUTE, async () => {
    const os = await getOs()
    trayBalloon({ source: "Windows Nags", title, text, simulated: true, actionCommand: command, timeout: 9000,
      buttons: os.apps?.getManifest?.(command) ? [{ label: "Investigate", action: () => os.exec(command) }] : [] })
  }))
  // One Easter egg per applied theme per page session, spaced out globally.
  nextThemeAt = Date.now() + MINUTE
  visibleInterval(async () => {
    if (saverActive || Date.now() < nextThemeAt) return
    try {
      const settings = await getShellSettings()
      if (!settings.nags || saverActive || document.hidden || !notifications.shouldPresent("Theme Easter Eggs", "info")) return
      const theme = [...document.documentElement.classList].find(c => c.startsWith("theme--"))?.slice(7)
      if (seenThemes.has(theme)) return
      const message = getThemeMessage(theme)
      if (!message) return
      seenThemes.add(theme); nextThemeAt = Date.now() + 5 * MINUTE
      const os = await getOs()
      await os.notify({ source: "Theme Easter Eggs", title: message[0], message: message[1], simulated: true, timeout: 9000, action: editionFor(theme).action })
      await os.achievements?.collect("system.themeeggs", theme)
    } catch (error) { console.warn("Theme message failed", error) }
  }, MINUTE)
}
