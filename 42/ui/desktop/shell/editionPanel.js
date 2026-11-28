import { os } from "../../../api/os.js"
import { achievements } from "../../../api/os/achievements.js"
import { panel, node, button, table, row } from "./diagnosticPanel.js"
import { EDITIONS, activeEdition } from "./editions.js"
import { THEME_MESSAGES } from "./parodyCatalog.js"

export function editionPanel(app) {
  return panel(app, "Windows Edition Explorer", "Discover alternate histories of Windows 93.11. Editions follow the Appearance theme; they never change the actual build or permissions.", (root, { signal }) => {
    const heading = node(root, "h3"), slogan = node(root, "p"), status = node(root, "p")
    status.className = "w93diag-status"
    status.setAttribute("aria-live", "polite")
    const tools = node(root, "div"); tools.className = "w93diag-tools"
    const launch = async command => {
      try { if (!os.apps.getManifest(command)) throw new Error("Utility is not registered"); await os.exec(command) }
      catch (error) { if (!signal.aborted) status.textContent = error.message }
    }
    button(tools, "Change Appearance", () => launch("appearance"))
    button(tools, "Edition support", () => launch(activeEdition().action))
    const sample = button(tools, "Request an edition message", async () => {
      sample.disabled = true
      try {
        const edition = activeEdition(), lines = Object.hasOwn(THEME_MESSAGES, edition.key) ? THEME_MESSAGES[edition.key] : [[edition.source, edition.slogan]]
        const [title, message] = lines[Math.floor(Math.random() * lines.length)]
        await os.notify({ source: "Edition Explorer", title, message, simulated: true, action: edition.action })
        if (!signal.aborted) status.textContent = "Message sent to Action Center. Notification preferences still apply."
        if (edition.key !== "default") await achievements.collect("system.editionMessages", edition.key)
      } catch (error) { if (!signal.aborted) status.textContent = error.message }
      finally { if (!signal.aborted) sample.disabled = false }
    })
    // A keyboard-accessible version-number Easter egg. No global key capture.
    let presses = 0
    const build = button(tools, "Build 93.11", async () => {
      if (++presses !== 5) return
      try {
        await os.notify({ source: "Edition Explorer", title: "Build 42 unlocked", message: "The answer was hiding in the version number. The question requires an additional license.", simulated: true, action: "editions93" })
        await achievements.unlock("system.build42")
        if (!signal.aborted) status.textContent = "You found the hidden build message."
      } catch (error) { if (!signal.aborted) status.textContent = error.message }
    })
    build.title = "Version information"
    const body = table(root, ["Appearance theme", "Fictional edition", "Slogan"])
    for (const e of Object.values(EDITIONS)) row(body, [e.key, e.name, e.slogan])
    let previous
    const refresh = () => {
      const e = activeEdition()
      if (previous === e.key) return
      previous = e.key; heading.textContent = `Windows 93.11 ${e.name}`; slogan.textContent = e.slogan
    }
    const observer = new MutationObserver(refresh)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    signal.addEventListener("abort", () => observer.disconnect(), { once: true })
    refresh()
  })
}
