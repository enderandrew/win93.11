// Chess 93 online: the connection to the game server (server/chess93-server.mjs)
// and the bits of screen that go with it (the bar along the top, the invite
// panel). script.js decides what the messages mean for the game.
//
// The server lives at wss://<this site>/chess93/ (Apache passes it on to the
// Node server). For testing elsewhere, set localStorage "chess960.server" to
// another address, e.g. ws://localhost:8931/chess93/.

const TOKENS_KEY = "chess960.online.tokens" // invite code → seat token
const NAME_KEY = "chess960.online.name"
const MAX_SAVED_TOKENS = 20

// Reconnecting: 1 s, 2 s, 4 s … up to 30 s, with a little randomness so a
// server restart doesn't get every player back at the same instant. After
// MAX_RETRIES it stops and asks.
const RETRY_BASE_MS = 1000
const RETRY_MAX_MS = 30_000
const MAX_RETRIES = 12

const NAME_PARTS = [
  ["Grandmaster", "Sir", "Captain", "Doctor", "Agent", "Professor", "Baron", "Sergeant"],
  ["Floppy", "Pixel", "Turbo", "Dial-up", "Modem", "Clippy", "Pentium", "Defrag", "Sound Blaster", "Screensaver"],
]

/** "K7QX4M" → "K7Q-X4M" */
export const formatCode = (code) => (code?.length === 6 ? `${code.slice(0, 3)}-${code.slice(3)}` : (code ?? ""))
/** "k7q-x4m " → "K7QX4M" */
export const normalizeCode = (code) => String(code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "")

export function inviteLink(code) {
  // the W93 desktop reads ?chess= and opens Chess960 with the code
  const origin = window.top?.location?.origin ?? location.origin
  return `${origin}/?chess=${normalizeCode(code)}`
}

function serverURL() {
  try {
    const custom = localStorage.getItem("chess960.server")
    if (custom) return custom
  } catch {}
  const proto = location.protocol === "https:" ? "wss:" : "ws:"
  return `${proto}//${location.host}/chess93/`
}

function readTokens() {
  try {
    return JSON.parse(localStorage.getItem(TOKENS_KEY) ?? "{}") ?? {}
  } catch {
    return {}
  }
}

function saveToken(code, token) {
  const tokens = readTokens()
  delete tokens[code]
  tokens[code] = token
  const keys = Object.keys(tokens)
  for (const old of keys.slice(0, Math.max(0, keys.length - MAX_SAVED_TOKENS))) delete tokens[old]
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
  } catch {}
}

export function playerName() {
  try {
    const saved = localStorage.getItem(NAME_KEY)
    if (saved) return saved
  } catch {}
  const name = `${NAME_PARTS[0][Math.floor(Math.random() * NAME_PARTS[0].length)]} ${NAME_PARTS[1][Math.floor(Math.random() * NAME_PARTS[1].length)]}`
  setPlayerName(name)
  return name
}

export function setPlayerName(name) {
  const clean = String(name ?? "").trim().slice(0, 24)
  if (!clean) return
  try {
    localStorage.setItem(NAME_KEY, clean)
  } catch {}
}

/* MARK: connection
------------------- */

/**
 * @param {Record<string, (msg: any) => void>} on  handlers by message type,
 *   plus "status" (connection text) and "lost" (gave up reconnecting)
 */
