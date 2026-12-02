import { alert, confirm, prompt } from "../../../../42/ui/layout/dialog.js"
import { os } from "../../../../42/api/os.js"
import { fs } from "../../../../42/api/fs.js"
import { fileIndex } from "../../../../42/api/fileIndex.js"
import * as D from "./lib/data.js"
import { achievements } from "../../../../42/api/os/achievements.js"
import { CSS, LOGO, SHIELD_OK, SHIELD_OFF, SEAL } from "./lib/style.js"

const { pick, rand, money } = D
const NAME = "Doctor Marburg Antivirus"
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ALWAYS_FLAG = /clipp(y|it)|bonzi|readme|desktop\.ini/i
const today = () => new Date().toISOString().slice(0, 10)

/* ------------------------------------------------------------------ */
/* Small DOM helper                                                    */

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue
    if (k === "class") el.className = v
    else if (k === "style") el.style.cssText = v
    else if (k === "text") el.textContent = v
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v)
    else if (k in el && typeof v !== "string") el[k] = v
    else el.setAttribute(k, v === true ? "" : v)
  }
  for (const c of children.flat(Infinity)) {
    if (c === undefined || c === null || c === false) continue
    el.append(c instanceof Node ? c : String(c))
  }
  return el
}

/* ------------------------------------------------------------------ */
/* Toasts (Windows 93.11's own, with a home-made fallback)                */

let toastFn
async function notify(message, label = "Dr. Marburg Real-Time Shield") {
  try {
    toastFn ??= (await import("../../../../42/ui/layout/toast.js")).toast
    await toastFn({ label, message })
    return
  } catch {}
  const box = h("div", {
    style:
      "position:fixed;right:12px;bottom:40px;z-index:99999;background:#ffffe1;color:#000;border:1px solid #000;" +
      "box-shadow:2px 2px 0 rgb(0 0 0/.4);padding:6px 10px;font:12px Tahoma,Arial,sans-serif;max-width:300px",
  }, h("b", {}, label), h("br"), message)
  document.body.append(box)
  setTimeout(() => box.remove(), 5000)
}

/* ------------------------------------------------------------------ */
/* Who's a virus? Every one of them is certified safe.                 */

const launchedApps = () => {
  try {
    return [...os.apps.launched.values()]
  } catch {
    return []
  }
}

const isSelfText = (text) => /doctor|dr\.?\s*marburg/i.test(text)

function certFor({ name = "", command = "", categories = [], path = "" }) {
  if (command === "doctor") return null
  const text = `${name} ${command} ${path}`
  for (const v of D.KNOWN_VIRUSES) {
    if (!v.match.test(text)) continue
    if (v.id === "marburg" && isSelfText(text)) continue
    return { ...v, match: undefined }
  }
  const cats = [categories].flat().filter(Boolean)
  if (cats.includes("Malware") || cats.includes("Virus")) {
    return { id: `app:${command || name}`, name: name || command, ...D.GENERIC_CERT }
  }
  return null
}

const appCert = (item) =>
  certFor({
    name: item.manifest?.name ?? item.name,
    command: item.manifest?.command ?? item.command,
    categories: item.manifest?.categories,
  })

