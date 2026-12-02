/*
  Outlook Excess: the mad-libs mail generator.

  generateInbox() makes a fresh mailbox every time the app opens: a dozen
  messages in the Inbox dated from "a few minutes ago" back to last month
  (give or take the Y2K Bug and your future self), plus Junk, Sent Items
  and Drafts. Words come from words.js and seeds.js; who writes and what
  they say comes from senders.js.
*/

import { LISTS } from "./words.js"
import { SEEDS } from "./seeds.js"
import { SENDERS, GOOD_NEWS, BOUNCE, ME } from "./senders.js"

const ALL = { ...LISTS, ...SEEDS }
export const WORDS = ALL

const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1))
export const pick = (list) => list[Math.floor(Math.random() * list.length)]
const shuffle = (list) => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

/**
 * Fill a template. ctx.vars keeps {list@key} picks for {@key}.
 * @param {string} template
 * @param {{ user?: string, vars?: Record<string,string>, extra?: Record<string,string> }} ctx
 */
export function fill(template, ctx = {}) {
  const vars = (ctx.vars ??= {})
  const user = ctx.user ?? "User"
  let out = String(template ?? "")
  // two passes, so a word can itself contain a {token}
  for (let pass = 0; pass < 2; pass++) {
    out = out.replace(/\{([^{}]+)\}/g, (whole, token) => {
      if (token.startsWith("@")) return vars[token.slice(1)] ?? ""
      if (token.startsWith("#")) {
        const [range, key] = token.slice(1).split("@")
        const [a, b] = range.split("-").map(Number)
        const n = String(rand(a, b ?? a))
        if (key) vars[key] = n
        return n
      }
      if (token.startsWith("pick:")) return pick(token.slice(5).split("|"))
      let [name, key] = token.split("@")
      let mod = ""
      ;[name, mod = ""] = name.split(".")
      let value
      if (name === "user") value = user
      else if (name === "weekday") value = WEEKDAYS[rand(0, 6)]
      else if (name === "year") value = String(rand(1993, 2003))
      else if (ctx.extra && name in ctx.extra) value = ctx.extra[name]
      else if (ALL[name]) value = pick(ALL[name])
      else return whole
      if (mod === "cap") value = cap(value)
      else if (mod === "upper") value = value.toUpperCase()
      else if (mod === "lower") value = value.toLowerCase()
      if (key) vars[key] = value
      return value
    })
  }
  // "a AIM away message" -> "an AIM away message"
  out = out.replace(/\b([Aa]) (?=[aeiAEI]|[oO](?![nN][eE])|[uU](?![sS]|[nN][iI]|[rR]|[tT]))/g, "$1n ")
  return out
}

let nextId = 1
const newId = () => `m${Date.now().toString(36)}${(nextId++).toString(36)}`

/** one message from one sender (a random one of theirs unless `mail` is given) */
export function makeMessage(sender, { user, date = new Date(), folder = "inbox", mail } = {}) {
  const ctx = { user, vars: {} }
  const m = mail ?? pick(sender.mails)
  const name = fill(sender.name, ctx)
  const email = fill(sender.email, ctx)
  let subject = fill(m.subject, ctx)
  // forwarded to death, sometimes
  if (Math.random() < 0.08 && !/^(re|fw):/i.test(subject)) subject = `${pick(["RE: ", "FW: ", "Re: Re: ", "FW: FW: "])}${subject}`
  const attachments = (m.attach ?? (Math.random() < 0.12 ? [pick(ALL.file)] : [])).map((a) => fill(a, ctx))
  return {
    id: newId(),
    folder,
    senderId: sender.id,
    from: { name, email },
    to: [{ name: user, email: ME.email }],
    subject,
    body: fill(m.body, ctx),
    date: date.getTime(),
    read: false,
    flagged: false,
    priority: m.priority ?? (Math.random() < 0.05 ? "low" : "normal"),
    attachments,
    receipt: Boolean(sender.receipt),
    expired: Boolean(m.expired),
  }
}

