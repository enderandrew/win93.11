// Desktop shell extras: Aero Snap and Shake, the Alt+` window switcher,
// taskbar thumbnails, the Run dialog, Properties, progress dialogs, file
// undo, the desktop assistant and screen savers. Loaded once by desktop.js.
//
// Themes can restyle everything here with these classes:
//   .ui-snap-preview  .ui-thumbnail(__title|__image|__empty)
//   .ui-alttab(__preview|__items|__item|__title)  ui-icon[link] (arrow)
//   .ui-dialog-properties  .ui-dialog-run  .ui-dialog-progress
// and these variables: --ui-snap-preview-bg, --ui-snap-preview-border

import { initSnap, snap, unsnap, snapSettings } from "./shell/snap.js"
import { initWindowTools, showTaskView } from "./shell/windowTools.js"
import { initAltTab } from "./shell/altTab.js"
import { initFrameKeys } from "./shell/frameKeys.js"
import { initThumbnails } from "./shell/thumbnails.js"
import { initRunShortcut, showRunDialog } from "./shell/run.js"
import { initIconPolish } from "./shell/iconPolish.js"
import { initStartMenu7, toggleStartMenu7 } from "./shell/startMenu7.js"
import { initTaskbarExtras, openTaskManager } from "./shell/taskbar.js"
import { showProperties } from "./shell/properties.js"
import { progress, withProgress } from "./shell/progress.js"
import { fileUndo } from "../../api/os/fileUndo.js"
import { initAssistant, assistant } from "./shell/assistant.js"
import { initScreensaver, screensaver } from "./shell/screensaver.js"
import { initJuice, juice } from "./shell/juice.js"
import { EXTRAS_CSS } from "./shell/extrasStyle.js"
import { getShellSettings } from "./shell/settings.js"
import { initQuickLaunch, showDesktop } from "./shell/quickLaunch.js"
import { initClock } from "./shell/clock.js"
import { initRecent, recent } from "./shell/recent.js"
import { initDesktops, desktops } from "./shell/desktops.js"
import { initTaskManager, showTaskManager } from "./shell/taskManager.js"
import { showShutDownDialog } from "./shell/shutdown.js"
import { showActivationDialog, updateWatermark } from "./shell/activation.js"
import { initNags } from "./shell/nags.js"
import { initTrails, trails } from "./shell/trails.js"
import { initTrayIcons } from "./shell/trayIcons.js"
import { initAchievements, achievements } from "../../api/os/achievements.js"

const SHORTCUT_ARROW = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 11 11" shape-rendering="crispEdges"><rect x=".5" y=".5" width="10" height="10" fill="#fff" stroke="#000"/><path d="M3 8V6c0-1.5 1-2.5 2.5-2.5H6V2l3 2.5L6 7V5.5h-.5C4.5 5.5 4 6 4 7v1z" fill="#000"/></svg>`,
)}")`

const CSS = `
.ui-snap-preview {
  position: absolute; top: 0; left: 0;
  pointer-events: none;
  opacity: 0;
  background: var(--ui-snap-preview-bg, color-mix(in srgb, Highlight 22%, transparent));
  border: var(--ui-snap-preview-border, 1px solid color-mix(in srgb, Highlight 70%, transparent));
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.5);
  backdrop-filter: blur(2px);
  transition: opacity 120ms, translate 120ms, width 120ms, height 120ms;
}
.ui-snap-preview--visible { opacity: 1; }

ui-icon[link] .ui-icon__figure { position: relative; }
ui-icon[link] .ui-icon__figure::after {
  content: ""; position: absolute; left: 0; bottom: 0;
  width: 11px; height: 11px;
  background: ${SHORTCUT_ARROW} no-repeat;
  image-rendering: pixelated;
  pointer-events: none;
}
ui-icon[link][small] .ui-icon__figure::after { width: 7px; height: 7px; background-size: 7px 7px; }

.ui-thumbnail {
  position: fixed; top: 0; left: 0; z-index: 2147483000;
  display: none; flex-direction: column; gap: 4px;
  padding: 4px; max-width: 216px;
  cursor: pointer;
}
.ui-thumbnail--visible { display: flex; }
.ui-thumbnail__image { display: block; max-width: 200px; max-height: 150px; object-fit: contain; }
.ui-thumbnail__empty { padding: 12px; opacity: 0.7; font-style: italic; }
.ui-thumbnail__title { font-weight: bold; }

.ui-alttab {
  position: fixed; inset: 0; margin: auto; z-index: 2147483000;
  display: none; flex-direction: column; align-items: center; gap: 8px;
  width: fit-content; height: fit-content; max-width: 90vw;
  padding: 10px 12px;
}
.ui-alttab--visible { display: flex; }
.ui-alttab__preview img { display: block; max-width: min(360px, 80vw); max-height: 220px; }
.ui-alttab__preview:empty { display: none; }
.ui-alttab__items { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; }
.ui-alttab__item {
  display: grid; place-items: center;
  width: 44px; height: 44px;
  border: 2px solid transparent;
}
.ui-alttab__item[aria-selected="true"] { border-color: Highlight; background: color-mix(in srgb, Highlight 25%, transparent); }
.ui-alttab__title { max-width: 360px; text-align: center; }
`

