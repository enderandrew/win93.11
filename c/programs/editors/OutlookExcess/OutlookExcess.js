/*
  Outlook Excess: a parody of the mail client that came with Windows 98.
  Not a real mail client. Every time it opens you have a dozen new messages,
  written by the mad-libs generator in lib/generator.js from the lists in
  lib/words.js and lib/seeds.js (Half-Life 3, Manifesto, What If, Fortune).

  You can read, reply, forward, delete, flag, compose and Send/Receive. Writing
  to someone in the Address Book gets you a reply; writing to anyone else
  gets you the Mailer-Daemon. Save As writes a real .eml file, and .eml files
  open here.
*/

import { alert, confirm, prompt } from "../../../../42/ui/layout/dialog.js"
import * as G from "./lib/generator.js"
import { CSS, ICONS, LOGO, STATIONERY } from "./lib/style.js"
import { createClippy } from "../../../../42/ui/desktop/shell/clippyPane.js"
import { achievements } from "../../../../42/api/os/achievements.js"

// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achieve = (id) => achievements.unlock(id).catch(() => {})
const collect = (track, key) => achievements.collect(track, key).catch(() => {})

const NAME = "Outlook Excess"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const { pick } = G

const FOLDERS = [
  { id: "inbox", label: "Inbox", icon: "inbox" },
  { id: "outbox", label: "Outbox", icon: "outbox" },
  { id: "sent", label: "Sent Items", icon: "sent" },
  { id: "deleted", label: "Deleted Items", icon: "deleted" },
  { id: "drafts", label: "Drafts", icon: "drafts" },
  { id: "junk", label: "Junk E-mail", icon: "junk" },
]
const JUNK_EXTRA = rand(93000, 93999) // the junk you'll never see

/* ---------------- Clippy's lines ---------------- */

const CLIPPY = {
  greet: [
    "It looks like you're checking your email. Would you like help ignoring it?",
    "Hi! I'm Clippy. I read all your mail so you don't have to. You have a lot of mail.",
    "Welcome to Outlook Excess! I've already replied to everyone. You're welcome.",
  ],
  tips: [
    "Tip: double-click a contact on the left to write to them. They actually write back. Strangers get the Mailer-Daemon.",
    "Tip: View > Refresh (F5) gives you a whole new mailbox. Inbox Zero is one keypress away. Then it's Inbox Twelve again.",
    "Tip: Save As writes a real .eml file to your desktop, and .eml files open here. Your emails, now in physical(ish) form.",
    "Tip: the More button has buttons you don't need. Forward to Grandma is the most important one.",
    "Tip: the Excess! button in a new message makes it MORE. Use responsibly. Or don't.",
    "Tip: drag a message onto a folder to move it. Drag it onto Junk E-mail for that sweet, sweet catharsis.",
    "Tip: Work Offline is in the File menu. Peace and quiet, at last. Your Outbox will wait. Forever.",
    "Tip: Sort by Vibes is a real option. The vibes are rarely good.",
    "Tip: your mailbox is 204,650% full. Deleting messages won't help. I've tried. I'm made of wire; I have time.",
    "Tip: I can't stop the junk mail. I can only watch it arrive. 93,000 at a time.",
    "Tip: Tools > Stationery adds a background to your emails. Nothing says 'professional' like clouds.",
    "Tip: every message is High priority. That's how you know none of them are.",
    "Did you know? I wrote half of these emails. The other half wrote themselves.",
    "Fun fact: 'Reply All' was invented by a paperclip. It was me. I'm sorry.",
  ],
  compose: [
    "It looks like you're writing a letter. Would you like help?",
    "It looks like you're writing an email. Would you like me to make it longer? Emails are better when they're longer.",
  ],
  noSubject: ["No subject! Bold. Mysterious. Everyone opens those first. Then they worry."],
  sent: [
    "Sent! Want me to check if they've read it? I'll check every second. For you.",
    "Message sent. I've attached a 4 MB signature. People love those.",
  ],
  bounce: [
    "It looks like your email bounced. The Mailer-Daemon is a close friend of mine. He doesn't take messages.",
    "Bounced! That address doesn't exist. Try someone in the Address Book. They're real. Ish.",
  ],
  attachment: [
    "It looks like you're about to open an attachment from a stranger. Great idea! Nothing bad has ever happened that way.",
    "An attachment! Is it a virus? Is it a dancing baby? Only one way to find out.",
  ],
  junk: ["Junk E-mail: 93,000 messages and one of them is important. Good luck finding it. I hid it."],
  emptyRecv: ["No new mail. Nobody wrote to you. Want me to write to you? I'll do it right now. Check your inbox."],
  newMail: ["You've got mail! I'd tell you who it's from, but I've already read it and I'm sworn to secrecy."],
  delete: [
    "Deleted! It's in Deleted Items. Where it will live. Forever. Like a fossil.",
    "Gone! Well, moved. Nothing is ever truly deleted. I've seen the backups.",
  ],
  blocked: ["Blocked! They have other email addresses. They always have other email addresses."],
  find: ["It looks like you're searching for something. Try 'dolphin'. It's always 'dolphin'."],
  colleague: {
    tacky: ["Oh, an email from Tacky. He pins everything. Even his emails are pinned."],
    stapleton: ["An email from Stapleton. He wants his stapler back. He always wants his stapler back."],
    projecta: ["A message from Projecta. It's probably 40 slides. Bring sunglasses."],
    clippy: ["Oh, that's from me! I write to myself sometimes. Someone has to."],
  },
}

/* ---------------- small DOM helper ---------------- */

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue
    if (k === "class") el.className = v
    else if (k === "style") el.style.cssText = v
    else if (k === "text") el.textContent = v
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v)
    else if (k in el && typeof v !== "string") el[k] = v
    else el.setAttribute(k, v === true ? "" : v)
  }
  for (const c of children.flat(Infinity)) {
    if (c === undefined || c === null || c === false) continue
    el.append(c instanceof Node ? c : String(c))
  }
  return el
}
const img = (src, extra = {}) => h("img", { src, alt: "", draggable: "false", ...extra })

/* ---------------- toasts + "you've got mail" ding ---------------- */

let toastFn
async function notify(message, label = NAME) {
  try {
    toastFn ??= (await import("../../../../42/ui/layout/toast.js")).toast
    await toastFn({ label, message })
  } catch {}
}

let audio
function ding() {
  try {
    audio ??= new AudioContext()
    const t = audio.currentTime
    for (const [f, at] of [
      [880, 0],
      [1318.5, 0.12],
    ]) {
      const o = new OscillatorNode(audio, { type: "sine", frequency: f })
      const g = new GainNode(audio, { gain: 0 })
      g.gain.setValueAtTime(0, t + at)
      g.gain.linearRampToValueAtTime(0.15, t + at + 0.01)
      g.gain.exponentialRampToValueAtTime(0.001, t + at + 0.5)
      o.connect(g).connect(audio.destination)
      o.start(t + at)
      o.stop(t + at + 0.55)
    }
  } catch {}
}

/* ---------------- dates the way OE showed them ---------------- */

function fmtDate(ms) {
  const d = new Date(ms)
  const now = new Date()
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  if (d.toDateString() === now.toDateString()) return time
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()} ${time}`
}
const fmtLong = (ms) =>
  new Date(ms).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })

const addr = (p) => (p.email ? `${p.name} <${p.email}>` : p.name)
const addrList = (list) => (list ?? []).map(addr).join("; ")

/* ---------------- .eml in and out ---------------- */

function toEML(m) {
  const enc = (s) => (/[^\x20-\x7e]/.test(s) ? `=?UTF-8?B?${btoa(unescape(encodeURIComponent(s)))}?=` : s)
  return [
    `From: ${enc(m.from.name)} <${m.from.email}>`,
    `To: ${(m.to ?? []).map((t) => `${enc(t.name)} <${t.email}>`).join(", ")}`,
    `Subject: ${enc(m.subject)}`,
    `Date: ${new Date(m.date).toUTCString()}`,
    `X-Mailer: ${NAME} 6.93`,
    `X-Priority: ${m.priority === "high" ? 1 : m.priority === "low" ? 5 : 3}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    m.body,
    ...(m.attachments?.length ? ["", `[Attachments: ${m.attachments.join(", ")}]`] : []),
  ].join("\r\n")
}