export function createConnection(on) {
  let ws = null
  let session = null // { code, token } once in a game
  let pending = null // first message to send once connected
  let retries = 0
  let retryTimer
  let closedOnPurpose = false

  const emit = (type, msg) => {
    try {
      on[type]?.(msg)
    } catch (err) {
      console.error("Chess 93 online:", type, err)
    }
  }

  function send(msg) {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg))
      return true
    }
    return false
  }

  function open(first) {
    clearTimeout(retryTimer)
    pending = first
    closedOnPurpose = false
    if (ws && ws.readyState <= WebSocket.OPEN) {
      if (ws.readyState === WebSocket.OPEN && pending) {
        send(pending)
        pending = null
      }
      return
    }

    emit("status", retries ? "Reconnecting…" : "Connecting…")
    let socket
    try {
      socket = new WebSocket(serverURL())
    } catch (err) {
      emit("error", { message: `Can't reach the Chess 93 server. (${err.message})` })
      return
    }
    ws = socket

    socket.addEventListener("open", () => {
      retries = 0
      emit("status", "")
      // back into the same game after a dropped connection
      const first = pending ?? (session ? { t: "join", code: session.code, token: session.token, name: playerName() } : null)
      pending = null
      if (first) send(first)
    })

    socket.addEventListener("message", ({ data }) => {
      let msg
      try {
        msg = JSON.parse(data)
      } catch {
        return
      }
      if (msg.t === "joined") {
        session = { code: msg.code, token: msg.token }
        saveToken(msg.code, msg.token)
      }
      if (msg.t === "replaced") {
        // this seat was opened somewhere else (another window or browser)
        closedOnPurpose = true
        session = null
      }
      if (msg.t === "error" && !session) closedOnPurpose = true
      emit(msg.t, msg)
    })

    socket.addEventListener("close", () => {
      if (ws === socket) ws = null
      if (closedOnPurpose || !session) return
      // only an interrupted game reconnects, and never forever
      if (retries >= MAX_RETRIES) {
        emit("lost", {})
        return
      }
      const delay = Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 2 ** retries) * (0.75 + Math.random() * 0.5)
      retries++
      emit("status", "Connection lost. Reconnecting…")
      retryTimer = setTimeout(() => open(null), delay)
    })
  }

  return {
    get inGame() {
      return Boolean(session)
    },
    get code() {
      return session?.code
    },

    host(options) {
      session = null
      retries = 0
      open({ t: "create", name: playerName(), ...options })
    },

    join(code) {
      code = normalizeCode(code)
      session = null
      retries = 0
      // a seat we already have in that game (reloaded, came back later)
      const token = readTokens()[code]
      open({ t: "join", code, token, name: playerName() })
    },

    // try again after giving up
    reconnect() {
      retries = 0
      open(null)
    },

    send,

    leave() {
      clearTimeout(retryTimer)
      send({ t: "leave" })
      session = null
      closedOnPurpose = true
      ws?.close(1000, "left")
      ws = null
    },
  }
}

/* MARK: screen
--------------- */

const CSS = /* css */ `
body.online #app { top: 18px; }
#online-bar {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 7;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 18px;
  padding: 0 4px;
  box-sizing: border-box;
  background: #9178d1;
  color: #fff;
  font: 11px/18px sans-serif;
  white-space: nowrap;
  overflow: hidden;
}
#online-bar[hidden] { display: none; }
#online-bar .online-bar__code {
  padding: 0 4px;
  border: 0;
  background: rgb(255 255 255 / 0.2);
  color: inherit;
  font: bold 11px/16px monospace;
  letter-spacing: 1px;
  cursor: pointer;
}
#online-bar .online-bar__text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
#online-bar .online-bar__dot { width: 7px; height: 7px; border-radius: 50%; background: #c3ff00; flex: none; }
#online-bar .online-bar__dot.away { background: #ffb000; }
#online-bar .online-bar__dot.none { background: #ccc; }
#online-bar .online-bar__dot.offline { background: #f33; }

.online-panel {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 8px;
  background: rgb(0 0 0 / 0.45);
  font: 12px/1.35 sans-serif;
}
.online-panel__box {
  width: min(100%, 300px);
  padding: 10px;
  box-sizing: border-box;
  background: #c0c0c0;
  color: #000;
  border: 2px outset #fff;
  box-shadow: 2px 2px 0 rgb(0 0 0 / 0.5);
  text-align: center;
}
.online-panel__box h2 { margin: 0 0 6px; font-size: 12px; }
.online-panel__code {
  margin: 4px 0 8px;
  padding: 4px;
  background: #000;
  color: #c3ff00;
  font: bold 22px/1.1 monospace;
  letter-spacing: 3px;
  user-select: all;
}
.online-panel__link {
  width: 100%;
  box-sizing: border-box;
  margin-bottom: 6px;
  font: 11px monospace;
}
.online-panel__buttons { display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; }
.online-panel__buttons button { min-width: 70px; }
.online-panel__wait { margin-top: 8px; color: #333; }
.online-panel__wait::after { content: ""; animation: online-dots 1.2s steps(4) infinite; }
@keyframes online-dots { 0% { content: "" } 25% { content: "." } 50% { content: ".." } 75% { content: "..." } }
`

