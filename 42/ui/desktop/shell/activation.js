// "Activate Windows 93.11": the watermark in the corner and the product key
// dialog that makes it go away. Any key works. That is the joke, and also
// the licensing model.

import { dialog, alert } from "../../layout/dialog.js"
import { getShellSettings } from "./settings.js"

let watermarkEl

export async function updateWatermark() {
  const settings = await getShellSettings()
  const wanted = settings.nags && !settings.activated
  if (wanted && !watermarkEl) {
    watermarkEl = document.createElement("div")
    watermarkEl.className = "ui-activation-watermark"
    watermarkEl.ariaHidden = "true"
    const a = document.createElement("div")
    a.textContent = "Activate Windows 93.11"
    const b = document.createElement("div")
    b.textContent = "Go to Start > Settings to activate Windows 93.11."
    watermarkEl.append(a, b)
    document.body.append(watermarkEl)
  } else if (!wanted && watermarkEl) {
    watermarkEl.remove()
    watermarkEl = undefined
  }
}

let openDialog

export async function showActivationDialog() {
  if (openDialog?.isConnected) {
    openDialog.activate?.()
    return openDialog
  }

  const settings = await getShellSettings()
  let inputEl

  async function activate() {
    const key = inputEl.value.trim()
    if (!key) {
      await alert("A product key is required. Any product key. Try your cat's name.", {
        label: "Activation",
        icon: "warning",
      })
      inputEl.focus()
      return
    }
    settings.activated = true
    dialogEl.close(true)
    await updateWatermark()
    await alert(
      `Thank you. “${key}” is a valid product key.\n\nSo was everything else you could have typed.`,
      { label: "Windows 93.11 is activated", icon: "info" },
    )
  }

  const dialogEl = await dialog({
    label: "Activate Windows 93.11",
    picto: "key",
    width: 360,
    maximizable: false,
    minimizable: false,
    resizable: false,
    class: { "ui-dialog-activation": true },
    content: {
      tag: "form.rows.gap.pa",
      onsubmit(e) {
        e.preventDefault()
        activate()
      },
      content: [
        {
          tag: "p.ma-0",
          content: settings.activated
            ? "Windows 93.11 is already activated. You may activate it again if it makes you feel better."
            : "Windows 93.11 is not activated. Enter the 25-character product key from the sticker on the box you never had.",
        },
        {
          tag: "label.rows.gap-xs",
          content: [
            { tag: "span", content: "Product key:" },
            {
              tag: "input",
              name: "key",
              placeholder: "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX",
              autocomplete: "off",
              spellcheck: false,
              autofocus: true,
              created: (el) => (inputEl = el),
            },
          ],
        },
        {
          tag: ".cols.gap-xs.justify-end",
          content: [
            { tag: "button", type: "submit", content: "Activate" },
            { tag: "button", type: "button", content: "Cancel", onclick: () => dialogEl.close() },
            {
              tag: "button",
              type: "button",
              content: "Deactivate",
              disabled: !settings.activated,
              async onclick() {
                settings.activated = false
                dialogEl.close()
                await updateWatermark()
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
