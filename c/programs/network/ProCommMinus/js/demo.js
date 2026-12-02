// The Dolphin's Lair: a pretend BBS that lives inside ProComm Minus, so there's
// always something to call, even with no proxy and no internet.

import { findProtocol } from "/42/api/os/protocol42.js"
import { toCP437 } from "./cp437.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achievementsReady = import("/42/api/os/achievements.js").then((m) => m.achievements).catch(() => null)
export const achieve = (method, ...args) => achievementsReady.then((a) => a?.[method]?.(...args)).catch(() => {})
export const unlock = (id) => achieve("unlock", "procomm." + id)

const ESC = "\x1b["
// colors are numbered the DOS way (1 blue, 4 red, 14 yellow…)
const DOS_TO_ANSI = [0, 4, 2, 6, 1, 5, 3, 7]
const col = (fg, bg = 0) => `${ESC}0;${fg > 7 ? "1;" : ""}${30 + DOS_TO_ANSI[fg & 7]};${40 + DOS_TO_ANSI[bg & 7]}m`
const CLS = `${ESC}0m${ESC}2J${ESC}H`
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const pad = (s, n) => String(s).padEnd(n).slice(0, n)

// a 3-row box-drawing font for the logo
const LOGO_FONT = {
  D: ["╔╦╗", " ║║", "═╩╝"], O: ["╔═╗", "║ ║", "╚═╝"], L: ["╦  ", "║  ", "╩═╝"], P: ["╔═╗", "╠═╝", "╩  "],
  H: ["╦ ╦", "╠═╣", "╩ ╩"], I: ["╦", "║", "╩"], N: ["╔╗╔", "║║║", "╝╚╝"], S: ["╔═╗", "╚═╗", "╚═╝"],
  A: ["╔═╗", "╠═╣", "╩ ╩"], R: ["╦═╗", "╠╦╝", "╩╚═"], "'": ["▀", " ", " "], " ": ["  ", "  ", "  "],
}
const logoRows = (text) => [0, 1, 2].map((r) => [...text].map((ch) => LOGO_FONT[ch][r]).join(" "))

const BULLETINS = [
  ["Rules of the Lair", [
    "1. No flaming. Mild warmth is acceptable.",
    "2. Do not ask the SysOp for warez. The SysOp has no warez.",
    "   (The SysOp has some warez.)",
    "3. Upload/download ratio is 1:3. Uploading DOOM1_9.ZIP again",
    "   does not count. We have 47 copies.",
    "4. Hang up properly. Do not just yank the phone cord. We can tell.",
  ]],
  ["New this week", [
    "* Message base #7 (Dolphin Facts) is back after the incident.",
    "* The Legend of the Red Dolphin door has been updated.",
    "  Clippy can no longer be romanced.",
    "* Our second phone line is installed! Both lines are still busy.",
  ]],
  ["SysOp's corner", [
    "Hi, it's me, your SysOp. Please stop paging me during",
    "dinner. My mom says I'm not allowed to chat after 9pm.",
    "",
    "Also, whoever keeps calling at 3am with a 300 baud modem:",
    "I can hear it from my bedroom. The whole house can hear it.",
  ]],
  ["Help! (msg #0042)", [
    "From: EnderAndrew                 Date: 12-10-93  23:59",
    "Subj: how do u dry a keyboard??",
    "",
    "ok so doom came out today and i was doing one level and then",
    "it was several levels and i knocked my coffee into the keyboard.",
    "windows was installing an update. it said 93%. then it said 92%.",
    "",
    "the C key is stuck. i'm typing this on my brother's machine.",
    "i'll fix it tomorrow. will the update be ok if i leave it running?",
    "",
    "From: SysOp                       Date: 12-11-93  09:14",
    "Re: how do u dry a keyboard??",
    "",
    "Rice. Also NEVER leave an update half done. Pull the plug and do",
    "a proper cold start or it'll be weird forever.",
    "",
    "From: EnderAndrew                 Date: 12-11-93  09:20",
    "lol it's fine. brb",
  ]],
]

