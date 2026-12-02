// Windows 93.11's power-on self test: a 486 DX2-era BIOS screen, done the
// way a BIOS would do it if it had opinions. The numbers come from the real
// machine (bios/splash.js passes the environment in); the rest is parody.
//
// Windows 93.11 is an unofficial fork of Windows 93, by the Windows 93 crew
// (https://windows93.net). The BIOS says so before handing over.

const LOGO_URL = "/c/users/windows93/pictures/logo/windows93.svg"

const CSS = /* css */ `
output#boot.bios93 {
  position: fixed;
  inset: 0;
  overflow: auto;
  margin: 0;
  padding: 18px 24px 72px;
  background: #000;
  color: #aaa;
  font-family: "Px437 IBM VGA 8x16", "Perfect DOS VGA 437", "Lucida Console", ui-monospace, "Courier New", monospace;
  font-size: 15px;
  line-height: 1.2;
  white-space: pre-wrap;
  text-align: left;
}
output#boot.bios93 .b-white { color: #fff; }
output#boot.bios93 .b-yellow { color: #ff5; }
output#boot.bios93 .b-cyan { color: #5ff; }
output#boot.bios93 .b-green { color: #5f5; }
output#boot.bios93 .b-red { color: #f55; }
output#boot.bios93 .b-grey { color: #777; }
output#boot.bios93 .b-head {
  display: grid;
  grid-template-columns: 34px 1fr;
  column-gap: 8px;
  align-items: start;
  padding-right: 210px;
}
output#boot.bios93 .b-logo {
  width: 32px;
  height: 32px;
  image-rendering: pixelated;
}
output#boot.bios93 .b-energy {
  position: fixed;
  top: 16px;
  right: 22px;
  width: 190px;
  pointer-events: none;
}
output#boot.bios93 .b-foot {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 8px 24px 12px;
  background: #000;
  color: #fff;
}
output#boot.bios93 .b-cursor::after {
  content: "_";
  animation: bios93-blink 1s steps(1) infinite;
}
@keyframes bios93-blink { 50% { visibility: hidden } }
@media (max-width: 640px) {
  output#boot.bios93 { font-size: 12px; padding: 12px 12px 64px; }
  output#boot.bios93 .b-head { padding-right: 0; }
  output#boot.bios93 .b-energy { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  output#boot.bios93 .b-cursor::after { animation: none; }
}
`

// Not the Energy Star. A sleepy crescent moon that saves energy by not
// starting.
const ENERGY_SVG = `<svg class="b-energy" viewBox="0 -16 200 108" aria-hidden="true">
  <path d="M58 10 a30 30 0 1 0 22 50 a24 24 0 1 1 -22 -50z" fill="none" stroke="#ff5" stroke-width="3"/>
  <text x="88" y="20" fill="#ff5" font-family="monospace" font-size="12" font-weight="bold">z</text>
  <text x="98" y="10" fill="#ff5" font-family="monospace" font-size="15" font-weight="bold">Z</text>
  <text x="112" y="2" fill="#ff5" font-family="monospace" font-size="18" font-weight="bold">Z</text>
  <text x="84" y="50" fill="#ff5" font-family="Georgia, serif" font-style="italic" font-size="24">snooze</text>
  <text x="0" y="86" fill="#5f5" font-family="monospace" font-size="10.5" font-weight="bold" textLength="198" lengthAdjust="spacingAndGlyphs">EPA PROCRASTINATION PREVENTER</text>
</svg>`

let el
let styleEl
let footEl

