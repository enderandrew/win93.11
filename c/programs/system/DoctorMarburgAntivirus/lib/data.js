/* Dr. Marburg Antivirus: all the jokes, certificates and price lists. */

export const pick = (list) => list[Math.floor(Math.random() * list.length)]
export const rand = (min, max) => Math.floor(min + Math.random() * (max - min + 1))
export const money = (n) => `$${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`

/* ------------------------------------------------------------------ */
/* Severity scale                                                      */

export const SEVERITY = {
  Low: { color: "#2a7d2a", rank: 1 },
  Medium: { color: "#a07000", rank: 2 },
  High: { color: "#c03000", rank: 3 },
  Spicy: { color: "#e00060", rank: 4 },
  "Call your mother": { color: "#7000c0", rank: 5 },
}

/* ------------------------------------------------------------------ */
/* The real Windows 93.11 viruses. Dr. Marburg certifies every one of     */
/* them as safe, because Dr. Marburg is not a very good antivirus.     */

export const KNOWN_VIRUSES = [
  {
    id: "crimewire",
    match: /crime\s*wire/i,
    name: "CrimeWire",
    family: "Peer.To.Probably",
    reason: "Probably safe, who knows? All the files are imaginary, but the color scheme seems to disagree.",
    note: "Prescription: one reboot, or Disconnect & disinfect. Avoid coffee near the Gibson.",
  },
  {
    id: "crazyerror",
    match: /crazy\s*error/i,
    name: "CrazyError",
    family: "Behavior.Expressive",
    reason: "Error messages are a normal part of computing. This one is simply enthusiastic about it.",
    note: "Recommended dose: as many errors as you can close.",
  },
  {
    id: "hydra",
    match: /hydra(?![a-z])/i,
    name: "Hydra.exe",
    family: "Productivity.Multiplier",
    reason: "Every time you close one window, two more open. In the industry we call that growth.",
    note: "Do not attempt to close. It only encourages it.",
  },
  {
    id: "trojan",
    match: /trojan(?![a-z])/i,
    name: "Trojan",
    family: "Gift.Horse",
    reason: "It's a gift. You don't look a gift horse in the mouth. Especially not a wooden one.",
    note: "Ships with free soldiers. No assembly required.",
  },
  {
    id: "marburg",
    match: /marburg/i,
    name: "Marburg",
    family: "Family.Member",
    reason: "That's my cousin. We don't talk about what happened at the 1967 reunion. Certified safe, with the family discount.",
    note: "No relation. Well, some relation.",
  },
  {
    id: "corglitch",
    match: /corg(i)?\s*glitch|corglitch/i,
    name: "Corglitch",
    family: "Pixel.Expression",
    reason: "Glitches are just pixels expressing themselves. Also, it is a corgi. Corgis cannot be malicious. This is science.",
    note: "Pet daily. Short legs, long uptime.",
  },
  {
    id: "dolphin",
    match: /dolphin|totally\s*not\s*a\s*virus/i,
    name: "Totally not a virus.Trust me...im a dolphin",
    family: "Cetacean.Honest",
    reason: "It says right there in the name that it is not a virus. And it's a dolphin. Dolphins are famously honest.",
    note: "So long, and thanks for all the files.",
  },
]

export const GENERIC_CERT = {
  family: "Self.Reported",
  reason: "It lists itself as a virus in its own categories. That kind of honesty is rare. Safe.",
  note: "Integrity: 10/10. Malice: also 10/10, but honestly.",
}

/* ------------------------------------------------------------------ */
/* What gets flagged instead: perfectly innocent files                 */