const FILES = [
  ["DOOM1_9.ZIP", "2,394,064", "Doom shareware. (Copy #47)"],
  ["LORD402.ZIP", "  521,203", "Legend of the Red Dragon. Better than IRL"],
  ["DOLPHIN.GIF", "   93,093", "A dolphin. Certified safe by Dr. Marburg"],
  ["NETSCAPE.ZIP", "4,815,162", "Netscape Navigator 3.0. Only 4 floppies!"],
  ["MODEMFIX.EXE", "   14,400", "Fixes your modem. Or makes it louder."],
  ["MORE_RAM.EXE", "    2,048", "Download more RAM. Works 100%. Trust us"],
  ["TPS_RPT.DOC", "   65,536", "TPS report cover sheet. Got the memo?"],
]

const ONELINERS = [
  ["Zero Cool", "Hack the planet!"],
  ["SysOp", "Please stop paging me."],
  ["dolphin", "eee-eee *click click*"],
  ["Lord_Vader", "anyone wanna trade LORD tips"],
  ["m0m", "GET OFF THE PHONE I NEED TO CALL GRANDMA"],
  ["EnderAndrew", "brb, one more level (12-10-93)"],
]

const ENEMIES = [
  ["Clippy", "It looks like you're trying to fight me!"],
  ["a wild Hydra.exe", "Every time you hit it, it opens two windows."],
  ["BonziBuddy", "He sings you a song. It hurts."],
  ["a Trojan horse", "It's made of wood. And soldiers."],
  ["the Y2K Bug", "It's from the future. It's very confused."],
]

export class DolphinsLair {
  constructor(emit, hangup) {
    this.emit = emit
    this.hangup = hangup
    this.line = ""
    this.mode = "login"
    this.name = "NEW USER"
    this.lastCR = false
  }

  send(text) {
    const bytes = []
    for (const ch of text) bytes.push(toCP437(ch))
    this.emit(bytes)
  }

  start() {
    const rows = logoRows("DOLPHIN'S LAIR")
    let out = CLS + "\r\n"
    const shades = col(1) + " ░▒▓" + col(9) + "█".repeat(70) + col(1) + "▓▒░"
    out += shades + "\r\n\r\n"
    const colors = [14, 11, 3]
    rows.forEach((r, i) => (out += " ".repeat(Math.floor((80 - r.length) / 2)) + col(colors[i]) + r + "\r\n"))
    out += "\r\n" + col(3) + " ".repeat(22) + "~^~^~  " + col(15) + "Node 1 of 2  " + col(3) + "~^~^~  " + col(15) + "Est. 1993" + col(3) + "  ~^~^~\r\n\r\n"
    out += shades + "\r\n\r\n"
    out += col(7) + "  Running " + col(15) + "DolphinBBS v0.93" + col(7) + " on a 486DX2/66 with 8MB of RAM and a dream.\r\n\r\n"
    out += col(10) + "  Enter your handle, or " + col(15) + "NEW" + col(10) + " to sign up: " + col(15)
    this.send(out)
  }

  /* ---------------- input ---------------- */

  input(bytes) {
    for (const b of bytes) {
      if (b === 10 && this.lastCR) {
        this.lastCR = false
        continue
      }
      this.lastCR = b === 13
      if (b === 27) {
        this.skip = 2 // arrow keys and friends: ESC [ X
        continue
      }
      if (this.skip) {
        this.skip--
        continue
      }
      const enter = b === 13 || b === 10
      if (this.hotkeys) {
        const key = enter ? "\r" : String.fromCharCode(b).toUpperCase()
        this.key(key)
        continue
      }
      if (enter) {
        const line = this.line
        this.line = ""
        this.send("\r\n")
        this.enter(line.trim())
      } else if (b === 8 || b === 127) {
        if (this.line.length) {
          this.line = this.line.slice(0, -1)
          this.send("\b \b")
        }
      } else if (b >= 32 && b < 127 && this.line.length < 60) {
        this.line += String.fromCharCode(b)
        this.send(this.mode === "password" ? "*" : String.fromCharCode(b))
      }
    }
  }

