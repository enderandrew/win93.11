// Fictional branding only. Never changes permissions, files or release identity.
const definitions = {
  cyberpunk: ["Neuromancer Edition", "The future is now. The update is later.", "Gibson Security", "wifi93"],
  lcars: ["Starfleet Edition", "Boldly booting where no browser has booted before.", "Engineering", "devmangler"],
  pipboy: ["Vault-Tec Edition", "Please remain inside your designated desktop.", "RobCo Diagnostics", "storageinspect"],
  jarvis: ["Stark Industries Edition", "93% of the budget went to transparency.", "Stark Diagnostics", "perfmon"],
  windows9x: ["Plug and Pray Edition", "Now with fewer conventional memories.", "Plug and Pray", "devmangler"],
  windowsXP: ["Blissfully Unaware Edition", "A hill worth rebooting for.", "Genuine Disadvantage", "winupdate93"],
  windowsVista: ["Permission to Ask Edition", "Would you like permission to read this slogan?", "Security Theater", "actioncenter"],
  windows12: ["Copilot Everywhere Edition", "Every icon is intelligent. None is identifiable.", "Copilot Everywhere", "actioncenter"],
  windows7: ["Professional-ish Edition", "Everything you remember, plus more questionable decisions.", "Action Center", "actioncenter"],
  amiga: ["Guru Meditation Edition", "Powered by imaginary custom chips.", "Workbench", "devmangler"],
  gnome2: ["Panel Discussion Edition", "Two panels. Zero committee consensus.", "Desktop Committee", "controlpanel93"],
  kde3: ["Ultimate Settings Edition", "Settings for your settings.", "Configuration Department", "regedit93"],
  macos6: ["Think Slightly Differently Edition", "The Finder has found itself.", "Finder", "storageinspect"],
  macos9: ["Extension of Patience Edition", "Restart to contemplate your extensions.", "Extensions Manager", "eventvwr"],
  neumorphism: ["Subtle Button Edition", "Now you see it. Maybe.", "Design Department", "controlpanel93"],
  routine: ["Routine Maintenance Edition", "Maintenance has been deferred until maintenance.", "Maintenance", "taskschd93"],
  bob: ["Home Extremely Premium Edition", "Your computer is in the computer room.", "Bob", "useraccounts93"],
}
export const EDITIONS = Object.freeze(Object.fromEntries(Object.entries(definitions).map(([key, [name, slogan, source, action]]) => [key, Object.freeze({key, name, slogan, source, action})])))
const DEFAULT = Object.freeze({ key: "default", name: "Premium Edition", slogan: "Technically an operating system.", source: "Microsoft-ish", action: "controlpanel93" })
export function editionFor(theme) { return Object.hasOwn(EDITIONS, theme) ? EDITIONS[theme] : DEFAULT }
export function activeEdition(root = document.documentElement) {
  return editionFor([...root.classList].find(c => c.startsWith("theme--"))?.slice(7))
}

// Only known, harmless system utilities receive theme-aware reactions.
export function editionReaction(theme, command) {
  const edition = editionFor(theme)
  if (edition.key === "default" || command !== edition.action) return undefined
  return `${edition.source} recommends this utility. ${edition.slogan}`
}
