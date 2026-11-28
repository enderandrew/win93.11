import { visibleInterval } from "./visibleInterval.js"

// The taskbar clock: hover it for the date, click it for a calendar.

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

const FOOTERS = [
  (d) => `Today is a ${d.toLocaleDateString("en", { weekday: "long" })}. Again.`,
  () => "No meetings found. Suspicious.",
  () => "Days until Windows 94: still loading…",
  (d) => `Week ${Math.ceil((d.getDate() + new Date(d.getFullYear(), d.getMonth(), 1).getDay()) / 7)} of this month. It will not be the last.`,
  () => "This calendar is accurate. Unlike the rest.",
]

let popupEl
let shown // first day of the month on screen

function monthGrid(first) {
  const year = first.getFullYear()
  const month = first.getMonth()
  const days = new Date(year, month + 1, 0).getDate()
  const cells = Array.from({ length: first.getDay() }, () => 0)
  for (let day = 1; day <= days; day++) cells.push(day)
  return cells
}

function render() {
  const today = new Date()
  const isThisMonth =
    today.getFullYear() === shown.getFullYear() &&
    today.getMonth() === shown.getMonth()

  const header = document.createElement("div")
  header.className = "ui-calendar__header"
  const prev = document.createElement("button")
  prev.type = "button"
  prev.className = "clear"
  prev.textContent = "‹"
  prev.ariaLabel = "Previous month"
  prev.addEventListener("click", () => move(-1))
  const next = document.createElement("button")
  next.type = "button"
  next.className = "clear"
  next.textContent = "›"
  next.ariaLabel = "Next month"
  next.addEventListener("click", () => move(1))
  const title = document.createElement("button")
  title.type = "button"
  title.className = "ui-calendar__title clear"
  title.title = "Back to today"
  title.textContent = shown.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  })
  title.addEventListener("click", () => {
    shown = new Date(today.getFullYear(), today.getMonth(), 1)
    render()
  })
  header.append(prev, title, next)

  const grid = document.createElement("div")
  grid.className = "ui-calendar__grid"
  grid.role = "grid"
  for (const name of WEEKDAYS) {
    const el = document.createElement("span")
    el.className = "ui-calendar__weekday"
    el.textContent = name
    grid.append(el)
  }
  for (const day of monthGrid(shown)) {
    const el = document.createElement("span")
    el.className = "ui-calendar__day"
    if (day) {
      el.textContent = String(day)
      if (isThisMonth && day === today.getDate()) {
        el.classList.add("ui-calendar__day--today")
        el.ariaCurrent = "date"
      }
    }
    grid.append(el)
  }

  const footer = document.createElement("div")
  footer.className = "ui-calendar__footer"
  footer.textContent = FOOTERS[today.getDate() % FOOTERS.length](today)

  popupEl.replaceChildren(header, grid, footer)
}

function move(months) {
  shown = new Date(shown.getFullYear(), shown.getMonth() + months, 1)
  render()
}

function close() {
  if (!popupEl) return
  popupEl.remove()
  popupEl = undefined
  document.removeEventListener("pointerdown", onOutside, true)
  document.removeEventListener("keydown", onKey, true)
  window.removeEventListener("blur", close)
}

function onOutside(e) {
  if (popupEl?.contains(e.target) || e.target.closest?.("#clock")) return
  close()
}

function onKey(e) {
  if (e.key === "Escape") close()
}

function open(clockEl) {
  const today = new Date()
  shown = new Date(today.getFullYear(), today.getMonth(), 1)
  popupEl = document.createElement("div")
  popupEl.className = "ui-calendar panel outset"
  popupEl.role = "dialog"
  popupEl.ariaLabel = "Calendar"
  render()

  const rect = clockEl.getBoundingClientRect()
  popupEl.style.bottom = `${Math.max(4, window.innerHeight - rect.top + 6)}px`
  popupEl.style.right = `${Math.max(4, window.innerWidth - rect.right - 4)}px`
  document.body.append(popupEl)

  document.addEventListener("pointerdown", onOutside, true)
  document.addEventListener("keydown", onKey, true)
  // a click inside an app window (an iframe) only shows up as a blur here
  window.addEventListener("blur", close)
}

export function initClock() {
  const clockEl = document.querySelector("#clock")
  if (!clockEl) return

  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "full" })
  const setTitle = () => {
    clockEl.title = dateFormat.format(new Date())
  }
  visibleInterval(setTitle, 30_000, { active: () => clockEl.isConnected })

  clockEl.addEventListener("click", () => {
    if (popupEl) close()
    else open(clockEl)
  })
}
