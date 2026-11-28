/*
  Windows 93.11 Achievements: every trophy Windows 93.11 and its apps hand
  out, the ones you have and the ones you don't (secret ones stay secret
  until you find them). The score itself lives in 42/api/os/achievements.js,
  and the list of known achievements in 42/api/os/achievements/catalog.js.
*/

import { achievements } from "../../../../42/api/os/achievements.js"
import { confirm } from "../../../../42/ui/layout/dialog.js"

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
const KONAMI_SOUND = "/c/users/windows93/interface/sounds/KONAMI.ogg"

const LOCKED_LINES = [
  "Keep clicking things. Something will happen.",
  "It's a secret. That's the point.",
  "Not even Clippy knows this one.",
  "Have you tried doing something weird?",
]

// sidebar sections, in order; a group's category comes from catalog.js
const CATEGORIES = [
  ["system", "System"],
  ["editors", "Editors"],
  ["games", "Games"],
  ["network", "Network"],
  ["misc", "Misc"],
  ["other", "Other"],
]

const fmtDate = (t) =>
  new Date(t).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })

const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])

export async function renderApp(app) {
  const state = await app.initState({ group: "all", showLocked: true, sort: "catalog" })

  let listEl
  let groupsEl
  let summaryEl
  let all = []
  let groups = {}

  app.menubar = [
    {
      label: "File",
      content: [
        {
          label: "Reset Achievements…",
          action: async () => {
            const which = state.group === "all" ? undefined : state.group
            const name = which ? groupLabel(which) : "all apps"
            const ok = await confirm(
              `Forget every achievement for ${name}?\n\nThe trophies go back in the cupboard. This can't be undone.`,
              { label: "Reset Achievements" },
            )
            if (!ok) return
            if (which?.startsWith("cat:")) {
              for (const g of groupNames()) if (catOf(g) === which.slice(4)) await achievements.reset(g)
            } else await achievements.reset(which)
            refresh()
          },
        },
        "---",
        app.menus.exit(),
      ],
    },
    {
      label: "View",
      content: [
        {
          label: "Show Locked",
          tag: "checkbox",
          checked: () => state.showLocked,
          action: () => {
            state.showLocked = !state.showLocked
            draw()
          },
        },
        "---",
        ...[
          ["catalog", "By App"],
          ["recent", "Most Recent First"],
          ["points", "Most Points First"],
        ].map(([sort, label]) => ({
          label,
          tag: "radio",
          name: "achievements-sort",
          checked: () => state.sort === sort,
          action: () => {
            state.sort = sort
            draw()
          },
        })),
        "---",
        { label: "Refresh", shortcut: "F5", action: () => refresh() },
      ],
    },
    {
      label: "Help",
      content: [app.menus.about()],
    },
  ]

  async function refresh() {
    ;[all, groups] = await Promise.all([achievements.list(), achievements.groups()])
    draw()
  }

  const catOf = (g) => (CATEGORIES.some(([c]) => c === groups[g]?.category) ? groups[g].category : "other")
  const catLabel = (c) => CATEGORIES.find(([id]) => id === c)?.[1] ?? c
  const groupLabel = (g) =>
    g.startsWith("cat:") ? catLabel(g.slice(4)) : groups[g]?.label ?? g.charAt(0).toUpperCase() + g.slice(1)

  // groups that have achievements: by category, then alphabetically by label
  function groupNames() {
    const names = [...new Set([...Object.keys(groups), ...all.map((a) => a.group)])].filter((g) =>
      all.some((a) => a.group === g),
    )
    const rank = (g) => CATEGORIES.findIndex(([c]) => c === catOf(g))
    return names.sort(
      (a, b) => rank(a) - rank(b) || groupLabel(a).localeCompare(groupLabel(b), undefined, { sensitivity: "base" }),
    )
  }
  const inSelection = (a, sel) =>
    sel === "all" || a.group === sel || (sel.startsWith("cat:") && catOf(a.group) === sel.slice(4))

  function draw() {
    if (!listEl) return
    const got = all.filter((a) => a.unlocked)
    const points = (list) => list.reduce((n, a) => n + a.points, 0)

    // summary
    const pct = all.length ? Math.round((got.length / all.length) * 100) : 0
    summaryEl.innerHTML = `
      <img class="ach-big" src="${achievements.icon}" alt="">
      <div class="ach-summary__text">
        <b>${got.length} of ${all.length} unlocked</b>
        <span>${points(got).toLocaleString()} of ${points(all).toLocaleString()} points</span>
        <div class="ach-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
      </div>`

    // groups on the left: All, then each category (a heading you can pick
    // too, when it holds more than one app) with its apps under it
    const names = groupNames()
    const entries = ["all"]
    for (const [c] of CATEGORIES) {
      const inCat = names.filter((g) => catOf(g) === c)
      if (inCat.length > 1) entries.push("cat:" + c)
      entries.push(...inCat)
    }
    if (!entries.includes(state.group)) state.group = "all"
    groupsEl.innerHTML = ""
    for (const g of entries) {
      const mine = all.filter((a) => inSelection(a, g))
      // a plain element: themes restyle every <button>
      const b = document.createElement("div")
      const isCat = g.startsWith("cat:")
      b.className =
        "ach-group" + (isCat ? " ach-group--category" : g !== "all" && entries.includes("cat:" + catOf(g)) ? " ach-group--child" : "")
      b.role = "option"
      b.tabIndex = 0
      b.setAttribute("aria-selected", String(state.group === g))
      const icon = g === "all" ? achievements.icon : isCat ? null : groups[g]?.icon
      b.innerHTML = `${icon ? `<img src="${esc(icon)}" alt="" onerror="this.style.visibility='hidden'">` : "<span></span>"}
        <span class="ach-group__name">${esc(g === "all" ? "All" : groupLabel(g))}</span>
        <span class="ach-group__count">${mine.filter((a) => a.unlocked).length}/${mine.length}</span>`
      const pick = () => {
        state.group = g
        draw()
        groupsEl.querySelector('[aria-selected="true"]')?.focus()
      }
      b.addEventListener("click", pick)
      b.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          pick()
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault()
          ;(e.key === "ArrowDown" ? b.nextElementSibling : b.previousElementSibling)?.focus()
        }
      })
      groupsEl.append(b)
    }

    // the achievements
    const order = new Map(names.map((g, i) => [g, i]))
    let shown = all.filter((a) => inSelection(a, state.group))
    // "By App": apps in sidebar order, each app's own order kept (sort is stable)
    if (state.sort === "catalog") shown.sort((a, b) => (order.get(a.group) ?? 1e9) - (order.get(b.group) ?? 1e9))
    if (!state.showLocked) shown = shown.filter((a) => a.unlocked)
    if (state.sort === "recent") shown.sort((a, b) => (b.unlocked ?? 0) - (a.unlocked ?? 0))
    else if (state.sort === "points") shown.sort((a, b) => b.points - a.points || Boolean(b.unlocked) - Boolean(a.unlocked))

    listEl.innerHTML = ""
    if (shown.length === 0) {
      listEl.innerHTML = `<p class="ach-empty">${state.showLocked ? "Nothing here yet." : "No trophies here yet. View → Show Locked to see what's possible."}</p>`
      return
    }
    let lastGroup
    let lastCat
    const several = state.group === "all" || state.group.startsWith("cat:")
    shown.forEach((a, n) => {
      if (state.sort === "catalog" && state.group === "all" && catOf(a.group) !== lastCat) {
        lastCat = catOf(a.group)
        const h = document.createElement("h2")
        h.className = "ach-heading ach-heading--category"
        h.textContent = catLabel(lastCat)
        listEl.append(h)
      }
      if (state.sort === "catalog" && several && a.group !== lastGroup && !(state.group === "all" && groupLabel(a.group) === catLabel(catOf(a.group)))) {
        const h = document.createElement("h3")
        h.className = "ach-heading"
        h.textContent = groupLabel(a.group)
        listEl.append(h)
      }
      lastGroup = a.group
      const hidden = a.secret && !a.unlocked
      const row = document.createElement("div")
      row.className = "ach-row" + (a.unlocked ? " ach-row--unlocked" : "") + (hidden ? " ach-row--secret" : "")
      const bar =
        a.goal > 1 && !a.unlocked
          ? `<div class="ach-bar ach-bar--small"><i style="width:${(a.progress / a.goal) * 100}%"></i></div><span class="ach-progress">${a.progress}/${a.goal}</span>`
          : ""
      row.innerHTML = `
        <div class="ach-icon">${hidden ? "?" : `<img src="${esc(a.icon ?? achievements.icon)}" alt="">`}</div>
        <div class="ach-text">
          <b>${esc(hidden ? "Secret achievement" : a.title)}</b>
          <span>${esc(hidden ? LOCKED_LINES[n % LOCKED_LINES.length] : a.description)}</span>
          ${bar ? `<div class="ach-goal">${bar}</div>` : ""}
        </div>
        <div class="ach-meta">
          <span class="ach-points">${hidden ? "?" : a.points}</span>
          <span class="ach-date">${a.unlocked ? fmtDate(a.unlocked) : "Locked"}</span>
        </div>`
      row.title = a.unlocked ? `Unlocked ${new Date(a.unlocked).toLocaleString()}` : hidden ? "" : a.description
      listEl.append(row)
    })
  }

  const CSS = `
  .ach-root { display: flex; flex-direction: column; height: 100%; box-sizing: border-box; padding: 6px; gap: 6px; font: 11px Tahoma, "MS Sans Serif", sans-serif; background: var(--ButtonFace, #c0c0c0); color: var(--ButtonText, #000); }
  .ach-summary { display: flex; align-items: center; gap: 10px; padding: 6px 8px; }
  .ach-big { width: 32px; height: 32px; image-rendering: pixelated; }
  .ach-summary__text { display: flex; flex-direction: column; gap: 2px; flex: 1; }
  .ach-summary__text b { font-size: 13px; }
  .ach-bar { height: 10px; border: 1px solid; border-color: var(--ButtonShadow, #808080) var(--ButtonHilight, #fff) var(--ButtonHilight, #fff) var(--ButtonShadow, #808080); background: var(--Window, #fff); max-width: 260px; }
  .ach-bar i { display: block; height: 100%; background: repeating-linear-gradient(90deg, var(--Hilight, #000080) 0 8px, transparent 8px 10px); }
  .ach-bar--small { height: 7px; width: 110px; display: inline-block; vertical-align: middle; }
  .ach-main { display: flex; gap: 6px; flex: 1; min-height: 0; }
  .ach-groups { display: flex; flex-direction: column; gap: 2px; width: 150px; flex: none; overflow: auto; padding: 2px; background: var(--Window, #fff); color: var(--WindowText, #000); }
  .ach-group { box-sizing: border-box; width: 100%; display: grid; grid-template-columns: 16px 1fr auto; align-items: center; gap: 6px; padding: 3px 4px; border: 1px dotted transparent; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .ach-group img { width: 16px; height: 16px; object-fit: contain; }
  .ach-group--category { font-weight: bold; margin-top: 4px; }
  .ach-group--child { padding-left: 14px; }
  .ach-group[aria-selected="true"] { background: var(--Hilight, #000080); color: var(--HilightText, #fff); }
  .ach-group:focus-visible { border-color: currentColor; outline: none; }
  .ach-group__name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ach-group__count { opacity: 0.8; font-variant-numeric: tabular-nums; }
  .ach-list { flex: 1; overflow: auto; background: var(--Window, #fff); color: var(--WindowText, #000); padding: 2px 0; }
  .ach-heading { margin: 6px 6px 2px; padding-bottom: 2px; font-size: 11px; border-bottom: 1px solid var(--ButtonShadow, #808080); }
  .ach-heading--category { font-size: 12px; margin-top: 10px; border-bottom-width: 2px; }
  .ach-row { display: grid; grid-template-columns: 36px 1fr auto; gap: 8px; align-items: center; padding: 4px 6px; }
  .ach-row + .ach-row { border-top: 1px dotted color-mix(in srgb, currentColor 25%, transparent); }
  .ach-icon { width: 32px; height: 32px; display: grid; place-items: center; font: bold 18px Tahoma, sans-serif; color: var(--ButtonShadow, #808080); }
  .ach-icon img { width: 32px; height: 32px; }
  .ach-row:not(.ach-row--unlocked) .ach-icon img { filter: grayscale(1) opacity(0.4); }
  .ach-row--secret .ach-icon { border: 1px dashed var(--ButtonShadow, #808080); width: 28px; height: 28px; }
  .ach-row:not(.ach-row--unlocked) .ach-text { opacity: 0.65; }
  .ach-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .ach-text b { font-size: 12px; }
  .ach-goal { display: flex; align-items: center; gap: 6px; margin-top: 2px; }
  .ach-progress { font-variant-numeric: tabular-nums; }
  .ach-meta { display: flex; flex-direction: column; align-items: flex-end; gap: 1px; white-space: nowrap; }
  .ach-points { font-weight: bold; }
  .ach-points::after { content: " pts"; font-weight: normal; }
  .ach-row--unlocked .ach-points { color: #8a6500; }
  .ach-date { opacity: 0.7; }
  .ach-empty { padding: 16px; text-align: center; opacity: 0.7; }
  .ach-sunken { border: 2px solid; border-color: var(--ButtonShadow, #808080) var(--ButtonHilight, #fff) var(--ButtonHilight, #fff) var(--ButtonShadow, #808080); box-shadow: inset 1px 1px var(--ButtonDkShadow, #000); }
  `

  return {
    tag: "div",
    class: "ach-root",
    created(el) {
      const style = document.createElement("style")
      style.textContent = CSS
      summaryEl = document.createElement("div")
      summaryEl.className = "ach-summary"
      const main = document.createElement("div")
      main.className = "ach-main"
      groupsEl = document.createElement("div")
      groupsEl.className = "ach-groups ach-sunken"
      groupsEl.setAttribute("aria-label", "Apps")
      groupsEl.role = "listbox"
      listEl = document.createElement("div")
      listEl.className = "ach-list ach-sunken"
      listEl.setAttribute("aria-label", "Achievements")
      listEl.tabIndex = 0
      main.append(groupsEl, listEl)
      el.append(style, summaryEl, main)

      refresh()

      // new trophies show up while the window is open
      const onUnlock = () => refresh()
      window.addEventListener("ui:achievement.unlock", onUnlock)
      app.signal?.addEventListener("abort", () => window.removeEventListener("ui:achievement.unlock", onUnlock))

      // F5, and the Konami code (it's worth exactly 0 points)
      let k = 0
      el.tabIndex = -1
      el.addEventListener("keydown", (e) => {
        if (e.key === "F5") {
          e.preventDefault()
          return refresh()
        }
        const key = e.key?.length === 1 ? e.key.toLowerCase() : e.key
        k = key === KONAMI[k] ? k + 1 : key === KONAMI[0] ? 1 : 0
        if (k < KONAMI.length) return
        k = 0
        new Audio(KONAMI_SOUND).play().catch(() => {})
        achievements.unlock("system.cheater")
      })
    },
  }
}
