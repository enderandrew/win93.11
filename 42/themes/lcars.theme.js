import { colorPlans } from "./colorPlans.js"

/** @returns {any} */
export function getThemePlans() {
  return colorPlans({
    "--main-fg": "Readout Text",
    "--main-bg": "Bulkhead Black",
    "--lc-orange": "Cerritos Orange",
    "--lc-ice": "Telemetry Ice",
  })
}