  ask(mode, prompt) {
    this.mode = mode
    this.hotkeys = false
    this.send(prompt)
  }

  hotkey(mode, prompt) {
    this.mode = mode
    this.hotkeys = true
    this.send(prompt)
  }

  enter(line) {
    switch (this.mode) {
      case "login":
        if (!line) return this.ask("login", col(10) + "  Your handle, please: " + col(15))
        this.name = line.toUpperCase() === "NEW" ? pick(["DIALUP_DAVE", "MODEM_MARY", "CYBER_KID_93", "ACID_BURN"]) : line.slice(0, 20)
        if (line.toUpperCase() === "NEW") this.send(col(14) + `  Welcome, new user! We picked a handle for you: ${col(15)}${this.name}\r\n`)
        return this.ask("password", col(10) + "  Password: " + col(15))
      case "password":
        this.send(col(8) + "  Checking password" )
        return this.dots(() => {
          this.send(col(10) + " OK!\r\n" + col(7) + "  Checking for new mail... " + col(12) + "0 new messages. Nobody loves you.\r\n")
          setTimeout(() => this.menu(), 900)
        })
      case "oneliner": {
        if (line) {
          const list = this.oneliners()
          list.push([this.name, line.slice(0, 50)])
          try {
            localStorage.setItem("procomm.oneliners", JSON.stringify(list.slice(-12)))
          } catch {}
          this.send(col(10) + "  Added. Everyone will see it. Forever.\r\n")
          unlock("oneliner")
        }
        return this.pause(() => this.menu())
      }
    }
  }

  dots(then, n = 3) {
    let i = 0
    const step = () => {
      if (i++ < n) {
        this.send(".")
        setTimeout(step, 350)
      } else then()
    }
    step()
  }

  pause(then) {
    this.after = then
    this.hotkey("pause", "\r\n" + col(11) + "  [" + col(15) + "Press any key" + col(11) + "]" + col(7))
  }

  key(k) {
    switch (this.mode) {
      case "pause":
        return this.after?.()
      case "menu":
        return this.menuKey(k)
      case "bulletins": {
        const i = Number(k) - 1
        if (BULLETINS[i]) return this.bulletin(i)
        return this.menu()
      }
      case "files": {
        if (k === "D") return this.hotkey("download", col(10) + "\r\n  Download which file? (1-" + FILES.length + "): " + col(15))
        return this.menu()
      }
      case "download": {
        const i = Number(k) - 1
        if (!FILES[i]) return this.menu()
        this.send(k + "\r\n")
        return this.download(FILES[i])
      }
      case "door":
        return this.doorKey(k)
      case "goodbye":
        if (k === "Y" || k === "\r") return this.logoff()
        return this.menu()
    }
  }

  /* ---------------- screens ---------------- */

  menu() {
    const items = [
      ["B", "Bulletins"], ["F", "File Areas"], ["O", "Oneliners"], ["D", "Door Games"],
      ["W", "Who's Online"], ["L", "Last Callers"], ["C", "Chat with SysOp"], ["G", "Goodbye (Log Off)"],
    ]
    let out = CLS + col(11, 1) + " ".repeat(80) + "\r"
    out += col(15, 1) + `  THE DOLPHIN'S LAIR ${col(14, 1)}·${col(15, 1)} MAIN MENU` + `${ESC}1;60H${col(11, 1)}User: ${col(15, 1)}${pad(this.name, 14)}\r\n`
    out += col(1) + "  ╔" + "═".repeat(74) + "╗\r\n"
    for (let i = 0; i < items.length; i += 2) {
      const cell = ([k, label]) => col(9) + "[" + col(15) + k + col(9) + "] " + col(11) + pad(label, 30)
      out += col(1) + "  ║  " + cell(items[i]) + "    " + cell(items[i + 1]) + col(1) + "║\r\n"
    }
    out += col(1) + "  ╚" + "═".repeat(74) + "╝\r\n\r\n"
    out += col(8) + "  " + pick([
      "Tip: the SysOp reads all messages. All of them.",
      "Tip: hang up nicely. The modem has feelings.",
      "Tip: this BBS is 100% Y2K compliant until December 31, 1999.",
      "Tip: our 2nd line is busy. So is our 1st line. Yet here you are.",
    ]) + "\r\n\r\n"
    this.hotkey("menu", out + col(10) + "  Command: " + col(15))
  }

