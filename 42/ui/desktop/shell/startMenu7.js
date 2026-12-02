// The Windows 7 Start menu: two columns, for the Vista and 7 themes. Left:
// the programs you use most (it learns), All Programs, and a search box.
// Right: your folders, settings and the Shut down button. Other themes keep
// the classic cascading menu (desktop.js).

let os
const getOs = async () => (os ??= (await import("../../../api/os.js")).os)

const RECENT = "w93.start7.recent"
import {cleanPins, DEFAULT_START_PINS, startPinItems, moveBefore} from "./taskbarPreferences.js"
import {getShellSettings} from "./settings.js"
const LOGO = "/c/users/windows93/pictures/logo/windows93.svg"

const CSS = /* css */ `
.ui-start7 {
  position: fixed;
  z-index: 100000;
  display: grid;
  grid-template-columns: 250px 150px;
  grid-template-rows: 1fr auto;
  width: 412px;
  height: min(520px, calc(100vh - 60px));
  padding: 6px;
  gap: 0 6px;
  border: 1px solid rgb(0 0 0 / 0.7);
  border-radius: 8px 8px 4px 4px;
  background:
    linear-gradient(180deg, rgb(255 255 255 / 0.35), rgb(255 255 255 / 0.05) 45%, rgb(0 0 0 / 0.1)),
    color-mix(in srgb, color-mix(in srgb, var(--glass-color, #2d4e78), #000 35%) 80%, transparent);
  backdrop-filter: blur(10px) saturate(1.4);
  -webkit-backdrop-filter: blur(10px) saturate(1.4);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.35), 0 8px 24px rgb(0 0 0 / 0.45);
  font: 12px/1.3 "Segoe UI", Tahoma, Arial, sans-serif;
  color: #fff;
  animation: ui-start7-in 0.16s ease-out;
}
@keyframes ui-start7-in { from { opacity: 0; transform: translateY(8px) } }
@media (prefers-reduced-motion: reduce) { .ui-start7 { animation: none; } }

.ui-start7__left {
  grid-row: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: #fff;
  color: #000;
  border: 1px solid #7a8ea6;
  border-radius: 4px 4px 0 0;
  box-shadow: inset 0 0 0 1px #fff;
}
.ui-start7__list {
  flex: 1;
  overflow-y: auto;
  padding: 4px;
}
.ui-start7__item {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
  min-height: 0;
  margin: 0;
  box-shadow: none;
  padding: 3px 6px;
  border: 1px solid transparent;
  border-radius: 3px;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: default;
}
.ui-start7__item img { width: 32px; height: 32px; image-rendering: pixelated; flex: none; filter: drop-shadow(1px 1px 1px rgb(0 0 0 / 0.3)); }
.ui-start7__item.small img { width: 16px; height: 16px; }
.ui-start7__item:is(:hover, :focus-visible, .sel) {
  outline: none;
  border-color: #7da2ce;
  background: linear-gradient(#f2f7fd, #d9e7f8);
}
.ui-start7__sep { height: 1px; margin: 4px 8px; background: linear-gradient(90deg, transparent, #c5d1df, transparent); }
.ui-start7__folder > summary { list-style: none; }
.ui-start7__folder > summary::-webkit-details-marker { display: none; }
.ui-start7__folder > div { padding-left: 14px; }
.ui-start7__folder img.folder { width: 16px; height: 16px; }
.ui-start7__empty { padding: 8px; color: #666; font-style: italic; }
.ui-start7__all {
  justify-content: flex-start;
  width: auto;
  margin: 0 4px 4px;
  padding: 4px 8px;
  border-top: 1px solid #d6e0eb;
  font-weight: 600;
}
.ui-start7__all::after { content: " ▶"; font-size: 9px; }
.ui-start7__all.back::after { content: ""; }
.ui-start7__all.back::before { content: "◀ "; font-size: 9px; }

.ui-start7__search {
  grid-row: 2;
  grid-column: 1;
  padding: 8px 6px 4px;
}
.ui-start7__search input {
  width: 100%;
  box-sizing: border-box;
  padding: 4px 8px;
  border: 1px solid #6d86a8;
  border-radius: 3px;
  background: #fff;
  color: #000;
  font: italic 12px "Segoe UI", Tahoma, sans-serif;
}
.ui-start7__search input:not(:placeholder-shown) { font-style: normal; }

.ui-start7__right {
  grid-row: 1;
  grid-column: 2;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding-top: 52px;
  position: relative;
}
.ui-start7__avatar {
  position: absolute;
  top: -26px;
  left: 50%;
  translate: -50% 0;
  width: 56px;
  height: 56px;
  padding: 4px;
  border-radius: 6px;
  background: linear-gradient(#fdfdfd, #c9d5e4);
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.5), inset 0 0 0 1px #fff;
}
.ui-start7__avatar img { width: 100%; height: 100%; border-radius: 3px; background: #2b5797; }
.ui-start7__link {
  display: block;
  width: 100%;
  padding: 5px 10px;
  border: 1px solid transparent;
  border-radius: 3px;
  background: none;
  color: #fff;
  font: inherit;
  text-align: left;
  margin: 0;
  box-shadow: none;
  min-height: 0;
  text-shadow: 0 0 8px rgb(0 0 0 / 0.8), 0 1px 1px #000;
  cursor: default;
}
.ui-start7__link.user { font-weight: 600; }
.ui-start7__link--sub::after { content: " ▸"; float: right; font-size: 9px; line-height: 16px; }
.ui-start7__link:is(:hover, :focus-visible) {
  outline: none;
  border-color: rgb(255 255 255 / 0.5);
  background: linear-gradient(rgb(255 255 255 / 0.3), rgb(255 255 255 / 0.08));
}
.ui-start7__rsep { height: 1px; margin: 4px 8px; background: rgb(255 255 255 / 0.25); }
.ui-start7__power {
  grid-row: 2;
  grid-column: 2;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 8px 0 4px;
}
.ui-start7__power button {
  padding: 3px 12px;
  border: 1px solid rgb(0 0 0 / 0.6);
  background: linear-gradient(#e9a08d, #c45a3d 50%, #a83c22 51%, #c9583b);
  color: #fff;
  font: inherit;
  text-shadow: 0 1px 1px rgb(0 0 0 / 0.6);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.35);
}
.ui-start7__power button:first-child { border-radius: 3px 0 0 3px; }
.ui-start7__power button:last-child { border-radius: 0 3px 3px 0; border-left: none; padding: 3px 6px; }
.ui-start7__power button:hover { filter: brightness(1.15); }
`