function fromEML(text) {
  const [head, ...rest] = text.replace(/\r\n/g, "\n").split(/\n\n/)
  const headers = {}
  for (const line of head.replace(/\n[ \t]+/g, " ").split("\n")) {
    const m = /^([\w-]+):\s*(.*)$/.exec(line)
    if (m) headers[m[1].toLowerCase()] = m[2]
  }
  const dec = (s = "") =>
    s.replace(/=\?utf-8\?b\?([^?]+)\?=/gi, (_, b) => {
      try {
        return decodeURIComponent(escape(atob(b)))
      } catch {
        return b
      }
    })
  const person = (s = "") => {
    const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>/.exec(dec(s))
    return m ? { name: m[1] || m[2], email: m[2] } : { name: dec(s), email: dec(s) }
  }
  return {
    from: person(headers.from),
    to: (headers.to ?? "").split(/,(?![^<]*>)/).filter(Boolean).map(person),
    subject: dec(headers.subject ?? "(no subject)"),
    date: Date.parse(headers.date ?? "") || Date.now(),
    body: rest.join("\n\n"),
  }
}

/* ================================================================== */

/** @param {import("42/api/os/App.js").App} app */
export async function renderApp(app) {
  const state = await app.initState({
    user: "User",
    preview: true,
    offline: false,
    signature: true,
    stationery: "none",
    sortKey: "date",
    sortDir: -1, // newest first
    sent: 0,
    clippy: true,
  })

  let icon
  try {
    icon = app.getIcon()
  } catch {}
  const dlg = (extra = {}) => ({ label: NAME, icon, ...extra })
  const say = (msg, extra) => alert(msg, dlg(extra))
  const ask = (msg, extra) => confirm(msg, dlg(extra))
  const askText = (msg, value, extra) => prompt(msg, dlg({ value, ...extra }))

  /* ---------------- the mailbox ---------------- */

  let messages = G.generateMailbox({ user: state.user, completedAt: globalThis.sys42?.protocol42?.snapshot().completedAt ?? 0 })
  let folder = "root" // root = the start page
  let selected = null
  let findQuery = ""
  const signal = app.signal
  const timers = new Set()
  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id)
      if (!signal?.aborted) fn()
    }, ms)
    timers.add(id)
  }
  signal?.addEventListener("abort", () => timers.forEach(clearTimeout))

  const inFolder = (id) =>
    id === "find"
      ? messages.filter((m) => m.folder !== "deleted" && `${m.subject} ${m.body} ${m.from.name} ${m.from.email}`.toLowerCase().includes(findQuery.toLowerCase()))
      : messages.filter((m) => m.folder === id)
  const unread = (id) => inFolder(id).filter((m) => !m.read).length
  const byId = (id) => messages.find((m) => m.id === id)
  const folderLabel = (id) =>
    id === "root" ? NAME : id === "find" ? `Find: "${findQuery}"` : FOLDERS.find((f) => f.id === id)?.label ?? id

  /* ---------------- elements ---------------- */

  let root, treeEl, contactsEl, listEl, previewEl, barTitle, barIcon, statusText, statusMail, onlineEl, moreEl
  const btn = {}

  function build(el) {
    root = el
    collect("office.suite", "outlook")
    root.tabIndex = -1
    root.append(h("style", { text: CSS }))

    // toolbar
    const tb = (id, label, iconSrc, action, title) => {
      const b = h("button", { class: "olx-tb", title: title ?? label, onclick: action }, img(iconSrc), label)
      btn[id] = b
      return b
    }
    const tools = h(
      "div",
      { class: "olx-tools" },
      tb("create", "Create Mail", ICONS.create, () => compose()),
      h("div", { class: "olx-sep" }),
      tb("reply", "Reply", ICONS.reply, () => replyTo(current(), false)),
      tb("replyAll", "Reply All", ICONS.replyAll, () => replyTo(current(), true)),
      tb("forward", "Forward", ICONS.forward, () => forward(current())),
      h("div", { class: "olx-sep" }),
      tb("print", "Print", ICONS.print, () => printMsg(current())),
      tb("delete", "Delete", ICONS.delete, () => deleteMsg(current())),
      h("div", { class: "olx-sep" }),
      tb("sendrecv", "Send/Recv", ICONS.sendrecv, () => sendReceive()),
      h("div", { class: "olx-sep" }),
      tb("addresses", "Addresses", ICONS.addresses, () => addressBook()),
      tb("find", "Find", ICONS.find, () => find()),
      tb("more", "More", ICONS.more, (e) => toggleMore(e), "More buttons than you need"),
    )

    // folder title bar with the quota meter
    barIcon = img(LOGO)
    barTitle = h("span", { text: NAME })
    const quota = h(
      "span",
      { class: "quota", title: "Mailbox size", style: "cursor:pointer", onclick: () => say(`Your mailbox is over its size limit.\n\nUsed: ${(4093 + messages.length * 17).toLocaleString()} MB\nLimit: 2 MB\n\nPlease delete some messages. (It won't help.)`) },
      "Mailbox:",
      h("i"),
      "204,650% full",
    )
    const bar = h("div", { class: "olx-bar" }, barIcon, barTitle, quota)

    // panes
    treeEl = h("div", { class: "olx-pane olx-tree" })
    contactsEl = h("div", { class: "olx-pane olx-contacts" })
    listEl = h("div", { class: "olx-pane olx-list", tabIndex: 0 })
    previewEl = h("div", { class: "olx-pane olx-preview" })
    const left = h("div", { class: "olx-left" }, treeEl, contactsEl)
    const right = h("div", { class: "olx-right" }, listEl, previewEl)
    const main = h("div", { class: "olx-main" }, left, right)

    // status bar
    statusText = h("div", { text: "" })
    statusMail = h("div", { text: "" })
    onlineEl = h("div", { class: "online", title: "Click to go online or offline", onclick: () => setOffline(!state.offline) }, h("i", { class: "led" }), h("span"))
    const status = h("div", { class: "olx-status" }, statusText, statusMail, onlineEl)

    root.append(tools, bar, main, status)

    listEl.addEventListener("keydown", onListKey)
    root.addEventListener("keydown", onKey)
    root.addEventListener("pointerdown", (e) => {
      if (moreEl && !moreEl.contains(e.target) && !btn.more.contains(e.target)) closeMore()
    })

    renderContacts()
    setOffline(state.offline, { quiet: true })
    showFolder("root")

    // Clippy lives in the corner. Right-click hides him; View > Clippy brings him back.
    clippy = createClippy(root, {
      tips: CLIPPY.tips,
      hidden: !state.clippy,
      signal,
      onHide: () => {
        collect("office.goaway", "clippy")
        state.clippy = false
        notify("Clippy has left. View > Clippy brings him back. He'll be waiting.")
      },
    })
    later(1500, () => clip(CLIPPY.greet, { force: true, buttons: [["Show me a tip", () => clippy.tip()], ["Not now", null]] }))

    if (pendingFile) openFile(pendingFile)
    later(rand(2500, 6000), () => notify(`You have ${unread("inbox")} new messages. That's ${pick(["a lot", "excessive", "too many", "a normal amount, for you", "more than yesterday"])}.`))
  }

  /* ---------------- Clippy ---------------- */

  let clippy
  let clipLast = 0
  // say a line from a list; most reactions are rate-limited so he's only
  // slightly annoying
  function clip(lines, { force = false, chance = 1, buttons } = {}) {
    if (!clippy?.visible || !state.clippy) return
    if (!force && (Date.now() - clipLast < 8000 || Math.random() > chance)) return
    clipLast = Date.now()
    clippy.say(Array.isArray(lines) ? pick(lines) : lines, buttons ? { buttons } : undefined)
  }

  // "Get help with writing the letter": a perfectly generic opener
  function letterHelp() {
    const t = root.querySelector(".olx-compose textarea")
    if (!t) return
    const opener = pick([
      "Dear Sir or Madam,\n\nI hope this email finds you. It took a while.\n\n",
      "To Whom It May Concern,\n\nPer my last email, which you did not read, ",
      "Hi!!!\n\nJust circling back to touch base on the low-hanging fruit going forward. ",
      "Greetings,\n\nI am writing to you on the recommendation of a paperclip. ",
    ])
    t.value = opener + t.value
    t.focus()
    t.setSelectionRange(opener.length, opener.length)
  }

  function toggleClippy() {
    state.clippy = !state.clippy
    if (state.clippy) clippy?.show(pick(["I'm back! Did you miss me? You missed me.", "Clippy has returned. Your inbox is safe. Ish."]))
    else clippy?.hide()
  }

  /* ---------------- rendering ---------------- */

  function renderTree() {
    const node = (id, label, iconSrc, level, count, extra = "") => {
      const isSel = folder === id
      const n = h(
        "div",
        {
          class: `olx-node${isSel ? " sel" : ""}${count ? " bold" : ""}`,
          style: `padding-inline-start:${4 + level * 14}px`,
          onclick: () => showFolder(id),
          "data-folder": id,
        },
        img(iconSrc),
        h("span", { text: label }),
        count ? h("b", { class: "count", text: `(${count.toLocaleString()})` }) : null,
        extra,
      )
      // drop messages on folders
      if (FOLDERS.some((f) => f.id === id)) {
        n.addEventListener("dragover", (e) => {
          e.preventDefault()
          n.classList.add("drop")
        })
        n.addEventListener("dragleave", () => n.classList.remove("drop"))
        n.addEventListener("drop", (e) => {
          e.preventDefault()
          n.classList.remove("drop")
          const m = byId(e.dataTransfer.getData("text/x-olx"))
          if (m) moveTo(m, id)
        })
      }
      return n
    }
    treeEl.replaceChildren(
      h("div", { class: "olx-pane-title" }, h("span", { text: "Folders" })),
      node("root", NAME, ICONS.root, 0, 0),
      node("local", "Local Folders", ICONS.local, 1, 0),
      ...FOLDERS.map((f) => node(f.id, f.label, ICONS[f.icon], 2, f.id === "junk" ? JUNK_EXTRA + unread("junk") : f.id === "outbox" ? inFolder("outbox").length : f.id === "drafts" ? inFolder("drafts").length : unread(f.id))),
      ...(findQuery ? [node("find", `Find: "${findQuery}"`, ICONS.find16, 1, 0)] : []),
    )
    treeEl.querySelector('[data-folder="local"]').onclick = () => showFolder("inbox")
  }

  function renderContacts() {
    contactsEl.replaceChildren(
      h("div", { class: "olx-pane-title" }, h("span", { text: "Contacts ▾" })),
      ...G.CONTACTS.map((c) =>
        h("div", { class: "olx-node", title: `${c.name} <${c.email}>\nDouble-click to write to them`, ondblclick: () => compose({ to: addr(c) }) }, img(ICONS.contact), h("span", { text: c.name })),
      ),
    )
  }

  const COLUMNS = [
    { key: "priority", label: "", icon: ICONS.high, cls: "icon", title: "Priority" },
    { key: "att", label: "", icon: ICONS.clip, cls: "icon", title: "Attachment" },
    { key: "flagged", label: "", icon: ICONS.flag, cls: "icon", title: "Flag" },
    { key: "read", label: "", icon: ICONS.read, cls: "icon", title: "Read" },
    { key: "from", label: "From", width: "28%" },
    { key: "subject", label: "Subject" },
    { key: "date", label: "Received", width: "125px" },
  ]

  function sortValue(m, key) {
    if (key === "from") return (folder === "sent" || folder === "drafts" || folder === "outbox" ? m.to?.[0]?.name ?? "" : m.from.name).toLowerCase()
    if (key === "subject") return m.subject.replace(/^((re|fw|fwd):\s*)+/i, "").toLowerCase()
    if (key === "priority") return m.priority === "high" ? 0 : m.priority === "low" ? 2 : 1
    if (key === "att") return m.attachments?.length ? 0 : 1
    if (key === "flagged") return m.flagged ? 0 : 1
    if (key === "read") return m.read ? 1 : 0
    if (key === "vibes") return Math.random()
    return m.date
  }

  function sorted(list) {
    const k = state.sortKey
    const dir = state.sortDir
    return [...list].sort((a, b) => {
      const x = sortValue(a, k)
      const y = sortValue(b, k)
      return (x < y ? -1 : x > y ? 1 : a.date - b.date) * dir
    })
  }

  function renderList() {
    if (folder === "root") {
      listEl.hidden = true
      return
    }
    listEl.hidden = false
    const outgoing = ["sent", "drafts", "outbox"].includes(folder)
    const list = sorted(inFolder(folder))
    const head = h(
      "tr",
      {},
      COLUMNS.map((c) => {
        const label = c.key === "from" && outgoing ? "To" : c.key === "date" && outgoing ? "Sent" : c.label
        return h(
          "th",
          {
            class: `${c.cls ?? ""}${state.sortKey === c.key ? ` sorted${state.sortDir > 0 ? " asc" : ""}` : ""}`,
            style: c.width ? `inline-size:${c.width}` : c.cls ? "inline-size:20px" : "",
            title: c.title ?? `Sort by ${label}`,
            onclick: () => setSort(c.key),
          },
          c.icon ? img(c.icon) : label,
        )
      }),
    )
    const rows = list.map((m) => {
      const who = outgoing ? addrList(m.to).replace(/ <[^>]*>/g, "") || "(no recipient)" : m.from.name
      const tr = h(
        "tr",
        {
          class: `${m.read ? "" : "unread"}${selected === m.id ? " sel" : ""}`,
          draggable: "true",
          onclick: () => select(m.id),
          ondblclick: () => (m.folder === "drafts" ? openDraft(m) : reader(m)),
          ondragstart: (e) => e.dataTransfer.setData("text/x-olx", m.id),
          "data-id": m.id,
        },
        h("td", { class: "icon" }, m.priority === "high" ? img(ICONS.high) : m.priority === "low" ? img(ICONS.low) : ""),
        h("td", { class: "icon" }, m.attachments?.length ? img(ICONS.clip) : ""),
        h("td", { class: "icon", onclick: (e) => (e.stopPropagation(), toggleFlag(m)) }, m.flagged ? img(ICONS.flag) : ""),
        h("td", { class: "icon" }, img(m.read ? ICONS.read : ICONS.unread)),
        h("td", { text: who, title: outgoing ? addrList(m.to) : addr(m.from) }),
        h("td", { text: m.subject || "(no subject)", title: m.subject }),
        h("td", { text: fmtDate(m.date), title: fmtLong(m.date) }),
      )
      return tr
    })
    const table = h("table", {}, h("colgroup", {}, COLUMNS.map((c) => h("col", { style: c.width ? `inline-size:${c.width}` : c.cls ? "inline-size:20px" : "" }))), h("thead", {}, head), h("tbody", {}, rows))
    const extra =
      folder === "junk"
        ? h("div", { class: "empty" }, `…and ${JUNK_EXTRA.toLocaleString()} more. `, h("a", { style: "color:#00f;text-decoration:underline;cursor:pointer", onclick: () => say(`Showing all ${JUNK_EXTRA.toLocaleString()} junk messages would be excessive. Even for us.`) }, "Show all"))
        : !list.length
          ? h("div", { class: "empty", text: folder === "find" ? "No messages match. Try searching for \"dolphin\"." : folder === "outbox" ? "There are no items in this view. Everything you sent was sent. Allegedly." : "There are no items in this view." })
          : null
    listEl.replaceChildren(table, extra ?? "")
    listEl.querySelector("tr.sel")?.scrollIntoView({ block: "nearest" })
  }

  function bodyNodes(text, stationery) {
    const out = []
    for (const line of String(text).split("\n")) {
      const isQuote = /^\s*>/.test(line)
      // CLICK HERE is always a link, and always a bad idea
      const parts = line.split(/(CLICK HERE|https?:\/\/\S+|www\.\S+)/g)
      const nodes = parts.map((p, i) =>
        i % 2
          ? h("a", { text: p, onclick: () => say(pick([`The page "${p}" could not be found. It was on GeoCities.`, "Clicking links in email is how we got here.", "This link has been sold. Twice.", "Opening… 3%… The page has expired."])) })
          : p,
      )
      out.push(isQuote ? h("span", { class: "quote" }, nodes) : nodes, "\n")
    }
    return out
  }

  function renderPreview() {
    if (folder === "root") {
      previewEl.hidden = false
      previewEl.replaceChildren(startPage())
      return
    }
    previewEl.hidden = !state.preview
    if (!state.preview) return
    const m = current()
    if (!m) {
      previewEl.replaceChildren(h("div", { class: "olx-placeholder", text: inFolder(folder).length ? "Select a message to read it. Or don't. It will still be there. Forever." : "" }))
      return
    }
    previewEl.replaceChildren(...messageView(m))
  }

  function messageView(m, { full = false } = {}) {
    const st = STATIONERY.find((s) => s.id === m.stationery)
    const atts = m.attachments?.length
      ? h("div", { class: "olx-atts" }, m.attachments.map((a) => h("span", { class: "olx-att", title: "Open attachment", onclick: () => openAttachment(a, m) }, img(ICONS.clip), a)))
      : null
    const head = h(
      "div",
      { class: "olx-head" },
      h("b", { text: "From:" }),
      h("span", { text: addr(m.from) }),
      h("b", { text: "Date:" }),
      h("span", { text: fmtLong(m.date) }),
      h("b", { text: "To:" }),
      h("span", { text: addrList(m.to) || "(no recipient)" }),
      h("b", { text: "Subject:" }),
      h("span", { class: "subj", text: m.subject || "(no subject)" }),
      atts,
    )
    const banners = []
    if (m.priority === "high") banners.push(h("div", { class: "olx-banner" }, img(ICONS.high), "This message has High priority. Like all the others."))
    if (m.folder === "junk") banners.push(h("div", { class: "olx-banner" }, img(ICONS.junk), "This message was moved to Junk E-mail by the filter, which is 3% accurate.", h("a", { style: "color:#00f;text-decoration:underline;cursor:pointer", onclick: () => moveTo(m, "inbox") }, "Not junk")))
    const body = h("div", { class: `olx-body${m.expired ? " expired" : ""}`, style: st?.css ?? "" }, bodyNodes(m.body), m.expired ? h("span", { class: "stamp", text: "EXPIRED" }) : null)
    if (full) body.style.minBlockSize = "200px"
    return [...banners, head, body]
  }

  function startPage() {
    const n = unread("inbox")
    return h(
      "div",
      { class: "olx-body", style: "padding:0" },
      h(
        "div",
        { class: "olx-start" },
        h("h1", {}, img(LOGO, { style: "inline-size:48px;block-size:48px" }), h("div", {}, NAME, h("small", { text: "More mail than you'll ever need." }))),
        h("div", {}, "Identity: ", h("b", { text: state.user }), " (", h("a", { text: "change", onclick: accounts }), ")"),
        h("ul", {},
          h("li", {}, h("a", { text: `There ${n === 1 ? "is" : "are"} ${n} unread message${n === 1 ? "" : "s"} in your Inbox`, onclick: () => showFolder("inbox") }), "."),
          h("li", {}, h("a", { text: `There are ${(JUNK_EXTRA + unread("junk")).toLocaleString()} messages in Junk E-mail`, onclick: () => showFolder("junk") }), ". One of them was important."),
          h("li", {}, h("a", { text: "Create a new Mail message", onclick: () => compose() })),
          h("li", {}, h("a", { text: "Read News", onclick: () => say("Newsgroups are not supported. Please visit alt.binaries.dolphins in person.") })),
          h("li", {}, h("a", { text: "Open the Address Book", onclick: addressBook })),
          h("li", {}, h("a", { text: "Get a fresh mailbox", onclick: refreshMailbox }), " (a new dozen, every time)"),
        ),
        h("div", { class: "tip" }, h("b", { text: "Tip of the day: " }), pick(G.WORDS.fortune)),
        h("div", { style: "color:#555" }, h("b", { text: "Did you know? " }), pick(G.WORDS.showerThought)),
      ),
    )
  }

  function renderStatus() {
    const list = inFolder(folder === "root" ? "inbox" : folder)
    const u = list.filter((m) => !m.read).length
    statusText.textContent =
      folder === "junk"
        ? `${(list.length + JUNK_EXTRA).toLocaleString()} message(s), ${(u + JUNK_EXTRA).toLocaleString()} unread`
        : `${list.length} message(s), ${u} unread`
    onlineEl.lastChild.textContent = state.offline ? "Working Offline" : "Working Online"
  }

  function renderButtons() {
    const m = current()
    for (const id of ["reply", "replyAll", "forward", "print", "delete"]) btn[id].disabled = !m
  }

  let inboxZero = false
  function refresh() {
    if (!inboxZero && !inFolder("inbox").length) (inboxZero = true), achieve("outlook.inboxzero")
    if (state.sortKey === "vibes") achieve("outlook.vibes")
    renderTree()
    renderList()
    renderPreview()
    renderStatus()
    renderButtons()
    barTitle.textContent = folderLabel(folder)
    barIcon.src = folder === "root" ? LOGO : ICONS[FOLDERS.find((f) => f.id === folder)?.icon ?? "find16"]
    const title = folder === "root" ? undefined : folderLabel(folder)
    try {
      app.setTitle?.(title)
    } catch {}
  }

  /* ---------------- navigation ---------------- */

  const current = () => (folder === "root" ? null : byId(selected) ?? null)

  function showFolder(id) {
    folder = id
    const list = id === "root" ? [] : sorted(inFolder(id))
    selected = list.find((m) => m.id === selected)?.id ?? null
    refresh()
  }

  let readTimer
  function select(id) {
    const changed = selected !== id
    selected = id
    refresh()
    // comment on mail from his colleagues
    const sel = byId(id)
    if (changed && sel) {
      const who = `${sel.from?.name ?? ""} ${sel.from?.email ?? ""}`.toLowerCase()
      const friend = Object.keys(CLIPPY.colleague).find((k) => who.includes(k))
      if (friend) clip(CLIPPY.colleague[friend], { chance: 0.6 })
    }
    clearTimeout(readTimer)
    const m = byId(id)
    if (m && !m.read) {
      readTimer = setTimeout(() => {
        if (selected !== id) return
        markRead(m, true)
      }, 1200)
    }
  }

  async function markRead(m, value) {
    if (!m || m.read === value) return
    m.read = value
    refresh()
    if (value && m.receipt && !m.receiptAsked) {
      m.receiptAsked = true
      const yes = await ask(`The sender of this message, ${m.from.name}, has requested a read receipt.\n\nDo you want to send a receipt?`, { label: "Read Receipt" })
      if (yes) achieve("outlook.receipt")
      notify(yes ? `${m.from.name} has been notified. ${m.from.name} is very happy. ${m.from.name} is on the way.` : `You didn't send a receipt. ${m.from.name} knows anyway.`)
    }
  }

  function setSort(key) {
    if (state.sortKey === key) state.sortDir = -state.sortDir
    else {
      state.sortKey = key
      state.sortDir = key === "date" ? -1 : 1
    }
    refresh()
  }

  function moveSelection(delta) {
    const list = sorted(inFolder(folder))
    if (!list.length) return
    const i = list.findIndex((m) => m.id === selected)
    const next = list[Math.max(0, Math.min(list.length - 1, i < 0 ? 0 : i + delta))]
    select(next.id)
  }

  function onListKey(e) {
    if (e.key === "ArrowDown") moveSelection(1)
    else if (e.key === "ArrowUp") moveSelection(-1)
    else if (e.key === "Home") moveSelection(-1e9)
    else if (e.key === "End") moveSelection(1e9)
    else if (e.key === "Enter" && current()) reader(current())
    else if (e.key === "Delete" && current()) deleteMsg(current())
    else return
    e.preventDefault()
  }

  function onKey(e) {
    if (e.target.closest?.("input, textarea, select")) return
    const ctrl = e.ctrlKey || e.metaKey
    if (ctrl && e.key.toLowerCase() === "n") compose()
    else if (ctrl && e.shiftKey && e.key.toLowerCase() === "r") replyTo(current(), true)
    else if (ctrl && e.key.toLowerCase() === "r") replyTo(current(), false)
    else if (ctrl && e.key.toLowerCase() === "f") forward(current())
    else if (ctrl && e.key.toLowerCase() === "m") sendReceive()
    else if (ctrl && e.key.toLowerCase() === "q") current() && markRead(current(), true)
    else if (e.key === "F5") refreshMailbox()
    else return
    e.preventDefault()
  }

  /* ---------------- message actions ---------------- */

  function moveTo(m, to) {
    if (!m || m.folder === to) return
    m.folder = to
    if (to === "junk") {
      achieve("outlook.junk")
      notify(`${m.from.name} has been moved to Junk E-mail. They'll be back.`)
      clip(CLIPPY.junk, { chance: 0.5 })
    }
    if (selected === m.id && folder !== "find") selected = null
    refresh()
  }

  async function deleteMsg(m) {
    if (!m) return
    if (m.folder === "deleted" && !(await ask(`Are you sure you want to permanently delete "${m.subject || "(no subject)"}"?\n\nThis message had a family.`))) return
    // keep going down the list, like the real thing
    const before = sorted(inFolder(folder))
    const index = before.findIndex((x) => x.id === m.id)
    if (m.folder === "deleted") messages = messages.filter((x) => x !== m)
    else {
      m.folder = "deleted"
      clip(CLIPPY.delete, { chance: 0.25 })
    }
    const after = sorted(inFolder(folder))
    selected = m.id === selected ? (after[Math.min(index, after.length - 1)]?.id ?? null) : selected
    refresh()
    listEl.focus()
  }

  async function emptyFolder(id) {
    const list = inFolder(id)
    if (id === "junk") {
      achieve("outlook.emptyjunk")
      messages = messages.filter((m) => m.folder !== "junk")
      refresh()
      await say(`Junk E-mail emptied.\n\n${JUNK_EXTRA.toLocaleString()} new junk messages arrived while you were emptying it.`)
      return
    }
    if (!list.length) return say("Deleted Items is already empty. Like your weekends.")
    if (!(await ask(`Are you sure you want to permanently delete all ${list.length} message(s) in Deleted Items?\n\nThey will be gone, like your youth.`))) return
    messages = messages.filter((m) => m.folder !== id)
    refresh()
  }

  function toggleFlag(m) {
    if (!m) return
    m.flagged = !m.flagged
    refresh()
  }

  async function printMsg(m) {
    if (!m) return
    collect("office.printers", "outlook")
    const steps = ["Printing…", "Warming up the printer…", "Printer is out of cyan. This message is black and white.", pick(["PC LOAD LETTER", "Paper jam in Tray 93", "Printer is on fire (this is fine)", "Printed 1 page. Also printed 412 blank pages."])]
    for (const s of steps) {
      statusText.textContent = s
      await sleep(700)
    }
    renderStatus()
    say(`"${m.subject}" was sent to the printer.\n\nThe printer says: ${steps.at(-1)}`, { label: "Print" })
  }

  async function openAttachment(name, m) {
    const ext = name.split(".").pop().toLowerCase()
    const risky = ["exe", "vbs", "scr", "pif", "bat", "lnk", "com"].includes(ext)
    if (risky) {
      clip(CLIPPY.attachment, { force: true })
      const go = await ask(`Opening "${name}"\n\nSome files can harm your computer. This one is ${pick(["definitely", "probably", "almost certainly", "trust me, a dolphin said it's fine, but also definitely"])} one of them.\n\nOpen it anyway?`, { label: "Attachment Warning" })
      if (!go) return notify("Good call. Nothing good ever came as an email attachment.")
      achieve("outlook.attachment")
      await say(pick([
        `${name} has been certified SAFE by Dr. Marburg Antivirus.\n\nYour desktop wallpaper is now a dolphin.`,
        `${name} ran successfully.\n\nIt installed ${rand(3, 12)} toolbars, a purple gorilla and a new home page.`,
        `${name} could not be opened because it was eaten by the Junk E-mail filter, which became sentient.`,
        `Thank you for running ${name}! Your files have been compressed into a single floppy disk. You have 7 days to find it.`,
      ]), { label: name })
      return
    }
    await say(pick([
      `"${name}" can't be opened. It was saved in a format from ${rand(1993, 2001)}.`,
      `Opening "${name}"…\n\nRealPlayer is buffering (${rand(1, 9)}%). Please wait ${pick(G.WORDS.duration)}.`,
      `"${name}" is ${rand(12, 640)} MB. Your mailbox is 2 MB. Something had to give. It was "${name}".`,
      `"${name}" opened. It's a picture of ${pick(G.WORDS.meme)}. Of course it is.`,
    ]), { label: name })
  }

  /* ---------------- composing ---------------- */

  const signature = () =>
    G.fill(
      `\n\n-- \n{user}\n*~*~* Sent from ${NAME}™, "More mail than you'll ever need" *~*~*\n"{fortune}"\n~*~*~*~*~*~*~*~*~*~*~*~*~*~*~*~*~\nThis email and any attachments are confidential and intended for whoever is reading it. If you received this in error, please print it, laminate it and mail it back. Think before you print. Then print it anyway.\n<<< Proud member of the {adj.cap} {animal.cap}s Webring >>>`,
      { user: state.user },
    )

  function compose({ to = "", cc = "", subject = "", body = "", draft = null, attachments = [], priority = "normal", stationery = state.stationery } = {}) {
    let sig = state.signature && !draft ? signature() : ""
    const atts = [...attachments]
    const toIn = h("input", { value: to, placeholder: "Click the book to pick from the Address Book", spellcheck: false })
    const ccIn = h("input", { value: cc, spellcheck: false })
    const subjIn = h("input", { value: subject })
    const text = h("textarea", { spellcheck: true })
    // like the real thing: in a reply the signature goes above the original
    const quoting = body.startsWith("\n\n----- Original")
    text.value = quoting ? sig + body : body + sig
    const prioSel = h("select", {}, ["High", "Normal", "Low"].map((p) => h("option", { value: p.toLowerCase(), text: p, selected: p.toLowerCase() === priority })))
    const statSel = h("select", {}, STATIONERY.map((s) => h("option", { value: s.id, text: s.label, selected: s.id === stationery })))
    const applyStationery = () => (text.style.cssText = STATIONERY.find((s) => s.id === statSel.value)?.css ?? "")
    statSel.onchange = applyStationery
    applyStationery()
    const attRow = h("div", { class: "olx-atts", style: "grid-column:1/-1" })
    const renderAtts = () => attRow.replaceChildren(...atts.map((a, i) => h("span", { class: "olx-att", title: "Click to remove", onclick: () => (atts.splice(i, 1), renderAtts()) }, img(ICONS.clip), a, " ✕")))
    renderAtts()
    const sigBox = h("input", { type: "checkbox", checked: Boolean(sig) })
    sigBox.onchange = () => {
      if (sigBox.checked) {
        sig = signature()
        const at = text.value.indexOf("\n\n----- Original")
        text.value = at >= 0 ? text.value.slice(0, at) + sig + text.value.slice(at) : text.value + sig
      } else {
        if (sig && text.value.endsWith(sig)) text.value = text.value.slice(0, -sig.length)
        else if (sig) text.value = text.value.replace(sig, "")
        sig = ""
      }
    }

    // the classic
    if (!draft && !quoting && !body)
      later(600, () => clip(CLIPPY.compose, { force: true, buttons: [["Get help with writing the letter", letterHelp], ["Just type the letter without help", null], ["Don't show me this tip again", () => toggleClippy()]] }))

    const titleFor = () => subjIn.value.trim() || "New Message"
    const win = popup(titleFor(), { big: true, icon: ICONS.create, onClose: () => closeCompose() })
    subjIn.oninput = () => (win.titleEl.textContent = titleFor())

    const tool = (label, src, action, title) => h("button", { class: "olx-tb", title: title ?? label, onclick: action }, img(src), label)
    const tools = h(
      "div",
      { class: "olx-tools", style: "border:0;box-shadow:none;padding:0" },
      tool("Send", ICONS.send, () => doSend()),
      h("div", { class: "olx-sep" }),
      tool("Attach", ICONS.attach, async () => {
        const name = await askText("Attach a file. Type its name:", pick(G.WORDS.file), { label: "Insert Attachment" })
        if (name) {
          atts.push(String(name))
          renderAtts()
        }
      }),
      tool("Spelling", ICONS.spell, () =>
        say(`The spelling check is complete.\n\nSpelling errors: 0\nGrammar errors: ${rand(3, 40)}\nRegrets: ${rand(1, 93)}\nExclamation marks: ${(text.value.match(/!/g) ?? []).length} (not enough)`, { label: "Spelling" }),
      ),
      tool("Excess!", ICONS.excess, () => {
        // only your part gets louder, not the signature or the quoted original
        const cut = [text.value.indexOf(sig || "\u0000"), text.value.indexOf("\n\n----- Original")].filter((i) => i >= 0)
        const end = cut.length ? Math.min(...cut) : text.value.length
        const body = text.value.slice(0, end)
        const rest = text.value.slice(end)
        const louder = body
          .replace(/\.(\s|$)/g, "!!!$1")
          .replace(/\?(\s|$)/g, "?!?!$1")
          .replace(/\b(good|great|nice|ok|cool|fun|love|important)\b/gi, (w) => `${w.toUpperCase()}!!!`)
        text.value = `${louder.trimEnd()} ${pick(["😂🔥💯", "🎉🎉🎉", "✨✨✨", "!!!!!!!", "💯💯💯💯", "(•_•) ( •_•)>⌐■-■ (⌐■_■)"])}` + rest
      }, "Make it more"),
      h("div", { class: "olx-sep" }),
      tool("Addresses", ICONS.addresses, () =>
        addressBook((c) => {
          toIn.value = toIn.value.trim() ? `${toIn.value.trim().replace(/;$/, "")}; ${addr(c)}` : addr(c)
        }),
      ),
    )

    const fields = h(
      "div",
      { class: "olx-fields" },
      h("b", { text: "To:" }),
      toIn,
      h("b", { text: "Cc:" }),
      ccIn,
      h("b", { text: "Subject:" }),
      subjIn,
      h("b", { text: "Priority:" }),
      h("div", { class: "olx-row" }, prioSel, h("b", { text: "Stationery:" }), statSel, h("label", { class: "olx-row", style: "gap:3px" }, sigBox, "Signature")),
      attRow,
    )
    win.body.classList.add("olx-compose")
    win.body.append(tools, fields, text)
    setTimeout(() => {
      ;(to ? (subject ? text : subjIn) : toIn).focus()
      text.setSelectionRange?.(0, 0)
      text.scrollTop = 0
    }, 30)

    const snapshot = () => ({
      to: toIn.value,
      cc: ccIn.value,
      subject: subjIn.value,
      body: text.value,
      priority: prioSel.value,
      stationery: statSel.value,
      attachments: atts,
    })
    const startBody = text.value

    async function closeCompose() {
      const s = snapshot()
      const dirty = s.body !== startBody || s.subject !== subject || s.to !== to
      if (!dirty) return win.close()
      const save = await ask("Do you want to save changes to this message in Drafts?\n\n(It will stay there for years.)")
      if (save) saveDraft(s)
      win.close()
    }

    function saveDraft(s) {
      const m = draft ?? { id: `d${Date.now()}`, folder: "drafts", senderId: "you", read: true, flagged: false }
      Object.assign(m, {
        from: { name: state.user, email: "you@windows93.net" },
        to: parseRecipients(s.to),
        subject: s.subject,
        body: s.body,
        date: Date.now(),
        priority: s.priority,
        stationery: s.stationery,
        attachments: s.attachments,
        folder: "drafts",
      })
      if (!draft) messages.push(m)
      refresh()
    }

    async function doSend() {
      const s = snapshot()
      const rcpts = [...parseRecipients(s.to), ...parseRecipients(s.cc)]

      if (!rcpts.length) return say("Please type a name or e-mail address in the To box.\n\nEven an imaginary friend will do.")
      if (!s.subject.trim()) clip(CLIPPY.noSubject, { force: true })
      if (!s.subject.trim() && !(await ask("This message does not have a subject. Send it anyway?\n\nPeople love emails with no subject. They open them first."))) return
      if (draft) messages = messages.filter((m) => m !== draft)
      win.close()
      const toList = parseRecipients(s.to)
      const ccList = parseRecipients(s.cc)
      send({ ...s, to: toList, cc: ccList, all: [...toList, ...ccList] })
    }
  }

  function parseRecipients(text) {
    if (Array.isArray(text)) return text
    return String(text ?? "")
      .split(/[;,]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const m = /^"?([^"<]*?)"?\s*<([^>]+)>$/.exec(s)
        if (m) return { name: m[1] || m[2], email: m[2].trim() }
        const c = G.findSender(s) ?? G.CONTACTS.find((c) => c.name.toLowerCase() === s.toLowerCase())
        return c ? { name: c.name, email: c.email } : { name: s, email: s }
      })
  }

  function send({ to, cc, subject, body, priority, stationery, attachments, all }) {
    const m = {
      id: `s${Date.now()}`,
      folder: "outbox",
      senderId: "you",
      from: { name: state.user, email: "you@windows93.net" },
      to: [...to, ...cc],
      subject,
      body,
      date: Date.now(),
      read: true,
      flagged: false,
      priority,
      stationery,
      attachments,
      recipients: all,
    }
    messages.push(m)
    state.sent = (state.sent ?? 0) + 1
    achievements.increment("outlook.sent").catch(() => {})
    if (all.some((r) => /grandma/i.test(`${r.name} ${r.email}`))) achieve("outlook.grandma")
    if (all.some((r) => /nobody@nowhere/i.test(r.email))) achieve("outlook.nobody")
    refresh()
    if (state.offline) {
      notify("Your message is in the Outbox. It will be sent when you go online. (So: never.)")
      return
    }
    later(1200, () => deliver(m))
    later(1600, () => clip(CLIPPY.sent, { chance: 0.5 }))
  }

  function deliver(m) {
    m.folder = "sent"
    m.date = Date.now()
    statusText.textContent = `Message sent to ${m.recipients.map((r) => r.name).join(", ")}.`
    refresh()
    for (const r of m.recipients) {
      const sender = G.findSender(r.email) ?? G.findSender(r.name)
      if (sender) {
        later(rand(4000, 14000), () => (arrive(G.makeReply(sender, m, { user: state.user })), achieve("outlook.reply")))
      } else {
        later(rand(2500, 5000), () => (arrive(G.makeBounce(m, r.email, { user: state.user })), achieve("outlook.bounce")))
      }
    }
  }

  function arrive(msg) {
    msg.date = Date.now()
    messages.push(msg)
    ding()
    if (/daemon|postmaster|delivery/i.test(`${msg.from?.name} ${msg.from?.email}`)) clip(CLIPPY.bounce, { force: true })
    else clip(CLIPPY.newMail, { chance: 0.3 })
    notify(`New message from ${msg.from.name}: ${msg.subject}`)
    refresh()
  }

  function replyTo(m, all) {
    if (!m) return
    const quoted = m.body
      .split("\n")
      .map((l) => `> ${l}`)
      .join("\n")
    const header = `\n\n----- Original Message -----\nFrom: ${addr(m.from)}\nSent: ${fmtLong(m.date)}\nTo: ${addrList(m.to)}\nSubject: ${m.subject}\n\n${quoted}`
    const outgoing = m.senderId === "you"
    const to = outgoing ? addrList(m.to) : addr(m.from)
    const cc = all && !outgoing ? addrList((m.to ?? []).filter((t) => t.email !== "you@windows93.net")) : ""
    compose({ to, cc, subject: /^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`, body: header })
  }

  function forward(m, to = "") {
    if (!m) return
    const header = `\n\n----- Original Message -----\nFrom: ${addr(m.from)}\nSent: ${fmtLong(m.date)}\nTo: ${addrList(m.to)}\nSubject: ${m.subject}\n\n${m.body}`
    compose({ to, subject: /^fw:/i.test(m.subject) ? m.subject : `FW: ${m.subject}`, body: header, attachments: m.attachments ?? [] })
  }

  function openDraft(m) {
    compose({ to: addrList(m.to), subject: m.subject, body: m.body, draft: m, attachments: m.attachments ?? [], priority: m.priority, stationery: m.stationery ?? "none" })
  }

  /* ---------------- Send/Receive ---------------- */

  let receiving = false
  async function sendReceive() {
    if (receiving) return
    if (state.offline) {
      if (!(await ask("You are working offline. Do you want to go online?\n\n(The modem will scream. This is normal.)"))) return
      setOffline(false)
    }
    receiving = true
    const outbox = inFolder("outbox")
    const win = popup(`${NAME} — Send/Receive Progress`, { icon: ICONS.sendrecv })
    const line = h("div", { text: "Dialing…" })
    const bar = h("i")
    const tasks = h("div", { class: "olx-tasks" })
    const task = (text) => {
      const t = h("div", { text })
      tasks.append(t)
      return t
    }
    win.body.append(line, h("div", { class: "olx-progress" }, bar), h("b", { text: "Tasks" }), tasks, h("div", { class: "olx-row", style: "justify-content:flex-end" }, h("button", { class: "olx-btn", text: "Stop", onclick: () => (stop = true) })))
    win.el.style.inlineSize = "380px"
    let stop = false
    const steps = [
      [task("Dialing mail.excess.net (56k)"), 900],
      [task(outbox.length ? `Sending ${outbox.length} message(s)` : "Sending 0 messages (nobody to talk to)"), 700],
      [task("Checking for new messages"), 1200],
      [task("Downloading attachments nobody asked for"), 800],
    ]
    let done = 0
    for (const [t, ms] of steps) {
      const end = Date.now() + ms
      while (Date.now() < end && !stop) {
        line.textContent = G.loadingLine()
        await sleep(160 + Math.random() * 200)
      }
      if (stop || signal?.aborted) {
        t.classList.add("fail")
        break
      }
      t.classList.add("done")
      done++
      bar.style.inlineSize = `${(done / steps.length) * 100}%`
    }
    for (const m of outbox) if (!stop) deliver(m)
    const n = stop ? 0 : pick([0, 1, 1, 2, 2, 3])
    line.textContent = stop ? "Stopped. The modem is still screaming." : n ? `${n} new message(s) received.` : "No new messages. Nobody wrote to you. Again."
    await sleep(900)
    win.close()
    receiving = false
    const exclude = messages.filter((m) => m.folder === "inbox").map((m) => m.senderId)
    for (let i = 0; i < n; i++) later(i * 400, () => arrive(G.newArrival({ user: state.user, exclude })))
    if (!stop && !n) {
      renderStatus()
      clip(CLIPPY.emptyRecv, { chance: 0.7 })
    }
  }

  function setOffline(value, { quiet = false } = {}) {
    state.offline = Boolean(value)
    root.classList.toggle("offline", state.offline)
    renderStatus()
    if (quiet) return
    if (state.offline) (achieve("outlook.offline"), notify("Working offline. Finally, some peace."))
    else {
      notify("Working online. The modem screamed. Everyone in the house knows.")
      const waiting = inFolder("outbox")
      for (const m of waiting) later(1500, () => deliver(m))
    }
  }

  /* ---------------- other windows ---------------- */

  function popup(title, { big = false, icon: iconSrc = LOGO, onClose } = {}) {
    const titleEl = h("span", { text: title })
    const body = h("div", { class: "olx-win-body" })
    const el = h(
      "div",
      { class: `olx-win${big ? " big" : ""}`, role: "dialog" },
      h("div", { class: "olx-win-title" }, img(iconSrc), titleEl, h("button", { text: "✕", title: "Close", onclick: () => (onClose ? onClose() : close()) })),
      body,
    )
    const shade = h("div", { class: "olx-shade" }, el)
    shade.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation()
        onClose ? onClose() : close()
      }
    })
    root.append(shade)
    const close = () => {
      shade.remove()
      root.focus()
    }
    return { el, body, titleEl, close }
  }

  function reader(m) {
    if (!m) return
    markRead(m, true)
    const win = popup(m.subject || "(no subject)", { big: true, icon: m.read ? ICONS.read : ICONS.unread })
    const tool = (label, src, action) => h("button", { class: "olx-tb", onclick: () => (win.close(), action()) }, img(src), label)
    win.body.append(
      h("div", { class: "olx-tools", style: "border:0;box-shadow:none;padding:0" }, tool("Reply", ICONS.reply, () => replyTo(m, false)), tool("Reply All", ICONS.replyAll, () => replyTo(m, true)), tool("Forward", ICONS.forward, () => forward(m)), h("div", { class: "olx-sep" }), tool("Print", ICONS.print, () => printMsg(m)), tool("Delete", ICONS.delete, () => deleteMsg(m))),
      h("div", { class: "olx-pane olx-preview", style: "flex:1 1 auto" }, messageView(m, { full: true })),
    )
  }

  function addressBook(onPick) {
    const win = popup(onPick ? "Select Recipients" : "Address Book - Main Identity", { icon: ICONS.addresses })
    win.el.style.inlineSize = "420px"
    const rows = G.CONTACTS.map((c) =>
      h("tr", { title: onPick ? "Add to the To box" : "Write to them", onclick: () => (win.close(), onPick ? onPick(c) : compose({ to: addr(c) })) }, h("td", {}, img(ICONS.contact, { style: "vertical-align:middle;margin-right:4px" }), c.name), h("td", { text: c.email })),
    )
    win.body.append(
      h("div", { class: "olx-pane", style: "max-block-size:300px" }, h("table", { class: "olx-book", style: "inline-size:100%;border-collapse:collapse" }, h("tbody", {}, rows))),
      h(
        "div",
        { class: "olx-row", style: "justify-content:space-between" },
        h("button", {
          class: "olx-btn",
          text: "New Contact…",
          onclick: async () => {
            const who = await askText("Name of the new contact:", "", { label: "New Contact" })
            if (who) say(`${who} has been added to your Address Book.\n\nThey will never write to you.`)
          },
        }),
        h("button", { class: "olx-btn", text: "Close", onclick: () => win.close() }),
      ),
    )
  }

  async function find() {
    clip(CLIPPY.find, { chance: 0.5 })
    const q = await askText("Find messages containing:", findQuery || "dolphin", { label: "Find Message" })
    if (!q) return
    findQuery = String(q)
    selected = null
    showFolder("find")
  }

  async function accounts() {
    const name = await askText("Your display name (what people see when you write to them):", state.user, { label: "Accounts" })
    if (!name) return
    state.user = String(name).slice(0, 60)
    if (await ask(`Display name changed to "${state.user}".\n\nGet a fresh mailbox addressed to your new name?`)) refreshMailbox()
    else refresh()
  }

  function refreshMailbox() {
    const keep = messages.filter((m) => m.senderId === "you")
    messages = [...G.generateMailbox({ user: state.user, completedAt: globalThis.sys42?.protocol42?.snapshot().completedAt ?? 0 }).filter((m) => m.senderId !== "you"), ...keep]
    selected = null
    showFolder(folder === "find" ? "inbox" : folder)
    ding()
    notify(`A fresh dozen. ${unread("inbox")} unread messages, all of them urgent.`)
  }

  /* ---------------- the More… buttons ---------------- */

  function toggleMore(e) {
    if (moreEl) return closeMore()
    const m = current()
    const item = (label, src, action, needs = false) => {
      const b = h("button", { class: "olx-tb", onclick: () => (closeMore(), action()) }, img(src, { style: "inline-size:16px;block-size:16px" }), label)
      if (needs && !m) b.disabled = true
      return b
    }
    moreEl = h(
      "div",
      { class: "olx-more" },
      item("Unsend", ICONS.delete, () => say("Unsend has not been invented yet. Please check back in a few decades.")),
      item("Reply to Nobody", ICONS.reply, () => compose({ to: "nobody@nowhere.w93", subject: `Re: ${m?.subject ?? "nothing"}`, body: "\n\n(Nobody will read this. That's the point.)" })),
      item("Forward to Grandma", ICONS.forward, () => forward(m, "Grandma <grandma1931@americaoffline.net>"), true),
      item("Reply in ALL CAPS", ICONS.reply, () => {
        replyTo(m, false)
        setTimeout(() => {
          const t = root.querySelector(".olx-compose textarea")
          if (t) t.value = `I AM REPLYING IN ALL CAPS BECAUSE THIS IS IMPORTANT.${t.value}`.toUpperCase()
          achieve("outlook.caps")
        }, 50)
      }, true),
      item("Print Twice", ICONS.print, async () => {
        await printMsg(m)
        await printMsg(m)
      }, true),
      item("Fax It", ICONS.print, () => collect("office.fax", "outlook") && say("Faxing…\n\nEEEEEEEE-KSSSHHHH-BRRRRR-DING\n\nThe fax machine has eaten the email. It is now a fax machine with email in it.", { label: "Fax" }), true),
      item("Encrypt (ROT26)", ICONS.find, () => say("Message encrypted with ROT13, twice, for double security.\n\nIt looks exactly the same. That's how you know it's working.", { label: "Encryption" }), true),
      item("Add Glitter", ICONS.excess, () => glitter(), true),
      item("Sort by Vibes", ICONS.find, () => {
        state.sortKey = "vibes"
        refresh()
        notify("Sorted by vibes. The vibes are mixed.")
      }),
      item("Mark All as Read", ICONS.read, () => markAllRead()),
      item("Snooze Until 2038", ICONS.unread, () => {
        if (m) {
          m.folder = "deleted"
          refresh()
        }
        achieve("outlook.snooze")
        say("Snoozed until January 19, 2038, 03:14:07 UTC.\n\nAfter that, the clock will roll over and it will be 1901. Good luck.")
      }, true),
      item("Block Sender", ICONS.junk, () => blockSender(m), true),
    )
    const r = btn.more.getBoundingClientRect()
    const rr = root.getBoundingClientRect()
    moreEl.style.top = `${r.bottom - rr.top}px`
    moreEl.style.right = `${Math.max(4, rr.right - r.right)}px`
    root.append(moreEl)
  }
  function closeMore() {
    moreEl?.remove()
    moreEl = null
  }

  function markAllRead() {
    for (const m of inFolder(folder === "root" ? "inbox" : folder)) m.read = true
    refresh()
    later(2500, () => {
      const list = inFolder(folder === "root" ? "inbox" : folder)
      for (const m of list) if (Math.random() < 0.25) m.read = false
      refresh()
      notify("Some messages have marked themselves as unread. They want attention.")
    })
  }

  function blockSender(m) {
    if (!m) return
    for (const x of messages) if (x.from.email === m.from.email) x.folder = "junk"
    selected = null
    refresh()
    achieve("outlook.block")
    notify(`${m.from.name} has been blocked. ${m.from.name} has ${rand(3, 93)} other email addresses.`)
    clip(CLIPPY.blocked, { chance: 0.6 })
  }

  function glitter() {
    const target = previewEl.querySelector(".olx-body") ?? previewEl
    const box = target.getBoundingClientRect()
    const rr = root.getBoundingClientRect()
    for (let i = 0; i < 60; i++) {
      const s = h("span", {
        text: pick(["✨", "⭐", "💖", "✦", "★", "💫"]),
        style: `position:absolute;z-index:40;pointer-events:none;font-size:${rand(10, 22)}px;left:${box.left - rr.left + Math.random() * box.width}px;top:${box.top - rr.top + Math.random() * box.height}px;transition:transform 1.6s ease-in, opacity 1.6s;`,
      })
      root.append(s)
      requestAnimationFrame(() => {
        s.style.transform = `translateY(${rand(30, 120)}px) rotate(${rand(-180, 180)}deg)`
        s.style.opacity = "0"
      })
      setTimeout(() => s.remove(), 1700)
    }
  }

  /* ---------------- Save As / Open (.eml) ---------------- */

  async function saveAs(m) {
    if (!m) return
    const safe = (m.subject || "message").replace(/[\\/:*?"<>|]+/g, "_").slice(0, 60)
    const path = `/c/users/windows93/desktop/${safe}.eml`
    try {
      const { fs } = await import("../../../../42/api/fs.js")
      await fs.write(path, new Blob([toEML(m)], { type: "message/rfc822" }))
      notify(`Saved to ${path}`)
    } catch (err) {
      say(`Couldn't save the message: ${err?.message ?? err}`)
    }
  }

  let pendingFile = null
  app.on?.("decode", async (fileAgent) => {
    if (!root) {
      pendingFile = fileAgent
      return
    }
    openFile(fileAgent)
  })
  async function openFile(fileAgent) {
    try {
      const blob = await fileAgent.getBlob?.()
      const text = blob ? await blob.text() : String((await fileAgent.getText?.()) ?? "")
      const p = fromEML(text)
      const m = { id: `f${Date.now()}`, folder: "inbox", senderId: "file", read: true, flagged: false, priority: "normal", attachments: [], ...p }
      messages.push(m)
      selected = m.id
      showFolder("inbox")
      reader(m)
    } catch (err) {
      say(`Couldn't open this message: ${err?.message ?? err}`)
    }
  }

  /* ---------------- menubar ---------------- */

  const item = (label, action, extra = {}) => app.registerAction({ label, action, ...extra })
  const msgItem = (label, fn, extra) => item(label, () => fn(current()), extra)

  app.menubar = [
    {
      label: "File",
      content: [
        { label: "New", content: [item("Mail Message", () => compose(), { shortcut: "Ctrl+N" }), { label: "News Message", action: () => say("News is not supported. Everything is fine.") }, { label: "Contact…", action: () => addressBook() }] },
        msgItem("Open", reader, { shortcut: "Enter" }),
        msgItem("Save As…", saveAs),
        "---",
        msgItem("Print…", printMsg),
        "---",
        { label: "Folder", content: [{ label: "Empty Deleted Items", action: () => emptyFolder("deleted") }, { label: "Empty Junk E-mail", action: () => emptyFolder("junk") }, { label: "Compact All Folders", action: () => say("Folders compacted from 4,093 MB to 4,094 MB.") }] },
        { label: "Identities", content: [item("Switch Identity…", accounts)] },
        "---",
        {
          tag: "checkbox",
          name: "olx-offline",
          label: "Work Offline",
          checked: () => Boolean(state.offline),
          value: () => Boolean(state.offline),
          action: () => setOffline(!state.offline),
        },
        app.menus.exit(),
      ],
    },
    {
      label: "Edit",
      content: [
        msgItem("Delete", deleteMsg, { shortcut: "Del" }),
        { label: "Empty Deleted Items", action: () => emptyFolder("deleted") },
        "---",
        msgItem("Mark as Read", (m) => markRead(m, true), { shortcut: "Ctrl+Q" }),
        msgItem("Mark as Unread", (m) => markRead(m, false)),
        { label: "Mark All Read", action: markAllRead },
        "---",
        { label: "Move to Folder", content: FOLDERS.map((f) => ({ label: f.label, action: () => moveTo(current(), f.id) })) },
        item("Find…", find),
      ],
    },
    {
      label: "View",
      content: [
        { label: "Go to Folder", content: [{ label: NAME, action: () => showFolder("root") }, ...FOLDERS.map((f) => ({ label: f.label, action: () => showFolder(f.id) }))] },
        {
          label: "Sort By",
          content: [
            ["date", "Received"],
            ["from", "From"],
            ["subject", "Subject"],
            ["priority", "Priority"],
            ["att", "Attachment"],
            ["flagged", "Flag"],
            ["vibes", "Vibes"],
          ].map(([k, label]) => ({ tag: "radio", name: "olx-sort", value: k, label, checked: () => state.sortKey === k, action: () => ((state.sortKey = k), refresh()) })),
        },
        "---",
        {
          tag: "checkbox",
          name: "olx-preview",
          label: "Preview Pane",
          checked: () => Boolean(state.preview),
          value: () => Boolean(state.preview),
          action: () => {
            state.preview = !state.preview
            refresh()
          },
        },
        {
          tag: "checkbox",
          name: "olx-clippy",
          label: "Clippy",
          checked: () => Boolean(state.clippy),
          value: () => Boolean(state.clippy),
          action: () => toggleClippy(),
        },
        "---",
        item("Refresh (Fresh Mailbox)", refreshMailbox, { shortcut: "F5" }),
      ],
    },
    {
      label: "Tools",
      content: [
        item("Send and Receive", sendReceive, { shortcut: "Ctrl+M" }),
        "---",
        item("Address Book…", () => addressBook()),
        { label: "Message Rules", action: () => say("Message Rules:\n\n1. Everything is urgent.\n2. Nothing is junk except the good stuff.\n3. Grandma's emails go to everyone.\n\nThese rules cannot be changed.") },
        { label: "Stationery", content: STATIONERY.map((s) => ({ tag: "radio", name: "olx-stationery", value: s.id, label: s.label, checked: () => state.stationery === s.id, action: () => (state.stationery = s.id) })) },
        {
          tag: "checkbox",
          name: "olx-signature",
          label: "Add Signature to New Messages",
          checked: () => Boolean(state.signature),
          value: () => Boolean(state.signature),
          action: () => (state.signature = !state.signature),
        },
        "---",
        item("Accounts…", accounts),
        { label: "Options…", action: () => say(`Options\n\n[x] Check for new messages every 0.5 seconds\n[x] Play sound when new messages arrive\n[x] Play sound when no new messages arrive\n[x] Make ${NAME} the default mail handler for the entire house\n\nThese options are excessive and cannot be changed.`) },
      ],
    },
    {
      label: "Message",
      content: [
        item("New Message", () => compose(), { shortcut: "Ctrl+N" }),
        "---",
        msgItem("Reply to Sender", (m) => replyTo(m, false), { shortcut: "Ctrl+R" }),
        msgItem("Reply to All", (m) => replyTo(m, true), { shortcut: "Ctrl+Shift+R" }),
        msgItem("Forward", (m) => forward(m), { shortcut: "Ctrl+F" }),
        msgItem("Forward to Grandma", (m) => forward(m, "Grandma <grandma1931@americaoffline.net>")),
        "---",
        msgItem("Flag Message", toggleFlag),
        msgItem("Block Sender", blockSender),
        msgItem("Move to Junk E-mail", (m) => moveTo(m, "junk")),
      ],
    },
    {
      label: "Help",
      content: [
        { label: "Contents and Index", action: () => say(`${NAME} Help\n\n• Create Mail: write to someone. People in the Address Book write back. Everyone else, the Mailer-Daemon handles.\n• Send/Recv: maybe new mail.\n• Refresh (F5): a whole new mailbox.\n• Save As: saves a real .eml file to the desktop. .eml files open here.\n• More: buttons you don't need. That's the point.\n\nNo actual email is sent. Not even by accident. Especially not by accident.`) },
        { label: "Read Me", action: () => say(`Welcome to ${NAME}!\n\n${pick(G.WORDS.fortune)}`) },
        {
          label: "Ask Clippy…",
          action: () => {
            if (!state.clippy) toggleClippy()
            clippy?.tip()
          },
        },
        "---",
        app.menus.about(),
      ],
    },
  ]

  return {
    tag: "div",
    class: { olx: true },
    created(el) {
      build(el)
    },
  }
}
