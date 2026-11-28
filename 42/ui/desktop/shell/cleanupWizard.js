// Desktop Cleanup Wizard: lists what is on the desktop and offers to move
// the shortcuts you tick into an "Unused Desktop Shortcuts" folder (what the
// real one did). Only shortcuts can be moved, only the ones you tick, and
// nothing is ticked for you except the Trash, which can't be cleaned up.

import { dialog, alert } from "../../layout/dialog.js"
import { getOs } from "./settings.js"

const FOLDER_NAME = "Unused Desktop Shortcuts"

const LAST_USED = [
  "Never",
  "Never",
  "Once, by accident",
  "Never",
  "During the installation",
  "You looked at it in 1993",
]

let openDialog

export async function showCleanupWizard() {
  if (openDialog?.isConnected) {
    openDialog.activate?.()
    return openDialog
  }

  const os = await getOs()
  const desktopEl = document.querySelector("#desktopFolder")
  const desktopDir = desktopEl?.value
  const icons = [...(desktopEl?.querySelectorAll("ui-icon") ?? [])]
    .filter((icon) => typeof icon.value === "string")
    .map((icon) => ({
      path: icon.value,
      label:
        icon.label ||
        // the file name, without the shortcut extension
        icon.value.replace(/\/$/, "").split("/").pop().replace(/\.(desktop|url)$/i, "") ||
        icon.value,
    }))

  // the Trash first: it is always the most unused icon
  const items = icons
    .map((item, i) => ({
      ...item,
      isTrash: item.path === "/trash/",
      movable: /\.(desktop|url)$/i.test(item.path),
      lastUsed: LAST_USED[i % LAST_USED.length],
    }))
    .sort((a, b) => Number(b.isTrash) - Number(a.isTrash))

  const checked = new Set(items.filter((item) => item.isTrash).map((item) => item.path))

  async function finish() {
    dialogEl.close(true)
    const lines = []
    const toMove = items.filter((item) => checked.has(item.path) && item.movable)
    if (checked.has("/trash/")) {
      lines.push("The Trash was not cleaned up. It is where clean up goes.")
    }
    for (const item of items) {
      if (checked.has(item.path) && !item.movable && !item.isTrash) {
        lines.push(`“${item.label}” is not a shortcut, so it stays. It may be important.`)
      }
    }
    if (toMove.length > 0 && desktopDir) {
      const dir = `${desktopDir}${FOLDER_NAME}/`
      let moved = 0
      try {
        if (!os.fileIndex.isDir(dir)) await os.fs.writeDir(dir)
        for (const item of toMove) {
          const name = item.path.slice(item.path.lastIndexOf("/") + 1)
          if (os.fileIndex.has(dir + name)) continue // already one in there
          await os.fs.move(item.path, dir + name)
          moved++
        }
      } catch (err) {
        lines.push(`Something went wrong: ${err?.message ?? err}`)
      }
      lines.push(`${moved} shortcut${moved === 1 ? "" : "s"} moved to the “${FOLDER_NAME}” folder on the desktop.`)
    }
    if (lines.length === 0) lines.push("Nothing was cleaned up. The desktop thanks you.")
    await alert(lines.join("\n\n"), {
      label: "Completing the Desktop Cleanup Wizard",
      icon: "info",
    })
  }

  const dialogEl = await dialog({
    label: "Desktop Cleanup Wizard",
    picto: "magic",
    width: 420,
    maximizable: false,
    minimizable: false,
    class: { "ui-dialog-cleanup": true },
    content: {
      tag: "form.rows.gap.pa",
      onsubmit(e) {
        e.preventDefault()
        finish()
      },
      content: [
        {
          tag: "p.ma-0",
          content:
            "The shortcuts selected below will be moved to the Unused Desktop Shortcuts folder. To leave a shortcut on your desktop, clear its check box. Things that are not shortcuts are listed so you can feel judged about them.",
        },
        {
          // built by hand: the plan renderer wraps the children of a <table>
          // in rows of its own
          tag: ".ui-cleanup__list.inset",
          created(el) {
            const table = document.createElement("table")
            const head = table.createTHead().insertRow()
            for (const text of ["Icon", "Date last used"]) {
              const th = document.createElement("th")
              th.textContent = text
              head.append(th)
            }
            const body = table.createTBody()
            for (const item of items) {
              const row = body.insertRow()
              const label = document.createElement("label")
              label.className = "cols gap-xs items-center"
              const box = document.createElement("input")
              box.type = "checkbox"
              box.checked = checked.has(item.path)
              box.addEventListener("change", () => {
                if (box.checked) checked.add(item.path)
                else checked.delete(item.path)
              })
              const name = document.createElement("span")
              name.className = "truncate"
              name.textContent = item.label
              label.append(box, name)
              row.insertCell().append(label)
              row.insertCell().textContent = item.lastUsed
            }
            if (items.length === 0) {
              const cell = body.insertRow().insertCell()
              cell.colSpan = 2
              cell.textContent = "The desktop is empty. The wizard is impressed."
            }
            el.append(table)
          },
        },
        {
          tag: ".cols.gap-xs.justify-end",
          content: [
            { tag: "button", type: "button", content: "< Back", disabled: true },
            { tag: "button", type: "submit", content: "Finish" },
            { tag: "button", type: "button", content: "Cancel", onclick: () => dialogEl.close() },
          ],
        },
      ],
    },
  })

  openDialog = dialogEl
  return dialogEl
}