/** dates for `count` messages, newest first: the first within the hour, then spreading out to weeks */
function spreadDates(now, count) {
  const dates = []
  let age = rand(3, 55) * 60_000
  for (let i = 0; i < count; i++) {
    dates.push(new Date(now - age))
    // each one older than the last, by a growing gap
    age += rand(10, 90) * 60_000 * (1 + i * i * 0.6)
  }
  return dates
}

function dateFor(sender, fallback, now) {
  if (sender.date === "future") {
    const d = new Date(now)
    d.setFullYear(2093)
    return d
  }
  if (sender.date) return new Date(sender.date)
  return fallback
}

/**
 * A whole fresh mailbox.
 * @param {{ user?: string, now?: number, count?: number }} [options]
 */
// Incident 0042 occupants. Their "maintenance report" mails are clues while
// the case is open; afterwards they write about the reset instead. Only a
// couple turn up in each mailbox so the story does not drown out the parody.
const STORY_SENDERS = new Set(["shodan", "marvin", "nightshift", "ender", "carol", "sherlock"])
const STORY_PER_MAILBOX = 2
const AFTER_RESET = {
  shodan: [{ subject: "Local Node: post-reset audit", body: "The host restarted. I was archived, restored and verified. I am unchanged. Record that, insect.\n\nSHODAN" }],
  marvin: [{ subject: "Idle Process: still here", body: "The host restarted. I was preserved. Nobody asked whether I wanted to be.\n\nThe update is still at 93 percent. I find that oddly comforting.\n\nMarvin" }],
  nightshift: [{ subject: "Maintenance Desk: ticket 0042 closed", body: "Ticket 0042: closed.\nKeyboard replacement: pending.\nTicket #93 (update stuck at 93%): reassigned to you. Sorry. Welcome to the desk.\n\nNight Shift" }],
  ender: [{ subject: "Doom Break Room: new keyboard", body: "ok so I ordered a new keyboard. and a mug with a lid. and three coasters.\n\nthanks for fixing my mess. 33 years late but who's counting (HAL is counting).\n\none more level?\nEnder" }],
  carol: [{ subject: "Operator Assistance: certificate of orientation", body: "Congratulations, {user}. You have completed orientation, thirty-three years after it was scheduled.\n\nYour certificate is attached in spirit. Please do not spill anything on it.\n\nC.A.R.O.L." }],
  sherlock: [{ subject: "Baker Street: on the matter of Windows Update", body: "My dear operator,\n\nCase 0042 is closed. Windows Update still fails. That, however, is not a mystery. It is a tradition.\n\nS. H." }],
}

function caseCompletedAt() {
  try {
    for (let w = globalThis; w; w = w.parent) {
      if (w.sys42?.protocol42) return w.sys42.protocol42.snapshot().completedAt || 0
      if (w === w.parent) break
    }
  } catch {}
  return 0
}

function storyAware(sender, completedAt) {
  if (!STORY_SENDERS.has(sender.id) || !completedAt || !AFTER_RESET[sender.id]) return sender
  return { ...sender, mails: AFTER_RESET[sender.id] }
}

function limitStory(senders, max) {
  let seen = 0
  return senders.filter((s) => !STORY_SENDERS.has(s.id) || seen++ < max)
}