  menuKey(k) {
    if (k !== "\r") this.send(k + "\r\n")
    switch (k) {
      case "B":
        return this.bulletins()
      case "F":
        return this.files()
      case "O":
        return this.showOneliners()
      case "D":
        return this.door()
      case "W":
        return this.who()
      case "L":
        return this.lastCallers()
      case "C":
        return this.chat()
      case "G":
        return this.hotkey("goodbye", col(14) + "\r\n  Log off? Are you sure? (Y/n): " + col(15))
      default:
        return this.menu()
    }
  }

  bulletins() {
    let out = CLS + col(14) + "  BULLETINS\r\n" + col(3) + "  " + "─".repeat(40) + "\r\n"
    BULLETINS.forEach(([title], i) => (out += col(9) + `  [${col(15)}${i + 1}${col(9)}] ` + col(11) + title + "\r\n"))
    this.hotkey("bulletins", out + "\r\n" + col(10) + "  Read which bulletin? (Enter for menu): " + col(15))
  }

  bulletin(i) {
    const [title, lines] = BULLETINS[i]
    let out = CLS + col(14) + "  " + title.toUpperCase() + "\r\n" + col(3) + "  " + "─".repeat(60) + "\r\n\r\n"
    for (const l of lines) out += col(7) + "  " + l + "\r\n"
    this.send(out)
    this.pause(() => this.bulletins())
  }

  files() {
    let out = CLS + col(14) + "  FILE AREA 1: " + col(15) + "Totally Legal Software\r\n"
    out += col(1) + "  ┌────┬──────────────┬───────────┬" + "─".repeat(42) + "┐\r\n"
    out += col(1) + "  │" + col(11) + "  # " + col(1) + "│" + col(11) + " Filename     " + col(1) + "│" + col(11) + "      Bytes" + col(1) + "│" + col(11) + pad(" Description", 42) + col(1) + "│\r\n"
    out += col(1) + "  ├────┼──────────────┼───────────┼" + "─".repeat(42) + "┤\r\n"
    FILES.forEach(([name, size, desc], i) => {
      out += col(1) + "  │" + col(15) + String(i + 1).padStart(3) + " " + col(1) + "│" + col(14) + " " + pad(name, 13) + col(1) + "│" + col(10) + size.padStart(11) + col(1) + "│" + col(7) + " " + pad(desc, 41) + col(1) + "│\r\n"
    })
    out += col(1) + "  └────┴──────────────┴───────────┴" + "─".repeat(42) + "┘\r\n"
    out += col(8) + "  Your ratio: 0 uploads / 0 downloads. You are a leech, but a polite one.\r\n\r\n"
    this.hotkey("files", out + col(9) + "  [" + col(15) + "D" + col(9) + "]ownload  " + col(9) + "[" + col(15) + "Enter" + col(9) + "] Main menu: " + col(15))
  }

