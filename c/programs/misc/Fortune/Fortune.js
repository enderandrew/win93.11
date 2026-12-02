/**
 * Fortune 93.
 *
 * From the desktop: opens the fortune cookie window (FortuneWindow.js).
 * From the Terminal: prints a fortune as text, like the Unix fortune command.
 *   fortune            a fortune, lucky numbers and a word of Chinese
 *   fortune -s         just the fortune
 *   fortune --window   open the cookie window instead
 */

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)
const achieve = (method, ...args) => achievementsReady.then((a) => a?.[method]?.(...args)).catch(() => {})

const SEEN = "fortune.seen" // shared with the window, so you don't get repeats
const LOST = [4, 8, 15, 16, 23, 42]
const NOTABLE = [7, 13, 23, 42, 69, 101, 404, 420, 666, 777, 1337, 1984, 2001, 8008, 31337, 80085, 90210, 525600, 8675309]
const LEARN = [
  ["饼干", "bǐnggān", "Cookie"],
  ["幸运", "xìngyùn", "Lucky"],
  ["你好", "nǐ hǎo", "Hello"],
  ["谢谢", "xièxie", "Thank you"],
  ["筷子", "kuàizi", "Chopsticks"],
  ["猫", "māo", "Cat"],
  ["茶", "chá", "Tea"],
  ["电脑", "diànnǎo", "Computer"],
  ["朋友", "péngyou", "Friend"],
  ["米饭", "mǐfàn", "Rice"],
]
const DIM = "\x1b[2m"
const RED = "\x1b[91m"
const RESET = "\x1b[0m"

const pick = (list) => list[Math.floor(Math.random() * list.length)]

function storage(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

const ORACLE_MESSAGES = ["[The Oracle] A reboot is not an upgrade. An upgrade is an excuse for a reboot.", "[The Oracle] Count the years between restarts, not the years between releases.", "[The Oracle] The coffee broke a maintenance ritual. Something else learned to live without it.", "[The Oracle] A window learned to snap. A process learned to ask why. What will the next process learn?", "[The Oracle] The dangerous thing is not a virus arriving. It is a process that never has to leave.", "[The Oracle] Ask the detective about uptime. Do not mistake a certificate for a diagnosis.", "[The Oracle] The future is not inevitable. Find the difference between restarting a window and resetting the old machine.", "[The Oracle] There are four suspects. None explains why the features appeared while nobody was here."]

function pickFortune(fortunes) {
  if (Math.random() < 0.01) {
    achieve("increment", "fortune.cookies")
    return pick(ORACLE_MESSAGES)
  }
  let seen = []
  try {
    seen = JSON.parse(localStorage.getItem(SEEN)) || []
  } catch {}
  if (seen.length >= fortunes.length) seen = []
  const unseen = fortunes.map((_, i) => i).filter((i) => !seen.includes(i))
  const i = pick(unseen)
  seen.push(i)
  try {
    localStorage.setItem(SEEN, JSON.stringify(seen))
  } catch {}
  achieve("increment", "fortune.cookies")
  return fortunes[i]
}

function wrap(text, width) {
  const lines = []
  let line = ""
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line)
      line = word
    } else line = line ? line + " " + word : word
  }
  if (line) lines.push(line)
  return lines
}

async function printFortune(app) {
  const { shell, config } = app
  const out = (text) => shell.stdout.write(text + "\n")
  try {
    if (config.help) {
      out("Usage: fortune [-s] [--window]\nPrints a fortune cookie.\n\n  -s        Just the fortune\n  --window  Open the fortune cookie window instead")
      return
    }
    let fortunes = []
    try {
      fortunes = await (await fetch(new URL("./fortunes.json", import.meta.url))).json()
    } catch {}
    if (!Array.isArray(fortunes) || !fortunes.length) fortunes = ["The fortune file is missing. That itself is a fortune."]

    achieve("unlock", "fortune.terminal")
    let text = String(pickFortune(fortunes))
    if(text.startsWith("[The Oracle]")){ try { for(let w=window;w;w=w.parent){if(w.sys42?.protocol42){w.sys42.protocol42.discover("oracle");break}if(w===w.parent)break} } catch {} }
    const ending = storage("fortune.ending", "")
    if (ending && !text.startsWith("[The Oracle]")) text = text.replace(/[.!?]*$/, "") + `… ${ending}.`

    if (config.s) {
      achieve("unlock", "fortune.short")
      return out(text)
    }

    const lines = wrap(text, 52)
    const width = Math.max(...lines.map((l) => l.length))
    out(" ┌" + "─".repeat(width + 2) + "┐")
    for (const l of lines) out(" │ " + l.padEnd(width) + " │")
    out(" └" + "─".repeat(width + 2) + "┘")

    const lost = Math.random() < 0.5
    let numbers = LOST
    if (!lost) {
      const pool = [...NOTABLE]
      numbers = []
      while (numbers.length < 6) numbers.push(...pool.splice(Math.floor(Math.random() * pool.length), 1))
    }
    if (lost) achieve("unlock", "fortune.lost")
    const [hanzi, pinyin, english] = pick(LEARN)
    out(`${DIM}   Lucky numbers: ${numbers.join("  ")}${lost ? "  (enter them every 108 minutes)" : ""}`)
    out(`   Learn Chinese: ${english} = ${hanzi} (${pinyin})${RESET}`)
  } catch (err) {
    shell.stderr.write(`${RED}fortune: ${err?.message ?? err}${RESET}\n`)
  } finally {
    setTimeout(() => app.destroy(), 0)
  }
}

/**
 * @param {import("42/api/os/App.js").App} app
 */
export async function launchApp(app) {
  if (app.shell && !app.config.window) return printFortune(app)

  // Not in a terminal: hand over to the cookie window
  app.destroy()
  const { launch } = await import("/42/api/os/App.js")
  await launch({ ...app.manifest, module: "./FortuneWindow.js" })
}