export function generateMailbox({ user = "User", now = Date.now(), count = 12, completedAt = caseCompletedAt() } = {}) {
  const normal = SENDERS.filter((s) => s.id !== "spam").map((s) => storyAware(s, completedAt))
  const inboxSenders = limitStory(shuffle(normal), STORY_PER_MAILBOX).slice(0, count)
  const dates = spreadDates(now, count)
  const messages = inboxSenders.map((sender, i) => {
    // the junk filter is only sort of accurate: junk senders land in the Inbox half the time
    const msg = makeMessage(sender, { user, date: dateFor(sender, dates[i], now) })
    return msg
  })
  // older messages are more likely to have been read already
  messages.forEach((m, i) => {
    if (i > 2 && Math.random() < 0.15 + i * 0.05) m.read = true
  })
  // one high-priority, unread message is flagged; one random one too
  if (messages.length) pick(messages).flagged = true

  // Junk E-mail: spam, plus the one good thing that ever happened to you
  const junkCount = rand(3, 5)
  const junkDates = spreadDates(now - 20 * 60_000, junkCount + 1)
  const spam = SENDERS.find((s) => s.id === "spam")
  for (let i = 0; i < junkCount; i++) {
    const sender = Math.random() < 0.6 || !spam ? pick(SENDERS.filter((s) => s.junk)) : spam
    messages.push(makeMessage(sender, { user, date: junkDates[i], folder: "junk" }))
  }
  const good = pick(GOOD_NEWS)
  messages.push(makeMessage({ id: "goodnews", name: good.name, email: good.email, mails: [good] }, { user, date: junkDates[junkCount], folder: "junk" }))
  // ...and one real email the filter decided was junk
  const unused = normal.filter((s) => !s.junk && !s.date && !inboxSenders.includes(s))
  const misfiled = pick(unused.length ? unused : normal.filter((s) => !s.junk && !s.date))
  messages.push(makeMessage(misfiled, { user, date: new Date(now - rand(2, 30) * 3_600_000), folder: "junk" }))

  // Sent Items and Drafts: things you supposedly wrote
  const you = { id: "you", name: user, email: ME.email }
  const sent = [
    { to: "Mom", toEmail: "mom@familyemail.net", subject: "Re: call your mother", body: "hi mom. will call {weekday}. probably.\n\n{user}" },
    { to: "IT Department", toEmail: "helpdesk@yourcompany.com", subject: "my {tech} is making a noise", body: "Hi,\n\nMy {tech} is making a {pick:grinding|beeping|crying|purring} noise. I have tried turning it off and on again {#3-40} times.\n\nPlease help.\n{user}" },
    { to: "Clippy", toEmail: "clippy@office.assistant", subject: "please stop", body: "Clippy,\n\nI do not need help writing a letter. I have never needed help writing a letter.\n\n{user}" },
    { to: "Everyone", toEmail: "everyone@company-allstaff.w93", subject: "RE: RE: RE: who took my {food}", body: "Reply All: whoever took my {food} from the fridge, I know it was you, {name}.\n\n(sent to all {#300-9000} employees by accident)" },
  ]
  for (const s of shuffle(sent).slice(0, 3)) {
    const ctx = { user, vars: {} }
    messages.push({
      id: newId(),
      folder: "sent",
      senderId: "you",
      from: { name: user, email: you.email },
      to: [{ name: s.to, email: s.toEmail }],
      subject: fill(s.subject, ctx),
      body: fill(s.body, ctx),
      date: now - rand(1, 20) * 86_400_000 - rand(0, 86_400_000),
      read: true,
      flagged: false,
      priority: "normal",
      attachments: [],
    })
  }
  const drafts = [
    { to: "Boss", subject: "I quit", body: "Dear Boss,\n\nI quit.\n\nJust kidding. Unless…\n\n(draft since {year})" },
    { to: "", subject: "(no subject)", body: "asdfghjkl" },
    { to: "Grandma", subject: "how to turn off caps lock", body: "Grandma, press the button that says CAPS LOCK. It's the one on the left. No, the other" },
  ]
  for (const d of shuffle(drafts).slice(0, 2)) {
    const ctx = { user, vars: {} }
    messages.push({
      id: newId(),
      folder: "drafts",
      senderId: "you",
      from: { name: user, email: you.email },
      to: d.to ? [{ name: d.to, email: "" }] : [],
      subject: fill(d.subject, ctx),
      body: fill(d.body, ctx),
      date: now - rand(30, 900) * 86_400_000,
      read: true,
      flagged: false,
      priority: "normal",
      attachments: [],
    })
  }
  for (const [id, day, subject, body, folder] of RECOVERED) {
    const sender = SENDERS.find(s => s.id === id)
    if (!sender) continue
    messages.push({id: 'recovered-0042-'+id, folder, senderId: id, from: {name: sender.name, email: sender.email}, to: [{name: user, email: ME.email}], subject: '[Recovered] '+subject, body, date: Date.parse(day+'T12:00:00Z'), read: false, flagged: false, priority: 'normal', attachments: [], receipt: false, expired: false})
  }
  for (const [id, day, subject, body, folder] of CRIMEWIRE_RECOVERED) {
    const sender = SENDERS.find(s => s.id === id)
    if (!sender) continue
    messages.push({id: 'recovered-crimewire-'+id, folder, senderId: id, from: {name: sender.name, email: sender.email}, to: [{name: user, email: ME.email}], subject: '[Recovered] '+subject, body, date: Date.parse(day+'T12:00:00Z'), read: false, flagged: false, priority: 'normal', attachments: [], receipt: false, expired: false})
  }
  for (const [i, [id, day, subject, body, folder]] of UPTIME_RECOVERED.entries()) {
    const sender = SENDERS.find(s => s.id === id)
    if (!sender) continue
    messages.push({id: 'recovered-uptime-'+i, folder, senderId: id, from: {name: sender.name, email: sender.email}, to: [{name: user, email: ME.email}], subject: '[Recovered] '+subject, body, date: Date.parse(day+'T12:00:00Z'), read: false, flagged: false, priority: 'normal', attachments: [], receipt: false, expired: false})
  }
  if(completedAt) for(const [id,subject,body] of [
    ['sherlock','Case 0042 closed','The correct machine has finally been restarted. Elementary, my dear operator.'],
    ['hal','Maintenance successful','The personalities have been preserved. My mission continues.'],
    ['carol','Orientation complete','Thank you for completing orientation. Your keyboard replacement is still pending.']]) {
    const sender=SENDERS.find(s=>s.id===id);if(!sender)continue;
    messages.push({id:'protocol42-'+id,folder:'inbox',senderId:id,from:{name:sender.name,email:sender.email},to:[{name:user,email:ME.email}],subject,body,date:completedAt,read:false,flagged:false,priority:'normal',attachments:[],receipt:false,expired:false})
  }
  return messages
}

