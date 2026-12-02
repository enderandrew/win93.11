// Two tray icons that do nothing useful:
//
// - the dial-up connection: 28.8 kbps, forever connected, forever counting
// - "Safely Remove Hardware": removes the mouse (the pointer vanishes for a
//   few seconds, then the mouse is found again as new hardware)

import { notifications } from "../../../api/os/notifications.js"
import { getOs } from "./settings.js"
import { visibleInterval } from "./visibleInterval.js"
import { trayBalloon } from "./balloon.js"

const DIALUP_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="1.5" y="6.5" width="7" height="5" fill="#c0c0c0" stroke="#000"/><rect x="3" y="8" width="4" height="2" class="ui-tray-blink" fill="#00f"/><rect x="3" y="12" width="4" height="1" fill="#000"/><rect x="7.5" y="1.5" width="7" height="5" fill="#c0c0c0" stroke="#000"/><rect x="9" y="3" width="4" height="2" class="ui-tray-blink ui-tray-blink--late" fill="#0ff"/><rect x="9" y="7" width="4" height="1" fill="#000"/></svg>`
const HARDWARE_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="2.5" y="8.5" width="9" height="5" fill="#c0c0c0" stroke="#000"/><rect x="4" y="5" width="6" height="3" fill="#808080"/><path d="M9 5l5-4v3h1v2h-1v3z" fill="#0a0"/></svg>`

const REMOVAL = 5000 // ms without a pointer

function makeIcon(title, svg) {
  const button = document.createElement("button")
  button.type = "button"
  button.className = "ui-tray-icon clear"
  button.title = title
  button.ariaLabel = title
  button.innerHTML = svg
  return button
}

// a second of modem noise, made on the spot (no sound file)
// Through the system mixer, so the volume control and mute apply to it.
async function modemNoise() {
  try {
    const { mixer } = await import("../../../lib/audio/mixer.js")
    const ctx = mixer.context
    if (ctx.state === "suspended") await ctx.resume().catch(() => {})
    const gain = ctx.createGain()
    gain.gain.value = 0.04
    gain.connect(mixer.mainTrack)
    const osc = ctx.createOscillator()
    osc.type = "square"
    const t = ctx.currentTime
    const notes = [1070, 1270, 2025, 2225, 1650, 980, 2100, 1180, 1800, 2250]
    notes.forEach((freq, i) => osc.frequency.setValueAtTime(freq, t + i * 0.09))
    osc.connect(gain)
    osc.start(t)
    osc.stop(t + notes.length * 0.09)
    osc.onended = () => gain.disconnect()
  } catch {}
}

function initDialup(trayEl) {
  const started = Date.now()
  const button = makeIcon("Windows 93.11 Online: 28.8 Kbps", DIALUP_ICON)

  const stats = () => {
    const seconds = Math.floor((Date.now() - started) / 1000)
    const mm = String(Math.floor(seconds / 60)).padStart(2, "0")
    const ss = String(seconds % 60).padStart(2, "0")
    // 28.8 kbps is 3600 bytes a second, on a good day
    return { duration: `${mm}:${ss}`, sent: 93 + seconds * 7, received: seconds * 3600 }
  }

  const refreshTitle = () => {
    const { sent, received } = stats()
    button.title = `Windows 93.11 Online\nSpeed: 28.8 Kbps\nSent: ${sent.toLocaleString()} bytes\nReceived: ${received.toLocaleString()} bytes`
  }
  button.addEventListener("pointerenter", refreshTitle)
  button.addEventListener("focus", refreshTitle)

  button.addEventListener("click", () => {
    const { duration, sent, received } = stats()
    trayBalloon({
      force: true, simulated: true,
      title: "Connected to Windows 93.11 Online",
      text: `Speed: 28.8 Kbps\nDuration: ${duration}\nSent: ${sent.toLocaleString()} bytes\nReceived: ${received.toLocaleString()} bytes`,
      buttons: [
        {
          label: "Disconnect",
          action: () => {
            modemNoise()
            trayBalloon({
              force: true, simulated: true,
              title: "Reconnecting…",
              text: "You were disconnected for 0 seconds. Someone picked up the phone downstairs.",
              timeout: 5000,
            })
          },
        },
        { label: "Stay online" },
      ],
    })
  })
  trayEl.append(button)
  visibleInterval(refreshTitle, 5000, { active: () => button.isConnected })
}

