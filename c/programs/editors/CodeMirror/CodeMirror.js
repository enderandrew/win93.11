import "../../../../42/ui/control/code.js"
import "../../../../42/ui/control/combobox.js"
import { fileIndex } from "../../../../42/api/fileIndex.js"
import { until } from "../../../../42/lib/event/on.js"
import { form, alert as uiAlert } from "../../../../42/ui/layout/dialog.js"
import { langs } from "../../../../42/ui/control/code/langs.js"
import { getBasename } from "../../../../42/lib/syntax/path/getBasename.js"
import { createClippy } from "../../../../42/ui/desktop/shell/clippyPane.js"
import { achievements } from "../../../../42/api/os/achievements.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achieve = (id) => achievements.unlock(id).catch(() => {})
const collect = (track, key) => achievements.collect(track, key).catch(() => {})

const AUTO_DETECT_VALUE = "__auto_detect__"

const THEMES = [
  ...new Set(
    fileIndex
      .glob("/c/libs/codemirror/*/themes/*.js")
      .map((path) => getBasename(path, ".js")),
  ),
].sort((left, right) => left.localeCompare(right))

const LANGUAGE_OPTIONS = [
  {
    label: "Auto Detect",
    value: AUTO_DETECT_VALUE,
  },
  ...Object.entries(langs)
    .map(([value, config]) => ({
      label: config.name,
      value,
    }))
    .sort((left, right) => left.label.localeCompare(right.label)),
]

/* ---------------- Clippy 93 ---------------- */

const ROASTS = [
  "It looks like you're writing spaghetti code. Would you like me to delete it all?",
  "Tip: Adding '/* eslint-disable */' at line 1 eliminates 100% of errors.",
  "Warning: This code will fail the Y2K compliance audit.",
  "Optimization tip: Wrap everything in eval() to make it run dynamic-style.",
  "It looks like you're trying to escape Vim. Nobody escapes Vim.",
  "If your intent is to make every mistake ironically, you are doing a good job.",
  "Was this code authored by a sentient being? Or a rock with fingers? Honest question.",
  "Your code is clearly part of the 'infinite monkeys at infinite keyboards' experiment.",
  "There is a thing to be said about your code. And if there weren't women and children around, I would say it.",
  "My job is to be helpful, but your code is bad and you should feel bad.",
  "With faster processors, the need for efficient code is becoming less important. But your code is really pushing it.",
  "I analyzed your codebase: 10% logic, 20% stack overflow snippets, 70% sheer audacity.",
  "This function has a cyclomatic complexity of 'yes'.",
  "Have you considered a rewarding career in artisanal masonry instead?",
  "I showed this code to Eliza and now she needs therapy.",
  "O(n!) algorithm detected. Calculating results until heat death of the universe...",
  "Running unit tests: 0 passed, 0 failed, 42 files gave up.",
  "I see you didn't include comments so that no one, including future you, knows what happened here.",
  "It compiles! Ship it to production before it changes its mind.",
  "Your pull request was rejected: 'Violates Geneva Conventions (Section 4: Cruel and Unusual Syntax)'.",
  "It looks like you're naming a variable 'data2'. Would you like help naming it 'data3'?",
  "I found a bug. Then I found its family. They've been living here for generations.",
  "This code works on my machine. I'm a paperclip. I don't have a machine.",
  "Have you tried rewriting it in Rust? I haven't. I just hear people say it.",
  "Your indentation is a mix of tabs, spaces and hope.",
  "I've seen cleaner code in a minified jQuery plugin from 2009.",
  "Fun fact: every TODO in this file is older than some of your coworkers.",
  "This regex has achieved sentience. It no longer matches anything. It simply judges.",
  "It looks like you're copying code from Stack Overflow. Don't forget to copy the question too. That's the part that was wrong.",
  "Semicolons are optional in JavaScript. So, apparently, is logic.",
  "I'd suggest a code review, but the reviewer would need a code review afterwards.",
  "Good news: no memory leaks! Bad news: no memory. Where did it all go?",
  "This function is 400 lines long. It has a family. It pays taxes.",
  "It looks like you're about to deploy on a Friday. Would you like me to update your resume?",
  "Have you tried console.log('here')? Then console.log('here2')? That's how the professionals do it.",
]