/* MARK: themes
--------------- */

/** Is a Vista or 7 theme on? (theme--windowsVista, theme--windows7…) */
export function isSevenTheme() {
  for (const cls of document.documentElement.classList) {
    if (cls === "theme--windows12" || /^theme--.*(vista|seven|7|aero)/i.test(cls)) return true
  }
  return false
}

/* MARK: usage
-------------- */

function readRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT)) ?? {}
  } catch {
    return {}
  }
}

function noteLaunch(name) {
  if (!name) return
  const counts = readRecent()
  counts[name] = (counts[name] ?? 0) + 1
  try {
    localStorage.setItem(RECENT, JSON.stringify(counts))
  } catch {}
}

/* MARK: apps
------------- */

function iconOf(manifest, size = "32x32") {
  const icons = manifest.icons ?? []
  return (icons.find((i) => i.sizes === size) ?? icons.find((i) => i.sizes === "16x16") ?? icons[0])?.src
}

async function allApps() {
  const os = await getOs()
  await os.apps.ready
  const list = []
  for (const manifest of Object.values(os.apps.value)) {
    if (manifest.catalogable === false) continue
    const where = /^\/c\/(?:programs|wip)\/([^/]+)\//.exec(manifest.manifestPath ?? "")
    list.push({
      name: manifest.name,
      command: manifest.command ?? manifest.name,
      folder: where ? where[1] : "Other",
      icon32: iconOf(manifest, "32x32"),
      icon16: iconOf(manifest, "16x16"),
      launch: () => os.apps.launch(manifest.name),
    })
  }
  return list.sort((a, b) => a.name.localeCompare(b.name))
}

/* MARK: menu
------------- */