let started = false

export function initShell() {
  if (started) return
  started = true
  const safeMode = globalThis.sys42?.safeMode === true

  const style = document.createElement("style")
  style.id = "ui-shell-style"
  style.textContent = CSS + EXTRAS_CSS
  // before themes' own stylesheets so a theme can override it
  document.head.prepend(style)

  initSnap()
  initAltTab()
  if (!safeMode) initThumbnails()
  initRunShortcut()
  // the shortcuts above, from inside app windows too
  try {
    initFrameKeys()
  } catch (err) {
    console.warn("Shell shortcuts inside apps disabled:", err)
  }
  // the assistant is a nicety: never let it stop the shell from starting
  try {
    if (!safeMode) initAssistant()
  } catch (err) {
    console.warn("Desktop assistant disabled:", err)
  }
  try {
    if (!safeMode) initScreensaver()
  } catch (err) {
    console.warn("Screen savers disabled:", err)
  }
  // drag effects, throwing windows, swooshes (shell/juice.js)
  try {
    if (!safeMode) initJuice()
  } catch (err) {
    console.warn("Juice disabled:", err)
  }
  // hover tips and drop shadows on icons (shell/iconPolish.js)
  try {
    if (!safeMode) initIconPolish()
  } catch (err) {
    console.warn("Icon polish disabled:", err)
  }
  // the two-column Start menu for the Vista and 7 themes (shell/startMenu7.js)
  try {
    initStartMenu7()
  } catch (err) {
    console.warn("Windows 7 Start menu disabled:", err)
  }
  // taskbar right-click menu and Ctrl+Shift+Esc (shell/taskbar.js)
  try {
    initTaskbarExtras()
  } catch (err) {
    console.warn("Taskbar extras disabled:", err)
  }
  
  // The extras: each one on its own, so one that fails leaves the others
  // (and the desktop) alone. Some are async: their errors are caught too.
  const extras = {
    "Quick Launch": initQuickLaunch,
    "Clock calendar": initClock,
    "Recent documents": initRecent,
    "Virtual desktops": initDesktops,
    "Window tools": initWindowTools,
    "Task Manager": initTaskManager,
    ...(!safeMode ? { "Window trails": initTrails } : {}),
    "Tray icons": initTrayIcons,
    ...(!safeMode ? { "Activation watermark": updateWatermark, "Parody notifications": initNags } : {}),
    Achievements: initAchievements,
  }
  for (const [name, init] of Object.entries(extras)) {
    try {
      Promise.resolve(init()).catch((err) =>
        console.warn(`${name} disabled:`, err),
      )
    } catch (err) {
      console.warn(`${name} disabled:`, err)
    }
  }
}

/** Parody notifications (update, low disk, cleanup, watermark) on or off. */
const nags = {
  async get() {
    return (await getShellSettings()).nags
  },
  async set(value) {
    const settings = await getShellSettings()
    settings.nags = Boolean(value)
    await updateWatermark()
  },
}

export const shell = {
  snap,
  unsnap,
  snapSettings,
  showRunDialog,
  showProperties,
  progress,
  withProgress,
  undo: fileUndo,
  assistant,
  screensaver,
  juice,
  openTaskManager,
  toggleStartMenu7,
  showDesktop,
  showTaskView,
  recent,
  desktops,
  showTaskManager,
  showShutDownDialog,
  showActivationDialog,
  showCleanupWizard: async () =>
    (await import("./shell/cleanupWizard.js")).showCleanupWizard(),
  trails,
  nags,
  achievements,
}