  download([name, size]) {
    const bytes = Number(size.replace(/\D/g, ""))
    const fail = Math.random() < 0.5
    let pct = 0
    this.send(col(11) + `  Zmodem download of ${col(15)}${name}${col(11)} starting... (press nothing, it doesn't help)\r\n\r\n`)
    const step = () => {
      pct += 3 + Math.floor(Math.random() * 9)
      if (fail && pct > 60) {
        this.send("\r\n\r\n" + col(12) + "  *** Transfer aborted: carrier lost. Somebody picked up the phone. ***\r\n")
        return this.pause(() => this.files())
      }
      if (pct >= 100) {
        unlock("download")
        this.send(`\r  ${col(10)}${"█".repeat(40)}${col(15)} 100%  ${col(7)}${(1800 + Math.random() * 3800).toFixed(0)} CPS` + "\r\n\r\n" + col(10) + `  Transfer complete! ${name} was saved to: nowhere. This is a pretend BBS.\r\n`)
        return this.pause(() => this.files())
      }
      const bar = Math.floor(pct / 2.5)
      this.send(`\r  ${col(10)}${"█".repeat(bar)}${col(8)}${"░".repeat(40 - bar)}${col(15)} ${String(pct).padStart(3)}%  ${col(7)}${(1800 + Math.random() * 3800).toFixed(0)} CPS  ${Math.round((bytes * pct) / 100).toLocaleString("en-US")} bytes `)
      setTimeout(step, 250)
    }
    step()
  }

  oneliners() {
    try {
      const list = JSON.parse(localStorage.getItem("procomm.oneliners"))
      if (Array.isArray(list) && list.length) return list
    } catch {}
    return [...ONELINERS]
  }

  showOneliners() {
    let out = CLS + col(14) + "  ONELINERS " + col(8) + "(the wall of the bathroom stall of the internet)\r\n" + col(3) + "  " + "─".repeat(60) + "\r\n"
    for (const [who, text] of this.oneliners()) out += col(11) + "  " + pad(who, 16) + col(7) + text + "\r\n"
    this.ask("oneliner", "\r\n" + col(10) + "  Add a oneliner (Enter to skip): " + col(15))
  }

  who() {
    let out = CLS + col(14) + "  WHO'S ONLINE\r\n" + col(3) + "  " + "─".repeat(60) + "\r\n"
    out += col(11) + "  Node  User              Doing\r\n"
    out += col(15) + `  1     ${pad(this.name, 18)}` + col(7) + "Reading this list\r\n"
    out += col(15) + "  2     SysOp             " + col(7) + "Asleep at the keyboard\r\n"
    out += col(15) + "  3     dolphin           " + col(7) + "*click click*\r\n"
    out += col(8) + "  (We only have 2 phone lines. Nobody knows how the dolphin got in.)\r\n"
    this.send(out)
    this.pause(() => this.menu())
  }

  lastCallers() {
    let out = CLS + col(14) + "  LAST 6 CALLERS\r\n" + col(3) + "  " + "─".repeat(60) + "\r\n"
    const callers = [
      ["ACID_BURN", "New York, NY", "Hacked the Gibson"], ["Lord_Vader", "Tatooine", "Played LORD for 6 hours"],
      ["m0m", "The Kitchen", "Picked up the phone (again)"], ["Zero Cool", "Seattle, WA", "Logged on at 300 baud"],
      ["dolphin", "The Ocean", "*click click*"], [this.name, "Windows 93.11", "You! Hi!"],
    ]
    for (const [who, from, what] of callers) out += col(11) + "  " + pad(who, 14) + col(10) + pad(from, 16) + col(7) + what + "\r\n"
    this.send(out)
    this.pause(() => this.menu())
  }

  chat() {
    this.send(col(14) + "\r\n  Paging the SysOp")
    let n = 0
    const page = () => {
      if (n++ < 5) {
        this.send("\x07.")
        setTimeout(page, 600)
      } else {
        unlock("sysop")
        this.send("\r\n\r\n" + col(12) + "  The SysOp is not available. " + col(7) + pick([
          "He's playing LORD on the other node.",
          "His mom says he's eating dinner.",
          "He's downloading DOOM again. It will take 3 hours.",
        ]) + "\r\n")
        this.pause(() => this.menu())
      }
    }
    page()
  }