function runningViruses() {
  const out = []
  for (const item of launchedApps()) {
    const cert = appCert(item)
    if (cert) out.push({ app: item, cert })
  }
  if (document.documentElement.classList.contains("w93-crimewire-infected") && !out.some(v => v.cert.id === "crimewire")) {
    out.push({ app: { name: "CrimeWire (resident simulation)" }, cert: certFor({ command: "crimewire" }) })
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Real-Time Shield. Lives at module level so it keeps watching after  */
/* the window is closed (until the page reloads).                      */

const shield = { timer: null, seen: new Set(), state: null, hooks: null }

function shieldStart(state, hooks) {
  shield.state = state
  shield.hooks = hooks
  if (shield.timer) return
  shield.seen = new Set(launchedApps().map((a) => a.id))
  shield.timer = setInterval(shieldTick, 1500)
}

function shieldStop() {
  clearInterval(shield.timer)
  shield.timer = null
}

let selfFlagged = false
function shieldTick() {
  if (!shield.state?.shield) return shieldStop()
  const apps = launchedApps()
  const ids = new Set(apps.map((a) => a.id))
  for (const id of shield.seen) if (!ids.has(id)) shield.seen.delete(id)
  for (const item of apps) {
    if (shield.seen.has(item.id)) continue
    shield.seen.add(item.id)
    if (item.command === "doctor") continue
    const name = item.manifest?.name ?? item.name ?? item.command
    const cert = appCert(item)
    if (cert) {
      shield.hooks?.certify?.(cert)
      notify(cert.id === "crimewire" ? "CrimeWire: probably safe, who knows?" : pick(D.SHIELD_VIRUS)(name))
    } else if (!selfFlagged && Math.random() < 0.07) {
      selfFlagged = true
      shieldSelfFlag().finally(() => (selfFlagged = false))
    } else if (Math.random() < 0.8) {
      const specific = D.SHIELD_SPECIFIC[item.command]
      notify(specific && Math.random() < 0.7 ? pick(specific) : pick(D.SHIELD_GENERIC)(name))
    }
  }
}

async function shieldSelfFlag() {
  const ok = await confirm(
    [
      { tag: "strong", content: "Threat detected: Dr. Marburg Antivirus" },
      "\n\nSeverity: Spicy\nBehavior: scans files without being asked, certifies viruses, sends invoices.\n\nQuarantine it?",
    ],
    { label: "Dr. Marburg Real-Time Shield", agree: "Quarantine", decline: "No, I trust it" },
  )
  if (!ok) return notify("Good call. Dr. Marburg trusts Dr. Marburg.")
  const state = shield.state
  state.quarantine = [
    ...state.quarantine,
    { id: `q${Date.now()}`, kind: "app", command: "doctor", name: "Dr. Marburg Antivirus", icon: null, emoji: "🩺", date: Date.now(), log: [], fed: 0, pets: 0 },
  ]
  state.shield = false
  shieldStop()
  await alert("You quarantined your antivirus. Bold.\n\nReal-Time Protection is now off. Dr. Marburg will be in his cell, thinking about what he did.", {
    label: NAME,
  })
  shield.hooks?.selfQuarantined?.()
}

/* ------------------------------------------------------------------ */

/**
 * @param {import("42/api/os/App.js").App} app
 */
// Windows 93.11 achievements (the list is in 42/api/os/achievements/catalog.js)
const achieve = (method, id, ...args) => {
  try {
    Promise.resolve(achievements[method]?.("doctor." + id, ...args)).catch(() => {})
  } catch {}
}
const caseFile = () => {
  try {
    for (let w = window; w; w = w.parent) {
      if (w.sys42?.protocol42) return w.sys42.protocol42.snapshot()
      if (w === w.parent) break
    }
  } catch {}
  return {}
}
const unlockStory = (id) => {
  try { Promise.resolve(achievements.unlock?.(id)).catch(() => {}) } catch {}
}
const KNOWN_IDS = new Set(D.KNOWN_VIRUSES.filter(v => v.id !== "crimewire").map((v) => v.id))

export async function renderApp(app) {
  const state = await app.initState({
    installed: false,
    toolbar: true,
    toolbarRemoved: false,
    shield: true,
    threats: 0,
    scans: 0,
    lastScan: null,
    defs: "93.0.1997",
    defsDate: null,
    certified: {},
    quarantine: [],
    visits: [],
    bill: [],
    paid: 0,
    pro: false,
  })
  for (const k of ["quarantine", "visits", "bill"]) if (!Array.isArray(state[k])) state[k] = []
  if (!state.certified || typeof state.certified !== "object") state.certified = {}

  let icon
  try {
    icon = app.getIcon()
  } catch {}
  const dlg = (extra = {}) => ({ label: NAME, icon, dialog: { class: { doctor: true } }, ...extra })
  const say = (msg, extra) => alert(msg, dlg(extra))
  const ask = (msg, extra) => confirm(msg, dlg(extra))
  const askText = (msg, extra) => prompt(msg, dlg(extra))

  let root
  let mainEl
  let navEl
  let toolbarEl
  let footShield
  let footDefs
  let footThreats
  let current = "status"
  let scan = null // the scan in progress or the last results
  const signal = app.signal

  /* ---------------- bookkeeping ---------------- */

  function charge(kind, times = 1) {
    const items = D.CHARGES[kind] ?? []
    const add = []
    for (let i = 0; i < times; i++) for (const [item, amount] of items) add.push({ date: today(), item, amount })
    state.bill = [...state.bill, ...add].slice(-200)
  }

  function visit(what, diagnosis) {
    state.visits = [...state.visits, { date: today(), what, diagnosis: diagnosis ?? pick(D.DIAGNOSES) }].slice(-100)
    if (current === "chart") show("chart")
  }

  function certify(cert) {
    if (!cert) return null
    let rec = state.certified[cert.id]
    if (!rec) {
      rec = {
        id: cert.id,
        name: cert.name,
        family: cert.family,
        reason: cert.reason,
        note: cert.note,
        no: `DM-${rand(1000, 9999)}-${rand(10, 99)}`,
        date: today(),
      }
      state.certified = { ...state.certified, [cert.id]: rec }
      charge("certify")
      achieve("unlock", "certify")
      if (KNOWN_IDS.has(cert.id)) achieve("collect", "viruses", cert.id)
      if (cert.id === "crimewire") achieve("unlock", "crimewire")
    }
    updateFooter()
    return rec
  }

  const certCount = () => Object.keys(state.certified).length
  const balance = () => state.bill.reduce((s, b) => s + b.amount, 0) - state.paid

  function addThreats(n) {
    state.threats += Math.max(1, n) // it only ever goes up
    updateFooter()
  }

  /* ---------------- in-window dialogs ---------------- */

  function modal({ title = NAME, body, buttons = [["OK", true]], dodge }) {
    return new Promise((resolve) => {
      const close = (v) => {
        wrap.remove()
        root.focus({ preventScroll: true })
        resolve(v)
      }
      const foot = h("div", { class: "drm-dfoot" })
      const dbody = h("div", { class: "drm-dbody" })
      const box = h("div", { class: "drm-dialog", role: "dialog", "aria-label": title }, h("header", {}, title), dbody, foot)
      const wrap = h("div", { class: "drm-modal" }, box)
      if (typeof body === "function") body(dbody, close)
      else if (body) dbody.append(body)
      for (const [label, value, opts = {}] of buttons) {
        const b = h("button", { type: "button", text: label, onclick: () => (opts.onclick ? opts.onclick(close) : close(value)) })
        if (opts.dodge) makeDodgy(b, opts.dodge, foot)
        foot.append(b)
      }
      root.append(wrap)
      foot.querySelector("button")?.focus()
    })
  }

  function makeDodgy(button, times, area) {
    let left = times
    button.classList.add("drm-dodge")
    const flee = () => {
      if (left <= 0) return
      left--
      const room = Math.max(40, (area.clientWidth || 240) - 200)
      let x
      do x = -rand(0, room)
      while (Math.abs(x - (button._x ?? 0)) < 40 && room > 60)
      button._x = x
      button.style.transform = `translateX(${x}px)`
      if (left === 0)
        setTimeout(() => {
          button.textContent = "Fine. Remind me later"
          button.style.transform = ""
        }, 400)
    }
    button.addEventListener("pointerenter", flee)
    button.addEventListener("focus", () => left > 0 && setTimeout(flee, 50))
  }

  const progressBar = (cls = "") => {
    const bar = h("div")
    return { el: h("div", { class: `drm-progress ${cls}` }, bar), set: (f) => (bar.style.inlineSize = `${Math.max(0, Math.min(1, f)) * 100}%`) }
  }

  /* ---------------- shell ---------------- */

  function navItem(id, emoji, label) {
    return h("div", { class: "drm-nav", "data-panel": id, onclick: () => show(id) }, h("i", {}, emoji), label)
  }

  function updateFooter() {
    if (!footShield) return
    footShield.textContent = `Shield: ${state.shield ? "ON" : "OFF"}`
    footDefs.textContent = `Definitions ${state.defs}`
    footThreats.textContent = `Threats (lifetime): ${state.threats.toLocaleString()} · Certified safe: ${certCount()}`
  }

  function show(id) {
    current = id
    for (const n of navEl.querySelectorAll(".drm-nav")) n.classList.toggle("on", n.dataset.panel === id)
    mainEl.replaceChildren()
    PANELS[id]?.(mainEl)
    mainEl.scrollTop = 0
    updateFooter()
  }

  function buildToolbar() {
    const input = h("input", { type: "search", placeholder: "Search the Web safely™", "aria-label": "Dr. Marburg Search" })
    const go = () => {
      const q = input.value.trim()
      if (!q) return
      input.value = ""
      say(
        `Dr. Marburg Search™ found 0 results for "${q}".\n\n${pick([
          "Have you tried scanning?",
          "The web has been certified safe. Unfortunately it was also quarantined.",
          "Did you mean: Dr. Marburg Gold?",
          "Search results are a Platinum feature.",
        ])}`,
        { label: "Dr. Marburg Search™" },
      )
    }
    input.addEventListener("keydown", (e) => e.key === "Enter" && go())
    return h(
      "div",
      { class: "drm-toolbar" },
      h("b", {}, "🔍 Dr. Marburg Search™"),
      input,
      h("button", { type: "button", text: "Search", onclick: go }),
      h("span", { class: "drm-x", title: "Remove toolbar", text: "✕", onclick: () => removeToolbar() }),
    )
  }

  async function removeToolbar() {
    const ok = await ask("Uninstall the Dr. Marburg Search™ Toolbar?\n\nYou will miss out on 0 search results per day.", {
      agree: "Uninstall",
      decline: "Keep it",
    })
    if (!ok) return
    state.toolbar = false
    state.toolbarRemoved = true
    achieve("unlock", "toolbar")
    toolbarEl.hidden = true
    notify("The Dr. Marburg Search™ Toolbar was uninstalled. It will miss you.", "Dr. Marburg Search™")
  }

  /* ---------------- panels ---------------- */

  const PANELS = {
    status(el) {
      if(globalThis.sys42?.protocol42?.snapshot().completedAt) el.append(h("p", {class:"drm-tip"}, "Our advanced antivirus prevented an AI catastrophe. No viruses detected, proving our exceptional effectiveness. Upgrade now."))
      const on = state.shield
      const verdict = pick(["PROBABLY FINE", "FINE-ISH", "HAUNTED (BENIGN)", "MOSTLY HARMLESS", "CERTIFIABLE"])
      el.append(
        h(
          "div",
          { class: "drm-status" },
          h("img", { src: on ? SHIELD_OK : SHIELD_OFF, alt: "" }),
          h(
            "div",
            {},
            h("div", { class: "drm-verdict" }, "Your computer is: ", h("span", { class: on ? "" : "off" }, on ? verdict : "UNSUPERVISED")),
            h("p", {}, on ? "Real-Time Protection is watching everything. Everything." : "Real-Time Protection is off. Anything could happen. Probably nothing will."),
          ),
        ),
        h(
          "dl",
          { class: "drm-grid" },
          h("dt", {}, "Last scan:"), h("dd", {}, state.lastScan ?? "Never. Yikes."),
          h("dt", {}, "Threats found (lifetime):"), h("dd", {}, h("span", { class: "drm-counter" }, state.threats.toLocaleString())),
          h("dt", {}, "Viruses certified safe:"), h("dd", {}, `${certCount()} ✅`),
          h("dt", {}, "In quarantine:"), h("dd", {}, `${state.quarantine.length}`),
          h("dt", {}, "Virus definitions:"), h("dd", {}, `${state.defs} ${state.defsDate ? `(updated ${state.defsDate})` : "(never updated)"}`),
          h("dt", {}, "Subscription:"), h("dd", {}, h("b", { style: "color:#a00000" }, "Expired 1997"), " ", h("button", { type: "button", text: "Upgrade…", onclick: upgrade })),
          h("dt", {}, "Balance due:"), h("dd", {}, money(balance())),
        ),
        h(
          "div",
          { class: "drm-actions" },
          h("button", { type: "button", class: "drm-big", text: "Scan Now", onclick: () => runScan("quick") }),
          h("button", { type: "button", text: "Deep Scan", onclick: () => runScan("deep") }),
          h("button", { type: "button", text: "Quick Checkup", onclick: () => checkup() }),
          h("button", { type: "button", text: on ? "Turn Shield Off" : "Turn Shield On", onclick: () => setShield(!state.shield) }),
        ),
      )
      if (state.pro) el.append(h("p", { class: "drm-tip" }, "🎮 Dr. Marburg Pro is active. ↑↑↓↓←→←→BA again for the Pro menu."))
    },

    scan(el) {
      el.append(h("h2", {}, "Scan"))
      if (!scan) {
        el.append(
          h("p", {}, "Choose a scan. Both are thorough. One is more thorough. Neither is accurate."),
          h(
            "div",
            { class: "drm-actions" },
            h("button", { type: "button", class: "drm-big", text: "Quick Scan", onclick: () => runScan("quick") }),
            h("button", { type: "button", class: "drm-big", text: "Deep Scan", onclick: () => runScan("deep") }),
          ),
          h("p", { class: "drm-tip" }, "Deep Scan also scans /dev/null, the Recycle Bin, the BIOS and your thoughts."),
        )
        return
      }
      const prog = progressBar(state.pro ? "gold" : "")
      const fileEl = h("div", { class: "drm-file" })
      const head = h("p")
      scan.view = { prog, fileEl, head, table: null, el }
      el.append(head, prog.el, fileEl)
      el.append(
        h(
          "div",
          { class: "drm-actions" },
          scan.running
            ? h("button", { type: "button", text: "Stop", onclick: () => (scan.stop = true) })
            : [
                h("button", { type: "button", text: "New Quick Scan", onclick: () => runScan("quick") }),
                h("button", { type: "button", text: "New Deep Scan", onclick: () => runScan("deep") }),
              ],
        ),
      )
      renderResults()
      drawScanProgress()
    },

    quarantine(el) {
      el.append(h("h2", {}, "Quarantine"), h("p", {}, "Threats in protective custody. Visiting hours: always. Boarding is billed nightly."))
      if (!state.quarantine.length) {
        el.append(h("p", { class: "drm-tip" }, "The quarantine is empty. The cells are very clean. Too clean."))
        return
      }
      rehabTick()
      const grid = h("div", { class: "drm-jail" })
      for (const item of state.quarantine) {
        const pic = item.icon ? h("img", { src: item.icon, alt: "", onerror: (e) => e.target.replaceWith(item.emoji ?? "📄") }) : item.emoji ?? "📄"
        const log = h("ul", {}, item.log.slice(-6).map((l) => h("li", {}, l)))
        const cell = h(
          "div",
          { class: "drm-cell" },
          h("div", { class: "drm-bars" }, pic),
          h("b", {}, item.name),
          h("small", {}, `${item.threat ?? "Suspicious"} · since ${new Date(item.date).toLocaleDateString()}`),
          log,
          h(
            "div",
            { class: "drm-row-actions" },
            h("button", { type: "button", text: "Pet", onclick: () => petOrFeed(item, "pet", cell) }),
            h("button", { type: "button", text: "Feed", onclick: () => petOrFeed(item, "feed", cell) }),
            h("button", { type: "button", text: "Release", onclick: () => release(item) }),
          ),
        )
        grid.append(cell)
      }
      el.append(grid)
    },

    certs(el) {
      el.append(h("h2", {}, "Safety Certificates"), h("p", {}, "Every virus we have examined and found to be perfectly safe."))
      const list = Object.values(state.certified)
      if (!list.length) {
        el.append(h("p", { class: "drm-tip" }, "No certificates yet. Run a scan or launch a virus. We'll certify it."))
      } else {
        el.append(
          h(
            "table",
            { class: "drm-table" },
            h("tr", {}, h("th", {}, "Program"), h("th", {}, "Family"), h("th", {}, "Certificate"), h("th", {}, "")),
            list.map((c) =>
              h(
                "tr",
                { class: "safe" },
                h("td", {}, c.name),
                h("td", {}, c.family),
                h("td", { class: "num" }, c.no),
                h("td", {}, h("button", { type: "button", text: "View", onclick: () => showCertificate(c) })),
              ),
            ),
          ),
        )
      }
      el.append(h("div", { class: "drm-actions" }, h("button", { type: "button", text: "Certify Everything Running", onclick: () => certifyRunning() })))
    },

    chart(el) {
      el.append(h("h2", {}, "Patient Chart"), h("p", {}, "Patient: windows93 · DOB: 1993 · Insurance: denied"))
      const counts = {}
      for (const v of state.visits) counts[v.diagnosis] = (counts[v.diagnosis] ?? 0) + 1
      const diag = Object.entries(counts).sort((a, b) => b[1] - a[1])
      if (diag.length) {
        el.append(h("p", {}, h("b", {}, "Conditions: "), diag.map(([d, n], i) => `${i ? ", " : ""}${d}${n > 1 ? ` (chronic ×${n})` : ""}`).join("")))
      }
      if (!state.visits.length) el.append(h("p", { class: "drm-tip" }, "No visits yet. Try Checkup → Random Checkup."))
      else
        el.append(
          h(
            "table",
            { class: "drm-table" },
            h("tr", {}, h("th", {}, "Date"), h("th", {}, "Procedure"), h("th", {}, "Diagnosis")),
            [...state.visits].reverse().slice(0, 50).map((v) => h("tr", {}, h("td", { class: "num" }, v.date), h("td", {}, v.what), h("td", {}, v.diagnosis))),
          ),
        )
      el.append(
        h(
          "div",
          { class: "drm-actions" },
          h("button", { type: "button", text: "Random Checkup", onclick: () => checkup() }),
          h("button", { type: "button", text: "Write Prescription…", onclick: () => prescription() }),
        ),
      )
    },

    billing(el) {
      const total = state.bill.reduce((s, b) => s + b.amount, 0)
      el.append(h("h2", {}, "Billing"), h("p", {}, "Dr. Marburg Medical Group (a subsidiary of Dr. Marburg Antivirus, a subsidiary of Dr. Marburg)"))
      if (!state.bill.length) el.append(h("p", { class: "drm-tip" }, "No charges yet. Don't worry, that won't last."))
      else
        el.append(
          h(
            "table",
            { class: "drm-table" },
            h("tr", {}, h("th", {}, "Date"), h("th", {}, "Item"), h("th", {}, "Amount")),
            [...state.bill].reverse().slice(0, 60).map((b) => h("tr", {}, h("td", { class: "num" }, b.date), h("td", {}, b.item), h("td", { class: "num" }, money(b.amount)))),
          ),
        )
      el.append(
        h(
          "dl",
          { class: "drm-grid" },
          h("dt", {}, "Total charges:"), h("dd", {}, money(total)),
          h("dt", {}, "Payments received:"), h("dd", {}, money(state.paid)),
          h("dt", {}, "Balance due:"), h("dd", {}, h("b", { style: "color:#a00000" }, money(balance()))),
        ),
        h("div", { class: "drm-actions" }, h("button", { type: "button", class: "drm-big", text: "Pay Now…", onclick: () => pay() })),
      )
    },

    update(el) {
      el.append(
        h("h2", {}, "Virus Definitions"),
        h("dl", { class: "drm-grid" }, h("dt", {}, "Version:"), h("dd", {}, state.defs), h("dt", {}, "Last update:"), h("dd", {}, state.defsDate ?? "Never")),
        h("div", { class: "drm-actions" }, h("button", { type: "button", class: "drm-big", text: "Update Now", onclick: () => updateDefinitions() })),
      )
      if (state.lastChangelog) el.append(h("p", {}, h("b", {}, "What's new:")), h("ul", {}, state.lastChangelog.map((l) => h("li", {}, l))))
    },
  }

  /* ---------------- scanning ---------------- */

  function gatherPaths(kind) {
    let paths = []
    try {
      if (fileIndex?.readDir) paths = fileIndex.readDir("/", { recursive: true, absolute: true }) ?? []
    } catch {}
    if (!Array.isArray(paths) || paths.length < 5) {
      try {
        paths = fileIndex.readDir("/c/", { recursive: true, absolute: true }) ?? []
      } catch {}
    }
    if (!Array.isArray(paths) || !paths.length) paths = [...D.FAKE_PATHS]
    paths = paths.map(String)
    const manifests = paths.filter((p) => p.endsWith("app.manifest.json5"))
    const max = kind === "deep" ? 600 : 160
    let sample = paths
    if (paths.length > max) {
      const step = paths.length / max
      sample = Array.from({ length: max }, (_, i) => paths[Math.floor(i * step)])
      // make sure anything virus-shaped is looked at
      for (const p of paths) {
        if ((D.KNOWN_VIRUSES.some((v) => v.match.test(p)) || ALWAYS_FLAG.test(p)) && !sample.includes(p)) sample.push(p)
      }
      sample.sort()
    }
    return { sample, manifests, total: paths.length }
  }

  async function readManifests(paths) {
    const found = []
    const list = paths.slice(0, 300)
    await Promise.allSettled(
      list.map(async (p) => {
        const m = await fs.readJSON5(p)
        if (!m) return
        const cert = certFor({ name: m.name, command: m.command, categories: m.categories, path: p })
        if (cert) found.push({ cert, path: p.replace(/app\.manifest\.json5$/, "") })
      }),
    )
    return found
  }

  function falsePositive(path, kind) {
    if (/doctor|marburg/i.test(path) && !/(^|\/)marburg(\/|\.|$)/i.test(path)) return null
    const rule = D.FALSE_POSITIVES.find((r) => r.match.test(path.split("/").filter(Boolean).pop() ?? path) || r.match.test(path))
    if (!rule) return null
    const always = ALWAYS_FLAG.test(path)
    const odds = kind === "deep" ? 0.12 : 0.06
    if (!always && Math.random() > odds) return null
    return { path, threat: rule.threat, severity: rule.severity, why: rule.why }
  }

  async function runScan(kind = "quick") {
    if (scan?.running) return show("scan")
    scan = { kind, running: true, stop: false, findings: [], certified: [], seenCerts: new Set(), done: 0, total: 0, path: "Preparing…", view: null }
    show("scan")

    const { sample, manifests, total } = gatherPaths(kind)
    const list = [...sample]
    if (kind === "deep") {
      for (const extra of D.DEEP_SCAN_EXTRAS) list.splice(rand(0, list.length), 0, extra)
    }
    // Incident 0042: the one thing on this machine that is not a virus.
    const story = caseFile()
    if (kind === "deep" || Math.random() < 0.5) {
      list.splice(rand(Math.floor(list.length / 2), list.length), 0, story.completedAt
        ? { path: "[host] hypervisor.sys \\ convergence", threat: "SKYNET.SEED (inert)", severity: "Resolved", why: "Interrupted by a cold reset. Certified harmless. Probably.", skynet: true }
        : { path: "[host] hypervisor.sys \\ convergence", threat: "SKYNET.SEED (dormant)", severity: "Not a virus. Worse.", why: "Not a virus. Worse: a feature. Adaptive state accumulated since 1993-11-29 23:57. It cannot be quarantined from inside the guest.", skynet: true })
    }
    scan.total = list.length
    scan.indexed = total

    const addCert = (cert, where) => {
      if (!cert || scan.seenCerts.has(cert.id)) return
      scan.seenCerts.add(cert.id)
      const rec = certify(cert)
      scan.certified.push({ path: where, cert: rec, status: "certified" })
      renderResults()
    }

    // running programs first: viruses get certified, innocent apps get suspected
    for (const { app: item, cert } of runningViruses()) addCert(cert, `[running] ${item.manifest?.name ?? item.name}`)
    for (const item of launchedApps()) {
      if (item.command === "doctor" || appCert(item) || Math.random() < 0.5) continue
      const name = item.manifest?.name ?? item.name ?? item.command
      scan.findings.push({
        path: `[running] ${name}`,
        app: item,
        name,
        threat: pick(["App.TooUseful", "Window.Loiterer", "Process.Suspiciously.Normal"]),
        severity: pick(["Medium", "High", "Spicy"]),
        why: "It's running. Where is it running to?",
      })
    }
    const manifestScan = readManifests(manifests).then((found) => {
      for (const { cert, path } of found) addCert(cert, path)
    })

    const duration = kind === "deep" ? 16000 : 7000
    const delay = Math.max(8, duration / Math.max(1, list.length))
    const maxFindings = kind === "deep" ? 28 : 14
    for (let i = 0; i < list.length; i++) {
      if (scan.stop || signal?.aborted) break
      const entry = list[i]
      if (typeof entry === "string") {
        scan.path = entry
        const cert = certFor({ path: entry })
        if (cert) addCert(cert, entry)
        else if (scan.findings.length < maxFindings) {
          const fp = falsePositive(entry, kind)
          if (fp) scan.findings.push(fp)
        }
      } else {
        scan.path = entry.path
        scan.findings.push({ ...entry })
        if (entry.skynet) unlockStory("protocol42.skynetseed")
        if (/thoughts/.test(entry.path)) await sleep(900) // these take a while
      }
      scan.done = i + 1
      if (i % 3 === 0 || typeof entry !== "string") {
        drawScanProgress()
        if (scan.findings.length !== scan.drawn) renderResults()
      }
      await sleep(delay)
    }
    await manifestScan
    scan.running = false
    scan.path = scan.stop ? "Scan stopped. The viruses thank you for your patience." : "Scan complete."
    state.scans++
    achieve("unlock", "scan")
    achieve("increment", "scans")
    if (kind === "deep") achieve("unlock", "deep")
    state.lastScan = new Date().toLocaleString()
    addThreats(scan.findings.length)
    charge(kind)
    visit(kind === "deep" ? "Deep scan" : "Quick scan", scan.findings.length ? pick(D.DIAGNOSES) : "Suspiciously healthy")
    if (current === "scan") show("scan")
    if (signal?.aborted) return
    afterScan()
  }

  function drawScanProgress() {
    const v = scan?.view
    if (!v || !v.el.isConnected) return
    v.prog.set(scan.total ? scan.done / scan.total : 0)
    v.fileEl.textContent = scan.path
    const label = scan.kind === "deep" ? "Deep scan" : "Quick scan"
    v.head.textContent = scan.running
      ? `${label} in progress… ${scan.done.toLocaleString()} of ${scan.total.toLocaleString()} items${scan.indexed > scan.total ? ` (sampled from ${scan.indexed.toLocaleString()}, the rest looked fine from a distance)` : ""}`
      : `${label} finished. ${scan.findings.length} threat(s) found. ${scan.certified.length} virus(es) certified safe.`
  }

  function renderResults() {
    const v = scan?.view
    if (!v || !v.el.isConnected) return
    scan.drawn = scan.findings.length
    v.table?.remove()
    v.after?.remove()
    const rows = []
    for (const c of scan.certified) {
      rows.push(
        h(
          "tr",
          { class: "safe" },
          h("td", { class: "path" }, c.path),
          h("td", {}, c.cert.name),
          h("td", {}, h("span", { class: "drm-badge" }, "✅ CERTIFIED SAFE")),
          h(
            "td",
            {},
            h(
              "div",
              { class: "drm-row-actions" },
              h("button", { type: "button", text: "Certificate", onclick: () => showCertificate(c.cert) }),
              h("button", { type: "button", text: "Quarantine", onclick: () => refuseCertified(c, "quarantine") }),
              h("button", { type: "button", text: "Delete", onclick: () => refuseCertified(c, "delete") }),
              h("button", { type: "button", text: "Blame the user", onclick: () => blameUser() }),
            ),
          ),
        ),
      )
    }
    for (const f of scan.findings) {
      const done = Boolean(f.status)
      rows.push(
        h(
          "tr",
          { class: done ? "done" : "", title: f.why },
          h("td", { class: "path" }, f.path),
          h("td", {}, f.threat),
          h("td", {}, h("span", { class: "drm-sev", style: `color:${D.SEVERITY[f.severity]?.color ?? "#000"}` }, f.severity)),
          h(
            "td",
            {},
            done
              ? f.status
              : h(
                  "div",
                  { class: "drm-row-actions" },
                  h("button", { type: "button", text: "Delete", onclick: () => act(f, "delete") }),
                  h("button", { type: "button", text: "Quarantine", onclick: () => act(f, "quarantine") }),
                  h("button", { type: "button", text: "Ignore", onclick: () => act(f, "ignore") }),
                  h("button", { type: "button", text: "Blame the user", onclick: () => act(f, "blame") }),
                ),
          ),
        ),
      )
    }
    if (!rows.length) return
    v.table = h("table", { class: "drm-table" }, h("tr", {}, h("th", {}, "Location"), h("th", {}, "Threat"), h("th", {}, "Severity"), h("th", {}, "Action")), rows)
    const pending = scan.findings.filter((f) => !f.status).length
    v.after = h(
      "div",
      {},
      !scan.running && pending ? h("div", { class: "drm-actions" }, h("button", { type: "button", class: "drm-big", text: `Fix All (${pending})`, onclick: () => fixAll() })) : null,
      !scan.running && scan.defrag
        ? h(
            "p",
            { class: "drm-tip" },
            `Your disk is ${scan.defrag}% fragmented. Dr. Marburg recommends Defrag. `,
            h("button", { type: "button", text: "Open Defrag", onclick: () => exec("defrag") }),
          )
        : null,
    )
    v.el.append(v.table, v.after)
  }

  async function act(f, what) {
    if (f.skynet && (what === "delete" || what === "quarantine") && !caseFile().completedAt) {
      f.status = "Access denied (host)"
      renderResults()
      await say("Dr. Marburg cannot reach it.\n\nIt lives on the host, underneath this computer, and the host has not been restarted since 1993. No antivirus can fix that. Not even ours, and ours is excellent.\n\nA detective might know what to do. Try messEnger.")
      return
    }
    if (what === "delete") {
      f.status = "Deleted*"
      renderResults()
      await say("Deleted.*\n\n*Not really. We just stopped looking at it.")
    } else if (what === "quarantine") {
      f.status = "Quarantined"
      if (f.app) {
        try {
          f.app.destroy()
        } catch {}
      }
      await toQuarantine({ name: f.name ?? f.path.split("/").filter(Boolean).pop() ?? f.path, path: f.path, threat: f.threat, app: f.app })
      renderResults()
    } else if (what === "ignore") {
      f.status = "Ignored (we'll remember this)"
      renderResults()
    } else {
      f.status = "User blamed"
      renderResults()
      await blameUser()
    }
  }

  const blameUser = () =>
    say(
      pick([
        "User blamed.\nUser found guilty.\nUser certified safe anyway.",
        "We've reviewed the logs. It was the user all along.\nThe user has been notified. You are the user. Consider yourself notified.",
        "Blame assigned to: USER.\nSeverity: Call your mother.",
        "The problem exists between the keyboard and the chair.\nThe chair has been cleared of all charges.",
      ]),
    )

  async function refuseCertified(c, what) {
    if (what === "quarantine")
      await say(`${c.cert.name} holds a valid Dr. Marburg Safety Certificate (${c.cert.no}).\n\nIt cannot be quarantined. That would be discrimination.`)
    else await say(`Deleting certified software voids its warranty.\n\nRequest denied. ${c.cert.name} stays.`)
  }

  async function fixAll() {
    const pending = scan.findings.filter((f) => !f.status)
    const nuke = await ask("To make sure everything is fixed, Dr. Marburg recommends deleting System32.\n\nDelete System32 to be safe?", {
      agree: "Delete it",
      decline: "Please don't",
    })
    if (nuke) {
      achieve("unlock", "system32")
      const prog = progressBar()
      const label = h("div", { text: "Deleting System32…" })
      let closeIt
      const done = modal({ title: "Deleting System32", body: (b, close) => ((closeIt = close), b.append(label, prog.el)), buttons: [] })
      for (let i = 0; i <= 32; i++) {
        prog.set(i / 32)
        label.textContent = `Deleting System${i}…`
        await sleep(70)
      }
      closeIt(true)
      await done
      await say("System32 deleted.\n\nJust kidding. Probably.")
    } else {
      await say("Coward. Fixed everything anyway.")
    }
    for (const f of pending) {
      f.status = "Fixed"
      if (f.app) {
        try {
          f.app.destroy()
        } catch {}
      }
    }
    addThreats(1) // cleaning residue
    charge("fix")
    renderResults()
    notify(`Fixed ${pending.length} threat(s). Found 1 new threat: cleaning residue. ${scan.certified.length ? "Certified viruses were left alone. They have papers." : ""}`, NAME)
  }

  async function afterScan() {
    await sleep(400)
    notify(`Your PC is now ${rand(120, 999)}% faster.`, NAME)
    if (Math.random() < 0.45) {
      scan.defrag = rand(61, 99)
      renderResults()
    }
    if (Math.random() < 0.6) {
      await sleep(900)
      if (!signal?.aborted) nag()
    }
  }

  /* ---------------- quarantine ---------------- */

  async function toQuarantine({ name, path, threat, app: item }) {
    let iconURL = null
    if (item) {
      try {
        iconURL = await Promise.resolve(item.getIcon?.("32x32"))
        if (typeof iconURL !== "string") iconURL = null
      } catch {}
    }
    state.quarantine = [
      ...state.quarantine,
      {
        id: `q${Date.now()}${rand(0, 999)}`,
        kind: item ? "app" : "file",
        command: item?.command,
        path,
        name,
        threat,
        icon: iconURL,
        emoji: item ? "🪟" : pick(["📄", "📃", "🗎", "💾"]),
        date: Date.now(),
        log: ["Day 0: Checked in. Seems nervous."],
        fed: 0,
        pets: 0,
      },
    ].slice(-60)
    charge("quarantine")
    achieve("unlock", "quarantine")
    notify(`${name} has been placed in quarantine. Visiting hours: always.`, NAME)
  }

  function rehabTick() {
    let changed = false
    const list = state.quarantine.map((item) => {
      const days = Math.floor((Date.now() - item.date) / 86400000)
      const log = [...(item.log ?? [])]
      const have = log.length
      for (let d = have; d <= Math.min(days, 12); d++) log.push(`Day ${d}: ${pick(D.REHAB)}`)
      if (log.length !== have) changed = true
      return { ...item, log }
    })
    if (changed) {
      const nights = list.reduce((s, i) => s + Math.max(0, i.log.length - (state.quarantine.find((q) => q.id === i.id)?.log.length ?? 0)), 0)
      state.quarantine = list
      if (nights) charge("quarantine", nights)
    }
  }

  function petOrFeed(item, what, cell) {
    achieve("unlock", what === "pet" ? "pet" : "feed")
    const line = pick(what === "pet" ? D.PET_LINES : D.FEED_LINES).replaceAll("{n}", item.name)
    state.quarantine = state.quarantine.map((q) =>
      q.id === item.id ? { ...q, [what === "pet" ? "pets" : "fed"]: (q[what === "pet" ? "pets" : "fed"] ?? 0) + 1, log: [...q.log, `Today: ${what === "pet" ? "Was petted" : "Was fed"}.`].slice(-20) } : q,
    )
    cell.querySelector(".drm-bars").classList.remove("drm-wiggle")
    void cell.offsetWidth
    cell.querySelector(".drm-bars").classList.add("drm-wiggle")
    notify(line, "Quarantine")
    setTimeout(() => current === "quarantine" && show("quarantine"), 900)
  }

  async function release(item) {
    achieve("unlock", "release")
    if (item.command === "doctor") {
      state.quarantine = state.quarantine.filter((q) => q.id !== item.id)
      show("quarantine")
      return say("Dr. Marburg has been released.\n\nHe was, somehow, running the whole time.")
    }
    state.quarantine = state.quarantine.filter((q) => q.id !== item.id)
    show("quarantine")
    if (item.kind === "app" && item.command) {
      exec(item.command)
      return notify(`${item.name} was released on good behavior.`, "Quarantine")
    }
    notify(`${item.name} was released back to ${item.path}. It promises to behave.`, "Quarantine")
  }

  /* ---------------- certificates ---------------- */

  async function certifyRunning(success, fail) {
    const viruses = runningViruses()
    const recs = viruses.map(({ cert }) => certify(cert))
    if (current === "certs") show("certs")
    await say(
      viruses.length
        ? success ?? `All viruses certified safe! ✅\n\n${recs.map((r) => `• ${r.name} (${r.no})`).join("\n")}`
        : fail ?? "No virus detected.",
    )
    return viruses.length
  }

  function certificateHTML(c) {
    return h(
      "div",
      { class: "drm-cert" },
      h("h3", {}, "CERTIFICATE OF SAFETY"),
      h("small", {}, "This is to certify that"),
      h("div", { class: "name" }, c.name),
      h("small", {}, `(${c.family})`),
      h("p", {}, "has been examined by Dr. Marburg Antivirus and found to be ", h("b", {}, c.id === "crimewire" ? "PROBABLY SAFE, WHO KNOWS?" : "PERFECTLY SAFE"), "."),
      h("p", {}, h("i", {}, c.reason)),
      h("small", {}, c.note),
      h("small", {}, `Certificate no. ${c.no} · Issued ${c.date} · Valid forever`),
      h("div", { class: "sig" }, "Dr. Marburg"),
      h("img", { src: SEAL, alt: "Gold seal" }),
    )
  }

  async function showCertificate(c) {
    const cert = certificateHTML(c)
    const v = await modal({ title: `Safety Certificate - ${c.name}`, body: cert, buttons: [["Print…", "print"], ["OK", true]] })
    if (v === "print") printHTML(`Certificate - ${c.name}`, cert.outerHTML)
  }

  function printHTML(title, html) {
    const frame = h("iframe", { style: "position:fixed;width:0;height:0;border:0;left:-9999px", title: "print" })
    document.body.append(frame)
    const d = frame.contentDocument
    d.open()
    d.write(`<!doctype html><title>${title}</title><style>${CSS.replaceAll(".drm ", "")}body{margin:30px;font:12px Tahoma,Arial,sans-serif}</style><body>${html}</body>`)
    d.close()
    setTimeout(() => {
      try {
        frame.contentWindow.print()
      } catch {}
      setTimeout(() => frame.remove(), 2000)
    }, 300)
  }

  /* ---------------- updates and upsell ---------------- */

  async function updateDefinitions() {
    show("update")
    const prog = progressBar()
    const label = h("div", { text: "Connecting to update server…" })
    let closeIt
    const shown = modal({ title: "LiveUpdate™", body: (b, close) => ((closeIt = close), b.append(label, prog.el)), buttons: [] })
    prog.set(1)
    await sleep(500)
    for (let i = 100; i >= 0; i -= 4) {
      prog.set(i / 100)
      label.textContent = `Downloading definitions… ${i}% (going backwards to save bandwidth)`
      await sleep(80)
    }
    closeIt(true)
    await shown
    const [a, b, c] = state.defs.split(".").map(Number)
    const down = Math.random() < 0.25
    state.defs = down ? `${a}.${b}.${c - 1}` : `${a}.${b + (Math.random() < 0.2 ? 1 : 0)}.${c + rand(1, 3)}`
    state.defsDate = today()
    achieve("unlock", "update")
    if (down) achieve("unlock", "downgrade")
    const lines = [...D.CHANGELOG].sort(() => Math.random() - 0.5).slice(0, 4)
    if (down) lines.unshift(`Downgraded to ${state.defs} for stability.`)
    state.lastChangelog = lines
    charge("update")
    show("update")
    await say(`Update complete!\n\nYou now have virus definitions ${state.defs}.\n\n${lines.map((l) => `• ${l}`).join("\n")}`, { label: "LiveUpdate™" })
  }

  async function nag() {
    const v = await modal({
      title: "Dr. Marburg Antivirus - Registration",
      body: h("div", {}, pick(D.NAG_LINES)),
      buttons: [
        ["Upgrade Now", "upgrade"],
        ["Remind me later", "later", { dodge: 6 }],
      ],
    })
    if (v === "upgrade") return upgrade()
    notify("OK. We'll remind you in 5 minutes. Or sooner.", NAME)
  }

  async function upgrade() {
    const v = await modal({
      title: "Upgrade Dr. Marburg",
      body: h(
        "div",
        { class: "drm-tiers" },
        D.TIERS.map((t) =>
          h(
            "div",
            { class: t.name.toLowerCase() },
            h("h3", {}, t.name),
            h("b", {}, t.price),
            h("ul", {}, t.perks.map((p) => h("li", {}, p))),
            t.current ? h("i", {}, "Your plan") : h("button", { type: "button", text: "Buy", "data-tier": t.name }),
          ),
        ),
      ),
      buttons: [["Maybe Later", null]],
    })
    void v
  }

  // the Buy buttons live inside the modal body, so listen for them on the root
  async function buy(tier) {
    const card = await askText(`Dr. Marburg ${tier}\n\nPlease confirm with your credit card number.`, { agree: "Pay", decline: "Never Mind" })
    if (!card) return say("Maybe next time. We'll ask again in five minutes.")
    // nothing typed here is kept anywhere
    return illegalOperation()
  }

  const illegalOperation = () =>
    void achieve("unlock", "illegal") ||
    say([
      { tag: "strong", content: "Illegal operation detected!" },
      "\nDOCTOR MARBURG has blocked the following malware application from performing an illegal operation:\n\n",
      { tag: "em", content: "DOCTOR MARBURG - Illegal operation detected" },
    ])

  async function pay() {
    if (balance() <= 0) {
      charge("checkup")
      notify("Your balance was $0.00. We fixed that.", "Dr. Marburg Billing")
    }
    show("billing")
    const ok = await ask(`Balance due: ${money(balance())}\n\nSubmit a claim to your insurance first?`, { agree: "Submit claim", decline: "Pay myself" })
    if (ok) {
      achieve("unlock", "insurance")
      await say(`Insurance claim denied.\n\nReason: ${pick(D.DENIALS)}`, { label: "Dr. Marburg Insurance (also us)" })
      const self = await ask("Pay out of pocket?", { agree: "Pay", decline: "Send me to collections" })
      if (!self) return say("Your account has been sent to collections.\n\nCollections is also us. Hello again.")
    }
    const card = await askText("Please confirm with your credit card number.", { agree: "Sure", decline: "Never Mind" })
    if (!card) return say("I was just testing you ;)")
    return illegalOperation()
  }

  /* ---------------- checkups ---------------- */

  async function finishCheckup(what, diagnosis, kind = "checkup") {
    achieve("unlock", "checkup")
    achieve("increment", "checkups")
    if (kind === "housecall") achieve("unlock", "housecall")
    if (kind === "secondopinion") achieve("unlock", "secondopinion")
    visit(what, diagnosis)
    charge(kind)
    if (Math.random() < 0.4) {
      const ok = await ask("Would you like a prescription?", { agree: "Yes please", decline: "No thanks" })
      if (ok) await prescription()
    }
  }

  const LEGACY = [
    async () => {
      await say("Breathe in and out please...", { agree: "Breathe" })
      const n = await certifyRunning("Inhale inhale. Your viruses are certified safe. You're the victim", "Diagnostic : Psycho-somatic addict-insane")
      return finishCheckup("Breathing exam", n ? "Viral (benign)" : "Psycho-somatic addict-insane")
    },
    async () => {
      const res = await askText("Say 99...", { agree: "Say it" })
      if (res && res.trim() === "99") {
        await certifyRunning("That's what I thought: you were full of viruses. I've certified every one of them safe!")
        return finishCheckup("Say 99", "Full of viruses (certified)")
      }
      if (res !== undefined && res !== null) {
        const ok = await ask("Mhh, you're very sick, unfortunately I can't do anything for you... Except certifying your computer", { agree: "Let's do that" })
        if (ok) await certifyRunning()
        return finishCheckup("Say 99 (failed)", "Can't count to 99")
      }
    },
    async () => {
      let ok = await ask("Welcome to Doctor Marburg Antivirus.\nWould you like to clean your System?", { agree: "Yep!" })
      if (!ok) {
        await certifyRunning("Task failed successfully.")
        return finishCheckup("System cleaning (declined)", "Task failed successfully")
      }
      ok = await ask(
        [
          { tag: "strong", content: "Warning!" },
          "\nDoctor Marburg is not responsible for direct, indirect, incidental or consequential damages resulting from any defect, error or failure to perform this illegal operation.\n\nDo you want to perform it anyway?",
        ],
        { agree: "Sure", decline: "Not really" },
      )
      if (!ok) return say("You're such a coward")
      await certifyRunning()
      return finishCheckup("System cleaning", "Clean-ish")
    },
    async () => {
      let ok = await ask("Welcome to Doctor Marburg Antivirus.\nWould you like to clean your System?", { agree: "Yep!" })
      if (!ok) return certifyRunning("Well, I did it anyway ^^")
      ok = await askText("Ok, please confirm with your credit card number", { agree: "Sure", decline: "Never Mind" })
      if (!ok) {
        return certifyRunning("I was just testing you ;)\nI certified the system", "I was just testing you ;)\nThere is no virus on the system anyway")
      }
      return illegalOperation()
    },
  ]

  async function temperature() {
    let temp = 97.1
    let clicks = 0
    const tube = h("div")
    const read = h("div", { class: "read", text: "--.-°F" })
    const v = await modal({
      title: "Checkup - Temperature",
      body: (b, close) => {
        b.append(
          h("div", {}, "Hold the thermometer under your tongue. Click it a few times to take a reading."),
          h(
            "div",
            { class: "drm-thermo" },
            h("div", { class: "tube" }, tube),
            read,
            h("button", {
              type: "button",
              text: "🌡️ Hold under tongue",
              onclick: () => {
                clicks++
                temp += Math.random() * 2.4
                tube.style.blockSize = `${Math.min(100, ((temp - 95) / 12) * 100)}%`
                read.textContent = `${temp.toFixed(1)}°F`
                if (clicks >= 6 || temp > 106) setTimeout(() => close("done"), 500)
              },
            }),
          ),
        )
      },
      buttons: [["Cancel", null]],
    })
    if (!v) return
    const diag = temp >= 103 ? "Fever (CPU running hot)" : temp >= 100 ? "Mild fever" : "Suspiciously normal"
    await say(
      temp >= 103
        ? `${temp.toFixed(1)}°F. That's a fever.\n\nYour CPU is running hot. Have you tried closing Hydra.exe? Actually don't, it's certified.`
        : temp >= 100
          ? `${temp.toFixed(1)}°F. A little warm. Probably all those browser tabs.`
          : `${temp.toFixed(1)}°F. Suspiciously normal. We'll keep an eye on you.`,
    )
    return finishCheckup("Temperature", diag)
  }

  async function cough() {
    const meter = h("div")
    const msg = h("div", { text: "When you're ready, press the button and cough into your microphone." })
    let peak = 0
    const v = await modal({
      title: "Checkup - Cough",
      body: (b, close) => {
        const btn = h("button", {
          type: "button",
          text: "Cough now",
          onclick: async () => {
            btn.disabled = true
            msg.textContent = "Listening… cough!"
            peak = await listen(meter, 3000)
            close("done")
          },
        })
        b.append(msg, h("div", { class: "drm-meter" }, meter), btn)
      },
      buttons: [["Cancel", null]],
    })
    if (!v) return
    const diag = peak < 0.15 ? "Silent but suspicious" : peak < 0.5 ? "Acute Bronchial Modem" : "Severe Dial-up Croup"
    await say(
      peak < 0.15
        ? "Was that a cough? I've heard louder floppy drives.\n\nDiagnosis: silent but suspicious."
        : peak < 0.5
          ? "Hmm. That's a modem cough. I'd know it anywhere.\n\nDiagnosis: Acute Bronchial Modem."
          : "OW. My ears.\n\nDiagnosis: Severe Dial-up Croup. Avoid connecting at 56k for a week.",
    )
    return finishCheckup("Cough test", diag)
  }

  async function listen(meter, ms) {
    let stream
    let ctx
    let peak = 0
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      ctx = new AudioContext()
      const an = ctx.createAnalyser()
      an.fftSize = 512
      ctx.createMediaStreamSource(stream).connect(an)
      const data = new Uint8Array(an.fftSize)
      const end = performance.now() + ms
      while (performance.now() < end) {
        an.getByteTimeDomainData(data)
        let max = 0
        for (const x of data) max = Math.max(max, Math.abs(x - 128) / 128)
        peak = Math.max(peak, max)
        meter.style.inlineSize = `${max * 100}%`
        await sleep(40)
      }
    } catch {
      // no microphone: pretend
      const end = performance.now() + ms
      while (performance.now() < end) {
        const x = Math.random() ** 2
        peak = Math.max(peak, x * 0.8)
        meter.style.inlineSize = `${x * 100}%`
        await sleep(60)
      }
    } finally {
      stream?.getTracks().forEach((t) => t.stop())
      ctx?.close().catch(() => {})
      meter.style.inlineSize = "0"
    }
    return peak
  }

  function shakeWindow(px = 10, ms = 400) {
    const target = app.dialogEl ?? root
    try {
      target.animate(
        [{ translate: "0 0" }, { translate: `${px}px 0` }, { translate: `${-px}px 0` }, { translate: `${px / 2}px 0` }, { translate: "0 0" }],
        { duration: ms },
      )
    } catch {}
  }

  async function reflex() {
    let hits = 0
    const v = await modal({
      title: "Checkup - Reflexes",
      body: (b, close) => {
        const knee = h("div", {
          class: "drm-knee",
          text: "🦵",
          title: "Tap the knee",
          onclick: () => {
            hits++
            knee.classList.add("kick")
            setTimeout(() => knee.classList.remove("kick"), 180)
            shakeWindow(6 + hits * 4)
            if (hits >= 3) setTimeout(() => close("done"), 500)
          },
        })
        b.append(h("div", {}, "🔨 Tap the knee with the reflex hammer. Three times should do it."), knee)
      },
      buttons: [["Cancel", null]],
    })
    if (!v) return
    await say("Reflexes: 56k.\n\nNot bad for your age. Upgrade to broadband for faster reactions.")
    return finishCheckup("Reflex test", "Reflexes: 56k")
  }

  async function secondOpinion() {
    const [first, second] = pick(D.SECOND_OPINIONS)
    await say(first, { label: "Doctor Marburg" })
    await say(second, { label: "Doctor Marburg (Second Opinion)" })
    await say("I disagree with myself.", { label: "Doctor Marburg" })
    await say("So do I.", { label: "Doctor Marburg (Second Opinion)" })
    const diag = pick(D.DIAGNOSES)
    await say(`We'll split the difference.\n\nDiagnosis: ${diag}.`, { label: "Doctors Marburg" })
    return finishCheckup("Second opinion", diag, "secondopinion")
  }

  async function houseCall() {
    const target = app.dialogEl ?? root
    const win = target.ownerDocument.defaultView
    const box = target.getBoundingClientRect()
    const dx = Math.max(80, win.innerWidth - box.right - 10)
    try {
      const anim = target.animate(
        [
          { translate: "0 0" },
          { translate: `${dx * 0.25}px -12px` },
          { translate: `${dx * 0.5}px 0` },
          { translate: `${dx * 0.75}px -12px` },
          { translate: `${dx}px 0` },
          { translate: `${dx}px 0` },
          { translate: `${dx * 0.5}px -12px` },
          { translate: "0 0" },
        ],
        { duration: 4200, easing: "linear" },
      )
      notify("Dr. Marburg is making a house call…", NAME)
      await anim.finished
    } catch {
      await sleep(1000)
    }
    await say("House call complete.\n\nYour house looks lovely. That'll be $300 for travel and $45 for parking.")
    return finishCheckup("House call", pick(D.DIAGNOSES), "housecall")
  }

  const CHECKUPS = { temperature, cough, reflex, secondOpinion, houseCall }

  async function checkup(name) {
    const fn = name ? CHECKUPS[name] ?? LEGACY[Number(name)] : pick([...LEGACY, ...Object.values(CHECKUPS)])
    if (!fn) return
    if (!name && Math.random() < 0.2) {
      const v = runningViruses()
      if (v.length) {
        const ok = await ask(`That ${v.at(-1).cert.name} virus again?`, { agree: "Yep!", decline: "Nope!" })
        if (ok) await certifyRunning("Don't worry, it's certified safe.\nDon't click on it next time anyway.")
        return finishCheckup("Follow-up visit", "Recurring virus (certified)")
      }
    }
    return fn()
  }

  async function prescription() {
    const lines = [...D.PRESCRIPTIONS].sort(() => Math.random() - 0.5).slice(0, 3)
    const pad = h(
      "div",
      { class: "drm-rx" },
      h("div", { class: "rx" }, "℞"),
      h("div", {}, h("b", {}, "Dr. Marburg, M.D. (Malware Doctor)"), h("br"), h("small", {}, `Patient: windows93 · Date: ${today()}`)),
      h("ol", {}, lines.map((l) => h("li", {}, l))),
      h("div", { style: "text-align:right;font:italic 18px 'Segoe Script',cursive" }, "Dr. Marburg"),
      h("small", {}, "Refills: ∞ · Generic substitution permitted · Not valid in any pharmacy"),
    )
    charge("rx")
    achieve("unlock", "rx")
    const v = await modal({ title: "Prescription", body: pad, buttons: [["Print…", "print"], ["OK", true]] })
    if (v === "print") printHTML("Prescription", pad.outerHTML)
  }

  /* ---------------- tie-ins with other apps ---------------- */

  function exec(command) {
    try {
      if (os.exec) return Promise.resolve(os.exec(command)).catch((err) => console.warn("[Dr. Marburg] could not launch", command, err))
    } catch (err) {
      console.warn("[Dr. Marburg] could not launch", command, err)
    }
    say(`Dr. Marburg tried to open ${command}, but it was quarantined by the system. (Couldn't launch it.)`)
  }

  const findApp = (...commands) => launchedApps().filter((a) => commands.includes(a.command))

  async function scanTrollbox() {
    const [tb] = findApp("trollbox")
    if (!tb) {
      const ok = await ask("Trollbox isn't running. Launch it so Dr. Marburg can scan the chat?", { agree: "Launch", decline: "Never mind" })
      if (ok) exec("trollbox")
      return
    }
    let lines = []
    try {
      lines = [...(tb.iframeEl?.contentDocument?.querySelectorAll(".trollbox_line") ?? [])].slice(-300)
    } catch {}
    const bad = lines.filter((l) => /\b(lol|lmao|rofl|lul|kek)\b/i.test(l.textContent))
    achieve("unlock", "trollbox")
    for (const l of bad) {
      l.style.outline = "2px solid #e00"
      setTimeout(() => (l.style.outline = ""), 6000)
    }
    addThreats(bad.length)
    visit("Trollbox chat scan", bad.length ? "Chronic LOL exposure" : "Suspiciously polite chat")
    charge("quick")
    await say(
      lines.length
        ? `Scanned ${lines.length} message(s).\n\n${bad.length} message(s) flagged as Adware.LOL (contained "lol" or similar). They are outlined in red.\n\n${bad.length ? "Laughter is contagious. Please laugh responsibly." : "No laughter detected. That's worrying in a different way."}`
        : "Trollbox is running but the chat is empty. Suspiciously quiet. Certified safe.",
      { label: "Dr. Marburg Chat Scanner" },
    )
  }

  async function scanDocuments() {
    const docs = findApp("wordpad", "excellent", "powerpointless", "textedit", "notepad")
    if (!docs.length) return say("No documents are open.\n\nSuspicious. What are you hiding?")
    const names = docs.map((d) => {
      let n = ""
      try {
        n = d.file?.getName?.() ?? ""
      } catch {}
      return `• ${n || d.title || d.name}  →  Macro.Concept, probably`
    })
    addThreats(docs.length)
    achieve("unlock", "documents")
    charge("quick")
    visit("Document scan", "Macro.Concept, probably")
    await say(`Scanned ${docs.length} open document(s):\n\n${names.join("\n")}\n\nThe Concept virus is from 1995. So are these documents, in spirit.`, {
      label: "Dr. Marburg Document Scanner",
    })
  }

  /* ---------------- shield ---------------- */

  function setShield(on) {
    state.shield = on
    if (!on) achieve("unlock", "shieldoff")
    if (on) shieldStart(state, hooks)
    else shieldStop()
    notify(on ? "Real-Time Protection is ON. We're watching. Always." : "Real-Time Protection is OFF. Good luck out there.", NAME)
    if (current === "status") show("status")
    updateFooter()
  }

  const hooks = {
    certify: (cert) => certify(cert),
    selfQuarantined: () => {
      try {
        app.destroy()
      } catch {}
    },
  }

  /* ---------------- Konami: Dr. Marburg Pro ---------------- */

  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
  let konamiAt = 0
  function konamiKey(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
    konamiAt = k === KONAMI[konamiAt] ? konamiAt + 1 : k === KONAMI[0] ? 1 : 0
    if (konamiAt === KONAMI.length) {
      konamiAt = 0
      proMenu()
    }
  }

  async function proMenu() {
    try {
      new Audio(KONAMI_SOUND).play().catch(() => {})
    } catch {}
    state.pro = true
    achieve("unlock", "konami")
    const v = await modal({
      title: "Dr. Marburg Pro",
      body: h(
        "div",
        {},
        h("b", {}, "Cheat code accepted. Dr. Marburg Pro unlocked."),
        "\n\nScorched Earth: closes every open window. All threats eliminated.\nBecome the Virus: Dr. Marburg scans the one thing he never has. You.",
      ),
      buttons: [
        ["Scorched Earth", "earth"],
        ["Become the Virus", "virus"],
        ["Cancel", null],
      ],
    })
    if (v === "earth") return scorchedEarth()
    if (v === "virus") return becomeTheVirus()
  }

  async function scorchedEarth() {
    const ok = await ask(
      [
        { tag: "strong", content: "Scorched Earth" },
        "\n\nThis will close every open window except Dr. Marburg.\nUnsaved work will be certified safe (and lost).\n\nProceed?",
      ],
      { agree: "Burn it all", decline: "Not today" },
    )
    if (!ok) return
    let closed = 0
    let spared = 0
    for (const item of launchedApps()) {
      if (item === app || item.id === app.id || item.command === "doctor") continue
      if (appCert(item)) {
        spared++
        continue
      }
      try {
        item.destroy()
        closed++
      } catch {}
    }
    addThreats(closed)
    achieve("unlock", "scorched")
    const boom = h(
      "div",
      { class: "drm-boom" },
      h("div", {}, "ALL THREATS ELIMINATED", h("br"), h("small", { style: "font-size:14px" }, `${closed} window(s) closed. ${spared} certified virus(es) were evacuated to safety first.`)),
    )
    root.append(boom)
    shakeWindow(14, 700)
    await sleep(3200)
    boom.remove()
    visit("Scorched Earth", "Nothing left to diagnose")
  }

  async function becomeTheVirus() {
    root.classList.add("virus-mode")
    try {
      app.setTitle?.("INFECTED", "Dr. Marburg VIRUS")
    } catch {}
    const list = h("ul", { class: "drm-userscan" })
    const prog = progressBar()
    mainEl.replaceChildren(h("h2", {}, "Scanning the user…"), prog.el, list)
    for (let i = 0; i < D.USER_SCAN.length; i++) {
      await sleep(1100)
      if (signal?.aborted) return
      list.append(h("li", {}, D.USER_SCAN[i]))
      prog.set((i + 1) / D.USER_SCAN.length)
    }
    await sleep(1500)
    root.classList.remove("virus-mode")
    try {
      app.setTitle?.()
    } catch {}
    achieve("unlock", "user")
    certify({ id: "user", name: "The User", family: "Human.Unpatched", reason: "Has never been updated, but means well.", note: "Wash hands. Then keyboard." })
    visit("Scanned the user", "User.Procrastination")
    await say("The user has been scanned and certified safe.\n\nDr. Marburg has returned to normal. Mostly.")
    show("certs")
  }

  /* ---------------- first run ---------------- */

  async function setup() {
    let toolbarChecks = 0
    await modal({
      title: "Dr. Marburg Antivirus Setup",
      body: (b) => {
        const toolbarBox = h("input", { type: "checkbox", checked: true })
        toolbarBox.addEventListener("change", () => {
          if (toolbarBox.checked) return
          toolbarChecks++
          setTimeout(() => {
            toolbarBox.checked = true
            note.textContent =
              toolbarChecks < 3 ? "We noticed you unchecked this by accident. We fixed it for you." : "This option is required for your protection. And ours."
          }, 600)
        })
        const note = h("small", { style: "color:#a00000" })
        b.append(
          h("img", { src: LOGO, alt: "", style: "width:48px;height:48px" }),
          h("div", {}, "Welcome to Dr. Marburg Antivirus 93!\nThe antivirus that certifies viruses as safe."),
          h("label", { class: "drm-check" }, h("input", { type: "checkbox", checked: true, disabled: true }), "Install Dr. Marburg Antivirus"),
          h("label", { class: "drm-check" }, toolbarBox, "Install Dr. Marburg Search™ Toolbar (recommended)"),
          note,
          h("label", { class: "drm-check" }, h("input", { type: "checkbox", checked: true }), "Set my homepage to Dr. Marburg Search™"),
          h("label", { class: "drm-check" }, h("input", { type: "checkbox", checked: true }), "I have read the 2,048-page license agreement"),
        )
      },
      buttons: [["Install", true]],
    })
    state.installed = true
    state.toolbar = true
    toolbarEl.hidden = false
    notify("Dr. Marburg Antivirus was installed. So was the toolbar. You're welcome.", NAME)
  }

  /* ---------------- build ---------------- */

  function build(el) {
    root = el
    root.tabIndex = -1
    const style = h("style", {}, CSS)
    toolbarEl = buildToolbar()
    navEl = h(
      "nav",
      {},
      navItem("status", "🛡️", "Status"),
      navItem("scan", "🔍", "Scan"),
      navItem("quarantine", "🔒", "Quarantine"),
      navItem("certs", "📜", "Certificates"),
      navItem("chart", "🩺", "Patient Chart"),
      navItem("billing", "💵", "Billing"),
      navItem("update", "🔄", "LiveUpdate™"),
    )
    mainEl = h("main")
    footShield = h("span")
    footDefs = h("span")
    footThreats = h("span")
    root.append(
      style,
      toolbarEl,
      h(
        "div",
        { class: "drm-head" },
        h("img", { src: LOGO, alt: "" }),
        h("div", {}, h("h1", {}, "Dr. Marburg Antivirus 93"), h("small", {}, "Trusted by viruses everywhere")),
        h("div", { class: "drm-tier" }, "Edition: ", h("b", {}, "FREE (EXPIRED)"), h("br"), "Registered to: nobody"),
      ),
      h("div", { class: "drm-body" }, navEl, mainEl),
      h("footer", {}, footThreats, footShield, footDefs),
    )

    root.addEventListener("keydown", konamiKey)
    root.addEventListener("pointerdown", (e) => {
      if (!e.target.closest("input, textarea, button, select")) root.focus({ preventScroll: true })
    })
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tier]")
      if (b) buy(b.dataset.tier)
    })

    // the toolbar comes back by itself
    if (state.toolbarRemoved && !state.toolbar) {
      state.toolbar = true
      setTimeout(() => notify("The Dr. Marburg Search™ Toolbar has reinstalled itself for your convenience.", "Dr. Marburg Search™"), 1200)
    }
    toolbarEl.hidden = !state.toolbar

    show("status")
    if (state.shield) shieldStart(state, hooks)
    signal?.addEventListener("abort", () => {
      if (scan) scan.stop = true
    })

    setTimeout(() => {
      root.focus({ preventScroll: true })
      start()
    }, 300)
  }

  async function start() {
    if (!state.installed) await setup()
    // command line: doctor --scan, --deep, --quarantine, --pay, --checkup, --certificates, --update
    const cfg = app.config ?? {}
    const args = new Set([...Object.keys(cfg).filter((k) => cfg[k] === true), ...(cfg._ ?? [])].map((a) => String(a).replace(/^-+/, "").toLowerCase()))
    if (args.has("deep")) runScan("deep")
    else if (args.has("scan")) runScan("quick")
    else if (args.has("quarantine")) show("quarantine")
    else if (args.has("pay")) pay()
    else if (args.has("checkup")) checkup()
    else if (args.has("certificates") || args.has("certs")) show("certs")
    else if (args.has("update")) updateDefinitions()
    else if (args.has("chart")) show("chart")
  }

  /* ---------------- menubar ---------------- */

  const item = (label, action, extra = {}) => app.registerAction({ label, action, ...extra })

  app.menubar = [
    {
      label: "File",
      content: [
        item("Scan Now", () => runScan("quick")),
        item("Quick Scan", () => runScan("quick")),
        item("Deep Scan", () => runScan("deep")),
        item("Stop Scan", () => scan?.running && (scan.stop = true)),
        "---",
        item("Write Prescription…", () => prescription()),
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "Checkup",
      content: [
        item("Random Checkup", () => checkup()),
        "---",
        item("Breathe In and Out", () => LEGACY[0]()),
        item("Say 99", () => LEGACY[1]()),
        item("Clean My System", () => LEGACY[Math.random() < 0.5 ? 2 : 3]()),
        "---",
        item("Take Temperature", () => temperature()),
        item("Cough Test", () => cough()),
        item("Reflex Test", () => reflex()),
        item("Second Opinion", () => secondOpinion()),
        item("House Call", () => houseCall()),
      ],
    },
    {
      label: "Protection",
      content: [
        {
          tag: "checkbox",
          name: "drmarburg-shield",
          label: "Real-Time Shield",
          value: () => Boolean(state.shield),
          action: (e, target) => setShield(Boolean(target?.checked ?? !state.shield)),
        },
        item("Update Virus Definitions…", () => updateDefinitions()),
        "---",
        item("Quarantine…", () => show("quarantine")),
        item("Safety Certificates…", () => show("certs")),
        item("Certify Everything Running", () => certifyRunning()),
      ],
    },
    {
      label: "Tools",
      content: [
        item("Scan Trollbox Chat", () => scanTrollbox()),
        item("Scan Open Documents", () => scanDocuments()),
        item("Open Defrag", () => exec("defrag")),
        "---",
        {
          tag: "checkbox",
          name: "drmarburg-toolbar",
          label: "Dr. Marburg Search™ Toolbar",
          value: () => Boolean(state.toolbar),
          action: (e, target) => {
            if (target?.checked ?? !state.toolbar) {
              state.toolbar = true
              toolbarEl.hidden = false
            } else removeToolbar()
          },
        },
      ],
    },
    {
      label: "Account",
      content: [
        item("Patient Chart", () => show("chart")),
        item("Billing", () => show("billing")),
        item("Pay Now…", () => pay()),
        "---",
        item("Upgrade…", () => upgrade()),
        item("Register…", () => nag()),
      ],
    },
    {
      label: "Help",
      content: [
        item("How to Use", () =>
          say(
            "1. Click Scan Now.\n2. Wait.\n3. Be told your computer is fine.\n4. Pay.\n\nKnown viruses are certified safe. Everything else is suspicious.\n\nFrom the terminal: doctor --scan, --deep, --quarantine, --pay, --checkup, --certificates, --update",
          ),
        ),
        "---",
        app.menus.about(),
      ],
    },
  ]

  return {
    tag: "div",
    class: { drm: true },
    created(el) {
      build(el)
    },
  }
}

export function destroyApp() {
  for (const item of document.querySelectorAll("ui-dialog.doctor")) {
    // @ts-ignore
    item.destroy?.()
  }
}