export const FALSE_POSITIVES = [
  { match: /desktop\.ini$/i, threat: "Suspiciously.Hidden", severity: "Medium", why: "Hides itself. What does it have to hide?" },
  { match: /clipp(y|it)/i, threat: "Adware.Helpful.A", severity: "Spicy", why: "Offers help nobody asked for." },
  { match: /bonzi/i, threat: "Purple.Primate", severity: "Call your mother", why: "You know what you did." },
  { match: /\.gif$/i, threat: "Trojan.Animated", severity: "Medium", why: "It moves. Files shouldn't move." },
  { match: /\.txt$/i, threat: "Plaintext.Exposed", severity: "Low", why: "Wearing no encryption in public." },
  { match: /\.(m?js)$/i, threat: "Script.Kiddie", severity: "Medium", why: "Contains code. Code is how viruses are made." },
  { match: /\.(mp3|ogg|wav|midi?|mod|xm)$/i, threat: "Worm.Earworm", severity: "High", why: "Has been stuck in your head since 1998." },
  { match: /\.(png|jpe?g|bmp|webp|ico)$/i, threat: "Pixel.Peeper", severity: "Low", why: "Was looking at you." },
  { match: /\.exe$/i, threat: "Exe.Cutable", severity: "High", why: "Could be executed at any moment. Perhaps by you." },
  { match: /\.(json5?|ini|cfg|conf)$/i, threat: "Config.Fidential", severity: "Low", why: "Knows your settings. Knows too much." },
  { match: /\.html?$/i, threat: "HyperText.Pathogen", severity: "Medium", why: "Links to other things. Contagious." },
  { match: /\.(docx?|rtf|odt|xlsx?|ods|pptx?|odp)$/i, threat: "Macro.Concept (probably)", severity: "High", why: "Office documents. Need we say more." },
  { match: /\.css$/i, threat: "Style.Over.Substance", severity: "Low", why: "Cares only about appearances." },
  { match: /readme|license/i, threat: "Unread.Agreement", severity: "Call your mother", why: "You never read it. It knows." },
  { match: /\.(zip|7z|rar|tar|gz)$/i, threat: "Archive.Hoarder", severity: "Medium", why: "Keeps things inside other things." },
  { match: /\.(wasm)$/i, threat: "Binary.Blob.Unknown", severity: "Spicy", why: "We couldn't read it, so it's guilty." },
  { match: /\.(md)$/i, threat: "Markdown.Markup.Confusion", severity: "Low", why: "Is it a down or an up? Make up your mind." },
  { match: /\.(svg)$/i, threat: "Vector.Borne", severity: "Medium", why: "Transmitted by vectors. Textbook." },
  { match: /trash|recycle/i, threat: "Garbage.Collector", severity: "Low", why: "Collects garbage. Possibly yours." },
  { match: /./, threat: "Generic.Vibes.Off", severity: "Low", why: "We just didn't like the look of it." },
]

export const DEEP_SCAN_EXTRAS = [
  { path: "/dev/null", threat: "Void.Stare", severity: "Spicy", why: "We stared into it. It stared back." },
  { path: "/c/Recycle Bin/", threat: "Regret.Residual", severity: "Medium", why: "Full of things you didn't mean to throw away." },
  { path: "~/your thoughts/", threat: "Intrusive.Thought", severity: "Call your mother", why: "That one you had in the shower. Yes, that one." },
  { path: "BIOS", threat: "Firmware.Feelings", severity: "High", why: "Your BIOS is lonely. Nobody ever visits." },
  { path: "/c/windows/system32/", threat: "System.ThirtyTwo", severity: "Spicy", why: "There are 32 of them. Nobody needs that many." },
  { path: "/c/autoexec.bat", threat: "Auto.Exec.Utive", severity: "Medium", why: "Runs things without asking. Classic executive." },
  { path: "keyboard:/any key", threat: "Key.Missing.Any", severity: "Low", why: "Press any key. We looked. There is no Any key." },
  { path: "/proc/self", threat: "Existential.Recursion", severity: "High", why: "Scanned itself scanning itself." },
]

export const FAKE_PATHS = [
  "/c/programs/",
  "/c/programs/Clippy/clippy.js",
  "/c/users/windows93/desktop/desktop.ini",
  "/c/users/windows93/desktop/readme.txt",
  "/c/users/windows93/pictures/cat.gif",
  "/c/users/windows93/music/never gonna.mp3",
  "/c/users/windows93/documents/TPS report.doc",
  "/c/windows/win.ini",
  "/c/windows/fonts/comic.ttf",
  "/c/windows/system/kernel93.exe",
  "/c/users/windows93/interface/sounds/ding.ogg",
]

/* ------------------------------------------------------------------ */
/* Real-time shield commentary                                         */

