// Run dialog (Start > Run, Win+R or Ctrl+Alt+R). Runs exactly what the
// Terminal would run: app names, terminal commands (format c:, sudo…),
// files and folders.

import { dialog, alert } from "../../layout/dialog.js"
import { exec } from "../../../api/os/exec.js"
import { keep } from "../../../api/keep.js"
import { iconsManager } from "../../../api/os/managers/iconsManager.js"

const MAX_HISTORY = 26 // like the RunMRU list, a to z

let historyState
let openDialog

async function getHistory() {
  historyState ??= await keep("~/config/run.json5", { history: [] })
  if (!Array.isArray(historyState.history)) historyState.history = []
  return historyState
}

export async function showRunDialog() {
  if (openDialog?.isConnected) {
    openDialog.activate()
    openDialog.querySelector("input")?.select()
    return
  }

  const state = await getHistory()
  const history = [...state.history]
  const listId = `run-history-${Math.random().toString(36).slice(2)}`
  const icon = await iconsManager.getIconPath("apps/run", "32x32").catch(() => undefined)

  // the history first, then every installed app, so typing completes itself
  let appNames = []
  try {
    const { appsManager } = await import("../../../api/os/managers/appsManager.js")
    appNames = Object.keys(appsManager.value ?? {})
      .filter((name) => !history.includes(name))
      .sort((a, b) => a.localeCompare(b))
  } catch {}

  let inputEl
  let busy = false

  async function run() {
    if (busy) return
    const command = inputEl.value.trim()
    if (!command) return
    busy = true
    try {
      // check first, so a typo doesn't close the dialog
      const { parseExec } = await import("../../../api/os/exec.js")
      await parseExec(command)
    } catch {
      busy = false
      await alert(
        `Windows cannot find '${command}'. Make sure you typed the name correctly, and then try again.`,
        { label: command, icon: "error" },
      )
      inputEl.focus()
      inputEl.select()
      return
    }

    state.history = [command, ...history.filter((item) => item !== command)].slice(0, MAX_HISTORY)
    dialogEl.close(true)
    exec(command).catch((err) =>
      alert(String(err?.message ?? err), { label: command, icon: "error" }),
    )
  }

  const dialogEl = await dialog({
    label: "Run",
    picto: "apps/run",
    width: 380,
    maximizable: false,
    minimizable: false,
    resizable: false,
    pivot: "bottom-left",
    class: { "ui-dialog-run": true },
    content: {
      tag: "form.rows.gap.pa",
      onsubmit(e) {
        e.preventDefault()
        run()
      },
      content: [
        {
          tag: ".cols.gap.items-start",
          content: [
            icon ? { tag: "img", src: icon, width: 32, height: 32, draggable: false } : undefined,
            {
              tag: "p.ma-0",
              content:
                "Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.",
            },
          ].filter(Boolean),
        },
        {
          tag: "label.cols.gap.items-center",
          content: [
            { tag: "span", content: "Open:" },
            {
              tag: "input.grow",
              name: "command",
              autocomplete: "off",
              spellcheck: false,
              list: listId,
              value: history[0] ?? "",
              autofocus: true,
              created(el) {
                inputEl = el
                requestAnimationFrame(() => el.select())
              },
            },
            {
              tag: "datalist",
              id: listId,
              content: [...history, ...appNames].map((value) => ({ tag: "option", value })),
            },
          ],
        },
        {
          tag: ".cols.gap-xs.justify-end",
          content: [
            { tag: "button", type: "submit", content: "OK" },
            { tag: "button", type: "button", content: "Cancel", onclick: () => dialogEl.close() },
            {
              tag: "button",
              type: "button",
              content: "Browse…",
              async onclick() {
                const { filePickerOpen } = await import("../explorer.js")
                const res = await filePickerOpen("~/")
                const path = Array.isArray(res) ? res[0] : (res?.selection?.[0] ?? res?.path ?? res)
                if (typeof path === "string") {
                  inputEl.value = path.includes(" ") ? `"${path}"` : path
                  inputEl.focus()
                }
              },
            },
          ],
        },
      ],
    },
  })

  openDialog = dialogEl
  return dialogEl
}

export function initRunShortcut() {
  document.addEventListener("keydown", (e) => {
    if (e.key?.toLowerCase() !== "r") return
    // AltGr reports itself as Ctrl+Alt: AltGr+R is typing, not the shortcut
    if (e.getModifierState?.("AltGraph")) return
    const win = e.metaKey && !e.ctrlKey && !e.altKey
    const ctrlAlt = e.ctrlKey && e.altKey && !e.metaKey
    if (!win && !ctrlAlt) return
    e.preventDefault()
    showRunDialog()
  })
}