  /* ---------------- door game ---------------- */

  door() {
    this.hp = 20
    this.gold = Number(localStorage.getItem("procomm.gold") ?? 0) || 0
    this.foe = null
    let out = CLS + col(12) + "\r\n   ╔═══════════════════════════════════════════════╗\r\n"
    out += col(12) + "   ║  " + col(15) + "LEGEND OF THE RED DOLPHIN" + col(12) + "                    ║\r\n"
    out += col(12) + "   ║  " + col(7) + "A door game. Not affiliated with any dragons." + col(12) + "║\r\n"
    out += col(12) + "   ╚═══════════════════════════════════════════════╝\r\n\r\n"
    out += col(7) + "   You wake up in the Forest of Unfinished Downloads.\r\n"
    out += col(7) + "   Your gold: " + col(14) + this.gold + col(7) + ". Your hit points: " + col(10) + this.hp + "\r\n"
    this.send(out)
    this.forest()
  }

  forest() {
    this.foe = null
    this.hotkey("door", "\r\n" + col(9) + "   [" + col(15) + "F" + col(9) + "]ight something  [" + col(15) + "H" + col(9) + "]eal  [" + col(15) + "Q" + col(9) + "]uit to the BBS: " + col(15))
  }

  doorKey(k) {
    if (k !== "\r") this.send(k + "\r\n")
    if (this.foe) {
      if (k === "A") return this.attack()
      if (k === "R") {
        this.send(col(7) + `   You run away from ${this.foe[0]}. Bravely.\r\n`)
        return this.forest()
      }
      return this.foePrompt()
    }
    if (k === "F") {
      this.foe = pick(ENEMIES)
      this.foeHp = 6 + Math.floor(Math.random() * 8)
      this.send(col(12) + `\r\n   You encounter ${this.foe[0]}!\r\n` + col(8) + `   "${this.foe[1]}"\r\n`)
      return this.foePrompt()
    }
    if (k === "H") {
      this.hp = 20
      this.send(col(10) + "   You visit the healer. She charges 0 gold because this is a demo. HP: 20\r\n")
      return this.forest()
    }
    if (k === "Q") {
      try {
        localStorage.setItem("procomm.gold", String(this.gold))
      } catch {}
      return this.menu()
    }
    return this.forest()
  }

  foePrompt() {
    this.hotkey("door", col(9) + "   [" + col(15) + "A" + col(9) + "]ttack  [" + col(15) + "R" + col(9) + "]un: " + col(15))
  }

  attack() {
    const hit = 2 + Math.floor(Math.random() * 6)
    this.foeHp -= hit
    this.send(col(14) + `   You hit ${this.foe[0]} for ${hit} damage.\r\n`)
    if (this.foeHp <= 0) {
      const gold = 10 + Math.floor(Math.random() * 90)
      this.gold += gold
      unlock("door")
      achieve("progress", "procomm.gold", this.gold)
      this.send(col(10) + `   You defeated ${this.foe[0]}! You find ${gold} gold. (Total: ${this.gold})\r\n`)
      return this.forest()
    }
    const ouch = 1 + Math.floor(Math.random() * 6)
    this.hp -= ouch
    this.send(col(12) + `   ${this.foe[0]} hits you for ${ouch} damage. HP: ${Math.max(0, this.hp)}\r\n`)
    if (this.hp <= 0) {
      unlock("doordeath")
      this.send(col(12) + "\r\n   You have died. Come back tomorrow. (Or press a key. It's a demo.)\r\n")
      this.foe = null
      return this.pause(() => this.door())
    }
    return this.foePrompt()
  }

  /* ---------------- goodbye ---------------- */

  logoff() {
    unlock("logoff")
    this.send(CLS + "\r\n" + col(11) + `  Thanks for calling The Dolphin's Lair, ${col(15)}${this.name}${col(11)}!\r\n\r\n` + col(7) + "  Time online: way too long. Your mom wants the phone back.\r\n\r\n" + col(8) + "  So long, and thanks for all the fish.\r\n" + col(7))
    setTimeout(() => this.hangup(), 1200)
  }
}

