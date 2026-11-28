/*
 * KOF93 — Windows 93.11 edition extras
 *
 *   menu bar · help windows · pause · sound toggle
 *   1 player vs CPU · gamepads · best-of-3 rounds
 *   palette select (hue swap) · key remapping · Konami "LOVE ALL"
 *
 * Loaded after the game's inline script. It reuses the game's own globals
 * (initMatch, endMatch, p1Keys, buttons1, world, …) and drives the fighters
 * by feeding the game's keyboard handler synthetic key events, so the CPU
 * and gamepads go through exactly the same code as the keyboard.
 */
;(function () {
  /* ================================================================
   * Settings (remembered between sessions)
   * ================================================================ */

  function load(key, fallback) {
    try {
      var v = localStorage.getItem("kof93." + key)
      return v === null ? fallback : JSON.parse(v)
    } catch (e) {
      return fallback
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem("kof93." + key, JSON.stringify(value))
    } catch (e) {}
  }

  // "2p", "cpu2" (you are Gief, CPU is Honda), "cpu1" (you are Honda)
  var settings = {
    mode: load("mode", "2p"),
    level: load("level", "normal"),
    palettes: load("palettes", [0, 0]),
  }

  // index: up, action, right, left, down (the game's own order)
  var DEFAULT_KEYS = {
    1: ["KeyW", "KeyQ", "KeyD", "KeyA", "KeyS"],
    2: ["ArrowUp", "Space", "ArrowRight", "ArrowLeft", "ArrowDown"],
  }
  var ACTION_NAMES = ["Up / Jump", "Action", "Right", "Left", "Down"]
  var UP = 0,
    ACT = 1,
    RIGHT = 2,
    LEFT = 3,
    DOWN = 4

  function keysOf(p) {
    return p === 1 ? p1Keys : p2Keys
  }

  // restore remapped keys (mutate the game's arrays in place)
  ;(function () {
    var saved = load("keys", null)
    if (!saved) return
    ;[1, 2].forEach(function (p) {
      if (Array.isArray(saved[p]) && saved[p].length === 5) {
        for (var i = 0; i < 5; i++) keysOf(p)[i] = saved[p][i]
      }
    })
  })()

  var NAMES = { 1: "GIEF", 2: "HONDA" }

  /* ================================================================
   * Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
   * ================================================================ */

  var achievementsReady = import("/42/api/os/achievements.js")
    .then(function (m) { return m.achievements })
    .catch(function () { return null })
  function achieve(method) {
    var args = Array.prototype.slice.call(arguments, 1)
    achievementsReady
      .then(function (a) { if (a && a[method]) return a[method].apply(a, args) })
      .catch(function () {})
  }
  function isHuman(p) {
    return humanSides().indexOf(p) !== -1
  }

  function cpuSide() {
    return settings.mode === "cpu2" ? 2 : settings.mode === "cpu1" ? 1 : 0
  }
  function humanSides() {
    var c = cpuSide()
    return c === 0 ? [1, 2] : [c === 1 ? 2 : 1]
  }

  /* ================================================================
   * Palette swaps (hue shifts)
   * ================================================================ */

  var PALETTES = [
    { name: "Original", hue: 0 },
    { name: "Amber", hue: 40 },
    { name: "Lime", hue: 90 },
    { name: "Mint", hue: 140 },
    { name: "Cyan", hue: 180 },
    { name: "Ocean", hue: 220 },
    { name: "Grape", hue: 270 },
    { name: "Bubblegum", hue: 320 },
  ]

  function paletteFilter(index) {
    var hue = PALETTES[index].hue
    return hue ? "hue-rotate(" + hue + "deg)" : ""
  }

  function applyPalettes() {
    ;[1, 2].forEach(function (p) {
      var f = paletteFilter(settings.palettes[p - 1])
      document.getElementById("p" + p).style.filter = f
      document.getElementById("p" + p + "Fireball").style.filter = f
    })
  }
  applyPalettes()

  /* ================================================================
   * Tiny Markdown renderer for the help files
   * ================================================================ */

  var DOCS = {
    help: { file: "./HELP.md", title: "Help" },
    moves: { file: "./special_moves.md", title: "Special Moves" },
    story: { file: "./story.md", title: "Story" },
  }
  var FALLBACK = {
    help: "# King of figthers '93\n\nA versus game for two players on a single keyboard.\n\n| Player 1 – Gief | keys |\n|---|---|\n| ↑ ← ↓ → | W A S D |\n| action | Q |\n| Player 2 – Honda | keys |\n|---|---|\n| ↑ ← ↓ → | arrows |\n| action | SPACE |",
    moves: "  ## special moves ##\n\n  # gief #\n  fireball    ↓↘→ K\n  tatsu       ↓↙← K\n\n  # honda #\n  fireball    ↓↘→ P\n  honda-press ↓2sec ↑ P\n\n  # dash invincible #\n  dash        →→\n  backdash    ←←",
    story: "# King of figthers '93\n\n**ROUND 1 FIGHT!**\n\nHonda and Zangief were once passionate lovers, but now they must fight to determine who will be King of Fighters '93!",
  }

  function esc(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  }
  function inline(t) {
    return esc(t)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\*(.+?)\*/g, "<i>$1</i>")
  }
  function renderTable(rows) {
    return (
      "<table>" +
      rows
        .map(function (r, i) {
          var tag = i === 0 ? "th" : "td"
          return "<tr>" + r.map(function (c) { return "<" + tag + ">" + c + "</" + tag + ">" }).join("") + "</tr>"
        })
        .join("") +
      "</table>"
    )
  }
  function renderMarkdown(md) {
    // ASCII-art files (special_moves.md) are shown as-is
    if (!/^(#|\|)/m.test(md)) return "<pre>" + esc(md) + "</pre>"
    var out = []
    var table = null
    md.split(/\r?\n/).forEach(function (line) {
      if (/^\s*\|/.test(line)) {
        if (/^\s*\|[\s|:-]+\|\s*$/.test(line)) return // |---|---|
        var cells = line.trim().replace(/^\||\|$/g, "").split("|")
        if (!table) table = []
        table.push(cells.map(function (c) { return inline(c.trim()) }))
        return
      }
      if (table) {
        out.push(renderTable(table))
        table = null
      }
      if (/^#{1,6}\s/.test(line)) out.push("<h2>" + inline(line.replace(/^#+\s*/, "")) + "</h2>")
      else if (line.trim()) out.push("<p>" + inline(line) + "</p>")
    })
    if (table) out.push(renderTable(table))
    return out.join("\n")
  }

  /* ================================================================
   * Pause, sound
   * ================================================================ */

  var soundOn = true

  function setPaused(on, showOverlay) {
    window.kofPaused = on
    document.getElementById("kofPause").classList.toggle("on", Boolean(on && showOverlay))
    if (typeof audioContext !== "undefined" && audioContext && soundOn) {
      if (on) audioContext.suspend()
      else audioContext.resume()
    }
    if (on) {
      cpu.releaseAll()
      announcer.stop()
    }
  }
  function inMatch() {
    return typeof gameStart !== "undefined" && gameStart === 0
  }
  function togglePause() {
    if (!inMatch() || select.active || document.querySelector(".kof-window")) return
    setPaused(!window.kofPaused, true)
  }

  function toggleSound(btn) {
    soundOn = !soundOn
    btn.setAttribute("aria-checked", String(soundOn))
    if (typeof audioContext !== "undefined" && audioContext) {
      if (soundOn && !window.kofPaused) audioContext.resume()
      else audioContext.suspend()
    }
  }

  /* ================================================================
   * Win9x-style windows
   * ================================================================ */

  function openWindow(title, html, onClose) {
    closeWindow()
    var wasPaused = window.kofPaused
    setPaused(true, false)
    var w = document.createElement("div")
    w.className = "kof-window"
    w.setAttribute("role", "dialog")
    w.setAttribute("aria-label", title)
    w.innerHTML =
      '<div class="kof-window__bar"><span></span><button aria-label="Close">×</button></div>' +
      '<div class="kof-window__body"></div>' +
      '<div class="kof-window__footer"><button>OK</button></div>'
    w.querySelector(".kof-window__bar span").textContent = title
    w.querySelector(".kof-window__body").innerHTML = html
    w._restore = function () {
      if (onClose) onClose()
      setPaused(wasPaused, wasPaused)
    }
    w.querySelector(".kof-window__bar button").onclick = closeWindow
    w.querySelector(".kof-window__footer button").onclick = closeWindow
    document.body.appendChild(w)
    w.querySelector(".kof-window__footer button").focus()
    return w
  }
  function closeWindow() {
    var w = document.querySelector(".kof-window")
    if (!w) return
    w.remove()
    w._restore()
  }

  function showDoc(key) {
    var doc = DOCS[key]
    fetch(doc.file)
      .then(function (r) {
        if (!r.ok) throw new Error(r.status)
        return r.text()
      })
      .catch(function () { return FALLBACK[key] })
      .then(function (md) { openWindow(doc.title + " — KOF93", renderMarkdown(md)) })
  }

  function showAbout() {
    openWindow(
      "About KOF93",
      "<h2>KOF 93</h2>" +
        "<p><b>King of Fighters '93</b><br>A versus game for two players on one keyboard " +
        "(or one player and a computer with poor impulse control).</p>" +
        "<p>Design &amp; code: <b>Jankenpopp</b> (2018), made for <b>Stunfest</b>.<br>" +
        "jankenpopp.com · windows93.net</p>" +
        "<p>Physics: p2.js. Not affiliated with any king, fighter, or the year 1993.</p>",
    )
  }

  /* ================================================================
   * Key remapping (Game → Controls…)
   * ================================================================ */

  var RESERVED = ["Escape", "F1", "F2", "KeyP"]
  var remapTarget = null // { p, i, btn }

  function keyLabel(code) {
    if (!code) return "—"
    var arrows = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" }
    if (arrows[code]) return arrows[code]
    if (/^Key[A-Z]$/.test(code)) return code.slice(3)
    if (/^Digit\d$/.test(code)) return code.slice(5)
    if (/^Numpad/.test(code)) return "Num " + code.slice(6)
    return code.replace(/(Left|Right)$/, " $1")
  }

  function saveKeys() {
    save("keys", { 1: p1Keys.slice(), 2: p2Keys.slice() })
  }

  function showControls() {
    var rows = ACTION_NAMES.map(function (name, i) {
      return (
        "<tr><th>" + name + "</th>" +
        [1, 2].map(function (p) {
          return '<td><button data-p="' + p + '" data-i="' + i + '">' + keyLabel(keysOf(p)[i]) + "</button></td>"
        }).join("") +
        "</tr>"
      )
    }).join("")

    var pads = gamepads.list()
    var w = openWindow(
      "Controls — KOF93",
      "<h2>Controls</h2>" +
        "<p>Click a key, then press the new key. Esc cancels.</p>" +
        '<table class="kof-controls"><tr><th></th><th>Gief (P1)</th><th>Honda (P2)</th></tr>' + rows + "</table>" +
        '<p><button data-reset>Reset to defaults</button></p>' +
        '<p class="kof-pads"><b>Gamepads:</b> ' +
        (pads.length
          ? pads.map(function (g, i) { return "#" + (i + 1) + " " + esc(g.id.slice(0, 40)) }).join("<br>")
          : "none detected (press a button on your pad)") +
        "<br>D-pad / left stick to move, A B X Y = action, Start = pause. " +
        "In 1-player games the first pad plays you; in 2-player games pad 1 is Gief and pad 2 is Honda.</p>",
      function () { remapTarget = null },
    )

    w.querySelector(".kof-controls").addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-p]")
      if (!btn) return
      w.querySelectorAll("button.waiting").forEach(function (b) {
        b.classList.remove("waiting")
        b.textContent = keyLabel(keysOf(+b.dataset.p)[+b.dataset.i])
      })
      btn.classList.add("waiting")
      btn.textContent = "press a key…"
      remapTarget = { p: +btn.dataset.p, i: +btn.dataset.i, btn: btn }
    })
    w.querySelector("[data-reset]").onclick = function () {
      ;[1, 2].forEach(function (p) {
        for (var i = 0; i < 5; i++) keysOf(p)[i] = DEFAULT_KEYS[p][i]
      })
      saveKeys()
      refreshControlLabels(w)
    }
  }

  function refreshControlLabels(w) {
    w.querySelectorAll("button[data-p]").forEach(function (b) {
      b.classList.remove("waiting")
      b.textContent = keyLabel(keysOf(+b.dataset.p)[+b.dataset.i])
    })
  }

  // returns true if the key press was consumed by remapping
  function handleRemap(event) {
    if (!remapTarget) return false
    event.preventDefault && event.preventDefault()
    var w = document.querySelector(".kof-window")
    if (event.key === "Escape" || event.code === "Escape") {
      remapTarget = null
      if (w) refreshControlLabels(w)
      return true
    }
    if (RESERVED.indexOf(event.code) !== -1) {
      remapTarget.btn.textContent = "reserved — try another"
      return true
    }
    // a key can only do one thing: swap with whatever already used it
    var t = remapTarget
    var old = keysOf(t.p)[t.i]
    ;[1, 2].forEach(function (p) {
      var keys = keysOf(p)
      for (var i = 0; i < 5; i++) {
        if (keys[i] === event.code && !(p === t.p && i === t.i)) keys[i] = old
      }
    })
    keysOf(t.p)[t.i] = event.code
    saveKeys()
    achieve("unlock", "kof93.remap")
    remapTarget = null
    if (w) refreshControlLabels(w)
    return true
  }

  /* ================================================================
   * Best-of-3 rounds
   * ================================================================ */

  var rounds = { 1: 0, 2: 0 }
  var matchWins = { 1: 0, 2: 0 }
  var roundNumber = 0
  var roundResolved = false
  var matchOver = true // no match in progress yet

  function renderRounds() {
    ;[1, 2].forEach(function (p) {
      var pips = ""
      for (var i = 0; i < 2; i++) pips += i < rounds[p] ? "●" : "○"
      document.getElementById("p" + p + "Rounds").textContent = inMatch() ? pips : ""
    })
  }

  function showMatchScore() {
    p1Bict = matchWins[1]
    p2Bict = matchWins[2]
    $("#p1Bictory").text(p1Bict)
    $("#p2Bictory").text(p2Bict)
  }

  function startMatch() {
    rounds = { 1: 0, 2: 0 }
    roundNumber = 0
    matchOver = false
    initMatch() // the wrapper below: counts the round, shows "ROUND 1"
  }

  /* ================================================================
   * Palette select screen
   * ================================================================ */

  var select = {
    active: false,
    ready: { 1: false, 2: false },

    open: function () {
      postMatch.cancel()
      cpu.releaseAll()
      announcer.say("Choose your colors.")
      setPaused(false, false)
      clearInterval(chronoTimer)
      this.active = true
      this.ready = { 1: false, 2: false }
      $("#message").hide()
      var c = cpuSide()
      if (c) {
        // the CPU picks something different from you, then waits
        var mine = settings.palettes[(c === 1 ? 2 : 1) - 1]
        var pick = Math.floor(Math.random() * (PALETTES.length - 1))
        settings.palettes[c - 1] = pick >= mine ? pick + 1 : pick
        this.ready[c] = true
      }
      document.getElementById("kofSelect").hidden = false
      this.render()
    },

    close: function () {
      this.active = false
      document.getElementById("kofSelect").hidden = true
      save("palettes", settings.palettes)
      applyPalettes()
      humanSides().forEach(function (p) { achieve("collect", "kof93.palettes", String(settings.palettes[p - 1])) })
    },

    render: function () {
      var c = cpuSide()
      var self = this
      document.querySelectorAll("#kofSelect .sel-card").forEach(function (card) {
        var p = +card.dataset.p
        var keys = keysOf(p)
        card.querySelector(".sel-art img").style.filter = paletteFilter(settings.palettes[p - 1])
        card.querySelector(".sel-pal").textContent = "◄ " + PALETTES[settings.palettes[p - 1]].name + " ►"
        card.querySelector(".sel-hint").innerHTML =
          p === c
            ? "CPU"
            : keyLabel(keys[UP]) + " / " + keyLabel(keys[DOWN]) + " change color<br>" +
              keyLabel(keys[ACT]) + " ready"
        card.classList.toggle("ready", self.ready[p])
      })
    },

    key: function (p, index) {
      if (p === cpuSide()) return
      var n = PALETTES.length
      if (index === UP && !this.ready[p]) settings.palettes[p - 1] = (settings.palettes[p - 1] + n - 1) % n
      if (index === DOWN && !this.ready[p]) settings.palettes[p - 1] = (settings.palettes[p - 1] + 1) % n
      if (index === ACT) this.ready[p] = !this.ready[p]
      this.render()
      if (this.ready[1] && this.ready[2]) {
        var self = this
        setTimeout(function () {
          if (!self.active) return
          self.close()
          startMatch()
        }, 450)
      }
    },
  }

  /* ================================================================
   * Announcer (system text-to-speech)
   * ================================================================ */

  var NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]

  var announcer = {
    on: load("announcer", true),

    voice: function () {
      if (!window.speechSynthesis) return null
      var voices = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang) })
      // a deep, serious arcade voice if the system has one
      return (
        voices.find(function (v) { return /David|Daniel|Fred|Alex|Male|Guy|George/i.test(v.name) }) ||
        voices[0] ||
        null
      )
    },

    // queue: false interrupts whatever is being said
    say: function (text, queue) {
      if (!this.on || !soundOn || !window.speechSynthesis) return
      try {
        if (!queue) speechSynthesis.cancel()
        var u = new SpeechSynthesisUtterance(text)
        var v = this.voice()
        if (v) u.voice = v
        u.rate = 0.92
        u.pitch = 0.55
        speechSynthesis.speak(u)
      } catch (e) {}
    },

    stop: function () {
      try {
        if (window.speechSynthesis) speechSynthesis.cancel()
      } catch (e) {}
    },
  }

  function cap(name) {
    return name.charAt(0) + name.slice(1).toLowerCase()
  }

  /* ================================================================
   * After the match: FINISH HIM → (FRIENDSHIP) → coronation → continue
   * ================================================================ */

  var credits = 75 // cents. Power-cycling the arcade (New Game) refills it.
  var reigns = load("reigns", { 1: 0, 2: 0 }) // how many times each was crowned

  var CORONATION = [
    "By the Constitutional Referendum of 1993, {L} is hereby crowned King of Fighters '93. The annual curse takes effect immediately.",
    "{L} must now rule the kingdom of Fighters until the curse runs its course, or until 1994, whichever comes first.",
    "Royal duties include: being King, being cursed, and cutting the ribbon at a supermarket opening.",
    "The previous King was last seen being handed a sword by a strange woman lying in a pond. He did not return.",
    "{W} is free to go, and has already left to pursue a career in interpretive dance.",
    "Long may he reign. (He will not.)",
    "Your subjects have prepared a feast in your honor. It is mostly rice.",
	"In 1993 the World Wide Web was released. We have all been cursed since.",
	"{L} never felt true love again.",
  ]

  var FRIENDSHIP_LINES = [
    "Moved by flowers, {L} refuses the crown. {W} refuses it too. They are both too busy blushing.",
    "Under section 4 of the 1993 referendum, an unclaimed crown passes to whoever is holding the controller.",
    "Congratulations, Your Majesty. The curse is yours now.",
  ]

  function fill(text, w, l) {
    return text.replace(/\{W\}/g, NAMES[w]).replace(/\{L\}/g, NAMES[l])
  }

  function roman(n) {
    var map = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]
    var out = ""
    map.forEach(function (m) {
      while (n >= m[0]) {
        out += m[1]
        n -= m[0]
      }
    })
    return out || "I"
  }

  function shuffle(list) {
    return list
      .map(function (x) { return [Math.random(), x] })
      .sort(function (a, b) { return a[0] - b[0] })
      .map(function (x) { return x[1] })
  }

  var ART = { 1: "img/z0.gif", 2: "img/bonusCar.png" }
  var FRIENDSHIP_INPUT = [DOWN, DOWN, UP, ACT] // ↓ ↓ ↑ + action (shh)

  var postMatch = {
    active: false,
    phase: null, // "finish" | "friendship" | "coronation" | "continue" | "gameover"
    winner: 0,
    loser: 0,
    friendship: false,
    timers: [],
    input: { 1: [], 2: [] },
    acceptAt: 0,
    el: null,

    later: function (ms, fn) {
      this.timers.push(setTimeout(fn, ms))
    },

    cancel: function () {
      this.timers.forEach(clearTimeout)
      this.timers = []
      clearInterval(this.countdown)
      if (this.el) this.el.remove()
      this.el = null
      this.active = false
      this.phase = null
      document.querySelectorAll(".kof-flower").forEach(function (f) { f.remove() })
    },

    start: function (winner) {
      this.cancel()
      this.active = true
      this.phase = "finish"
      this.winner = winner
      this.loser = winner === 1 ? 2 : 1
      this.friendship = false
      this.input = { 1: [], 2: [] }
      var self = this

      // FINISH HIM — the window for the (secret) Friendship
      this.later(1300, function () {
        if (self.phase !== "finish") return
        message("FINISH<br>HIM", 0)
        announcer.say("Finish him!", true)
      })
      // the CPU sometimes chooses love
      if (cpuSide() === winner && Math.random() < 0.3) {
        this.later(2600, function () {
          if (self.phase === "finish") self.doFriendship()
        })
      }
      this.later(5200, function () {
        if (self.phase === "finish") self.coronation()
      })
    },

    // key from player p (index into their key list)
    key: function (p, i) {
      if (this.phase === "finish" && p === this.winner && p !== cpuSide()) {
        var buf = this.input[p]
        buf.push(i)
        if (buf.length > FRIENDSHIP_INPUT.length) buf.shift()
        if (buf.join() === FRIENDSHIP_INPUT.join()) this.doFriendship()
        return
      }
      if (i !== ACT || Date.now() < this.acceptAt) return
      if (this.phase === "coronation") this.afterCoronation()
      else if (this.phase === "continue") this.insertCoin()
    },

    doFriendship: function () {
      this.phase = "friendship"
      this.friendship = true
      if (isHuman(this.winner)) achieve("unlock", "kof93.friendship")
      var w = this.winner
      var l = this.loser
      ;(w === 1 ? p1Sprite : p2Sprite)("#p" + w + "-win")
      message("FRIENDSHIP", 0)
      announcer.say("Friendship!")
      var self = this
      this.later(1700, function () { announcer.say("...Friendship?", true) })

      // toss flowers from the winner to the loser
      var a = document.querySelector(".p" + w).getBoundingClientRect()
      var b = document.querySelector(".p" + l).getBoundingClientRect()
      var flowers = ["💐", "🌹", "🌷", "🌸", "🌻", "🌼"]
      for (var n = 0; n < 14; n++) {
        ;(function (n) {
          self.later(n * 140, function () {
            var f = document.createElement("div")
            f.className = "kof-flower"
            f.textContent = flowers[n % flowers.length]
            var x0 = a.left + a.width / 2
            var y0 = a.top + a.height / 3
            f.style.left = x0 + "px"
            f.style.top = y0 + "px"
            f.style.setProperty("--dx", b.left + b.width / 2 - x0 + (Math.random() * 80 - 40) + "px")
            f.style.setProperty("--dy", b.top + b.height / 2 - y0 + (Math.random() * 60 - 30) + "px")
            document.body.appendChild(f)
          })
        })(n)
      }
      this.later(4200, function () { self.coronation() })
    },

    screen: function (className, html) {
      if (this.el) this.el.remove()
      var el = document.createElement("div")
      el.className = "kof-screen " + (className || "")
      el.innerHTML = html
      document.body.appendChild(el)
      this.el = el
      return el
    },

    coronation: function () {
      this.phase = "coronation"
      document.querySelectorAll(".kof-flower").forEach(function (f) { f.remove() })
      $("#message").hide()
      var w = this.winner
      var l = this.loser
      var acceptKey = keyLabel(keysOf(humanSides()[0])[ACT])

      if (this.friendship) {
        this.screen(
          "",
          '<div class="crown-art"><div class="crown">👑</div><img src="' + ART[l] + '" alt="" style="opacity:.35;filter:grayscale(1)"></div>' +
            "<h2>THE CROWN IS<br>DECLINED</h2>" +
            FRIENDSHIP_LINES.map(function (t) { return "<p>" + fill(t, w, l) + "</p>" }).join("") +
            '<div class="hint">press ' + acceptKey + " to accept your fate</div>",
        )
        announcer.say("Friendship. Nobody is king. You are king. Condolences.")
        achieve("unlock", "kof93.declined")
      } else {
        reigns[l] = (reigns[l] || 0) + 1
        save("reigns", reigns)
        if (isHuman(l)) {
          achieve("unlock", "kof93.crowned")
          achieve("progress", "kof93.reigns", reigns[l])
        }
        var lines = [CORONATION[0]].concat(shuffle(CORONATION.slice(1)).slice(0, 2))
        this.screen(
          "",
          '<div class="crown-art"><div class="crown">👑</div><img src="' + ART[l] + '" alt="" style="filter:' + paletteFilter(settings.palettes[l - 1]) + '"></div>' +
            "<h2>ALL HAIL<br>KING " + NAMES[l] + " " + roman(reigns[l]) + "</h2>" +
            lines.map(function (t) { return "<p>" + fill(t, w, l) + "</p>" }).join("") +
            '<div class="hint">press ' + acceptKey + " to accept your fate</div>",
        )
        announcer.say(cap(NAMES[w]) + " wins. " + cap(NAMES[l]) + " is now King of Fighters '93. Condolences.")
      }
      this.acceptAt = Date.now() + 1500
    },

    insertCoin: function () {},

    afterCoronation: function () {
      // 1 player and the computer won → arcade continue screen
      if (cpuSide() && this.winner === cpuSide()) return this.continueScreen()
      this.cancel()
      select.open()
    },

    continueScreen: function () {
      this.phase = "continue"
      var you = humanSides()[0]
      var count = 10
      var el = this.screen(
        "continue",
        '<div class="big">CONTINUE?</div>' +
          '<div class="count">10</div>' +
          '<div class="coin">INSERT COIN · 25¢</div>' +
          '<div class="coin wallet"></div>' +
          '<div class="broke"></div>' +
          '<div class="hint">press ' + keyLabel(keysOf(you)[ACT]) + " to insert a coin</div>",
      )
      var self = this
      function wallet() {
        el.querySelector(".wallet").textContent = "YOUR WALLET: " + credits + "¢"
      }
      wallet()
      announcer.say("Continue?")
      this.acceptAt = Date.now() + 500
      clearInterval(this.countdown)
      this.countdown = setInterval(function () {
        count--
        el.querySelector(".count").textContent = count
        if (count <= 3 && count > 0) announcer.say(NUMBER_WORDS[count])
        try {
          sfxBim()
        } catch (e) {}
        if (count <= 0) {
          clearInterval(self.countdown)
          self.gameOver()
        }
      }, 1000)
      this.insertCoin = function () {
        if (self.phase !== "continue") return
        if (credits < 25) {
          var excuses = [
            "INSUFFICIENT FUNDS",
            "Try checking under the couch cushions.",
            "This arcade does not accept exposure as payment.",
            "Please insert 25¢ into floppy drive A:",
          ]
          el.querySelector(".broke").textContent = excuses[Math.floor(Math.random() * excuses.length)]
          announcer.say("Insufficient funds.")
          achieve("unlock", "kof93.broke")
          return
        }
        credits -= 25
        wallet()
        achieve("unlock", "kof93.continue")
        clearInterval(self.countdown)
        el.querySelector(".count").textContent = "♪"
        el.querySelector(".broke").textContent = "CREDIT 1 · HERE WE GO AGAIN"
        announcer.say("Here we go again.")
        self.later(1200, function () {
          self.cancel()
          select.open()
        })
      }
    },

    gameOver: function () {
      this.phase = "gameover"
      achieve("unlock", "kof93.gameover")
      this.screen("gameover", "<h2>GAME<br>OVER</h2><p>Thank you for playing. The King thanks you too, from his cursed throne.</p>")
      announcer.say("Game over.")
      var self = this
      this.later(3500, function () {
        self.cancel()
        backToTitle()
      })
    },
  }

  function backToTitle() {
    cpu.releaseAll()
    clearInterval(chronoTimer)
    matchWins = { 1: 0, 2: 0 }
    rounds = { 1: 0, 2: 0 }
    matchOver = true
    gameStart = 1
    win = 0
    $("#message").hide()
    $("#p1Bictory,#p2Bictory").hide()
    $("#timer span").text("")
    renderRounds()
    $(".dark").css("display", "block")
    $("#tuto").css("display", "block")
    $("#welcome").text("press any key")
    try {
      stopSound("./music/bonus.mp3")
      stopSound("./music/end.mp3")
      if (loaded) playSound("./music/ken.mp3")
    } catch (e) {}
  }

  /* ================================================================
   * Hooks into the game
   * ================================================================ */

  var originalInitMatch = initMatch
  var originalEndMatch = endMatch

  // Every new round goes through here (including "press action for the
  // next round"). After a decided match, go to the palette screen instead.
  initMatch = function () {
    endLoveAll()
    if (matchOver) {
      select.open()
      return
    }
    roundResolved = false
    roundNumber++
    var result = originalInitMatch.apply(this, arguments)
    showMatchScore()
    renderRounds()
    var last = rounds[1] === 1 && rounds[2] === 1
    message(last ? "FINAL<br>ROUND" : "ROUND " + roundNumber)
    announcer.say(last ? "Final round." : "Round " + (NUMBER_WORDS[roundNumber] || roundNumber) + ".")
    announcer.say("Fight!", true)
    return result
  }

  // Called when a round ends (KO or time up). The game sometimes calls it
  // twice for one KO, so only count the first.
  endMatch = function () {
    var result = originalEndMatch.apply(this, arguments)
    cpu.releaseAll()
    if (roundResolved) return result
    roundResolved = true

    if (win === 1) rounds[1]++
    if (win === 2) rounds[2]++
    renderRounds()

    if (win === 1 || win === 2) announcer.say(cap(NAMES[win]) + " wins.")
    if (win === 3) announcer.say("Draw game.")

    if ((win === 1 || win === 2) && isHuman(win)) {
      achieve("unlock", "kof93.round")
      if ((win === 1 ? p1Damage : p2Damage) === 0) achieve("unlock", "kof93.flawless")
      if (roundTimer <= 1) achieve("unlock", "kof93.buzzer")
    }
    if (win === 3) achieve("unlock", "kof93.draw")

    var winner = rounds[1] >= 2 ? 1 : rounds[2] >= 2 ? 2 : 0
    if (winner) {
      matchOver = true
      matchWins[winner]++
      if (isHuman(winner)) {
        achieve("unlock", "kof93.match")
        if (rounds[winner === 1 ? 2 : 1] === 0) achieve("unlock", "kof93.sweep")
        if (cpuSide()) {
          achieve("unlock", "kof93.cpu")
          if (settings.level === "hard") achieve("unlock", "kof93.cpuhard")
        }
        if (cpuSide() === 0) achieve("unlock", "kof93.versus")
      }
      // FINISH HIM → maybe FRIENDSHIP → the loser is crowned (per the Story)
      postMatch.start(winner)
    }
    showMatchScore()
    $("#p1Bictory,#p2Bictory").show("fast")
    return result
  }

  // The game reads its key lists at match start (sprite stats etc.) and
  // otherwise only through p1Keys/p2Keys, so synthetic events are enough.
  var gameKeyDown = window.onkeydown
  var gameKeyUp = window.onkeyup

  function fakeEvent(code, repeat) {
    return { code: code, key: "", repeat: Boolean(repeat), preventDefault: function () {} }
  }

  /* ================================================================
   * CPU opponent
   * ================================================================ */

  var LEVELS = {
    //        think ms, attack, fireball, special, dodge, jump-in
    easy: { tick: 520, attack: 0.35, fireball: 0.08, special: 0.04, dodge: 0.15, jump: 0.05 },
    normal: { tick: 300, attack: 0.6, fireball: 0.18, special: 0.1, dodge: 0.45, jump: 0.12 },
    hard: { tick: 160, attack: 0.85, fireball: 0.3, special: 0.18, dodge: 0.8, jump: 0.18 },
  }

  var cpu = {
    timer: null,
    held: null, // "right" | "left" | null
    busy: false,

    side: function () { return cpuSide() },

    down: function (index, repeat) {
      gameKeyDown(fakeEvent(keysOf(this.side())[index], repeat))
    },
    up: function (index) {
      gameKeyUp(fakeEvent(keysOf(this.side())[index]))
    },
    tap: function (index, ms) {
      var self = this
      this.down(index)
      setTimeout(function () { self.up(index) }, ms || 90)
    },

    buttons: function () {
      return this.side() === 1 ? buttons1 : buttons2
    },

    // walk without firing the game's "two releases = dash" detector
    hold: function (dir) {
      if (this.held === dir) return
      this.stopWalking()
      this.held = dir
      this.down(dir === "right" ? RIGHT : LEFT)
    },
    stopWalking: function () {
      if (!this.held) return
      var b = this.buttons()
      b.right = 0
      b.left = 0
      this.held = null
      var attacking = this.side() === 1 ? p1Attack : p2Attack
      if (!attacking) (this.side() === 1 ? p1Sprite : p2Sprite)("#p" + this.side() + "-base")
    },
    releaseAll: function () {
      if (!this.side()) return
      this.stopWalking()
      var b = this.buttons()
      b.up = 0
      b.space = 0
    },

    // quarter-circle: down, toward/away, action (one burst so nothing interleaves)
    quarter: function (dirIndex) {
      this.stopWalking()
      this.down(DOWN)
      this.down(dirIndex)
      this.down(ACT)
      var self = this
      setTimeout(function () {
        self.buttons().right = 0
        self.buttons().left = 0
        self.up(ACT)
        self.buttons().down = 0
      }, 60)
    },

    // Honda: hold down, then up + action
    hondaPress: function () {
      this.stopWalking()
      for (var i = 0; i < 5; i++) this.down(DOWN, i > 0)
      this.down(UP)
      this.down(ACT)
      var self = this
      setTimeout(function () {
        self.up(UP)
        self.up(ACT)
      }, 100)
    },

    backdash: function (awayIndex) {
      this.stopWalking()
      var self = this
      this.down(awayIndex)
      this.up(awayIndex)
      setTimeout(function () {
        self.down(awayIndex)
        self.up(awayIndex)
      }, 70)
    },

    think: function () {
      var me = this.side()
      if (!me || !inMatch() || win !== 0 || window.kofPaused || select.active || document.querySelector(".kof-window")) {
        this.releaseAll()
        return
      }
      var L = LEVELS[settings.level] || LEVELS.normal
      var opp = me === 1 ? 2 : 1
      var meBody = me === 1 ? p1Body : p2Body
      var oppBody = me === 1 ? p2Body : p1Body
      var towardIdx = oppBody.position[0] > meBody.position[0] ? RIGHT : LEFT
      var awayIdx = towardIdx === RIGHT ? LEFT : RIGHT
      var toward = towardIdx === RIGHT ? "right" : "left"

      var a = document.querySelector(".p" + me).getBoundingClientRect()
      var b = document.querySelector(".p" + opp).getBoundingClientRect()
      var gap = Math.max(b.left - a.right, a.left - b.right)

      var myDamage = me === 1 ? p1Damage : p2Damage
      var canFireball = (me === 1 ? p1fb : p2fb) === 1 && (me === 1 ? p1Fire : p2Fire) === 0
      var attacking = (me === 1 ? p1Attack : p2Attack) !== 0
      var r = Math.random()

      // incoming fireball: jump it (or dash through it — dashes are invincible)
      var theirFire = opp === 1 ? p1Fire : p2Fire
      if (theirFire !== 0) {
        var fb = document.getElementById("p" + opp + "Fireball").getBoundingClientRect()
        var fbGap = Math.max(fb.left - a.right, a.left - fb.right)
        if (fbGap < 260 && r < L.dodge) {
          if (r < L.dodge / 2) this.tap(UP, 200)
          else this.backdash(towardIdx) // forward dash = invincible
          return
        }
      }
      if (attacking) return

      if (gap > 260) {
        // far: zone with fireballs, otherwise walk in
        if (canFireball && r < L.fireball) return this.quarter(towardIdx)
        if (r < L.jump) {
          this.hold(toward)
          return this.tap(UP, 200)
        }
        return this.hold(toward)
      }

      if (gap > 25) {
        // mid range
        if (r < L.special) {
          if (me === 1 && p1hk === 1) return this.quarter(awayIdx) // Gief's tatsu
          if (me === 2) return this.hondaPress()
        }
        if (r < L.special + L.jump) {
          this.hold(toward)
          return this.tap(UP, 200)
        }
        return this.hold(toward)
      }

      // close: hit things
      this.stopWalking()
      if (myDamage > 70 && r < 0.15) return this.backdash(awayIdx)
      if (r < L.attack) return this.tap(ACT, 80)
      if (r < L.attack + L.special && me === 1 && p1hk === 1) return this.quarter(awayIdx)
    },

    start: function () {
      clearInterval(this.timer)
      var self = this
      var L = LEVELS[settings.level] || LEVELS.normal
      this.timer = setInterval(function () {
        try {
          self.think()
        } catch (e) {
          console.warn("KOF93 CPU:", e)
        }
      }, L.tick)
    },
  }
  cpu.start()

  /* ================================================================
   * Gamepads
   * ================================================================ */

  var gamepads = {
    prev: {}, // pad index → { up, down, left, right, act, start }
    repeatAt: {},

    list: function () {
      if (!navigator.getGamepads) return []
      return Array.prototype.filter.call(navigator.getGamepads(), Boolean)
    },

    read: function (g) {
      var btn = function (i) { return Boolean(g.buttons[i] && g.buttons[i].pressed) }
      var ax = g.axes || []
      return {
        up: btn(12) || ax[1] < -0.5,
        down: btn(13) || ax[1] > 0.5,
        left: btn(14) || ax[0] < -0.5,
        right: btn(15) || ax[0] > 0.5,
        act: btn(0) || btn(1) || btn(2) || btn(3),
        start: btn(9),
      }
    },

    poll: function (now) {
      requestAnimationFrame(gamepads.poll)
      var pads = gamepads.list()
      if (!pads.length) return
      var humans = humanSides()
      pads.forEach(function (g, n) {
        var p = humans[n]
        if (!p) return
        var cur = gamepads.read(g)
        var prev = gamepads.prev[g.index] || {}
        var keys = keysOf(p)
        var map = { up: UP, down: DOWN, left: LEFT, right: RIGHT, act: ACT }

        Object.keys(map).forEach(function (k) {
          var code = keys[map[k]]
          if (cur[k] && !prev[k]) {
            window.onkeydown(fakeEvent(code))
            gamepads.repeatAt[g.index + k] = now + 250
          } else if (!cur[k] && prev[k]) {
            window.onkeyup(fakeEvent(code))
          } else if (cur[k] && k === "down" && now > (gamepads.repeatAt[g.index + k] || 0)) {
            // held down repeats, like a keyboard (charges the Honda Press)
            window.onkeydown(fakeEvent(code, true))
            gamepads.repeatAt[g.index + k] = now + 90
          }
        })

        if (cur.start && !prev.start) {
          if (inMatch()) togglePause()
          else window.onkeydown(fakeEvent(keys[ACT]))
        }
        gamepads.prev[g.index] = cur
      })
    },
  }
  requestAnimationFrame(gamepads.poll)

  /* ================================================================
   * New game
   * ================================================================ */

  function newGame() {
    postMatch.cancel()
    credits = 75 // power-cycling the arcade refills your wallet
    closeWindow()
    setPaused(false, false)
    endLoveAll()
    matchWins = { 1: 0, 2: 0 }
    rounds = { 1: 0, 2: 0 }
    matchOver = true
    showMatchScore()
    $("#message").hide()
    if (!loaded) {
      // first run: unlock audio (the menu click counts as the user gesture)
      initSounds()
      var wait = setInterval(function () {
        if (!loaded) return
        clearInterval(wait)
        select.open()
      }, 100)
      return
    }
    select.open()
  }

  /* ================================================================
   * Menu bar
   * ================================================================ */

  var menu = document.getElementById("kofMenu")

  function syncMenuChecks() {
    menu.querySelectorAll('[data-cmd="mode"]').forEach(function (b) {
      b.setAttribute("aria-checked", String(b.dataset.value === settings.mode))
    })
    menu.querySelectorAll('[data-cmd="level"]').forEach(function (b) {
      b.setAttribute("aria-checked", String(b.dataset.value === settings.level))
    })
  }
  syncMenuChecks()
  menu.querySelector('[data-cmd="announcer"]').setAttribute("aria-checked", String(announcer.on))

  function closeMenus() {
    menu.querySelectorAll("ul.open").forEach(function (u) { u.classList.remove("open") })
    menu.querySelectorAll('[aria-expanded="true"]').forEach(function (b) { b.setAttribute("aria-expanded", "false") })
  }
  menu.querySelectorAll(":scope > li > button").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.stopPropagation()
      var list = btn.nextElementSibling
      var open = !list.classList.contains("open")
      closeMenus()
      list.classList.toggle("open", open)
      btn.setAttribute("aria-expanded", String(open))
    })
    btn.addEventListener("mouseenter", function () {
      if (menu.querySelector("ul.open") && !btn.nextElementSibling.classList.contains("open")) btn.click()
    })
  })
  menu.addEventListener("click", function (e) {
    var item = e.target.closest("[data-cmd]")
    if (!item) return
    e.stopPropagation()
    closeMenus()
    var cmd = item.dataset.cmd
    if (cmd === "new") newGame()
    if (cmd === "pause") togglePause()
    if (cmd === "sound") toggleSound(item)
    if (cmd === "controls") showControls()
    if (cmd === "announcer") {
      announcer.on = !announcer.on
      save("announcer", announcer.on)
      item.setAttribute("aria-checked", String(announcer.on))
      if (!announcer.on) announcer.stop()
    }
    if (cmd === "help" || cmd === "moves" || cmd === "story") showDoc(cmd)
    if (cmd === "about") showAbout()
    if (cmd === "mode") {
      settings.mode = item.dataset.value
      save("mode", settings.mode)
      syncMenuChecks()
      newGame() // a different line-up starts a fresh match
    }
    if (cmd === "level") {
      settings.level = item.dataset.value
      save("level", settings.level)
      syncMenuChecks()
      cpu.start()
    }
    item.blur()
  })
  document.addEventListener("click", closeMenus)

  /* ================================================================
   * Konami code: LOVE ALL
   * ================================================================ */

  var KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
  var konamiIndex = 0
  var loveTimer, heartTimer, savedForce

  function loveAll() {
    achieve("unlock", "kof93.konami")
    try {
      new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg").play().catch(function () {})
    } catch (e) {}

    var fighting = inMatch() && win === 0
    document.body.classList.add("love-all")

    clearInterval(heartTimer)
    var hearts = ["💖", "💕", "💘", "💗", "❤️", "💞"]
    var spawned = 0
    heartTimer = setInterval(function () {
      var h = document.createElement("div")
      h.className = "kof-heart"
      h.textContent = hearts[Math.floor(Math.random() * hearts.length)]
      h.style.left = Math.random() * 100 + "vw"
      h.style.fontSize = 24 + Math.random() * 48 + "px"
      h.style.animationDuration = 2.5 + Math.random() * 2.5 + "s"
      h.style.setProperty("--drift", Math.random() * 160 - 80 + "px")
      h.style.setProperty("--spin", Math.random() * 720 - 360 + "deg")
      document.body.appendChild(h)
      setTimeout(function () { h.remove() }, 5200)
      if (++spawned > 70) clearInterval(heartTimer)
    }, 90)

    if (!fighting) {
      message("LOVE<br>ALL", 0)
      setTimeout(endLoveAll, 6000)
      return
    }

    // a truce: for 10 seconds nobody can hurt anybody
    if (savedForce === undefined) savedForce = [p1Force, p2Force]
    p1Force = 0
    p2Force = 0
    $("#p1Bictory").text("♥")
    $("#p2Bictory").text("♥")
    $("#p1Bictory,#p2Bictory").show("fast")
    message("LOVE<br>ALL", 0)
    $("#p1Combo").html("miss<br>u").show("fast")
    $("#p2Combo").html("miss<br>u 2").show("fast")

    clearTimeout(loveTimer)
    loveTimer = setTimeout(function () {
      message("JK.<br>FIGHT!")
      endLoveAll()
    }, 10000)
  }

  function endLoveAll() {
    clearTimeout(loveTimer)
    clearInterval(heartTimer)
    document.body.classList.remove("love-all")
    if (savedForce !== undefined) {
      p1Force = savedForce[0]
      p2Force = savedForce[1]
      savedForce = undefined
      showMatchScore()
      $("#p1Combo,#p2Combo").hide("fast")
    }
  }

  // fireballs heal instead of hurt during the truce
  var originalP1FireBallDamage = p1FireBallDamage
  p1FireBallDamage = function () {
    if (!document.body.classList.contains("love-all")) return originalP1FireBallDamage()
    p1FireBallRemove()
    if (isHuman(1)) achieve("unlock", "kof93.heal")
    p2Damage = Math.max(0, p2Damage - 10)
    $("#p2Life div").css("width", p2Damage + "%")
  }
  var originalP2FireBallDamage = p2FireBallDamage
  p2FireBallDamage = function () {
    if (!document.body.classList.contains("love-all")) return originalP2FireBallDamage()
    p2FireBallRemove()
    if (isHuman(2)) achieve("unlock", "kof93.heal")
    p1Damage = Math.max(0, p1Damage - 10)
    $("#p1Life div").css("width", p1Damage + "%")
  }

  // landed fireballs and combos (the game counts hits per attacker)
  ;[1, 2].forEach(function (p) {
    var name = "p" + p + "FireBallDamage"
    var before = window[name]
    window[name] = function () {
      var love = document.body.classList.contains("love-all")
      var result = before.apply(this, arguments)
      if (!love && isHuman(p)) achieve("unlock", "kof93.fireball")
      return result
    }
    var comboName = "p" + p + "Combo"
    var originalCombo = window[comboName]
    if (typeof originalCombo === "function") {
      window[comboName] = function () {
        var result = originalCombo.apply(this, arguments)
        var hits = p === 1 ? p1ComboCounter : p2ComboCounter
        if (isHuman(p) && hits >= 3) achieve("unlock", "kof93.combo")
        if (isHuman(p) && hits >= 5) achieve("unlock", "kof93.combo5")
        return result
      }
    }
  })

  /* ================================================================
   * Keyboard (and gamepads, which arrive here as fake events)
   * ================================================================ */

  // In 1-player games either key set controls you, and nobody but the
  // CPU can move the CPU's fighter.
  function translateForOnePlayer(code) {
    var c = cpuSide()
    if (!c) return code
    var i = keysOf(c).indexOf(code)
    if (i === -1) return code
    return keysOf(c === 1 ? 2 : 1)[i]
  }

  function sideAndIndex(code) {
    for (var p = 1; p <= 2; p++) {
      var i = keysOf(p).indexOf(code)
      if (i !== -1) return { p: p, i: i }
    }
    return null
  }

  window.onkeydown = function (event) {
    if (handleRemap(event)) return

    // Konami code watches every real key press
    var k = event.key && event.key.length === 1 ? event.key.toLowerCase() : event.key
    if (k) {
      konamiIndex = k === KONAMI[konamiIndex] ? konamiIndex + 1 : k === KONAMI[0] ? 1 : 0
      if (konamiIndex === KONAMI.length) {
        konamiIndex = 0
        loveAll()
      }
    }

    if (event.key === "Escape") {
      if (document.querySelector(".kof-window")) closeWindow()
      else if (menu.querySelector("ul.open")) closeMenus()
      else togglePause()
      event.preventDefault()
      return
    }
    if (event.key === "F1") {
      event.preventDefault()
      showDoc("help")
      return
    }
    if (event.key === "F2") {
      event.preventDefault()
      newGame()
      return
    }
    if (event.code === "KeyP" && !event.repeat) {
      togglePause()
      return
    }
    if (document.querySelector(".kof-window")) return
    if (event.code === "Space" || (event.code && event.code.indexOf("Arrow") === 0)) event.preventDefault()

    var code = translateForOnePlayer(event.code)

    // FINISH HIM / coronation / continue / game over
    if (postMatch.active) {
      if (event.repeat) return
      var hitPM = sideAndIndex(code)
      if (hitPM) postMatch.key(hitPM.p, hitPM.i)
      return
    }

    // palette select screen
    if (select.active) {
      if (event.repeat) return
      var hit = sideAndIndex(code)
      if (hit) select.key(hit.p, hit.i)
      return
    }

    // title screen → palette select instead of straight into a fight
    if (loaded && typeof gameStart !== "undefined" && gameStart === 1) {
      select.open()
      return
    }

    if (window.kofPaused) return
    return gameKeyDown({ code: code, key: event.key, repeat: event.repeat, preventDefault: function () {} })
  }

  window.onkeyup = function (event) {
    if (window.kofPaused || select.active || postMatch.active) return
    var code = translateForOnePlayer(event.code)
    return gameKeyUp({ code: code, key: event.key, preventDefault: function () {} })
  }

  // debugging / tests
  window.kof93 = {
    settings: settings,
    select: select,
    cpu: cpu,
    rounds: function () { return { rounds: rounds, matchWins: matchWins, roundNumber: roundNumber, matchOver: matchOver } },
    newGame: newGame,
    PALETTES: PALETTES,
    postMatch: postMatch,
    announcer: announcer,
    credits: function () { return credits },
  }
})()