let styled = false
function style() {
  if (styled) return
  styled = true
  const el = document.createElement("style")
  el.textContent = CSS
  document.head.append(el)
}

async function copyText(text, input) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {}
  // older route: select the text and copy it
  try {
    input?.select()
    return document.execCommand("copy")
  } catch {
    return false
  }
}

/** The bar along the top while online. */
export function onlineBar() {
  style()
  let bar = document.querySelector("#online-bar")
  if (!bar) {
    bar = document.createElement("div")
    bar.id = "online-bar"
    bar.innerHTML = `<span class="online-bar__dot none"></span><button type="button" class="online-bar__code" title="Copy invite link"></button><span class="online-bar__text" aria-live="polite"></span>`
    document.body.prepend(bar)
    bar.querySelector(".online-bar__code").addEventListener("click", async (e) => {
      const code = e.currentTarget.dataset.code
      if (!code) return
      const ok = await copyText(inviteLink(code))
      const text = bar.querySelector(".online-bar__text")
      const before = text.textContent
      text.textContent = ok ? "Invite link copied!" : inviteLink(code)
      setTimeout(() => (text.textContent = before), 1800)
    })
  }

  return {
    show(code) {
      document.body.classList.add("online")
      bar.hidden = false
      const btn = bar.querySelector(".online-bar__code")
      btn.dataset.code = code
      btn.textContent = formatCode(code)
      window.dispatchEvent(new Event("resize")) // the board gets a little shorter
    },
    hide() {
      document.body.classList.remove("online")
      bar.hidden = true
      window.dispatchEvent(new Event("resize"))
    },
    /** @param {"online" | "away" | "none" | "offline"} presence */
    update(text, presence) {
      bar.querySelector(".online-bar__text").textContent = text
      bar.querySelector(".online-bar__dot").className = `online-bar__dot ${presence}`
      bar.title = text
    },
  }
}

/** The "send this to a friend" panel while waiting for an opponent. */
export function invitePanel(code, { describe, onCancel }) {
  style()
  document.querySelector(".online-panel")?.remove()
  const link = inviteLink(code)
  const panel = document.createElement("div")
  panel.className = "online-panel"
  panel.innerHTML = `
    <div class="online-panel__box" role="dialog" aria-label="Invite a player">
      <h2>Send this to your opponent</h2>
      <div class="online-panel__code"></div>
      <input class="online-panel__link" readonly aria-label="Invite link">
      <div class="online-panel__buttons">
        <button type="button" data-act="copy">Copy Link</button>
        <button type="button" data-act="close">Hide</button>
        <button type="button" data-act="cancel">Cancel Game</button>
      </div>
      <div class="online-panel__desc"></div>
      <div class="online-panel__wait">Waiting for an opponent</div>
    </div>`
  panel.querySelector(".online-panel__code").textContent = formatCode(code)
  panel.querySelector(".online-panel__desc").textContent = describe
  const input = panel.querySelector(".online-panel__link")
  input.value = link
  input.addEventListener("focus", () => input.select())
  panel.addEventListener("click", async (e) => {
    const act = e.target.closest("button")?.dataset.act
    if (act === "copy") {
      const ok = await copyText(link, input)
      e.target.textContent = ok ? "Copied!" : "Press Ctrl+C"
      if (!ok) input.select()
    } else if (act === "close") {
      panel.remove()
    } else if (act === "cancel") {
      panel.remove()
      onCancel()
    }
  })
  document.body.append(panel)
  panel.querySelector('[data-act="copy"]').focus()
  return panel
}

export function closeInvitePanel() {
  document.querySelector(".online-panel")?.remove()
}
