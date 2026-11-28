import { colorPlans } from "./colorPlans.js"

/** @returns {any} */
export function getThemePlans() {
  return colorPlans({
    "--main-fg": "Phosphor Tint",
    "--main-bg": "CRT Background",
    "--pb-rad": "Hazard / Rad Alert",
  })
}