import { alert as uiAlert } from "../../../../42/ui/layout/dialog.js"
import { achievements } from "../../../../42/api/os/achievements.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achieve = (id) => achievements.unlock(id).catch(() => {})
const collect = (track, key) => achievements.collect(track, key).catch(() => {})

/**
 * @param {import("42/api/os/App.js").App} app
 */
export async function renderApp(app) {
  let textareaEl

  const alertModal = async (message, options = {}) => {
    const fn = uiAlert || window.sys42?.alert
    if (fn) {
      await fn(message, {
        label: options.label ?? "TextEdit",
        icon: options.icon ?? "info",
        opener: textareaEl,
        signal: app.signal,
        width: options.width ?? 340,
      })
    } else {
      alert(message)
    }
  }

  const state = await app.initState({
    monospace: true,
    spellcheck: false,
    wrap: true,
  })

  app
    .on("decode", async (fileAgent) => {
      textareaEl.removeAttribute("readonly")
      textareaEl.removeAttribute("aria-busy")
      textareaEl.value = await fileAgent.getText()
    })
    .on("encode", () => textareaEl.value)

  app.menubar = [
    app.menus.FileMenu(),
    {
      label: "View",
      content: [
        app.menus.fullscreen(),
        app.menus.openInNewTab(),
        "---",
        {
          tag: "checkbox",
          label: "Monospace",
          value: () => state.monospace,
          action: (e, target) => {
            state.monospace = target.checked
            textareaEl.classList.toggle("font-mono", target.checked)
          },
        },
        {
          tag: "checkbox",
          label: "Wrap",
          value: () => state.wrap,
          action: (e, target) => {
            state.wrap = target.checked
            textareaEl.wrap = target.checked ? "soft" : "off"
          },
        },
        {
          tag: "checkbox",
          label: "Spellcheck",
          value: () => state.spellcheck,
          action: (e, target) => {
            state.spellcheck = target.checked
            textareaEl.spellcheck = target.checked
          },
        },
      ],
    },
    {
      label: "Format 93",
      content: [
        {
          label: "To 1337-Speak",
          action: () => {
            if (!textareaEl) return
            const map = { a: "4", e: "3", i: "1", o: "0", t: "7", s: "5", g: "9" }
            textareaEl.value = textareaEl.value.replace(
              /[aeiotsg]/gi,
              (c) => map[c.toLowerCase()] ?? c,
            )
            collect("textedit.formats", "leet")
          },
        },
        {
          label: "V A P O R W A V E",
          action: () => {
            if (!textareaEl) return
            textareaEl.value = textareaEl.value
              .split("")
              .map((c) => (c === " " ? "   " : `${c} `))
              .join("")
            collect("textedit.formats", "vapor")
          },
        },
        {
          label: "Redact (Classified / CIA)",
          action: () => {
            if (!textareaEl) return
            const words = textareaEl.value.split(/\s+/)
            textareaEl.value = words
              .map((w, i) => (i % 3 === 0 ? "█".repeat(Math.max(3, w.length)) : w))
              .join(" ")
            collect("textedit.formats", "redact")
          },
        },
        {
          label: "SpongeBob Sarcasm",
          action: () => {
            if (!textareaEl) return
            textareaEl.value = textareaEl.value
              .split("")
              .map((c, i) => (i % 2 === 0 ? c.toLowerCase() : c.toUpperCase()))
              .join("")
            collect("textedit.formats", "sponge")
          },
        },
      ],
    },
    {
      label: "Office 93",
      content: [
        {
          label: "Consult Writing Assistant...",
          action: async () => {
            const val = textareaEl?.value.trim() ?? ""
            const words = val ? val.split(/\s+/).length : 0
            const advice = [
              "It looks like you're writing a manifesto. Would you like to select a font that conveys reasonable suspicion?",
              "Grammar analysis: You used passive voice. In 1993, active voices conquer markets.",
              "Document contains zero buzzwords. Please inject 'synergy' or 'information superhighway'.",
              "You have typed words without pressing Save every 45 seconds. A power surge has been scheduled.",
              "Readability grade: Post-doctorate sleep deprivation.",
            ]
            const pick = advice[Math.floor(Math.random() * advice.length)]
            achieve("textedit.assistant")
            await alertModal(
              `Document Length: ${words} words.\n\nPaperclip Advice:\n"${pick}"`,
              { label: "WordPerfect Assistant", icon: "question", width: 360 },
            )
          },
        },
        {
          label: "Invoice Client (Billable Hours)...",
          action: async () => {
            const val = textareaEl?.value.trim() ?? ""
            const words = val ? val.split(/\s+/).length : 0
            const billable = Math.max(1, Math.round(words * 0.4))
            const total = (billable * 275).toLocaleString()
            if (billable * 275 > 100000) achieve("textedit.invoice")
            await alertModal(
              `BILLING BREAKDOWN:\n\n• Document Length: ${words} words\n• Billable Thought Duration: ${billable} hours\n• Billing Rate: $275.00/hr\n\nTOTAL AMOUNT DUE: $${total}.00\n\nInvoice sent to Netscape Accounting.`,
              { label: "Legal Invoice Generator", icon: "info", width: 360 },
            )
          },
        },
        {
          label: "Print to Dot-Matrix...",
          action: async () => {
            collect("office.printers", "textedit")
            await alertModal(
              "ERROR on LPT1:\n\nTractor-feed perforated paper jammed. Ribbon cartridge dry. Please hammer the print head with a screwdriver and resume.",
              { label: "Parallel Printer Error", icon: "warning", width: 350 },
            )
          },
        },
      ],
    },
    app.menus.HelpMenu(),
  ]

  return {
    tag: "textarea",
    id: `${app.id}__textarea`,
    class: { "font-mono": state.monospace },
    spellcheck: state.spellcheck,
    wrap: state.wrap ? "soft" : "off",
    readonly: Boolean(app.file),
    aria: { busy: Boolean(app.file) },
    created(el) {
      textareaEl = el
    },
  }
}