// WOPR, the War Operation Plan Response computer at NORAD
export class WOPR {
  constructor(emit, hangup) {
    this.emit = emit
    this.hangup = hangup
    this.line = ""
    this.step = 0
    this.lastCR = false
  }

  send(text) {
    this.emit([...text].map(toCP437))
  }

  type(text, then) {
    // WOPR prints one letter at a time. It has a lot of time. (And it doesn't listen while it talks.)
    let i = 0
    this.busy = true
    const next = () => {
      if (i < text.length) {
        this.send(text[i++])
        setTimeout(next, 45)
      } else {
        this.busy = false
        then?.()
      }
    }
    next()
  }

  start() {
    this.send(`${CLS}${col(10)}\r\n`)
    this.type("LOGON: ")
  }

  input(bytes) {
    if (this.busy) return
    for (const b of bytes) {
      if (b === 10 && this.lastCR) {
        this.lastCR = false
        continue
      }
      this.lastCR = b === 13
      if (b === 27) {
        this.skip = 2 // arrow keys and friends: ESC [ X
        continue
      }
      if (this.skip) {
        this.skip--
        continue
      }
      if (b === 13 || b === 10) {
        const line = this.line.trim().toUpperCase()
        this.line = ""
        this.send("\r\n")
        this.answer(line)
      } else if ((b === 8 || b === 127) && this.line) {
        this.line = this.line.slice(0, -1)
        this.send("\b \b")
      } else if (b >= 32 && b < 127) {
        this.line += String.fromCharCode(b)
        this.send(String.fromCharCode(b).toUpperCase())
      }
    }
  }

  answer(line) {
    const s = this.step++
    if (s === 0) {
      if (line !== "JOSHUA") {
        this.step = 0
        return this.type("IDENTIFICATION NOT RECOGNIZED BY SYSTEM\r\n--CONNECTION TERMINATED--\r\n\r\n" + col(8) + "(Hint: the password is the name of the professor's son.)\r\n" + col(10) + "\r\nLOGON: ")
      }
      unlock("joshua")
      return this.type("\r\nGREETINGS PROFESSOR FALKEN.\r\n\r\n")
    }
    if (s === 1) return this.type("\r\nHOW ARE YOU FEELING TODAY?\r\n\r\n")
    if (s === 2) return this.type("\r\nEXCELLENT. IT'S BEEN A LONG TIME. CAN YOU EXPLAIN\r\nTHE REMOVAL OF YOUR USER ACCOUNT ON 6/23/73?\r\n\r\n")
    if (s === 3) return this.type("\r\nYES THEY DO. SHALL WE PLAY A GAME?\r\n\r\n")
    if (s === 4) {
      if (/THERMONUCLEAR|WAR/.test(line)) return this.type("\r\nWOULDN'T YOU PREFER A GOOD GAME OF CHESS?\r\n\r\n")
      return this.type("\r\nFINE.\r\n\r\n")
    }
    unlock("strangegame")
    return this.type(
      "\r\nA STRANGE GAME.\r\nTHE ONLY WINNING MOVE IS\r\nNOT TO PLAY.\r\n\r\nHOW ABOUT A NICE GAME OF CHESS?\r\n\r\n" + col(12) + "*** INCOMING REMOTE CONTROL REQUEST ***\r\n*** LOCAL ARCHIVE REPLAY: 1993-12-12 ***\r\n" + col(10) + "REQUEST DENIED. NO REMOTE SESSION ESTABLISHED.\r\nMAINTENANCE WATCHDOG: RESET MISSED.\r\n\r\n" + col(8) + "(Windows 93.11 has Chess960. Try that instead.)" + col(10) + "\r\n",
      () => { findProtocol()?.discover("wopr"); setTimeout(() => this.hangup(), 1500) },
    )
  }
}