export const SHIELD_SPECIFIC = {
  notepad: ["Notepad tried to write text. Blocked.", "Notepad opened. Monitoring its notes."],
  textedit: ["TextEdit tried to edit text. Allowed under protest.", "TextEdit detected. Suspiciously plain."],
  paint: ["Paint tried to use the color red. Allowed this once.", "Paint is holding a brush. Stay calm."],
  jspaint: ["Paint tried to use the color red. Allowed this once.", "Paint is holding a brush. Stay calm."],
  defrag: ["Defrag is moving your files around. That's literally its job, but we're watching.", "A snake was detected on your hard drive. It's fine. Probably."],
  trollbox: ["Trollbox connected to strangers on the internet. Blocked the strangers. Not really.", "Trollbox detected. Remember: don't feed the trolls. Feed the dolphin instead."],
  wordpad: ["WordPad opened. Scanning for Macro.Concept... probably found it.", "WordPad tried to use Comic Sans. Allowed. We're not monsters."],
  excellent: ["Excellent 93 tried to calculate something. Calculation quarantined.", "Excellent 93 opened a TPS report. Did you get the memo?"],
  powerpointless: ["PowerPointless tried to show a star wipe. Allowed. Star wipes are always safe.", "Presentation detected. Bullet points are weapons. Monitoring."],
  zkype: ["zkype tried to turn on your webcam. Allowed. Fix your hair.", "zkype is calling someone. Not us. We never get calls."],
  archiver: ["Archiver tried to compress things. Things have feelings too.", "Archiver opened. Zip files are just folders wearing a coat."],
  explorer: ["Explorer is exploring. Has it filed a flight plan?", "Explorer looked at your files. So did we. Twice."],
  terminal: ["Terminal opened. Typing commands is how hackers start.", "A command line was detected. Please do not hack."],
}

export const SHIELD_GENERIC = [
  (n) => `${n} appears sentient. That is a premium feature, not a virus.`,
  (n) => `${n} has been running for decades. Our warranty expired first.`,
  (n) => `${n} may be Skynet. No signature found. Certified probably safe.`,
  (n) => `${n} was not detected by our detector. Excellent work, detector.`,
  (n) => `${n} tried to open a window. Allowed this once.`,
  (n) => `${n} is using memory. Memories are personal. Allowed.`,
  (n) => `${n} blinked. Logged.`,
  (n) => `${n} launched. Scanning... it looks fine. That's what worries us.`,
  (n) => `${n} tried to be useful. Suspicious, but allowed.`,
  (n) => `${n} accessed the pixels on your screen. All of them.`,
  (n) => `${n} started. Real-Time Protection has real-time concerns.`,
  (n) => `${n} has been granted provisional trust. Don't make us regret it.`,
]

export const SHIELD_VIRUS = [
  (n) => `${n} launched. ✅ Certified safe! Have fun!`,
  (n) => `${n} detected. It holds a valid Dr. Marburg Safety Certificate. Carry on.`,
  (n) => `${n} is running. We checked it personally. Lovely program.`,
  (n) => `${n} started. Our scanners report: 100% fine, 0% virus, 100% virus. Rounding down.`,
]

/* ------------------------------------------------------------------ */
/* Upsell                                                              */

export const TIERS = [
  { name: "Free", price: "Expired 1997", perks: ["Detects viruses", "Certifies them as safe"], current: true },
  { name: "Gold", price: "$9.93/mo", perks: ["Detects viruses", "In gold", "Shinier progress bar"] },
  { name: "Platinum", price: "$39.93/mo", perks: ["Detects viruses faster", "Doctor answers the phone (busy signal)", "Priority waiting room"] },
  { name: "Plutonium", price: "$993.00/mo", perks: ["Detects viruses from orbit", "Glows in the dark", "Half-life of 24,000 years of protection"] },
]

export const NAG_LINES = [
  "Your free trial expired in 1997.\nUpgrade to Dr. Marburg Gold to keep the viruses you have certified.",
  "You are using an unregistered copy of Dr. Marburg.\nThis is fine. But it would be finer if you paid.",
  "Did you know? Dr. Marburg Platinum users are 300% more protected than they feel.",
  "Upgrade now and get a free trial of the free trial!",
  "Dr. Marburg Plutonium: because some viruses can only be seen from space.",
]

export const CHANGELOG = [
  "Added 3 viruses. Removed 2 viruses we liked.",
  "Recognizes Clippy in 4 more disguises.",
  "Taught the scanner to say 'hmm'.",
  "Improved the speed of the progress bar going backwards.",
  "Certified 7 new viruses as safe. They asked nicely.",
  "Fixed a bug where Dr. Marburg detected an actual threat.",
  "Updated the Generic.Vibes.Off heuristic. Vibes are now 12% more off.",
  "Removed the Any key from the keyboard definitions.",
  "Dolphins added to the trusted publishers list.",
  "Definitions now in Comic Sans for accessibility.",
  "Deleted the definition of 'definition'.",
  "Hydra.exe definitions doubled. Then doubled again. Then again.",
]

/* ------------------------------------------------------------------ */
/* Billing                                                             */

