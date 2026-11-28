/**
 * Windows 7 theme.
 *   refreshTheme(theme)   -> wraps each window's body + footer in the white
 *                            "card" (same code and class as windowsVista), and
 *                            keeps the glass in step with the options
 *   configureTheme(theme) -> CSS custom properties from theme.config
 *   getThemePlans(theme)  -> Window Color, color intensity, transparency, colors
 */

import "../../ui/control/colorpicker.js"
import { cssVar } from "../../lib/cssom/cssVar.js"

// Windows 7 "Window Color and Appearance" swatches
export const GLASS_COLORS = {
  Sky: "rgb(69 128 196)",
  Twilight: "rgb(38 62 107)",
  Sea: "rgb(58 146 155)",
  Leaf: "rgb(86 147 66)",
  Lime: "rgb(146 177 46)",
  Sun: "rgb(213 177 45)",
  Pumpkin: "rgb(214 116 35)",
  Blush: "rgb(209 103 145)",
  Ruby: "rgb(176 29 54)",
  Fuchsia: "rgb(186 57 166)",
  Violet: "rgb(120 74 178)",
  Lavender: "rgb(140 140 205)",
  Taupe: "rgb(138 125 104)",
  Chocolate: "rgb(98 64 39)",
  Slate: "rgb(92 92 92)",
  Frost: "rgb(220 232 240)",
}

const DEFAULTS = { color: "Sky", transparency: 60, blur: true }

const COLORS = {
  ActiveTitle: true,
  GradientActiveTitle: true,
  TitleText: true,
  InactiveTitle: true,
  GradientInactiveTitle: true,
  InactiveTitleText: true,
  ButtonFace: true,
  ButtonText: true,
  Background: true,
  Window: true,
  WindowText: true,
  Menu: true,
  MenuText: true,
  InfoText: true,
  GrayText: true,
  Hilight: true,
  HilightText: true,
  HotTrackingColor: true,
}

const settingsOf = (theme) => ({ ...DEFAULTS, ...(theme.config ?? {}) })

function toProperties(config) {
  const color = GLASS_COLORS[config.color] ?? config.color ?? GLASS_COLORS.Sky
  const alpha = Math.max(0.15, Math.min(1, Number(config.transparency ?? DEFAULTS.transparency) / 100))
  return {
    "--glass-color": color,
    "--glass-alpha": String(alpha),
    "--glass-blur": config.blur === false ? "0px" : "8px",
  }
}

// MARK: window cards (from windowsVista.theme.js)

function wrapBodyFooter(dialog) {
  if (dialog.classList.contains("clear")) return

  const clip = dialog.querySelector(":scope > .ui-dialog__clip")
  const body = clip?.querySelector(":scope > .ui-dialog__body")
  if (!body) return
  if (body.parentElement.classList.contains("vista-card")) return

  const footer = clip.querySelector(":scope > .ui-dialog__footer")
  const card = document.createElement("div")
  card.className = "vista-card"

  const beforeContent = []
  for (let el = body.previousElementSibling; el; el = el.previousElementSibling) {
    if (el.classList.contains("ui-dialog__header")) break
    beforeContent.unshift(el)
  }

  body.before(card)
  card.append(...beforeContent, body)

  if (footer && !footer.classList.contains("ui-explorer__footer")) {
    card.append(footer)
  }
}

function scan() {
  document.querySelectorAll("ui-dialog").forEach(wrapBodyFooter)
}

let observer
let scheduled = false
function scheduleScan() {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(() => {
    scheduled = false
    scan()
  })
}

function watchDialogs() {
  scan()
  if (observer) return
  observer = new MutationObserver(scheduleScan)
  observer.observe(document.body, { childList: true, subtree: true })
}

export function refreshTheme(theme) {
  watchDialogs()
  // keep the glass in step with the options even if properties were reset
  if (theme?.properties) Object.assign(theme.properties, toProperties(settingsOf(theme)))
}

export async function configureTheme(theme) {
  return toProperties(settingsOf(theme))
}

export async function getThemePlans(theme) {
  const config = settingsOf(theme)
  const configure = (patch) => theme.configure({ ...settingsOf(theme), ...patch })

  return {
    settings: {
      tag: ".rows.gap-xs",
      content: [
        {
          tag: "label",
          content: [
            "Window color ",
            {
              tag: "select",
              content: [...Object.keys(GLASS_COLORS).map((name) => [name, name]), ...(GLASS_COLORS[config.color] ? [] : [["Custom", config.color]])],
              value: config.color,
              oninput: async (e) => {
                if (e.target.value) await configure({ color: e.target.value })
              },
            },
          ],
        },
        {
          tag: "label",
          content: [
            "Color intensity ",
            {
              tag: "input",
              type: "range",
              min: 15,
              max: 100,
              step: 1,
              value: config.transparency,
              onchange: async (e) => configure({ transparency: Number(e.target.value) }),
            },
          ],
        },
        {
          tag: "checkbox",
          label: "Enable transparency (blur)",
          checked: config.blur !== false,
          onchange: async (e) => configure({ blur: e.target.checked }),
        },
      ],
    },
    colors: {
      tag: ".datatable.ma-xs.fit",
      content: {
        tag: "table.striped.w-full",
        content: [
          [
            { tag: "th", content: "Name" },
            { tag: "th", content: "Color" },
          ],
          ...Object.keys(COLORS).map((key) => {
            const id = `theme-colorpicker-${key}`
            const property = `--${key}`
            return [
              { tag: "label", for: id, content: key },
              { tag: "ui-colorpicker", id, dataset: { property }, value: cssVar.get(property) },
            ]
          }),
        ],
      },
    },
  }
}