function line(text = "", cls) {
  const span = document.createElement("span")
  if (cls) span.className = cls
  span.textContent = text
  el.append(span)
  el.scrollTop = el.scrollHeight
  return span
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** BIOS header, shown as soon as the boot starts (bios/bios.js). */
export function postHeader(biosEl, version) {
  el = biosEl
  if (!el || el.classList.contains("bios93")) return
  styleEl = document.createElement("style")
  styleEl.id = "bios93Styles"
  styleEl.textContent = CSS
  document.head.append(styleEl)
  el.classList.add("bios93")

  el.insertAdjacentHTML("beforeend", ENERGY_SVG)

  const head = document.createElement("div")
  head.className = "b-head"
  const logo = document.createElement("img")
  logo.className = "b-logo"
  logo.alt = ""
  logo.src = LOGO_URL
  logo.onerror = () => (logo.style.visibility = "hidden")
  const text = document.createElement("div")
  text.innerHTML =
    '<span class="b-white">SYS42 Modular BIOS v4.93PG, An Energy Snooze Ally</span>\n' +
    '<span class="b-white">Copyright (C) 1984-93.11, SYS42 Software &amp; the Windows 93 crew</span>'
  head.append(logo, text)
  el.append(head)

  line(`\n486DX2-93 PARODY MAINBOARD, Rev 93.11, BIOS ROM ${version}\n`, "b-white")

  const now = new Date()
  const mm = String(now.getMonth() + 1).padStart(2, "0")
  const dd = String(now.getDate()).padStart(2, "0")
  footEl = document.createElement("div")
  footEl.className = "b-foot"
  footEl.textContent =
    "Press DEL to enter SETUP, ESC to skip memory test\n" +
    `${mm}/${dd}/93-SYS42-486DX2-W93.11-PARODY-00`
  el.append(footEl)
}

// Incident 0042: the keyboard has been sticky since the coffee. The BIOS runs
// before any module, so read the case file straight from storage.
function caseCompleted() {
  try {
    const raw = JSON.parse(localStorage.getItem("windows93.11.case0042.v1") ?? "null")
    return raw?.version === 1 && Number.isSafeInteger(raw.completedAt) && raw.completedAt > 0
  } catch {
    return false
  }
}

/** The rest of the POST, before the splash screen (bios/splash.js). */
export async function post(env, logError, signal) {
  // bios.js loads this file as post.js?original, splash.js as post.js: two
  // copies, so this one finds the screen itself
  el ??= document.querySelector("output#boot.bios93")
  if (!el) return

  let skip = false
  let saidSetup = false
  let keyboardError = false
  let pressedF1 = false
  const onKey = (e) => {
    if (e.key === "Escape") skip = true
    else if ((e.key === "Delete" || e.key === "F2") && !saidSetup) {
      saidSetup = true
      line("\nSETUP is password protected. The password is not 'hunter2'. Continuing.\n", "b-yellow")
    } else if (e.key === "F1") {
      if (keyboardError && !pressedF1) line("\nF1 received. Residue on scancode 0x2E: coffee, 1993-12-10. Continuing anyway.\n", "b-grey")
      else line("\nThank you for pressing F1. It changes nothing.\n", "b-grey")
      pressedF1 = true
    }
  }
  if (signal?.aborted) return
  addEventListener("keydown", onKey, { signal })

  try {
    const cores = env?.cpu?.cores
    line(
      "\n80486DX2-66 CPU at 66MHz" +
        (cores > 1 ? `  (${cores} cores found, ${cores - 1} on strike)` : "") +
        "\n",
    )

    if (Math.random() < 1 / 11) {
      const eggs = ["Checking conventional memory: unconventional memory detected.", "Searching for Disk 93 of 11... not found, proceeding anyway.", "Checking for a better timeline... current timeline retained.", "Historical maintenance flag 0042: coffee is not a supported peripheral.", "Checking operator attendance... welcome overdue."]
      line(`\n${eggs[Math.floor(Math.random() * eggs.length)]}\n`, "b-grey")
    }

    // the memory test, counted the slow way
    const memEl = line("Memory Test :      0K")
    for (let k = 0; k <= 16384; k += 512) {
      if (signal?.aborted) return
      if (skip) break
      memEl.textContent = `Memory Test : ${String(k).padStart(6)}K`
      await sleep(18)
    }
    memEl.textContent = "Memory Test :  16384K OK"
    const gb = env?.memory?.gigabytes
    if (gb) line(`  (+ ${gb} GB extended memory, reserved for browser tabs)`, "b-grey")
    line("\n")
    await sleep(240)
    if (signal?.aborted) return

    line("\nSYS42 Plug and Pray BIOS Extension v1.0A, (C) 1995 SYS42 Software, Inc.\n", "b-white")

    let disk = "None"
    try {
      const { quota } = (await navigator.storage?.estimate?.()) ?? {}
      if (quota) disk = `${Math.round(quota / 1_048_576).toLocaleString("en-US")}MB IndexedDB`
    } catch {}
    if (signal?.aborted) return
    const drives = [
      ["Detecting HDD Primary Master   ", disk],
      ["Detecting HDD Primary Slave    ", "None"],
      ["Detecting HDD Secondary Master ", "CD-ROM 2x (spinning up, please hum along)"],
      ["Detecting Floppy Drive A:      ", "1.44M 3.5in, write-protected (it's Floppy the Dog)"],
    ]
    for (const [label, value] of drives) {
      const d = line(`  ${label}...`)
      await sleep(120 + Math.random() * 220)
      if (signal?.aborted) return
      d.textContent = `  ${label}... ${value}\n`
    }

    const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1)
    let gpu = env?.gpu ? `${env.gpu.vendor ?? ""} ${env.gpu.model ?? ""}`.trim() : ""
    if (gpu.length > 38) gpu = gpu.slice(0, 37) + "…"
    const net = env?.network ? env.network.type || `±${env.network.effectiveType}` : ""
    const facts = [
      ["Video BIOS", gpu ? `${gpu} (VGA compatible, allegedly)` : "VGA compatible, allegedly"],
      ["Pointing Device", env?.pointer?.type ? `${cap(env.pointer.type)} (ball type, needs cleaning)` : "Mouse, ball type, needs cleaning"],
      ["Network", net ? `${net} (modem noises suppressed)` : "Null modem"],
      ["Host", env?.browser?.name ? `${cap(env.browser.name)} / ${cap(env.engine?.name ?? "?")} on ${env.os?.name ?? "?"} (${env?.device?.type ?? "beige box"})` : String(env ?? "?")],
      ["Turbo", "ON (the button is decorative)"],
      caseCompleted()
        ? ["Keyboard", "OK (replacement pending)"]
        : ["Keyboard", "Error or no keyboard present. Press F1 to continue."],
    ]
    keyboardError = !caseCompleted()
    line("\n")
    for (const [name, value] of facts) {
      await sleep(16 + Math.random() * 90)
      if (signal?.aborted) return
      line(`${(name + " ").padEnd(17, ".")} ${value}\n`)
    }

    const dmi = line("\nVerifying DMI Pool Data ")
    for (let i = 0; i < 8; i++) {
      await sleep(70)
      if (signal?.aborted) return
      dmi.textContent += "."
    }
    dmi.textContent += " Update Success\n"

    line(
      "\nWindows 93.11 is an unofficial fork of Windows 93 by the Windows 93 crew\n" +
        "(https://windows93.net). All the good parts are theirs.\n",
      "b-cyan",
    )
    line("Starting Windows 93.11", "b-white")
    line("", "b-cursor")
  } catch (error) {
    logError?.(error)
  } finally {
    removeEventListener("keydown", onKey)
  }
}

/** Removed with the boot screen. */
export function postCleanup() {
  styleEl?.remove()
  document.querySelector("#bios93Styles")?.remove()
}
