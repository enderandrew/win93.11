// Session-only monitor. No file contents or executable callbacks are retained.
const active = new Map(), history = []
let serial = 0
export function beginOperation({ title = 'Working…', total = 0, from, to } = {}) {
  const id = ++serial
  const row = { id, title: String(title), total, from, to, count: 0, percent: 0, name: '', state: 'active' }
  active.set(id, row)
  return {
    update(count, percent, name) { if (active.has(id)) Object.assign(row, { count, percent, name: String(name || '') }) },
    finish(state = 'finished') { if (!active.delete(id)) return; history.unshift({ ...row, state }); if (history.length > 30) history.length = 30 },
  }
}
export function listOperations() { return [...Array.from(active.values()).reverse(), ...history].map(row => ({ ...row })) }