let menuEl
let menuLifetime
let opening = false
let generation = 0
let styled = false

function close() {
  generation++
  opening = false
  menuLifetime?.abort()
  menuEl?.remove()
  menuEl = undefined
  removeEventListener("pointerdown", outside, true)
  removeEventListener("keydown", onKey, true)
  document.querySelector("#start")?.setAttribute("aria-expanded", "false")
}

function outside(e) {
  if (!menuEl && !opening) return
  if (menuEl?.contains(e.target) || e.target.closest?.('#start, ui-menu, [role="menu"]')) return
  close()
}

function onKey(e) {
  if (!menuEl && !opening) return
  if (e.key === "Escape") {
    e.preventDefault()
    close()
    document.querySelector("#start")?.focus()
  }
}

function button(cls, content, action) {
  const b = document.createElement("button")
  b.type = "button"
  b.className = cls
  if (typeof content === "string") b.textContent = content
  else b.append(...content)
  b.addEventListener("click", () => {
    close()
    action?.()
  })
  return b
}

function appButton(app, { small = false, pinned = false } = {}) {
  const img = new Image()
  img.src = (small ? app.icon16 : app.icon32) ?? app.icon16 ?? ""
  img.alt = ""
  img.onerror = () => (img.style.visibility = "hidden")
  const label = document.createElement("span")
  label.textContent = app.name
  const b = button(`ui-start7__item${small ? " small" : ""}`, [img, label], () => app.launch())
  b.addEventListener('contextmenu', async e => {
    e.preventDefault(); e.stopPropagation()
    try { const os=await getOs(); const {pinMenuItem}=await import('./taskbarPins.js'); const {menu}=await import('../../layout/menu.js'); const items=[...await startPinItems(os,app.command),await pinMenuItem(app.command,os)].filter(Boolean); if(b.isConnected && items.length) await menu(items,{of:e,opener:b}) }
    catch (err) { console.warn('Taskbar pin menu unavailable:',err) }
  })
  b.draggable = true
  b.addEventListener('dragstart', e => { e.dataTransfer.setData('application/x-w93-app',app.command); e.dataTransfer.effectAllowed='copyMove' })
  if(pinned) {
    b.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/x-w93-app')){e.preventDefault();e.dataTransfer.dropEffect='move'}})
    b.addEventListener('drop',async e=>{if(!e.dataTransfer.types.includes('application/x-w93-app'))return;e.preventDefault();e.stopPropagation();const command=e.dataTransfer.getData('application/x-w93-app');const state=await getShellSettings();const os=await getOs();if(os.apps.getManifest(command)?.command!==command)return;const pins=cleanPins(state.startPins,DEFAULT_START_PINS);if(!pins.includes(command)&&pins.length>=64)return;if(!pins.includes(command)){const item=(await startPinItems(os,command))[0];item?.action?.()}state.startPins=moveBefore(cleanPins(state.startPins,DEFAULT_START_PINS),command,app.command);window.dispatchEvent(new Event('ui:start.pins'))})
  }
  b.dataset.appResult = "true"
  b.title = app.name
  return b
}

export async function toggleStartMenu7() {
  if (menuEl || opening) return close()
  opening = true
  const token = ++generation
  addEventListener("pointerdown", outside, true)
  addEventListener("keydown", onKey, true)
  try {
    const os = await getOs()
    const apps = await allApps()
    if (token !== generation) return
    if (!isSevenTheme() || document.hidden || document.querySelector(".ui-screensaver")) return close()
    const state = await getShellSettings()
    if (token !== generation) return
    buildMenu(os, apps, state)
    opening = false
  } catch (err) {
    if (token === generation) close()
    console.warn("Start menu failed:", err)
  }
}

