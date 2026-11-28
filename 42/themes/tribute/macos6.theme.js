import { loadText } from "../../api/load/loadText.js"
import { colorPlans } from "../colorPlans.js"

/** @returns {any} */
export function getThemePlans() {
  return colorPlans({
    "--main-fg": "Foreground",
    "--main-bg": "Background",
  })
}

const cssText = await loadText(import.meta.resolve("./macos6.theme.css"))
const images = Object.fromEntries(
  [...cssText.matchAll(/(--[\w-]+): (url\('data:image\/svg\+xml,.*'\));/g)].map(
    ([, property, image]) => [property, image],
  ),
)
const palettes = new WeakMap()

/** @param {{ properties: Record<string, string> }} theme */
export function refreshTheme(theme) {
  const { properties } = theme
  const foreground = properties["--main-fg"] ?? "rgb(0 0 0)"
  const background = properties["--main-bg"] ?? "rgb(255 255 255)"
  const palette = JSON.stringify([foreground, background])
  if (
    palettes.get(theme) === palette &&
    Object.keys(images).every((key) => key in properties)
  ) {
    return
  }
  for (const [property, image] of Object.entries(images)) {
    properties[property] = image.replaceAll(
      /rgb\((0 0 0|255 255 255)\)/g,
      (_, color) =>
        encodeURIComponent(color === "0 0 0" ? foreground : background),
    )
  }
  palettes.set(theme, palette)
}