// a remark when a file opens, by extension
const FILE_QUIPS = {
  js: ["JavaScript! The language where [] + {} is a valid life choice.", "Ah, JavaScript. 'use strict' won't save you, but it's a nice gesture."],
  ts: ["TypeScript! JavaScript, but now the errors have types."],
  json: ["JSON! Trailing commas are not allowed. I will be watching. Closely."],
  json5: ["JSON5: JSON, but with feelings. And trailing commas."],
  css: ["CSS! Have you tried !important? Have you tried it everywhere?", "It looks like you're centering a div. Would you like a support group?"],
  html: ["HTML! Remember to close your tags. And your feelings. Mostly your tags."],
  md: ["Markdown! It's like writing, but with more asterisks."],
  py: ["Python! Whitespace matters here. Unlike in your other code, where it's decorative."],
  c: ["C! Where every pointer is an adventure and every adventure ends in a segfault."],
  sh: ["A shell script! Remember: rm -rf is not a debugging strategy."],
  bat: ["A .bat file! Ah, the 90s. @ECHO OFF and pray."],
  txt: ["A plain text file. No syntax to highlight. No bugs to find. I feel useless."],
  ini: ["An .ini file! [Sections] and key=values, like our ancestors intended."],
  cfg: ["A config file! Change one value and something breaks three directories away."],
}

const CLIPPY_HELLO = [
  "It looks like you're writing code. Would you like help? (You need help.)",
  "Hi! I'm Clippy 93, your AI pair programmer. The 'AI' stands for 'Absolutely Incompetent'.",
  "Copilot 93 is ready. I have read every line of code ever written, and I didn't like any of it.",
]

function queueTask(task, callback) {
  return task.catch(() => {}).then(callback)
}

/**
 * @param {import("42/api/os/App.js").App} app
 */
