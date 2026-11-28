import { colorPlans } from "./colorPlans.js"

/** @returns {any} */
export function getThemePlans() {
  return colorPlans({
    "--main-fg": "Foreground",
    "--main-bg": "Background",
    "--error-fg": "Error",
    "--accent": "Accent",
  })
}
