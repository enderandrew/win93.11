// An in-window assistant for apps: the desktop assistant's art (from
// assistantLines.js) in the corner of an app, with a speech bubble.
//
//   const clippy = createClippy(hostEl, { tips: ["…"], onHide })
//   clippy.say("It looks like you're writing a letter.", { buttons: [["Help", fn], ["No", null]] })
//
// click: a tip · right-click: hide · the app decides how to bring it back.

import { CHARACTERS } from "./assistantLines.js"

const CSS = /* css */ `
.clip93 {
  position: absolute;
  right: 10px;
  bottom: 10px;
  z-index: 35;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  max-width: min(280px, 75%);
  pointer-events: none;
  font: 12px/1.35 Tahoma, Arial, sans-serif;
  color: #000;
}
.clip93[hidden], .clip93__bubble[hidden] { display: none; }
.clip93 > * { pointer-events: auto; }
.clip93__bubble {
  position: relative;
  padding: 7px 9px;
  background: #ffffe1;
  border: 1px solid #000;
  border-radius: 8px;
  box-shadow: 2px 2px 0 rgb(0 0 0 / 0.35);
  white-space: pre-line;
  animation: clip93-pop 0.2s ease-out;
}
.clip93__bubble::after {
  content: "";
  position: absolute;
  right: 18px;
  bottom: -8px;
  border: 7px solid transparent;
  border-bottom: 0;
  border-top-color: #000;
}
.clip93__bubble::before {
  content: "";
  position: absolute;
  right: 19px;
  bottom: -6px;
  z-index: 1;
  border: 6px solid transparent;
  border-bottom: 0;
  border-top-color: #ffffe1;
}
.clip93__name { font-weight: bold; margin-bottom: 2px; }
.clip93__buttons { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; margin-top: 6px; }
.clip93__buttons button { font: inherit; padding: 1px 8px; }
.clip93__figure {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  cursor: pointer;
  user-select: none;
  filter: drop-shadow(2px 3px 0 rgb(0 0 0 / 0.35));
  animation: clip93-bob 2.4s ease-in-out infinite;
}
.clip93__figure svg { width: 100%; height: 100%; overflow: visible; }
.clip93__figure .ua-emoji { font-size: 38px; line-height: 1; display: block; transform: rotate(-12deg); }
.clip93--talk .ua-emoji, .clip93--talk .ua-part { animation: clip93-wiggle 0.35s ease-in-out 3; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes clip93-pop { from { transform: translateY(6px); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes clip93-bob { 50% { transform: translateY(-3px) } }
@keyframes clip93-wiggle { 50% { transform: rotate(8deg) } }
@media (prefers-reduced-motion: reduce) {
  .clip93__figure, .clip93__bubble, .clip93--talk .ua-emoji, .clip93--talk .ua-part { animation: none; }
}
`

const pick = (list) => list[Math.floor(Math.random() * list.length)]

/**
 * @param {HTMLElement} host where Clippy lives (made position: relative if static)
 * @param {object} [options]
 * @param {string[]} [options.tips] what a click says
 * @param {string} [options.character] any desktop assistant id, "clippy" by default
 * @param {boolean} [options.hidden] start hidden
 * @param {() => void} [options.onHide] right-click hid him
 * @param {AbortSignal} [options.signal] removes him when the app closes
 */
export function createClippy(host, options = {}) {
  const who = CHARACTERS[options.character] ?? CHARACTERS.clippy
  const doc = host.ownerDocument
  if (!doc.getElementById("clip93-style")) {
    const style = doc.createElement("style")
    style.id = "clip93-style"
    style.textContent = CSS
    doc.head.append(style)
  }
  if (getComputedStyle(host).position === "static") host.style.position = "relative"

  const el = doc.createElement("div")
  el.className = "clip93"
  el.setAttribute("role", "complementary")
  el.setAttribute("aria-label", `${who.name}, the assistant`)
  el.innerHTML = `
    <div class="clip93__bubble" role="status" aria-live="polite" hidden>
      <div class="clip93__name"></div><div class="clip93__text"></div><div class="clip93__buttons"></div>
    </div>
    <div class="clip93__figure" role="button" tabindex="0" title="${who.title}: click for a tip, right-click to hide">${who.art}</div>`
  const bubble = el.querySelector(".clip93__bubble")
  const text = el.querySelector(".clip93__text")
  const buttons = el.querySelector(".clip93__buttons")
  const figure = el.querySelector(".clip93__figure")
  el.querySelector(".clip93__name").textContent = who.name
  el.hidden = Boolean(options.hidden)
  host.append(el)

  let hideTimer
  let bag = []
  const tips = options.tips?.length ? options.tips : who.lines

  function hideBubble() {
    bubble.hidden = true
    clearTimeout(hideTimer)
  }

  function say(message, { buttons: list = [["OK", null]], timeout = 14_000 } = {}) {
    if (el.hidden) return false
    text.textContent = message
    buttons.replaceChildren(
      ...list.map(([label, fn]) => {
        const b = doc.createElement("button")
        b.textContent = label
        b.addEventListener("click", (e) => {
          e.stopPropagation()
          hideBubble()
          fn?.()
        })
        return b
      }),
    )
    bubble.hidden = false
    el.classList.remove("clip93--talk")
    void el.offsetWidth
    el.classList.add("clip93--talk")
    clearTimeout(hideTimer)
    if (timeout) hideTimer = setTimeout(hideBubble, timeout)
    return true
  }

  // a shuffled bag, so every tip comes up before any repeats
  function tip() {
    if (!bag.length) bag = [...tips].sort(() => Math.random() - 0.5)
    return say(bag.pop(), { buttons: [["Another one", tip], ["OK", null]] })
  }

  function hide() {
    hideBubble()
    el.hidden = true
  }
  function show(greeting) {
    el.hidden = false
    if (greeting) say(greeting)
  }

  figure.addEventListener("click", () => (bubble.hidden ? tip() : hideBubble()))
  figure.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      tip()
    }
  })
  figure.addEventListener("contextmenu", (e) => {
    e.preventDefault()
    e.stopPropagation()
    hide()
    options.onHide?.()
  })
  options.signal?.addEventListener("abort", () => {
    clearTimeout(hideTimer)
    el.remove()
  })

  return {
    el,
    say,
    tip,
    show,
    hide,
    pick,
    get visible() {
      return !el.hidden
    },
  }
}