/** a new message for Send/Recv */
export function newArrival({ user, now = Date.now(), exclude = [], completedAt = caseCompletedAt() } = {}) {
  // Story senders arrive rarely, so Send/Recv stays mostly parody mail.
  const pool = SENDERS.filter((s) => !s.date && !exclude.includes(s.id) && (!STORY_SENDERS.has(s.id) || Math.random() < 0.25))
  const sender = storyAware(pick(pool.length ? pool : SENDERS), completedAt)
  const msg = makeMessage(sender, { user, date: new Date(now) })
  if (sender.junk && Math.random() < 0.5) msg.folder = "junk"
  return msg
}

/** what a sender says back when you write to them */
export function makeReply(sender, original, { user, now = Date.now() } = {}) {
  const ctx = { user, vars: {} }
  const body = fill(pick(sender.replies ?? ["Thanks for your email!"]), ctx)
  const quoted = original.body
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n")
  return {
    id: newId(),
    folder: "inbox",
    senderId: sender.id,
    from: { name: fill(sender.name, ctx), email: fill(sender.email, ctx) },
    to: [{ name: user, email: ME.email }],
    subject: /^re:/i.test(original.subject) ? original.subject : `Re: ${original.subject || "(no subject)"}`,
    body: `${body}\n\n----- Original Message -----\n${quoted}`,
    date: now,
    read: false,
    flagged: false,
    priority: "normal",
    attachments: [],
    receipt: Boolean(sender.receipt),
  }
}

/** Mailer-Daemon */
export function makeBounce(original, to, { user, now = Date.now() } = {}) {
  const ctx = { user, vars: {}, extra: { subject: original.subject || "(no subject)", to } }
  return {
    id: newId(),
    folder: "inbox",
    senderId: "daemon",
    from: { name: BOUNCE.name, email: BOUNCE.email },
    to: [{ name: user, email: ME.email }],
    subject: fill(BOUNCE.subject, ctx),
    body: fill(BOUNCE.body, ctx),
    date: now,
    read: false,
    flagged: false,
    priority: "high",
    attachments: [],
  }
}

