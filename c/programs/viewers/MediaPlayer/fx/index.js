/*
  MediaPlayer FX: the FX button's menu and everything behind it.

  Playback: 10-band equalizer (with presets), balance, mono, karaoke,
  speed presets (Nightcore, Vaporwave…), fades between tracks, sleep timer.
  Parody: vinyl crackle, tape (fresh or worn out), neighbor's party,
  on hold, 8-bit mode, CD skips, the startup intro, Burn to CD, Napster.
*/

import { form, alert } from "../../../../../42/ui/layout/dialog.js"
import { FXGraph, EQ_BANDS, EQ_LABELS } from "./graph.js"
import { EQ_PRESETS, SPEED_PRESETS, DEFAULT_FX } from "./presets.js"
import { setPreservesPitch } from "../settings/audioVideo.js"
import { settingsDialogOptions } from "../settings/dialogShell.js"

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function speak(text, { rate = 1, pitch = 1 } = {}) {
  return new Promise((resolve) => {
    const synth = globalThis.speechSynthesis
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") return resolve(false)
    const u = new SpeechSynthesisUtterance(text)
    u.rate = rate
    u.pitch = pitch
    u.onend = () => resolve(true)
    u.onerror = () => resolve(false)
    synth.speak(u)
    setTimeout(() => resolve(false), 12000)
  })
}

/**
 * @param {{ app: any, os: any, context: AudioContext, player: () => any, state: any, ephemeral: object, getTitle: () => string, getChain: () => string }} options
 */