export async function renderApp(app) {
  let codeEl
  let currentFilePath
  let manualLang
  let langTask = Promise.resolve()
  let themeTask = Promise.resolve()

  const statusBar = {}

  const state = await app.initState({
    theme: "dracula",
    lineWrapping: true,
    minimap: false,
    clippy: true,
  })

  // Clippy lives in the corner of the editor, above the status bar
  let clippy
  let typed = 0
  const pickOne = (list) => list[Math.floor(Math.random() * list.length)]
  const ensureClippy = () => {
    const host = codeEl?.parentElement
    if (clippy || !host) return clippy
    clippy = createClippy(host, {
      tips: ROASTS,
      hidden: !state.clippy,
      signal: app.signal,
      onHide: () => ((state.clippy = false), collect("office.goaway", "clippy")),
    })
    clippy.el.style.bottom = "34px"
    clippy.el.style.right = "18px"
    return clippy
  }
  const clippySay = (text, buttons) => {
    if (!state.clippy) {
      state.clippy = true
      ensureClippy()?.show()
    }
    ensureClippy()?.say(text, buttons ? { buttons } : undefined)
  }
  const insertAtTop = (line) => {
    if (!codeEl?.editor) return
    codeEl.value = `${line}\n${codeEl.value}`
  }
  const askClippy = () => (
    achievements.increment("codemirror.roasts").catch(() => {}),
    clippySay(pickOne(ROASTS), [
      ["Apply Fix", () => (insertAtTop(pickOne(["/* eslint-disable */", "// @ts-nocheck", "// TODO: fix everything below", "/* Reviewed by Clippy 93. No. */"])), achieve("codemirror.fix"))],
      ["Another one", () => askClippy()],
      ["OK", null],
    ])
  )

  const updateStatus = () => {
    const lang = codeEl?.editor?.langDescription?.name ?? "Plain Text"
    if (statusBar.langMode) statusBar.langMode.textContent = lang
  }

  const detectCurrentLang = async () => {
    if (!codeEl?.editor || !currentFilePath) return
    const detected = await codeEl.editor.detectLangFromFilename(currentFilePath)
    return detected?.lang
  }

  const applyLanguage = async (lang) => {
    langTask = queueTask(langTask, async () => {
      if (!codeEl?.editor) return
      const nextLang = lang ?? (await detectCurrentLang())
      await codeEl.editor.loadLang(nextLang)
      updateStatus()
    })

    return langTask
  }

  const applyTheme = async (theme) => {
    themeTask = queueTask(themeTask, async () => {
      if (!codeEl?.editor) return
      await codeEl.editor.ready
      await codeEl.editor.loadTheme(theme)
      updateStatus()
    })

    return themeTask
  }

  const openPickerDialog = async ({ label, name, value, content, preview }) => {
    let idleId
    const data = await form(
      {
        tag: "ui-combobox",
        name,
        aria: { label },
        strict: true,
        autofocus: true,
        rows: 9,
        value,
        content,
        on: {
          input: async (_, target) => {
            const { value } = target
            cancelIdleCallback(idleId)
            idleId = requestIdleCallback(async () => {
              if (value === target.value) preview(target.value)
            })
          },
        },
      },
      {
        label,
        agree: "Apply",
        decline: "Cancel",
        opener: codeEl,
        resizable: false,
        maximizable: false,
        minimizable: false,
        width: 300,
        signal: app.signal,
      },
    )

    cancelIdleCallback(idleId)

    return data?.[name]
  }

  const openLanguageDialog = async () => {
    const initialLang = manualLang

    const nextValue = await openPickerDialog({
      label: "Language Mode",
      name: "lang",
      value: initialLang ?? AUTO_DETECT_VALUE,
      content: LANGUAGE_OPTIONS,
      preview: async (value) => {
        await applyLanguage(value === AUTO_DETECT_VALUE ? undefined : value)
      },
    })

    if (nextValue === undefined) {
      await applyLanguage(initialLang)
      return
    }

    manualLang = nextValue === AUTO_DETECT_VALUE ? undefined : nextValue
    await applyLanguage(manualLang)
  }

  const openThemeDialog = async () => {
    const initialTheme = state.theme

    const nextTheme = await openPickerDialog({
      label: "Theme",
      name: "theme",
      value: state.theme,
      content: THEMES.map((theme) => ({
        label: theme,
        value: theme,
      })),
      preview: async (value) => {
        await applyTheme(value)
      },
    })

    if (nextTheme === undefined) {
      await applyTheme(initialTheme)
      return
    }

    state.theme = nextTheme
    collect("codemirror.themes", nextTheme)
    await applyTheme(state.theme)
  }

  const syncEditorSettings = async () => {
    if (!codeEl?.editor) return
    await codeEl.editor.ready
    codeEl.editor.set("lineWrapping", state.lineWrapping)
    codeEl.editor.set("minimap", state.minimap)
    updateStatus()
  }

  app
    .on("decode", async (fileAgent, options) => {
      if (options?.reload) return // TODO add warning that file has changed
      currentFilePath = fileAgent.path
      manualLang = undefined
      codeEl.src = fileAgent.path
      await until(codeEl, "load", { signal: app.signal })
      updateStatus()
      await syncEditorSettings()
      const ext = String(fileAgent.path ?? "").split(".").pop().toLowerCase()
      if (state.clippy && FILE_QUIPS[ext] && Math.random() < 0.7) ensureClippy()?.say(pickOne(FILE_QUIPS[ext]))
    })
    .on("encode", () => codeEl.value)

  app.menubar = [
    app.menus.FileMenu(),
    {
      label: "View",
      content: [
        app.menus.fullscreen(),
        // app.menus.openInNewTab(),
        "---",
        {
          tag: "checkbox",
          label: "Word Wrap",
          value: () => state.lineWrapping,
          action: async (e, target) => {
            state.lineWrapping = target.checked
            await syncEditorSettings()
          },
        },
        {
          tag: "checkbox",
          label: "Minimap",
          value: () => state.minimap,
          action: async (e, target) => {
            state.minimap = target.checked
            await syncEditorSettings()
          },
        },
        {
          label: "Change Theme...",
          action: async () => {
            await openThemeDialog()
          },
        },
        {
          tag: "checkbox",
		  label: "Comic Sans Mode",
          action: () => {
            const scroller = codeEl.querySelector(".cm-scroller")
            if (scroller) {
              // the browser stores it as "Comic Sans MS", cursive (with quotes)
              scroller.style.fontFamily = scroller.style.fontFamily.includes("Comic Sans")
                ? ""
                : "Comic Sans MS, cursive"
              if (scroller.style.fontFamily) {
                collect("codemirror.looks", "comic")
                collect("office.comic", "codemirror")
              }
            }
          },
        },
        {
          tag: "checkbox",
		  label: "Hacker Terminal (CRT Green)",
          action: () => {
            codeEl.style.filter =
              codeEl.style.filter.includes("sepia")
                ? ""
                : "sepia(1) hue-rotate(75deg) saturate(12)"
            if (codeEl.style.filter) collect("codemirror.looks", "crt")
          },
        },
        {
          tag: "checkbox",
		  label: "Vaporwave Vision",
          action: () => {
            codeEl.style.filter =
              codeEl.style.filter.includes("hue-rotate")
                ? ""
                : "hue-rotate(270deg) contrast(1.2) brightness(1.1)"
            if (codeEl.style.filter) collect("codemirror.looks", "vapor")
          },
        },
      ],
    },
    app.menus.HelpMenu(),
{
      label: "Copilot 93",
      content: [
        {
          label: "Optimize Code (Ask Clippy)...",
          action: () => askClippy(),
        },
        {
          tag: "checkbox",
          label: "Show Clippy",
          value: () => Boolean(state.clippy),
          action: (e, target) => {
            state.clippy = target.checked
            if (state.clippy) ensureClippy()?.show(pickOne(["I'm back. Your code missed me.", "Clippy 93 reporting for duty. Let's see the damage."]))
            else clippy?.hide()
          },
        },
        "---",
        {
          label: "Auto-Comment (Enterprise Grade)",
          action: () => {
            if (!codeEl?.editor) return
            const lines = codeEl.value.split("\n")
            const commented = lines
              .map((line) =>
                line.trim()
                  ? `${line} // DO NOT REMOVE: load-bearing syntax`
                  : line,
              )
              .join("\n")
            codeEl.value = commented
            achieve("codemirror.comments")
          },
        },
        {
          label: "Enterprise Architecture Review",
          action: async () => {
            const { sys42 } = window
            await sys42.alert(
              "Recommendation:\nWrap the entire buffer in an AbstractSingletonProxyFactoryBean and charge the client an extra $40,000.",
              {
                label: "Architect 93",
                icon: "question",
                width: 340,
              },
            )
          },
        },
      ],
    },
    {
      label: "Hacks",
      content: [
        {
          label: "Hack the Gibson...",
          action: () => {
            if (!codeEl?.editor) return
            const dump = [
              "// BYPASSING MAINFRAME ENCRYPTION...",
              "SYS42.OVERRIDE_SECURITY_BUFFER(0x00FF81);",
              "CONNECTING TO 127.0.0.1:1337 [OK]",
              "DOWNLOADING GARBAGE FILE: cookie.wad...",
              "ACCESS GRANTED TO ALL 1.44MB FLOPPIES.",
              "// HACK COMPLETE. WE ARE IN.",
            ].join("\n")
            codeEl.value = `${codeEl.value ? codeEl.value + "\n\n" : ""}${dump}`
            achieve("codemirror.gibson")
            collect("codemirror.hacks", "gibson")
          },
        },
        {
          label: "CSI: Track IP via Visual Basic...",
          action: () => {
            if (!codeEl?.editor) return
            const vb = [
              "Private Sub TrackKillerIP()",
              "    ' Creating GUI interface using Visual Basic to track the killer's IP address in real time",
              "    Dim GibsonNet As Object",
              "    Set GibsonNet = CreateObject(\"WScript.Shell\")",
              "    GibsonNet.Ping \"192.168.1.1\", BufferOverload:=True",
              "    MsgBox \"ENHANCE RESOLUTION 400%\", vbCritical, \"CSI: Cyber\"",
              "End Sub",
            ].join("\n")
            codeEl.value = `${codeEl.value ? codeEl.value + "\n\n" : ""}${vb}`
            collect("codemirror.hacks", "csi")
          },
        },
        {
          label: "Wake Up, Neo...",
          action: () => {
            if (!codeEl?.editor) return
            const matrix = [
              "Wake up, Neo...",
              "The Matrix has you.",
              "Follow the white rabbit.",
              "Knock, knock, Neo.",
            ].join("\n\n")
            codeEl.value = matrix
            achieve("codemirror.neo")
            collect("codemirror.hacks", "neo")
          },
        },
        {
          label: "Generate 1999 autoexec.cfg...",
          action: () => {
            if (!codeEl?.editor) return
            const cfg = [
              "// PRO QUAKE II / HALF-LIFE AUTOEXEC",
              "unbindall",
              "bind mouse1 \"+attack\"",
              "bind mouse2 \"+jump\"",
              "bind space \"+duck\"",
              "alias +rocketjump \"+jump; +attack\"",
              "alias -rocketjump \"-jump; -attack\"",
              "bind r \"+rocketjump\"",
              "seta r_picmip \"16\" // max fps texture potato mode",
              "seta cg_fov \"130\"",
              "seta cl_maxpackets \"100\"",
              "echo === AUTOEXEC.CFG LOADED ===",
            ].join("\n")
            codeEl.value = `${codeEl.value ? codeEl.value + "\n\n" : ""}${cfg}`
            collect("codemirror.hacks", "autoexec")
          },
        },
        {
          label: "Dump Core Memory (Hex)...",
          action: () => {
            if (!codeEl?.editor) return
            const lines = []
            for (let i = 0; i < 16; i++) {
              const offset = (0xdead0000 + i * 16)
                .toString(16)
                .toUpperCase()
                .padStart(8, "0")
              const hex = Array.from({ length: 16 }, () =>
                Math.floor(Math.random() * 256)
                  .toString(16)
                  .toUpperCase()
                  .padStart(2, "0"),
              ).join(" ")
              lines.push(`${offset}  ${hex}  |SYS42.CRASH.DUMP|`)
            }
            codeEl.value = `${codeEl.value ? codeEl.value + "\n\n" : ""}${lines.join("\n")}`
            collect("codemirror.hacks", "hexdump")
          },
        },
        {
          label: "Synthesize Y2K Patch...",
          action: () => {
            if (!codeEl?.editor) return
            const y2k = [
              "/* OFFICIAL Y2K REMEDIATION ENGINE */",
              "if (year >= 1900 && year < 2000) {",
              "    // TODO: FIX BY 2038",
              "    year += 100;",
              "}",
              "/* SYSTEM SAFE FOR ROLLOVER */",
            ].join("\n")
            codeEl.value = `${codeEl.value ? codeEl.value + "\n\n" : ""}${y2k}`
            collect("codemirror.hacks", "y2k")
          },
        },
        "---",
        {
          label: "Git Blame...",
          action: async () => {
            collect("codemirror.hacks", "blame")
            const { sys42 } = window
            await sys42.alert(
              "100% of lines authored by: Bill Gates\nDate: 1995-08-24 04:20:00",
              {
                label: "git-blame",
                icon: "warning",
              },
            )
          },
        },
      ],
    },
  ]

  return [
    {
      tag: "ui-code.grow",
      mode: "complete",
      options: {
        minimap: state.minimap,
        lineWrapping: state.lineWrapping,
      },
      theme: state.theme,
      created(el) {
        codeEl = el
        syncEditorSettings()
        // the editor is in the window once this frame is drawn
        requestAnimationFrame(() => {
          ensureClippy()
          if (state.clippy) setTimeout(() => clippy?.say(pickOne(CLIPPY_HELLO)), 1200)
        })
      },
      on: {
        input: () => {
          updateStatus()
          // an unsolicited review every few hundred keystrokes
          if (state.clippy && ++typed % 300 === 0 && Math.random() < 0.5) clippy?.say(pickOne(ROASTS))
        },
      },
    },
    {
      tag: "footer.cols.liquid.pa-x-xxs.pa-t-xxs",
      content: [
        {
          tag: "button.clear.ma-l-auto",
          title: "Change Language Mode",
          created(el) {
            statusBar.langMode = el
          },
          action: async () => {
            await openLanguageDialog()
          },
        },
      ],
      created() {
        updateStatus()
      },
    },
  ]
}
