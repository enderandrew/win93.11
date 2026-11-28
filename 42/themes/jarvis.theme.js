import { colorPlans } from "./colorPlans.js"

/** @returns {any} */
export function getThemePlans() {
  return colorPlans({
    "--main-fg": "HUD Cyan",
    "--main-bg": "Reactor Deep",
    "--jv-blue": "Arc Blue",
    "--jv-warn": "Warning Amber",
  })
}