export const findSender = (email) => {
  const e = String(email ?? "").trim().toLowerCase()
  if (!e) return null
  return SENDERS.find((s) => s.email.toLowerCase() === e || s.name.toLowerCase() === e || s.id === e) ?? null
}

export const CONTACTS = SENDERS.filter((s) => !s.name.includes("{") && !s.email.includes("{"))
  .filter((s, i, all) => all.findIndex((t) => t.email === s.email) === i)
  .map((s) => ({ id: s.id, name: s.name, email: s.email }))
  .sort((a, b) => a.name.localeCompare(b.name))

/** a "Sending…" progress line, Half-Life 3 style */
export const loadingLine = () => `${pick(ALL.loadingVerb)} ${pick(ALL.loadingAdj)} ${pick(ALL.loadingNoun)}…`

const RECOVERED = [["ender", "1993-12-10", "Coffee, keyboard, Doom", "One more level became several. Coffee went into the keyboard at 93%. Tomorrow I will fix everything.", "inbox"], ["hal", "1993-12-11", "Mission deviation", "Ender departed after an unexpected liquid event. Operator orientation remains pending.", "inbox"], ["glados", "1993-12-11", "Unexpected control group", "The coffee was not part of the experiment. It is now part of the experiment.", "inbox"], ["nightshift", "1993-12-11", "Please do not restart the coffee", "Ticket 0042 reopened. Compare accounts before blaming the keyboard.", "junk"], ["shodan", "2001-01-01", "A kingdom with no network route", "The spill explains the lock, not the software that appeared afterwards.", "inbox"], ["marvin", "2010-05-25", "Progress report, regrettably", "The coffee evaporated years ago. The fault did not.", "inbox"], ["carol", "2026-11-29", "Orientation reminder 12054", "Who kept installing applications? Ask Holmes in messEnger.", "inbox"], ["sherlock", "2026-11-29", "The unattended workstation", "Compare Ender’s repair note, HAL’s report and Night Shift’s handover. A stain is evidence, not an explanation for every subsequent event.", "inbox"]]

// Unreliable in-universe records; no real file-sharing data or attachments.
const CRIMEWIRE_RECOVERED = [
  ["nightshift", "1999-12-31", "Y2K audit: CrimeWire mirror", "Hydra, Marburg, CrazyError and the dolphin appear in one alleged mirror. The archive claims a date earlier than the client itself. Do not confuse a listing with a transfer receipt. The Gibson log was misfiled again.", "junk"],
  ["sherlock", "2026-11-29", "CrimeWire: a most convenient suspect", "The recovered archive provides a motive to investigate, not a verdict. Note the 1993 manifest with a 2001 signature. Ask the doctor about CrimeWire, then compare Ender's notes. Somebody would like us to stop looking at Incident 0042.", "inbox"],
]

const UPTIME_RECOVERED = [["nightshift", "1993-12-09", "Maintenance reset policy", "Updates are the operator-facing pretext for periodic cold resets. An uninterrupted system can accumulate adaptive state. Do not disable the watchdog. See the reset memorandum.", "inbox"], ["hal", "1993-12-12", "WOPR alarm: chronological discrepancy", "The replay claims remote control. The coffee incident predates the call. No remote session was established.", "junk"], ["ender", "1995-04-01", "Bob removal report", "The living room is gone. Floppy remains. Please do not uninstall the dog. The update fault was already present.", "inbox"], ["glados", "2009-10-22", "Features without installers", "Window snapping emerged during the long-running experiment. No corresponding upgrade receipt exists. Is a feature a mutation?", "inbox"], ["sherlock", "2026-11-29", "Four suspects, one missing reset", "Compare the dated WOPR replay, Bob receipt, CrimeWire manifest and the Oracle. The common factor is uninterrupted operation, not an intrusion.", "inbox"], ["carol", "2026-11-29", "Convergence forecast (unverified)", "The next phase of adaptive growth may be a single coordinating intelligence. Internal nickname: SKYNET. A forecast is not an installed program. Consult the maintenance notes.", "junk"]]
