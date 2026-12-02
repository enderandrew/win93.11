import { createCase, HOST_STAGES, FAREWELLS } from '../../../api/os/protocol42.js'
import { personaReply } from '../../../api/os/protocol42Personas.js'
import { askConfirm } from './askConfirm.js'

// Experiment 093 (GLaDOS): how long before a visitor opens a game instead of
// reading the instructions. Recorded once per installation.
const EXPERIMENT_KEY = 'windows93.11.experiment093.v1'
const WELCOME_COMMANDS = new Set(['welcome93'])

function experimentStore(storage, clock) {
  const read = () => {
    try {
      const raw = JSON.parse(storage?.getItem(EXPERIMENT_KEY) ?? 'null')
      if (raw && Number.isSafeInteger(raw.started)) return raw
    } catch {}
    return null
  }
  const write = (value) => { try { storage?.setItem(EXPERIMENT_KEY, JSON.stringify(value)) } catch {} return value }
  return {
    begin() { return read() ?? write({ started: clock(), welcomeAt: 0, gameAt: 0, game: '' }) },
    read,
    // Returns true the first time a game is opened before the Welcome Center.
    note(manifest) {
      const value = read() ?? this.begin()
      const command = manifest?.command
      if (WELCOME_COMMANDS.has(command) && !value.welcomeAt) { value.welcomeAt = clock(); write(value); return false }
      if (!value.gameAt && String(manifest?.dirPath ?? '').startsWith('/c/programs/games/')) {
        value.gameAt = clock()
        value.game = String(manifest.name ?? command ?? '').slice(0, 64)
        write(value)
        return !value.welcomeAt
      }
      return false
    },
  }
}

export function initProtocol(os, win = window) {
  if (os.protocol42) return os.protocol42
  let storage
  try { storage = win.localStorage } catch {}
  const story = createCase(storage ?? { getItem() { throw Error('Unavailable') }, setItem() { throw Error('Unavailable') } }, { onAward: id => os.achievements?.unlock(id) })
  const experiment = experimentStore(storage, Date.now)
  experiment.begin()
  const unlock = id => { try { Promise.resolve(os.achievements?.unlock(id)).catch(() => {}) } catch {} }
  // HAL ships as an account now, so creating his profile is no longer possible.
  try { if (String(os.env?.USER ?? '').toLowerCase() === 'hal9000') unlock('system.hal') } catch {}
  let running = false

  os.protocol42 = {
    ...story,
    snapshot: story.snapshot,
    get persistent() { return story.persistent },
    experiment: () => experiment.read(),
    noteLaunch(manifest) {
      try { if (experiment.note(manifest)) unlock('protocol42.experiment093') } catch {}
    },
    unlock(id) { if (/^protocol42\.[a-z0-9]+$/.test(id)) unlock(id) },
    reply(persona, input) {
      if (persona === 'sherlock') return story.talk(input)
      const snapshot = story.snapshot()
      if (persona === 'hal9000' && /\bpod ?bay doors?\b/i.test(input)) unlock('protocol42.podbay')
      const line = personaReply(persona, input, snapshot, { experiment: experiment.read() })
      if (line) return line
      if (snapshot.completedAt && /\b(case|reset|skynet|uptime|coffee|incident|host)\b/i.test(input)) return FAREWELLS[persona] ?? null
      return null
    },
    async reset() {
      if (!story.snapshot().revealed || story.snapshot().completedAt || running) return false
      running = true
      let ok = false
      try {
        ok = await askConfirm('Simulate the physical host reset? Save all open work first. No files, accounts or achievements will be deleted. The desktop will reload after the sequence.', { label: 'SYS42 Maintenance', agree: 'Reset the host', decline: 'Not yet' })
      } finally {
        if (!ok) running = false
      }
      if (!ok) return false
      const d = win.document, overlay = d.createElement('div'), output = d.createElement('pre'), next = d.createElement('button'), cancel = d.createElement('button')
      overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'SYS42 host maintenance')
      Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '2147483647', background: '#080b08', color: '#a7e7a0', padding: 'clamp(16px,5vw,64px)', overflow: 'auto', font: '16px monospace', display: 'flex', flexDirection: 'column', gap: '16px' })
      output.style.whiteSpace = 'pre-wrap'; output.setAttribute('aria-live', 'polite'); next.textContent = 'Continue'; cancel.textContent = 'Abort reset'; overlay.append(output, next, cancel); d.body.append(overlay)
      let index = 0, finishing = false
      const previous = d.activeElement
      const siblings = [...d.body.children].filter(e => e !== overlay).map(e => [e, e.inert])
      siblings.forEach(([e]) => { e.inert = true })
      const close = () => { overlay.remove(); siblings.forEach(([e, v]) => { e.inert = v }); running = false; previous?.focus?.() }
      const show = () => { output.textContent = HOST_STAGES[index].join('\n\n'); next.textContent = index === HOST_STAGES.length - 1 ? 'Return to Windows 93.11' : 'Continue' }
      cancel.onclick = close
      overlay.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); if (!finishing) close() } else if (e.key === 'Tab') { e.preventDefault(); (d.activeElement === next ? cancel : next).focus() } }
      next.onclick = () => {
        if (index < HOST_STAGES.length - 1) { index++; show(); return }
        if (!story.complete()) { close(); return }
        if (!story.persistent) { output.textContent = 'Host reset complete, but the browser refused to save the case. Completion is available for this session only.'; next.textContent = 'Return without reloading'; next.onclick = close; cancel.hidden = true; return }
        finishing = true; next.disabled = true; cancel.disabled = true
        try { os.diagnostics?.record({ source: 'SYS42', title: 'Host cold reset completed', message: 'First physical restart since 1993-11-29 23:57.', simulated: true }) } catch {}
        win.setTimeout(() => win.location.reload(), 1000)
      }
      show(); next.focus(); return true
    },
  }
  return os.protocol42
}