function initRemoveHardware(trayEl) {
  const button = makeIcon("Safely Remove Hardware", HARDWARE_ICON)
  let busy = false

  function removeMouse() {
    if (busy) return
    busy = true
    document.documentElement.classList.add("ui-no-mouse")
    trayBalloon({
      force: true, simulated: true,
      title: "Safe To Remove Hardware",
      text: "The ‘Mouse’ device can now be safely removed from the system.",
      timeout: REMOVAL,
    })
    setTimeout(() => {
      document.documentElement.classList.remove("ui-no-mouse")
      busy = false
      trayBalloon({
        simulated: true,
        title: "Found New Hardware",
        text: "Mouse. Your new hardware is installed and ready to use, exactly where you left it.",
        timeout: 6000,
      })
    }, REMOVAL)
  }

  button.addEventListener("click", () => {
    trayBalloon({
      force: true, simulated: true,
      title: "Safely Remove Hardware",
      text: "Select the device you want to unplug.",
      buttons: [
        { label: "Safely remove Mouse", action: removeMouse },
        {
          label: "Safely remove Keyboard",
          action: () =>
            trayBalloon({
              force: true, simulated: true,
              title: "Problem Ejecting Keyboard",
              text: "The device is currently in use. Stop typing and try again.",
              glyph: "!",
              timeout: 6000,
            }),
        },
      ],
    })
  })
  trayEl.append(button)
}

export function initTrayIcons() {
  const trayEl = document.querySelector("#tray")
  if (!trayEl || trayEl.querySelector(".ui-tray-icon")) return
  initRemoveHardware(trayEl)
  initDialup(trayEl)
  const launch = async command => {
    const os = await getOs()
    if (os.apps?.getManifest?.(command)) return os.exec(command)
    trayBalloon({ title: "Utility not installed", text: "Regenerate the application catalog to register this utility.", force: true, timeout: 5000 })
  }
  const center = makeIcon("Action Center", `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h12v9H8l-4 3v-3H2z" fill="#fff" stroke="#555"/><path d="M4 5h8M4 8h6" stroke="#245a98"/></svg>`)
  center.style.position = "relative"
  const badge = document.createElement("span")
  badge.style.cssText = "position:absolute;right:-3px;top:-4px;min-width:9px;background:#a22;color:white;font:9px/10px sans-serif;border-radius:5px;padding:0 2px;pointer-events:none"
  center.append(badge)
  const refresh = () => {
    const unread = notifications.unread
    badge.textContent = unread > 99 ? "99+" : String(unread)
    badge.hidden = unread === 0
    center.title = `Action Center — ${unread} unread${notifications.dnd ? " (Do Not Disturb)" : ""}`
    center.ariaLabel = center.title
  }
  center.addEventListener("click", () => launch("actioncenter").catch(console.warn))
  const wifi = makeIcon("Wireless Network Connection (simulated)", `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 5q7-7 14 0M3 8q5-5 10 0M5 11q3-3 6 0" stroke="#287040" stroke-width="2" fill="none"/><circle cx="8" cy="14" r="1.5" fill="#287040"/></svg>`)
  wifi.addEventListener("click", () => launch("wifi93").catch(console.warn))
  trayEl.append(wifi, center)
  visibleInterval(refresh, 1000, { active: () => center.isConnected })
  void initContextualIcons(trayEl,launch).catch(console.warn)
}

async function initContextualIcons(trayEl,launch){
  const os=await getOs();await os.apps.ready
  const {clipboardHistory}=await import('../../../api/os/clipboardHistory.js')
  const {listOperations,showOperationsMonitor}=await import('./fileOperations.js')
  const {loadTasks}=await import('../../../api/os/adminTasks.js')
  const icons=[]
  function add(title,command,active,action){
    if(command&&!os.apps.getManifest(command))return
    const b=makeIcon(title,'');const img=document.createElement('img');img.width=img.height=16;img.alt='';img.src=os.apps.getAppIcon(command||'explorer','16x16');b.append(img);b.hidden=true;trayEl.append(b);b.onclick=()=>Promise.resolve(action()).catch(console.warn);icons.push([b,active])
  }
  add('Clipboard History','clipboard93',()=>clipboardHistory.enabled,()=>launch('clipboard93'))
  add('Active file operations',null,()=>listOperations().some(row=>row.state==='active'),showOperationsMonitor)
  add('Scheduled Tasks','taskschd93',()=>!os.safeMode&&loadTasks(localStorage,os.env.HOME).some(t=>t.enabled),()=>launch('taskschd93'))
  visibleInterval(()=>{let changed=false;for(const [b,active] of icons){const before=b.hidden;try{b.hidden=!active()}catch{b.hidden=true}changed ||= before!==b.hidden}if(changed)window.dispatchEvent(new Event('ui:taskbar.preferences'))},1000,{active:()=>trayEl.isConnected})
}
