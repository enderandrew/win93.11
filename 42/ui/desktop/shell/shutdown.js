// Start > Shut Down…: the dialog, the update screen that sometimes gets in
// the way of a restart, and "It's now safe to turn off your computer".

import { UPDATES } from "./parodyCatalog.js"
import { recordNotification } from "../../../api/os/diagnostics.js"
import { getOs } from "./settings.js"
import { dialog, alert } from "../../layout/dialog.js"
import { askConfirm } from "./askConfirm.js"

const OPTIONS = [
  ["shutdown", "Shut down"],
  ["restart", "Restart"],
  ["safe", "Restart in Safe Mode (Coward Mode)"],
  ["dos", "Restart in MS-DOS mode"],
  ["standby", "Stand by"],
  ["other", "Shut down someone else's computer"],
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function reboot(safeMode = false, solitairePlayed = false) {
  window.dispatchEvent(new CustomEvent("ui:desktop.reboot", { detail: { safeMode, solitairePlayed } }))
}

function fullScreen(className) {
  const el = document.createElement("div")
  el.className = `ui-fullscreen ${className}`
  el.tabIndex = -1
  document.body.append(el)
  el.focus()
  return el
}

/**
 * "Working on updates": climbs fast, sits at 93% for a while, then lets go.
 * Resolves when it is over (the screen stays up for the reboot that follows).
 */
export async function updateScreen() {
  const el = fullScreen("ui-fullscreen--update")
  const spinner = document.createElement("div")
  spinner.className = "ui-update-spinner"
  spinner.ariaHidden = "true"
  const line = document.createElement("p")
  const sub = document.createElement("p")
  sub.textContent = "Don't turn off your computer. Or do. It's your computer."
  el.append(spinner, line, sub)

  const [kb, name, code, reason] = UPDATES[Math.floor(Math.random() * UPDATES.length)]
  const show = (n) => {
    line.textContent = `Working on updates  ${n}% complete`
    sub.textContent = `${kb} — ${name} (simulated)`
  }
  for (let n = 0; n <= 93; n += 3 + Math.round(Math.random() * 9)) {
    show(Math.min(n, 93))
    await sleep(160)
  }
  for (const n of (Math.random() < .5 ? [93, 93, 92, 93, 93, 91, 93, 93] : [93, 82, 93, 90, 93, 93])) {
    show(n)
    await sleep(700)
  }
  line.textContent = "Update 1 of 93 failed successfully."
  sub.textContent = `${code}: ${reason} Restarting anyway.`
  recordNotification("Windows Update", `Update 1 of 93 failed successfully (${kb})`, `${name}: ${code} — ${reason}`, { simulated: true, level: "warning", action: "winupdate93" })
  try {
    // An achievement-storage failure must never hold the reboot screen hostage.
    await Promise.race([(await getOs()).achievements?.unlock("system.updatefailed", { silent: true }), sleep(1200)])
  } catch {}
  await sleep(1800)
}

function safeToTurnOff() {
  const el = fullScreen("ui-fullscreen--safe")
  const text = document.createElement("p")
  text.textContent = "It's now safe to turn off your computer."
  const hint = document.createElement("p")
  hint.className = "ui-fullscreen__hint"
  hint.textContent = "(or press any key to turn it back on)"
  el.append(text, hint)
  const wake = () => {
    el.removeEventListener("keydown", wake)
    el.removeEventListener("pointerdown", wake)
    location.href = location.pathname
  }
  // not right away: the click that chose "Shut down" is still in the air
  setTimeout(() => {
    el.addEventListener("keydown", wake)
    el.addEventListener("pointerdown", wake)
  }, 800)
}

export async function playSolitaireExit() {
  try {
    if (!globalThis.sys42?.safeMode && !globalThis.os?.safeMode) {
      const { juiceSettings, effectsQuality } = await import("./juice.js")
      if (juiceSettings.solitaireShutdown && effectsQuality() !== "off") {
        const { solitaireShutdown, displayAllowed } = await import("./displayEffects.js")
        const { snapshot } = await import("./snapshot.js")
        await solitaireShutdown([...document.querySelectorAll("ui-dialog")], win => snapshot(win, win.app?.getIcon?.("32x32")), {
          quality: effectsQuality(), allowed: () => displayAllowed() && effectsQuality() !== "off" && !document.querySelector(".ui-screensaver"),
        })
      }
    }
  } catch (error) { console.warn("Optional shutdown animation skipped", error) }
}

// Give apps a bounded chance to persist their work before the desktop
// disappears. No app can block shutdown indefinitely.
async function prepareAppsForExit() {
  const apps = globalThis.sys42?.apps?.launched
  if (!apps) return
  const pending = [...apps.values()]
    .filter(app => typeof app.prepareForDesktopExit === "function")
    .map(app => Promise.resolve().then(() => app.prepareForDesktopExit()))
  if (!pending.length) return
  let timer
  try {
    await Promise.race([
      Promise.allSettled(pending),
      new Promise(resolve => { timer = setTimeout(resolve, 4000) }),
    ])
  } finally { clearTimeout(timer) }
}

let restarting = false
async function run(choice, { forceUpdates = false } = {}) {
  switch (choice) {
    case "shutdown": {
      if (restarting) return
      restarting = true
      await prepareAppsForExit()
      window.dispatchEvent(new Event("ui:desktop.shutdown"))
      await playSolitaireExit()
      document.querySelector("#desktop ui-folder")?.classList.add("invisible")
      await sleep(400)
      safeToTurnOff()
      break
    }
    case "safe": {
      if (restarting) return
      if (!await askConfirm("Restart in Coward Mode? Save your work. Optional effects and automatic apps will be disabled for this boot.")) return
      restarting = true
      await prepareAppsForExit()
      await playSolitaireExit()
      reboot(true, true)
      break
    }
    case "restart": {
      if (restarting) return
      restarting = true
      // one restart in three finds updates to install first
      try {
        await prepareAppsForExit()
        await playSolitaireExit()
        if (forceUpdates || (!globalThis.sys42?.safeMode && Math.random() < 1 / 3)) await updateScreen()
        reboot(false, true)
      } catch (error) {
        restarting = false
        document.querySelector(".ui-fullscreen--update")?.remove()
        throw error
      }
      break
    }
    case "dos": {
      await playSolitaireExit()
      try {
        const { exec } = await import("../../../api/os/exec.js")
        await exec("terminal")
      } catch {
        await alert("This program requires Microsoft Windows.", {
          label: "MS-DOS mode",
          icon: "error",
        })
      }
      break
    }
    case "standby": {
      const { start } = await import("./screensaver.js")
      start()
      break
    }
    case "other": {
      await sleep(1200)
      await alert("Access denied. They saw you coming.", {
        label: "Shut down someone else's computer",
        icon: "error",
      })
      break
    }
  }
}

/** Restart with the update screen first (the Windows Update balloon uses it). */
export function restartWithUpdates() {
  return run("restart", { forceUpdates: true })
}

let openDialog

export async function showShutDownDialog() {
  if (openDialog?.isConnected) {
    openDialog.activate?.()
    return openDialog
  }

  let choice = "shutdown"
  let saveSession = false
  let submitting = false

  const dialogEl = await dialog({
    label: "Shut Down Windows 93.11",
    picto: "apps/standby",
    width: 340,
    maximizable: false,
    minimizable: false,
    resizable: false,
    class: { "ui-dialog-shutdown": true },
    content: {
      tag: "form.rows.gap.pa",
      async onsubmit(e) {
        e.preventDefault()
        if (submitting) return
        submitting = true
        if (saveSession && ['shutdown','restart'].includes(choice)) {
          try { const os=await getOs(); const {saveCurrentSession}=await import('./sessionTools.js'); if(!os.safeMode)await saveCurrentSession(os) }
          catch(error){submitting=false;await alert(String(error.message??error),{label:'Session not saved'});return}
        }
        if (!dialogEl.isConnected) return
        dialogEl.close(true)
        return run(choice).catch(error => console.warn("Shutdown operation failed", error))
      },
      content: [
        { tag: "p.ma-0", content: "What do you want the computer to do?" },
        {
          tag: "fieldset.rows.gap-xs",
          content: OPTIONS.map(([value, label], i) => ({
            tag: "label.cols.gap-xs.items-center",
            content: [
              {
                tag: "input",
                type: "radio",
                name: "shutdown-choice",
                value,
                checked: i === 0,
                onchange: (e) => {
                  if (e.target.checked) choice = value
                },
              },
              { tag: "span", content: label },
            ],
          })),
        },
        { tag:'label', content:[{tag:'input',type:'checkbox',onchange:e=>{saveSession=e.target.checked}},' Save current desktop session (shutdown/restart only)'] },
        {tag:'small',content:'Saves application IDs and window positions only; not documents or game state.'},
        {
          tag: ".cols.gap-xs.justify-end",
          content: [
            { tag: "button", type: "submit", content: "OK" },
            { tag: "button", type: "button", content: "Cancel", onclick: () => dialogEl.close() },
            {
              tag: "button",
              type: "button",
              content: "Help",
              onclick: () =>
                alert("Help is not available for this task. Or the next one.", {
                  label: "Help",
                  icon: "info",
                }),
            },
          ],
        },
      ],
    },
  })

  openDialog = dialogEl
  return dialogEl
}