function buildMenu(os, apps, state) {
  if (!styled) {
    const style = document.createElement("style")
    style.id = "ui-start7-style"
    style.textContent = CSS
    document.head.append(style)
    styled = true
  }

  const byName = new Map(apps.map((a) => [a.name, a]))
  const byCommand = new Map(apps.map((a) => [a.command, a]))

  menuEl = document.createElement("div")
  const owner = menuEl
  menuLifetime = new AbortController()
  menuEl.className = "ui-start7"
  menuEl.role = "dialog"
  menuEl.ariaLabel = "Start menu"

  // left: frequent programs / all programs / search results
  const left = document.createElement("div")
  left.className = "ui-start7__left"
  const list = document.createElement("div")
  list.className = "ui-start7__list"
  const allBtn = document.createElement("button")
  allBtn.type = "button"
  allBtn.className = "ui-start7__item ui-start7__all"
  allBtn.textContent = "All Programs"
  left.append(list, allBtn)

  const showFrequent = () => {
    const counts = readRecent()
    const used = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => byName.get(name))
      .filter(Boolean)
    const pinned = cleanPins(state.startPins,DEFAULT_START_PINS).map((c) => byCommand.get(c) ?? byName.get(c)).filter(Boolean)
    const seen = new Set()
    const items = []
    for (const app of [...pinned, ...used]) {
      if (seen.has(app.name)) continue
      seen.add(app.name)
      items.push(app)
      if (items.length >= Math.max(9,pinned.length)) break
    }
    list.replaceChildren(...items.map((a) => appButton(a,{pinned:pinned.includes(a)})))
    allBtn.textContent = "All Programs"
    allBtn.classList.remove("back")
  }

  const showAll = () => {
    const folders = new Map()
    for (const app of apps) {
      if (!folders.has(app.folder)) folders.set(app.folder, [])
      folders.get(app.folder).push(app)
    }
    const nodes = []
    for (const [folder, items] of [...folders].sort((a, b) => a[0].localeCompare(b[0]))) {
      const details = document.createElement("details")
      details.className = "ui-start7__folder"
      const summary = document.createElement("summary")
      summary.className = "ui-start7__item small"
      const img = new Image()
      img.className = "folder"
      img.alt = ""
      img.onerror = () => img.remove()
      os.icons
        .getIconPath("places/folder", "16x16")
        .then((src) => (src ? (img.src = src) : img.remove()))
        .catch(() => img.remove())
      const label = document.createElement("span")
      label.textContent = folder.charAt(0).toUpperCase() + folder.slice(1)
      summary.append(img, label)
      const inner = document.createElement("div")
      inner.append(...items.map((a) => appButton(a, { small: true })))
      details.append(summary, inner)
      nodes.push(details)
    }
    list.replaceChildren(...nodes)
    allBtn.textContent = "Back"
    allBtn.classList.add("back")
  }

  allBtn.addEventListener("click", () => {
    input.value = ""
    if (allBtn.classList.contains("back")) showFrequent()
    else showAll()
  })

  // search
  const search = document.createElement("div")
  search.className = "ui-start7__search"
  const input = document.createElement("input")
  input.type = "search"
  input.placeholder = "Search programs and files (and feelings)"
  input.ariaLabel = "Search programs"
  search.append(input)
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase()
    if (!q) return showFrequent()
    allBtn.textContent = "Back"
    allBtn.classList.add("back")
    const found = apps.filter((a) => a.name.toLowerCase().includes(q) || a.command.toLowerCase().includes(q))
    const nodes = found.slice(0, 30).map((a) => appButton(a, { small: true }))
    if (nodes.length === 0) {
      const empty = document.createElement("div")
      empty.className = "ui-start7__empty"
      empty.textContent = "No items match your search. Have you tried wanting less?"
      nodes.push(empty)
    }
    nodes.push(
      Object.assign(document.createElement("div"), { className: "ui-start7__sep" }),
      button("ui-start7__item small", "🔍 Search everywhere (Ctrl+P)", () => os.showCommandPalette?.()),
    )
    list.replaceChildren(...nodes)
  })
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault()
      if (!input.value.trim()) return
      const first = list.querySelector("[data-app-result]")
      if (first) first.click()
      else {
        close()
        os.exec(input.value.trim())
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault()
      list.querySelector(".ui-start7__item")?.focus()
    }
  })
  list.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
    e.preventDefault()
    const items = [...list.querySelectorAll(".ui-start7__item")].filter((el) => el.offsetParent)
    const i = items.indexOf(document.activeElement)
    const next = items[i + (e.key === "ArrowDown" ? 1 : -1)]
    if (next) next.focus()
    else if (e.key === "ArrowUp") input.focus()
  })

  // right: you, your folders, the settings
  const right = document.createElement("div")
  right.className = "ui-start7__right"
  const avatar = document.createElement("div")
  avatar.className = "ui-start7__avatar"
  const avatarImg = new Image()
  avatarImg.src = LOGO
  avatarImg.alt = ""
  avatar.append(avatarImg)
  const home = os.env.HOME
  const user = os.users?.value?.activeUser ?? "windows93"
  const folder = (path) => async () => {
    if (!os.fileIndex.isDir(path)) await os.fs.writeDir(path).catch(() => {})
    os.explorer(path)
  }
  const links = [
    ["user", user, folder(`${home}/`)],
    ["", "Documents", folder(`${home}/documents/`)],
    ["", "Pictures", folder(`${home}/pictures/`)],
    ["", "Music", folder(`${home}/music/`)],
    ["", "Games", folder(`${home}/roms/`)],
    ["recent"],
    ["closed"],
    ["", "Startup Programs", async () => (await import("./featureLinks.js")).openSettings(os,"startup")],
    ["sep"],
    ["", "Computer", folder("/")],
    ["", "Favorites", folder(`${home}/bookmarks/`)],
    ["", "Recycle Bin", folder("/trash/")],
    ["sep"],
    ["", "Control Panel", () => os.exec(os.apps?.getManifest?.("controlpanel93") ? "controlpanel93" : "appearance")],
    ["", "Screen Saver", () => os.shell?.screensaver?.settings()],
    ["", "Task Manager", () => (os.shell?.showTaskManager ? os.shell.showTaskManager() : os.exec("taskmgr"))],
    ...(os.apps?.getManifest?.("eventvwr") ? [["", "Event Viewer", () => os.exec("eventvwr")]] : []),
    ...(os.apps?.getManifest?.("actioncenter") ? [["", "Action Center", () => os.exec("actioncenter")]] : []),
    ...(os.apps?.getManifest?.("winupdate93") ? [["", "Windows Update 93", () => os.exec("winupdate93")]] : []),
    ...(os.apps?.getManifest?.("wifi93") ? [["", "Wireless Networks", () => os.exec("wifi93")]] : []),

    ["", "Help and Support", () => {
      if (os.apps?.getManifest?.("help93")) return os.exec("help93")
      const a = os.shell?.assistant
      if (!a) return
      if (a.visible) a.tip()
      else a.show()
    }],
    ["", "Run…", () => (os.shell?.showRunDialog ? os.shell.showRunDialog() : os.exec("terminal"))],
  ]
  right.append(avatar)
  for (const [cls, label, action] of links) {
    if (cls === "sep") {
      right.append(Object.assign(document.createElement("div"), { className: "ui-start7__rsep" }))
      continue
    }
    if (cls === "recent" || cls === "closed") {
      // Recent Items: the same list as the classic Start > Documents (recent.js)
      if (cls === "recent" && !os.shell?.recent) continue
      const b = document.createElement("button")
      b.type = "button"
      b.className = "ui-start7__link ui-start7__link--sub"
      b.textContent = cls === "closed" ? "Recently closed apps" : "Recent Items"
      b.addEventListener("click", async () => {
        const items = cls === "closed" ? await (await import("./windowTools.js")).recentWindowItems() : await os.shell.recent.menuItems().catch(() => [])
        const { menu } = await import("../../layout/menu.js")
        if (menuEl !== owner || !b.isConnected) return
        const r = b.getBoundingClientRect()
        menu(
          items.length > 0
            ? [
                ...items.map((item) => ({ ...item, action: () => (close(), item.action()) })),
                ...(cls === "recent" ? ["---", { label: "Clear Recent Items", action: () => (close(), os.shell.recent.clear()) }] : []),
              ]
            : [{ label: "(No recent items. You've been busy doing nothing.)", disabled: true }],
          { opener: b, of: { x: r.right, y: r.top } },
        )
      })
      right.append(b)
      continue
    }
    right.append(button(`ui-start7__link ${cls}`, label, action))
  }

  // Shut down, and the little arrow next to it
  const power = document.createElement("div")
  power.className = "ui-start7__power"
  const shutdown = document.createElement("button")
  shutdown.type = "button"
  shutdown.textContent = "Shut down"
  shutdown.title = "Shut down, restart, stand by, or shut down someone else's computer"
  shutdown.addEventListener("click", () => {
    close()
    // the Shut Down dialog (shutdown.js); without it, reboot like before
    if (os.shell?.showShutDownDialog) os.shell.showShutDownDialog()
    else window.dispatchEvent(new CustomEvent("ui:desktop.reboot"))
  })
  const arrow = document.createElement("button")
  arrow.type = "button"
  arrow.textContent = "▸"
  arrow.ariaLabel = "More shut down options"
  arrow.addEventListener("click", async (e) => {
    const { menu } = await import("../../layout/menu.js")
    if (menuEl !== owner || !arrow.isConnected) return
    menu(
      [
        { label: "Switch user", action: () => (close(), os.users.logout()) },
        { label: "Log off", action: () => (close(), window.dispatchEvent(new CustomEvent("ui:desktop.logout")), os.users.logout()) },
        { label: "Lock", action: () => (close(), os.shell?.screensaver?.start?.()) },
        "---",
        { label: "Restart", action: () => (close(), window.dispatchEvent(new CustomEvent("ui:desktop.reboot"))) },
        { label: "Sleep (you, not the computer)", action: () => close() },
        { label: "Shut Down…", action: () => (close(), os.shell?.showShutDownDialog?.()) },
        { label: "Fullscreen", action: () => (close(), import("../../../lib/browser/toggleFullscreen.js").then((m) => m.toggleFullscreen())) },
      ],
      { opener: arrow, of: e },
    )
  })
  power.append(shutdown, arrow)

  menuEl.append(left, right, search, power)
  document.body.append(menuEl)

  // above the Start button
  const start = document.querySelector("#start")
  const r = start?.getBoundingClientRect() ?? { left: 0, top: innerHeight - 30 }
  const m = menuEl.getBoundingClientRect()
  const centered = document.documentElement.classList.contains("theme--windows12")
  menuEl.style.left = `${Math.max(0, Math.min(centered ? (innerWidth - m.width) / 2 : r.left, innerWidth - m.width))}px`
  const edge = start?.closest?.('#taskbar')?.dataset.w93Edge
  if (edge === 'left' || edge === 'right') {
    menuEl.style.left = `${Math.max(0,Math.min(innerWidth-m.width,edge==='left'?r.right+2:r.left-m.width-2))}px`
    menuEl.style.top = `${Math.max(0,Math.min(innerHeight-m.height,r.top))}px`
  } else menuEl.style.top = `${Math.max(0, Math.min(innerHeight-m.height, r.top < m.height && r.bottom != null ? r.bottom+2 : r.top-m.height-2))}px`
  start?.setAttribute("aria-expanded", "true")

  window.addEventListener("ui:start.pins",()=>{if(owner.isConnected)showFrequent()},{signal: menuLifetime.signal})
  showFrequent()
  addEventListener("pointerdown", outside, true)
  addEventListener("keydown", onKey, true)
  input.focus()
}

/* MARK: start
-------------- */

let started = false
/** Takes over the Start button while a Vista or 7 theme is on. */
export function initStartMenu7() {
  if (started) return
  started = true

  addEventListener("blur", close)
  window.addEventListener("ui:screensaver.start", close)

  // learn what you use
  window.addEventListener("ui:dialog.open", (e) => {
    const manifest = e.target?.app?.manifest
    if (manifest?.name) noteLaunch(manifest.name)
  })

  const intercept = (e) => {
    const start = e.target.closest?.("#start")
    if (!start || !isSevenTheme()) return
    if (e.type === "keydown" && (e.key !== "Enter" && e.key !== " ")) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.type !== "pointerdown" && !e.repeat) toggleStartMenu7()
  }
  // capture, so the classic menu never opens under these themes
  for (const type of ["pointerdown", "click", "keydown"]) document.addEventListener(type, intercept, true)
}
