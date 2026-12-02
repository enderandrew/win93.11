// Fictional update metadata and theme-specific dialogue. No actual network or OS changes.
export const UPDATES = Object.freeze([
  ["KB0000042", "Critical Answer Update", "0x80070093", "The question could not be located. Historical maintenance flag 0042: coffee detected."],
  ["KB4040404", "Missing Update Recovery Update", "0x80070404", "Update not found. This is the update."],
  ["KB1993093", "Internet Explorer Emotional Support Patch", "0x80070057", "Internet Explorer declined to participate."],
  ["KB9999999", "Update to Windows Update Updater", "0x80240093", "The updater needs an update first."],
  ["KB8675309", "Advanced Number Recognition", "0x8007002A", "Jenny is unavailable."],
  ["KB0000093", "Cumulative Cumulative Update", "0xDEADBEEF", "Previous cumulative update was too cumulative."],
])
export const NAG_MESSAGES = Object.freeze([
  ["Operator Orientation", "Welcome overdue since 1993. Your instructions are still warm.", "welcome93"],
  ["Security Theater", "Your PC is protected by a reassuring green checkmark.", "devmangler"],
  ["Compatibility Assistant", "This program was designed for a better operating system. We apologize for the inconvenience.", "eventvwr"],
  ["Driver Update", "A newer driver is available for your Emotional Support GPU. Its feelings remain unsupported.", "devmangler"],
  ["Customer Experience Improvement", "Your experience has been improved without your consent. Please rate the improvement.", "actioncenter"],
  ["Windows Error Reporting", "Microsoft-ish is searching for a solution to the problem it created.", "eventvwr"],
  ["Windows Genuine Disadvantage", "Your counterfeit operating system has passed its authenticity check.", "winsat"],
  ["Windows Security", "Your firewall has been upgraded to a more emotionally distant wall.", "devmangler"],
  ["Storage Sense of Dread", "Your files are taking up space. This is a known feature of files.", "storageinspect"],
  ["Performance Alert", "Your processor is processing. This may impact performance.", "perfmon"],
  ["Wireless Zero Configuration-ish", "Several suspiciously funny wireless networks are within imaginary range.", "wifi93"],
])
export const THEME_MESSAGES = Object.freeze({
  cyberpunk: [["The Matrix", "Wake up, Neo."], ["Gibson Security", "Time to hack the Gibson."], ["Night City", "Your megacorporation has updated its terms of surrender."], ["Neuromancer", "The sky above the port is the color of a disconnected monitor."], ["Deck status", "ICE detected. Try turning the cyberspace off and on again."]],
  lcars: [["Starfleet Computer", "Diagnostic complete. Please report to Engineering. Again."], ["Holodeck", "Safety protocols are simulated to be offline."], ["Starfleet Security", "An unauthorized tribble has been detected in Downloads."], ["Computer", "Unable to comply: insufficient technobabble."], ["Engineering", "The warp core is running on a JavaScript timer."]],
  pipboy: [["Vault-Tec", "A new settlement needs your technical support."], ["Pip-Boy", "You have gained 93 imaginary XP for opening Task Manager."], ["Radiation warning", "Minor radiation detected in the Recycle Bin. Fictionally."], ["Vault-Tec", "Please enjoy your entirely voluntary participation in the experiment."], ["RobCo", "S.P.E.C.I.A.L. assessment: your computer is technically a computer."]],
  jarvis: [["J.A.R.V.I.S.", "Sir, I have completed a diagnostic of your questionable applications."], ["Stark Industries", "The arc reactor is operating within acceptable parameters. Your decisions are not."], ["J.A.R.V.I.S.", "Shall I prepare an emergency backup of your Solitaire statistics?"], ["Stark Industries", "I have allocated 93 percent of our budget to window animations."], ["J.A.R.V.I.S.", "May I suggest the Performance Monitor before we blame the hardware?"]],
  windows9x: [["Plug and Pray", "Windows found new hardware: the same mouse you had five seconds ago."], ["Windows 9x", "It is now moderately safe to turn off your computer."], ["System Resources", "You have 93 percent of your patience remaining."]],
  windowsXP: [["Bliss", "Your desktop is a hill. Your notification history is an uphill battle."], ["Windows Genuine Disadvantage", "Your hill has been successfully activated."], ["Tour Windows XP", "The tour has been postponed until 1993."]],
  windowsVista: [["User Account Control", "Windows would like permission to ask for permission."], ["Aero", "Your windows are transparent. Our accounting is not."], ["Compatibility", "Your computer is capable of displaying a very large sidebar."]],
  windows12: [
    ["Copilot Everywhere", "We have replaced all your icons with Copilot. Finding your applications is now a reasoning task."],
    ["Recycle Bin Copilot", "Let AI decide whether you really meant to delete that. (Nothing was deleted.)"],
    ["Notepad Copilot", "You typed a character. A cloud-sized solution is being simulated locally."],
    ["Calculator Copilot", "2 + 2 is probably 4. Would you like three alternative answers?"],
    ["Taskbar Copilot", "Your workflow has been streamlined into a row of identical icons."],
    ["Copilot for Copilot", "Your assistant needs an assistant to assist its assistant."],
    ["Folder Copilot", "Folders now have emotional intelligence. They still cannot find your files."],
    ["Windows Update Copilot", "Installing Copilot into the update that installs Copilot. 93 percent."],
    ["Copilot Recall-ish", "We remember that you asked us not to remember. Fictionally."],
    ["Paint Copilot", "Your circle has been optimized into a subscription."],
    ["Copilot Accessibility", "All icons look alike. Fortunately, we have not yet removed their names."],
    ["Start Copilot", "We have added artificial intelligence to the process of opening artificial intelligence."],
    ["Copilot Solitaire", "The cards are now hallucinating. The deck contains 93 aces."],
    ["Copilot Copilot Copilot", "Congratulations! Your coffee stain is now AI-enabled."],
    ["SYS42 Copilot", "We added AI to the operating system that already had too much AI. What could go wrong?"],
    ["Microsoft-ish", "Introducing Copilot for shutting down. The AI recommends leaving the computer on indefinitely."],
  ],
  windows7: [["Windows 7", "You have 93 reasons to avoid upgrading to Windows 8."], ["Aero Shake", "Shake a window to minimize your responsibilities."], ["Action Center", "No action needed. Please enjoy this notification about it."]],
  amiga: [["Workbench", "Guru Meditation: insufficient meditation."], ["Amiga", "Your custom chips are made of browser APIs."], ["Workbench", "Please insert Disk 93 of 11."]],
  gnome2: [["GNOME", "The panel is exactly where you left it. A revolutionary concept."], ["Desktop", "Your applications have achieved a reasonable amount of consistency."]],
  kde3: [["KDE", "Your settings dialog has a settings dialog."], ["Konqueror", "We have konquered your notification area. Politely."]],
  macos6: [["System 6", "The Finder has located itself."], ["Macintosh", "Please eject your imaginary floppy before shutting down."]],
  macos9: [["Macintosh", "Extensions Manager has detected an extension of your patience."], ["Classic", "Your computer thinks differently. So does the Event Viewer."]],
  neumorphism: [["Design Department", "Congratulations. All your buttons have become very subtle."], ["Accessibility", "The shadow has been upgraded to another shadow."]],
  routine: [["Routine", "Routine maintenance has successfully postponed routine maintenance."], ["System", "No extraordinary events. This is an extraordinary event."]],
  bob: [["Bob", "Welcome home. The computer is in the computer room."], ["Bob", "Have you tried asking the furniture for help?"], ["Bob", "Your virtual house has passed its entirely fictional inspection."]],
})
export function getThemeMessage(theme, random = Math.random) {
  const lines = Object.hasOwn(THEME_MESSAGES, theme) ? THEME_MESSAGES[theme] : undefined
  return lines?.[Math.min(lines.length - 1, Math.max(0, Math.floor(random() * lines.length)))]
}
export const WIFI_NETWORKS = Object.freeze([
  "FBI Surveillance Van #93", "Pretty Fly for a Wi-Fi", "The LAN Before Time", "Wu-Tang LAN", "It Hurts When IP", "404 Network Unavailable", "Skynet Guest Network", "Definitely Not Umbrella Corp", "Aperture Science Test Chamber", "Free Public Malware", "Occam's Router", "Tell My Wi-Fi Love Her", "Bill Wi the Science Fi", "LAN Solo", "Obi-WAN Kenobi", "No More Mr. Wi-Fi", "Silence of the LANs", "Router? I Hardly Know Her", "Lord of the Pings", "The Internet Tubes", "Area 51 Guest", "The Illuminaughty", "Gibson Mainframe", "Vault-Tec Intranet", "Borg Collective Guest", "Stark Industries IoT", "Hogwarts Great Hall", "Nakatomi Plaza", "Mordor Mesh", "Gotham Public Wi-Fi", "Black Mesa Employee Network", "The Cake Is a Wi-Fi", "C.A.R.O.L. Testing Network", "Clippy's Hotspot", "Tacky Access Point", "Sudo Make Me a Hotspot", "Your Neighbor's Printer", "Mom Use This One", "DHCP and the Sunshine Band", "Packet Loss Support Group", "IP Freely", "Ping Floyd", "The Byte Stuff", "Not a Honeypot", "Network Notwork", "Dial-Up Enthusiasts Anonymous", "Download More RAM", "No Internet Just Vibes", "The Final Countdown", "Connecting... Forever", "Wi-Fi of Theseus", "Nigerian Prince Guest", "The Other Other Network", "Unregistered HyperCam 2", "My Other Router Is a Ferrari", "The Cloud Is Someone Else's Computer", "Dunder Mifflin IT", "Wayne Enterprises Guest", "WOPR Tic Tac Toe", "HAL 9000 Discovery One", "Nostromo Crew Wi-Fi", "The Matrix Has You", "Night City FreeNet", "Cyberdyne Systems", "GLaDOS Testing Initiative", "Planet Express", "Central Perk", "Hooli Guest", "Initech TPS Reports", "Very Stable Network", "Kernel Panic at the Disco", "Access Denied But Friendly", "No DNS No Cry", "Subnet and Breakfast", "The Last Known Good Network", "99 Problems But Wi-Fi Ain't One", "Signal to Noise Complaint", "Router of Unusual Size", "Network Neighborhood Watch", "Windows 93.11 Online", "Unidentified Flying Router", "Quantum Entanglement Guest", "Generic Beige Box", "Microsoft-ish Guest", "Internet Explorer Fan Club", "The Recycle Bin", "No Such Network", "The Answer Is 42", "The 93rd Layer", "Public Static IP", "Not the Droids", "LAN of Confusion", "The Wi-Files",
])
export function scanNetworks(random = Math.random, count = 12) {
  const names = [...WIFI_NETWORKS]
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [names[i], names[j]] = [names[j], names[i]] }
  return names.slice(0, count).map((name, i) => ({ name, strength: 1 + Math.floor(random() * 4), secured: i % 4 !== 0 }))
}
