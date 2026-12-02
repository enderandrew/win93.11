// Shared local notification inbox. No telemetry; no stored executable callbacks.
import { getDesktopRealm } from "../env/realm/getDesktopRealm.js"
const KEY = Symbol.for("windows93.11.notifications.v1")
const LIMIT = 150
export const ACTION_COMMANDS = Object.freeze(["eventvwr", "devmangler", "perfmon", "winsat", "storageinspect", "actioncenter", "wifi93", "winupdate93", "achievements", "controlpanel93", "restore93", "regedit93", "taskschd93", "useraccounts93", "crashreport93", "psr93", "fx", "editions93", "help93", "welcome93", "clipboard93", "snapshot93", "crimewire"])
const validAction = (value) => ACTION_COMMANDS.includes(value) ? value : undefined
const str = (v, n) => String(v ?? "").slice(0, n)
export function createInbox(storage, key = "w93.notifications", limit = LIMIT) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError("Invalid inbox capacity")
  let entries = [], muted = [], dnd = false, sequence = 0, version = 0, lastRaw
  function sanitize(e) {
    return { time: Number.isFinite(e.time) && Math.abs(e.time) <= 8.64e15 ? e.time : Date.now(), source: str(e.source, 80), title: str(e.title, 160), message: str(e.message, 1000), level: ["info", "warning", "error"].includes(e.level) ? e.level : "info", simulated: !!e.simulated, action: validAction(e.action) }
  }
  function sync() {
    try {
      if (!storage) return
      const raw = storage.getItem(key)
      if (raw === lastRaw) return
      const saved = JSON.parse(raw || "null")
      if (saved !== null && !Array.isArray(saved.entries)) return
      const seen = new Set()
      entries = (saved?.entries ?? []).filter(e => {
        if (!e || !Number.isSafeInteger(e.id) || e.id < 1 || !Number.isFinite(e.time) || seen.has(e.id)) return false
        seen.add(e.id); return true
      }).slice(0, limit).map(e => ({ ...sanitize(e), id: e.id, read: !!e.read }))
      sequence = Math.max(sequence, Number.isSafeInteger(saved?.sequence) ? saved.sequence : 0, ...entries.map(e => e.id))
      muted = Array.isArray(saved?.muted) ? [...new Set(saved.muted.filter(s => typeof s === "string").map(s => s.slice(0, 80)))].slice(0, 64) : []
      dnd = saved?.dnd === true
      lastRaw = raw
      version++
    } catch {} // Corrupt or unavailable storage must not break the desktop.
  }
  sync()
  function save() {
    version++
    try {
      if (!storage) return
      const raw = JSON.stringify({ entries, muted, dnd, sequence })
      storage.setItem(key, raw)
      lastRaw = raw
    } catch {} // Retain in-memory history after quota/permission failure.
  }
  return {
    sync,
    add(e) { sync(); entries.unshift({ ...sanitize(e), id: ++sequence, read: false }); entries.length = Math.min(entries.length, limit); save(); return { ...entries[0] } },
    list: () => entries.map(e => ({ ...e })),
    get version() { return version },
    get unread() { return entries.filter(e => !e.read).length },
    get dnd() { return dnd },
    setDnd(value) { sync(); dnd = !!value; save() },
    mutedSources: () => [...muted],
    isMuted(source) { return muted.includes(source) },
    setMuted(source, value) { sync(); source = str(source, 80); muted = muted.filter(s => s !== source); if (value && source) muted = [...muted, source].slice(-64); save() },
    shouldPresent(source, level) { return level === "error" || (!dnd && !muted.includes(source)) },
    markRead(id) { sync(); const e = entries.find(e => e.id === id); if (e && !e.read) { e.read = true; save() } },
    markAllRead() { sync(); if (entries.some(e => !e.read)) { entries.forEach(e => e.read = true); save() } },
    dismiss(id) { sync(); const next = entries.filter(e => e.id !== id); if (next.length !== entries.length) { entries = next; save() } },
    clear() { sync(); entries = []; save() },
  }
}

function inbox() {
  let realm
  try { realm = getDesktopRealm() } catch { realm = globalThis }
  const home = realm.os?.env?.HOME ?? realm.sys42?.env?.HOME ?? "default"
  const key = `w93.notifications.v1:${home}`
  let map = realm[KEY]
  if (!map) {
    map = realm[KEY] = new Map()
    realm.addEventListener?.("storage", e => {
      if (e.key === null) { for (const instance of map.values()) instance.sync() }
      else map.get(e.key)?.sync()
    })
  }
  if (!map.has(key)) {
    let storage
    try { storage = realm.localStorage } catch {}
    map.set(key, createInbox(storage, key))
  }
  return map.get(key)
}
export const notifications = {
  add: e => inbox().add(e), list: () => inbox().list(),
  get version() { return inbox().version }, get unread() { return inbox().unread }, get dnd() { return inbox().dnd },
  setDnd: v => inbox().setDnd(v), mutedSources: () => inbox().mutedSources(), isMuted: s => inbox().isMuted(s), setMuted: (s,v) => inbox().setMuted(s,v),
  shouldPresent: (s,l) => inbox().shouldPresent(s,l), markRead: id => inbox().markRead(id), markAllRead: () => inbox().markAllRead(), dismiss: id => inbox().dismiss(id), clear: () => inbox().clear(),
}
