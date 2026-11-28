import { colorPlans } from "./colorPlans.js"

/** @returns {any} */
export function getThemePlans() {
  return colorPlans({
    "--main-fg": "Primary Text",
    "--main-bg": "Bulkhead Black",
    "--lc-amber": "LCARS Amber",
    "--lc-violet": "LCARS Violet",
  })
}