export function setupFX({ app, os, context, player, state, ephemeral, getTitle, getChain, openedWithFile = false }) {
  const fx = {
    ...structuredClone(DEFAULT_FX),
    ...(state.fx ?? {}),
  }
  fx.eq = { ...DEFAULT_FX.eq, ...(state.fx?.eq ?? {}) }
  const save = () => {
    state.fx = structuredClone(fx)
  }
  const toast = (message) => os.toast?.(message, { label: app.manifest?.name ?? "MediaPlayer" })

  const graph = new FXGraph(context)
  const signal = app.signal
  const timers = new Set()
  const every = (ms, fn) => {
    const id = setInterval(fn, ms)
    timers.add(id)
    return id
  }
  signal?.addEventListener("abort", () => {
    stopIntro()
    for (const id of timers) clearInterval(id)
    clearTimeout(sleepTimer)
    cancelAnimationFrame(skipRaf)
    graph.dispose()
    eqDialogEl?.close?.()
  })

  /* ---------------- apply saved settings ---------------- */

  function applyEQ() {
    graph.setEQ(fx.eq.on ? fx.eq.bands : [], fx.eq.on ? fx.eq.preamp : 0)
  }
  applyEQ()
  graph.setBalance(fx.balance)
  graph.set("mono", fx.mono)
  graph.set("karaoke", fx.karaoke)
  graph.set("vinyl", fx.vinyl)
  graph.set("neighbor", fx.neighbor)
  graph.set("phone", fx.hold)
  graph.set("crush", fx.crush)
  graph.setTapeMode(fx.tape)

  const toggle = (key, stage = key) => {
    fx[key] = !fx[key]
    graph.set(stage, fx[key])
    save()
    return fx[key]
  }

  /* ---------------- speed presets ---------------- */

  let speedPreset = "normal"
  function applySpeed(id) {
    const preset = SPEED_PRESETS.find((p) => p.id === id) ?? SPEED_PRESETS[0]
    const playerEl = player()
    if (!playerEl) return
    const native = playerEl.codec && playerEl.codec === playerEl.mediaEl
    if (!native && preset.id !== "normal") {
      toast(`${preset.label} only works on regular audio and video files. Chiptunes are already fast enough.`)
      return
    }
    speedPreset = preset.id
    ephemeral.speed = preset.rate
    ephemeral.preservesPitch = preset.preservesPitch
    if (playerEl.mediaEl) {
      playerEl.mediaEl.playbackRate = preset.rate
      setPreservesPitch(playerEl.mediaEl, preset.preservesPitch)
    }
    graph.setReverb(preset.reverb)
  }

  /* ---------------- fades between tracks ---------------- */

  let fadingOut = false
  const timeLeft = () => {
    const playerEl = player()
    if (!playerEl) return Infinity
    const duration = Number(playerEl.duration ?? playerEl.mediaEl?.duration)
    const elapsed = Number(playerEl.elapsed ?? playerEl.mediaEl?.currentTime)
    if (!Number.isFinite(duration) || !Number.isFinite(elapsed) || duration <= 0) return Infinity
    const rate = playerEl.codec === playerEl.mediaEl ? playerEl.mediaEl.playbackRate || 1 : 1
    return (duration - elapsed) / rate
  }

  every(250, () => {
    if (!fx.fade || sleeping) return
    const chain = getChain()
    if (chain === "play-one" || chain === "loop") return
    const left = timeLeft()
    if (!fadingOut && left <= fx.fade && left > 0.05 && graph.playing) {
      fadingOut = true
      graph.fadeTo(0, left)
    } else if (fadingOut && left > fx.fade + 0.5) {
      // seeked back
      fadingOut = false
      graph.fadeTo(1, 0.3)
    }
  })

  /** MediaPlayer calls this when a new track has loaded */
  function trackStarted() {
    stopIntro()
    fadingOut = false
    if (sleeping) return
    if (fx.fade) {
      graph.fadeTo(0, 0)
      graph.fadeTo(1, Math.min(fx.fade, 4))
    } else graph.fadeTo(1, 0)
  }

  /* ---------------- sleep timer ---------------- */

  let sleepTimer = 0
  let sleepAt = 0
  let sleepMode = "off" // off | 15 | 30 | 60 | track
  let sleeping = false

  async function fallAsleep() {
    sleeping = true
    graph.fadeTo(0, 10)
    await sleep(10_000)
    if (signal?.aborted) return
    const playerEl = player()
    ;(playerEl?.pause ?? playerEl?.stop)?.call(playerEl)
    graph.fadeTo(1, 0)
    sleeping = false
    sleepMode = "off"
    toast(pick(["Goodnight. MediaPlayer fell asleep too.", "Zzz… Sleep timer done. Sweet dreams of dolphins.", "Sleep timer done. The music is now playing in your dreams (not included)."]))
  }

  function setSleep(mode) {
    clearTimeout(sleepTimer)
    sleepMode = mode
    if (mode === "off" || mode === "track") {
      if (mode === "track") toast("MediaPlayer will stop after this track.")
      return
    }
    const minutes = Number(mode)
    sleepAt = Date.now() + minutes * 60_000
    sleepTimer = setTimeout(fallAsleep, minutes * 60_000 - 10_000)
    toast(`Sleep timer: music fades out in ${minutes} minutes.`)
  }

  /** MediaPlayer calls this when a track ends; true means "don't play the next one" */
  function trackEnded() {
    if (sleepMode !== "track") return false
    sleepMode = "off"
    toast("Sleep timer: that was the last one. Goodnight!")
    return true
  }

  /* ---------------- on hold ---------------- */

  const HOLD_LINES = [
    "Your call is important to us. Please stay on the line.",
    "Thank you for holding. You are caller number 93 in the queue.",
    "Your call is important to us. Please continue to hold. Or don't. We can't tell.",
    "Did you know you can find answers to most questions on our website? Our website is also on hold.",
    "Please hold. A representative will be with you shortly. Shortly is a relative term.",
    "This call may be recorded for quality assurance. The quality is not assured.",
  ]
  let holdBusy = false
  every(30_000, async () => {
    if (!fx.hold || holdBusy || !graph.playing) return
    holdBusy = true
    graph.fadeTo(0.25, 0.4)
    graph.tone(440, 0, 0.18, { type: "sine", gain: 0.25 })
    graph.tone(660, 0.2, 0.25, { type: "sine", gain: 0.25 })
    await sleep(500)
    const line = pick(HOLD_LINES)
    if (!(await speak(line, { rate: 0.95 }))) toast(`📞 ${line}`)
    if (!fadingOut && !sleeping) graph.fadeTo(1, 0.6)
    holdBusy = false
  })

  /* ---------------- neighbor's party ---------------- */

  const NEIGHBOR = [
    "You knock on the wall. The neighbor turns it up.",
    "Someone next door yells \"WOOO!\"",
    "The neighbor's party has been going since 1998.",
    "Bass is shaking your desk. Your coffee ripples like in Jurassic Park.",
    "You were not invited.",
    "Someone at the party just requested this song. Again.",
  ]
  every(20_000, () => {
    if (!fx.neighbor || !graph.playing || Math.random() > 0.3) return
    // thump thump
    for (let i = 0; i < 3; i++) graph.tone(70, i * 0.22, 0.12, { type: "sine", gain: 0.6, slideTo: 45 })
    toast(pick(NEIGHBOR))
  })

  /* ---------------- CD skips when you shake the window ---------------- */

  let skipRaf = 0
  let lastPos = null
  let skippingUntil = 0
  let warnedSkip = false
  function watchShake(now) {
    skipRaf = requestAnimationFrame(watchShake)
    const el = app.dialogEl ?? app.el?.closest?.("ui-dialog") ?? app.el
    if (!el) return
    const r = el.getBoundingClientRect()
    if (lastPos) {
      const dt = (now - lastPos.t) / 1000
      const speed = dt > 0 ? Math.hypot(r.left - lastPos.x, r.top - lastPos.y) / dt : 0
      if (speed > 1400 && now > skippingUntil && graph.playing) {
        skippingUntil = now + 900
        cdSkip()
      }
    }
    lastPos = { x: r.left, y: r.top, t: now }
  }
  function updateShakeWatcher() {
    cancelAnimationFrame(skipRaf)
    lastPos = null
    if (fx.cdSkip) skipRaf = requestAnimationFrame(watchShake)
  }
  async function cdSkip() {
    const playerEl = player()
    if (!playerEl) return
    const media = playerEl.codec === playerEl.mediaEl ? playerEl.mediaEl : null
    const start = media?.currentTime
    const jumps = 3 + Math.floor(Math.random() * 4)
    for (let i = 0; i < jumps; i++) {
      graph.fadeTo(0, 0)
      if (media) media.currentTime = Math.max(0, start + (Math.random() * 0.5 - 0.15))
      await sleep(25)
      graph.fadeTo(1, 0)
      await sleep(70 + Math.random() * 90)
    }
    if (!warnedSkip) {
      warnedSkip = true
      toast("Skip! Anti-skip protection: 0 seconds. Please keep MediaPlayer level.")
    }
  }
  updateShakeWatcher()

  /* ---------------- startup intro ---------------- */

  // Plays when MediaPlayer opens empty (never over a file you opened), with a
  // little splash window saying the same thing. Anything starting to play
  // cuts it short.
  let introRun = 0
  let introDialogEl = null
  const LINE = "Windows 93 MediaPlayer. It really whips the dolphin's ass."

  function stopIntro() {
    if (!introRun) return
    introRun = 0
    globalThis.speechSynthesis?.cancel?.()
    introDialogEl?.close?.()
    introDialogEl = null
    if (!fadingOut && !sleeping) graph.fadeTo(1, 0.3)
  }

  function introSplash() {
    try {
      form(
        {
          tag: ".rows.items-center.gap-xs.pa-sm",
          style: { textAlign: "center", minWidth: "260px" },
          content: [
            { tag: "div", content: "🐬", style: { fontSize: "40px", lineHeight: "1" } },
            { tag: "b", content: "Windows 93.11 MediaPlayer", style: { fontSize: "14px" } },
            { tag: "div", content: "It really whips the dolphin's ass.", style: { fontStyle: "italic" } },
            {
              tag: "checkbox",
              name: "mp-intro-off",
              label: "Don't play this when MediaPlayer starts",
              on: {
                change: (e, target) => {
                  fx.intro = !target.checked
                  save()
                },
              },
            },
          ],
        },
        {
          label: "MediaPlayer",
          width: 300,
          height: 170,
          footer: false,
          created: (fieldsetEl) => {
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                introDialogEl = fieldsetEl.closest("ui-dialog")
                if (!introRun) introDialogEl?.close?.()
              }),
            )
          },
        },
      )
    } catch {}
  }

  async function intro() {
    const run = ++introRun
    introSplash()
    if (!fadingOut && !sleeping) graph.fadeTo(0.35, 0.2)
    // a little "ta-da" on the sound-effects bus
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, i) => graph.tone(f, i * 0.09, 0.22, { type: "square", gain: 0.18 }))
    graph.tone(1046.5, 0.42, 0.6, { type: "triangle", gain: 0.25 })
    await sleep(900)
    if (run !== introRun) return
    await speak(LINE, { rate: 1.05, pitch: 0.9 })
    if (run !== introRun) return
    if (!fadingOut && !sleeping) graph.fadeTo(1, 0.8)
    await sleep(2500)
    if (run !== introRun) return
    introRun = 0
    introDialogEl?.close?.()
    introDialogEl = null
  }
  if (fx.intro && !openedWithFile) {
    context.resume?.().catch?.(() => {})
    setTimeout(() => {
      // a file dropped on the window in the meantime wins
      if (!player()?.codec) intro()
    }, 150)
  }

  /* ---------------- equalizer window ---------------- */

  let eqDialogEl = null
  let eqPromise = null
  let eqInputs = []
  let preampInput
  let balanceInput

  function refreshEqDialog() {
    eqInputs.forEach((input, i) => (input.value = String(fx.eq.bands[i])))
    if (preampInput) preampInput.value = String(fx.eq.preamp)
    if (balanceInput) balanceInput.value = String(fx.balance)
  }

  function applyPreset(id) {
    const preset = EQ_PRESETS.find((p) => p.id === id)
    if (!preset) return
    fx.eq.preset = id
    fx.eq.bands = [...preset.bands]
    fx.eq.preamp = preset.preamp
    fx.eq.on = true
    applyEQ()
    save()
    refreshEqDialog()
  }

  const slider = (id, value, min, max, step, onInput, { vertical = true, label } = {}) => ({
    tag: "input",
    id,
    type: "range",
    min,
    max,
    step,
    value,
    label: false,
    aria: { label },
    style: vertical
      ? { writingMode: "vertical-lr", direction: "rtl", height: "110px", width: "20px", margin: "0 auto" }
      : { width: "100%" },
    on: { input: (e, target) => onInput(Number(target.value)) },
  })

  function openEqualizer() {
    if (eqDialogEl) return eqDialogEl.activate?.()
    if (eqPromise) return
    eqInputs = []
    const columns = EQ_BANDS.map((_, i) => ({
      tag: ".rows.items-center.gap-xxs",
      style: { flex: "1", minWidth: "0" },
      content: [
        {
          ...slider(`eq-${i}`, fx.eq.bands[i], -12, 12, 1, (v) => {
            fx.eq.bands[i] = v
            fx.eq.preset = "custom"
            applyEQ()
            save()
          }, { label: `${EQ_LABELS[i]} Hz` }),
          created: (el) => (eqInputs[i] = el),
        },
        { tag: "small", content: EQ_LABELS[i], style: { fontSize: "10px" } },
      ],
    }))
    const content = [
      {
        tag: ".cols.items-center.gap-sm",
        content: [
          {
            tag: "checkbox",
            name: "eq-on",
            label: "On",
            checked: fx.eq.on,
            on: {
              change: (e, target) => {
                fx.eq.on = target.checked
                applyEQ()
                save()
              },
            },
          },
          {
            tag: "select",
            name: "eq-preset",
            label: false,
            aria: { label: "Preset" },
            content: [
              ...EQ_PRESETS.map((p) => ({ tag: "option", value: p.id, content: p.label, selected: p.id === fx.eq.preset })),
              ...(fx.eq.preset === "custom" ? [{ tag: "option", value: "custom", content: "Custom", selected: true }] : []),
            ],
            on: { change: (e, target) => applyPreset(target.value) },
          },
          {
            tag: "button",
            content: "Reset",
            action: () => applyPreset("flat"),
          },
        ],
      },
      {
        tag: ".cols.gap-xxs.ma-t-xs",
        content: [
          {
            tag: ".rows.items-center.gap-xxs",
            style: { flex: "1", minWidth: "0" },
            content: [
              {
                ...slider("eq-preamp", fx.eq.preamp, -12, 12, 1, (v) => {
                  fx.eq.preamp = v
                  applyEQ()
                  save()
                }, { label: "Preamp" }),
                created: (el) => (preampInput = el),
              },
              { tag: "small", content: "PRE", style: { fontSize: "10px", fontWeight: "bold" } },
            ],
          },
          { tag: "div", style: { width: "6px" } },
          ...columns,
        ],
      },
      {
        tag: ".cols.items-center.gap-xs.ma-t-xs",
        content: [
          { tag: "small", content: "L" },
          {
            ...slider("fx-balance", fx.balance, -1, 1, 0.05, (v) => {
              fx.balance = Math.abs(v) < 0.06 ? 0 : v
              graph.setBalance(fx.balance)
              save()
            }, { vertical: false, label: "Balance" }),
            created: (el) => (balanceInput = el),
            on: {
              input: (e, target) => {
                const v = Number(target.value)
                fx.balance = Math.abs(v) < 0.06 ? 0 : v
                graph.setBalance(fx.balance)
                save()
              },
              dblclick: (e, target) => {
                target.value = "0"
                fx.balance = 0
                graph.setBalance(0)
                save()
              },
            },
          },
          { tag: "small", content: "R" },
        ],
      },
    ]
    eqPromise = form(
      { tag: ".grow", content },
      settingsDialogOptions({
        label: "Equalizer",
        picto: "cog",
        width: 400,
        height: 260,
        created: (fieldsetEl) => {
          requestAnimationFrame(() => requestAnimationFrame(() => (eqDialogEl = fieldsetEl.closest("ui-dialog"))))
        },
      }),
    )
    Promise.resolve(eqPromise)
      .catch(() => {})
      .finally(() => {
        eqPromise = null
        eqDialogEl = null
        eqInputs = []
        preampInput = balanceInput = null
      })
  }

  /* ---------------- Burn to CD / Napster ---------------- */

  async function progressDialog(label, lines, steps) {
    let textEl
    let barEl
    let dialogEl
    const done = form(
      {
        tag: ".rows.gap-xs.grow",
        style: { minWidth: "300px" },
        content: [
          { tag: "div", content: lines[0], created: (el) => (textEl = el) },
          { tag: "progress", max: 100, value: 0, style: { width: "100%" }, created: (el) => (barEl = el) },
        ],
      },
      {
        label,
        width: 340,
        height: 150,
        footer: false,
        created: (fieldsetEl) => {
          requestAnimationFrame(() => requestAnimationFrame(() => (dialogEl = fieldsetEl.closest("ui-dialog"))))
        },
      },
    )
    let closed = false
    Promise.resolve(done)
      .catch(() => {})
      .finally(() => (closed = true))
    for (const [ms, pct, text] of steps) {
      await sleep(ms)
      if (closed) return false
      if (barEl) barEl.value = pct
      if (text && textEl) textEl.textContent = text
    }
    await sleep(600)
    dialogEl?.close?.()
    return true
  }

  async function burnToCD() {
    const title = getTitle() || "Untitled Track"
    const ok = await progressDialog("Burn to CD", ["Insert a blank CD-R…"], [
      [900, 2, "Blank CD-R detected: \"Memorex 650 MB (made in 1999)\""],
      [900, 5, "Closing all other programs is recommended. Closing all other programs…"],
      [1100, 12, `Burning "${title}" at 4x…`],
      [1200, 31, "Do not move the mouse. Do not breathe near the computer."],
      [1300, 58, "Writing lead-in… The CD-ROM drive is making a noise. This is normal."],
      [1200, 77, "Buffer: 3%. Buffer: 2%. Buffer: 1%…"],
      [1400, 99, "Finalizing disc…"],
      [1800, 99, "Finalizing disc… (99%)"],
    ])
    if (ok === false) return
    await alert(
      "Buffer underrun at 99%.\n\nCongratulations! You have made a coaster.\nIt is shiny and holds approximately one coffee mug.",
      { label: "Burn to CD" },
    )
  }

  async function napster() {
    const title = getTitle() || "Metallica - Enter Sandman (LIVE) (REAL) (FINAL)"
    const users = ["xX_metallica_fan_Xx", "dial_up_dave", "sk8rboi_1999", "LimpBizkitRulez", "ur_mom_on_aol"]
    const user = pick(users)
    const ok = await progressDialog("Napster", ["Connecting to Napster…"], [
      [1200, 1, `Searching for "${title}"… found 1 result (it might be a different song).`],
      [1400, 2, `Downloading from ${user} (28.8K modem)… 2 KB/s, about 4 hours 12 minutes left.`],
      [2000, 3, `${user}'s mom picked up the phone. Reconnecting…`],
      [1800, 4, "2 KB/s… 1 KB/s… 0.3 KB/s. About 3 days left."],
      [1600, 4, `Transfer stopped: ${user} has logged off to eat dinner.`],
    ])
    if (ok === false) return
    await alert(
      "NOTICE FROM THE RIAA\n\nIt has come to our attention that this computer attempted to share 0.3 KB of a copyrighted work.\n\nYou owe $150,000 per song, plus the cost of the CD we would have sold you, plus a small fee for the lawyers who wrote this message.\n\nThis notice was delivered on a floppy disk. Please return the floppy disk.",
      { label: "RIAA Warning" },
    )
  }

  /* ---------------- the FX menu ---------------- */

  const radio = (name, value, label, isChecked, action) => ({
    tag: "radio",
    name: `${app.id}__fx-${name}`,
    value,
    label,
    checked: isChecked,
    action,
  })
  const checkbox = (label, isChecked, action) => ({ tag: "checkbox", label, checked: isChecked, action })

  const menu = [
    { label: "Equalizer…", action: openEqualizer },
    {
      label: "Equalizer Preset",
      content: [
        checkbox("Equalizer On", () => fx.eq.on, () => {
          fx.eq.on = !fx.eq.on
          applyEQ()
          save()
        }),
        "---",
        ...EQ_PRESETS.map((p) => radio("eq", p.id, p.label, () => fx.eq.on && fx.eq.preset === p.id, () => applyPreset(p.id))),
      ],
    },
    {
      label: "Speed",
      content: SPEED_PRESETS.map((p) => radio("speed", p.id, p.label, () => speedPreset === p.id, () => applySpeed(p.id))),
    },
    checkbox("Karaoke (Remove Vocals)", () => fx.karaoke, () => {
      if (toggle("karaoke")) toast("Karaoke: vocals removed (mostly). Sing along! Your neighbors will love it.")
    }),
    checkbox("Mono", () => fx.mono, () => toggle("mono")),
    {
      label: "Fade Between Tracks",
      content: [
        [0, "Off"],
        [2, "2 Seconds"],
        [5, "5 Seconds"],
        [10, "10 Seconds"],
      ].map(([s, label]) =>
        radio("fade", String(s), label, () => fx.fade === s, () => {
          fx.fade = s
          save()
          if (!s && !sleeping) graph.fadeTo(1, 0.2)
        }),
      ),
    },
    {
      label: "Sleep Timer",
      content: [
        ["off", "Off"],
        ["15", "15 Minutes"],
        ["30", "30 Minutes"],
        ["60", "1 Hour"],
        ["track", "After This Track"],
      ].map(([m, label]) => radio("sleep", m, label, () => sleepMode === m, () => setSleep(m))),
    },
    "---",
    checkbox("Vinyl Crackle", () => fx.vinyl, () => toggle("vinyl")),
    {
      label: "Cassette",
      content: [
        ["off", "Off"],
        ["fresh", "Fresh Tape (Wow & Flutter)"],
        ["worn", "Worn-Out Cassette"],
      ].map(([m, label]) =>
        radio("tape", m, label, () => fx.tape === m, () => {
          fx.tape = m
          graph.setTapeMode(m)
          save()
          if (m === "worn") toast("This tape has been in a hot car since 1994.")
        }),
      ),
    },
    checkbox("Neighbor's Party", () => fx.neighbor, () => toggle("neighbor")),
    checkbox("On Hold", () => fx.hold, () => {
      if (toggle("hold", "phone")) toast("📞 Please hold. Your music is important to us.")
    }),
    checkbox("8-Bit Mode", () => fx.crush, () => toggle("crush")),
    checkbox("CD Skips When Shaken", () => fx.cdSkip, () => {
      fx.cdSkip = !fx.cdSkip
      save()
      updateShakeWatcher()
      if (fx.cdSkip) toast("Portable CD player mode. Try not to jog.")
    }),
    checkbox("Startup Intro", () => fx.intro, () => {
      fx.intro = !fx.intro
      save()
      if (fx.intro) intro()
    }),
    "---",
    { label: "Burn to CD…", action: burnToCD },
    { label: "Download from Napster…", action: napster },
  ]

  return { graph, menu, openEqualizer, trackStarted, trackEnded, intro, applySpeed, fx }
}