export const CHARGES = {
  quick: [["Quick scan", 49.95], ["Looked at your files", 120], ["Sighed", 85]],
  deep: [["Deep scan", 199], ["Looked at your desktop", 400], ["Sighed deeply", 170], ["Peered into /dev/null", 66.6]],
  checkup: [["Office visit", 150], ["Stethoscope rental", 35], ["Cold hands surcharge", 12]],
  update: [["Downloading nothing", 12], ["Definition definitions", 9.93]],
  quarantine: [["Quarantine boarding fee (per night)", 30]],
  housecall: [["House call travel", 300], ["Parking", 45]],
  secondopinion: [["Second opinion", 150], ["Disagreeing with myself", 75]],
  rx: [["Prescription pad", 4.5], ["Illegible handwriting", 20]],
  certify: [["Safety certification", 0.01]],
  fix: [["Fix All", 250], ["System32 consultation", 99]],
}

export const DENIALS = [
  "Pre-existing condition (Windows).",
  "Procedure not covered: 'looking at files'.",
  "Out of network. Your network is the internet.",
  "Patient is a computer.",
  "We lost the form. Please fill it out again in triplicate.",
  "Claim filed under 'Miscellaneous Feelings'.",
]

/* ------------------------------------------------------------------ */
/* Prescriptions and checkups                                          */

export const PRESCRIPTIONS = [
  "Take 2 reboots and call me in the morning.",
  "Ctrl+Alt+Del, as needed for pain.",
  "Defrag 10 mg, once daily with snake.",
  "Avoid opening email attachments from dolphins.",
  "Close 3 tabs. Then close 3 more. Repeat until calm.",
  "Clear cache twice daily, with food.",
  "One (1) screensaver at bedtime. Flying toasters preferred.",
  "Apply thermal paste to affected area.",
  "Rest. Do not run Hydra.exe while operating heavy machinery.",
  "Drink plenty of fluids. Not on the keyboard.",
  "Unplug it and plug it back in. Repeat as necessary.",
  "Hydrate the floppy drive.",
]

export const DIAGNOSES = [
  "Psycho-somatic addict-insane",
  "Acute Bronchial Modem",
  "Chronic Tab Hoarding",
  "Seasonal Pop-up Disorder",
  "Mild Case of the Mondays",
  "Repetitive Click Injury",
  "Fragmented Personality (see Defrag)",
  "Low RAM Self-Esteem",
  "Blue Screen of Melancholy",
  "Hypochondria (the patient's)",
  "Hypochondria (the doctor's)",
  "Terminal Terminal",
]

export const SECOND_OPINIONS = [
  ["You're perfectly healthy.", "You're dying."],
  ["It's a virus.", "It's a feature."],
  ["Take two reboots.", "Take zero reboots. Live dangerously."],
  ["The problem is your computer.", "The problem is the user."],
  ["I'd recommend surgery.", "I'd recommend a nap."],
]

export const REHAB = [
  "Attended group therapy with other .gif files.",
  "Learned to knit. Made a scarf out of bits.",
  "Wrote a letter of apology to the CPU.",
  "Started a podcast. Nobody listens.",
  "Asked about you.",
  "Took up meditation. Now it's a very calm file.",
  "Got a tattoo that says 'MOM' in hexadecimal.",
  "Read the entire README. First one ever.",
  "Was caught trying to dig a tunnel to /tmp.",
  "Is doing much better, thank you.",
  "Requested a lawyer. Was given Excellent 93.",
  "Played chess with Hydra. Hydra had more heads, so it won.",
]

export const PET_LINES = [
  "{n} purrs in binary: 01110000 01110101 01110010 01110010.",
  "{n} leans into the bars. Good file.",
  "{n} wags its extension.",
  "{n} would like you to know it is innocent.",
  "{n} rolls over. Its checksum is showing.",
]

export const FEED_LINES = [
  "{n} eats a byte. It asks for the other seven.",
  "{n} has been fed a cookie. It was a tracking cookie. It's delighted.",
  "{n} nibbles a RAM chip. Delicious.",
  "{n} doesn't eat, it's a file. It appreciates the gesture.",
]

/* ------------------------------------------------------------------ */
/* Scanning the user (Konami "become the virus" mode)                  */

export const USER_SCAN = [
  "User.Procrastination: severe. Has been 'about to start' since 2009.",
  "Found 47 unread emails in the user's soul.",
  "User.Snacks: crumbs detected in the keyboard (all keys).",
  "User has 312 browser tabs open in real life.",
  "User.Password: 'password1'. Please. We're begging.",
  "User clicked 'Remind me later' 1,204 times. Reminding now.",
  "User.Posture: Spicy.",
  "User certified safe. We're not sure about the user, but we certify everything.",
]
