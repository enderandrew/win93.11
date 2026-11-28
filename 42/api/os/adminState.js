// Administrative state is profile-scoped, bounded and never contains inode IDs.
// No dependency on os.js: the BIOS consumes pending restores before user managers load.
export const CONFIG_FILES = Object.freeze(["config/desktop.json5", "config/shell.json5", "config/themes.json5", "config/style.css"])
const MAX_FILE = 256 * 1024, MAX_TOTAL = 512 * 1024, MAX_ENTRIES = 256, MAX_POINTS = 6
export function validHome(home) { return typeof home === "string" && /^\/c\/users\/[A-Za-z0-9][A-Za-z0-9 _.-]{0,63}$/.test(home) && !home.endsWith(".") && !home.endsWith(" ") }
export function validRelative(path) {
  return typeof path === "string" && (CONFIG_FILES.includes(path) || /^desktop\/[\p{L}\p{N}][\p{L}\p{N} _.,!()@+&'\-]{0,180}\.desktop$/iu.test(path))
}
export function stateKey(home, kind) {
  if (!validHome(home)) throw new Error("Unsupported profile path")
  return `w93.admin.v1:${home}:${kind}`
}
export function readState(storage, home, kind, fallback) {
  const raw = storage.getItem(stateKey(home, kind))
  if (raw === null) return fallback
  if (raw.length > 8 * 1024 * 1024) throw new Error("Administrative state exceeds its size limit")
  return JSON.parse(raw)
}
export function writeState(storage, home, kind, value) { storage.setItem(stateKey(home, kind), JSON.stringify(value)) }
export function validateEntries(entries, allowMissing = false) {
  if (!Array.isArray(entries) || entries.length > MAX_ENTRIES) throw new Error("Invalid restore file list")
  let total = 0; const seen = new Set()
  for (const item of entries) {
    if (!item || !validRelative(item.path) || seen.has(item.path)) throw new Error("Invalid or duplicate restore path")
    seen.add(item.path)
    if (allowMissing && item.text === null) continue
    if (typeof item.text !== "string" || item.text.length > MAX_FILE) throw new Error(`Invalid restore contents: ${item.path}`)
    const bytes = new TextEncoder().encode(item.text).byteLength
    if (bytes > MAX_FILE) throw new Error(`Restore file exceeds byte limit: ${item.path}`)
    total += bytes
    if (total > MAX_TOTAL) throw new Error("Restore point exceeds its size limit")
  }
  if (!allowMissing && seen.has("config/themes.json5") !== seen.has("config/style.css")) throw new Error("Appearance configuration and generated stylesheet must be restored together")
  return entries.map(({ path, text }) => ({ path, text }))
}
export function validatePoint(point, home) {
  if (!point || point.version !== 1 || point.home !== home || typeof point.id !== "string" || !/^[a-z0-9-]{1,80}$/i.test(point.id) || typeof point.name !== "string" || point.name.length > 100 || !Number.isFinite(point.time)) throw new Error("Invalid or foreign restore point")
  return { version: 1, home, id: point.id, name: point.name, time: point.time, entries: validateEntries(point.entries) }
}
export function listPoints(storage, home) {
  const list = readState(storage, home, "points", [])
  if (!Array.isArray(list) || list.length > MAX_POINTS) throw new Error("Invalid restore point catalog")
  return list.map(p => validatePoint(p, home))
}
export function savePoint(storage, home, point) {
  const value = validatePoint(point, home)
  const list = listPoints(storage, home)
  if (list.length >= MAX_POINTS) throw new Error("Six restore points already exist. Delete one explicitly first.")
  if (list.some(p => p.id === value.id)) throw new Error("Duplicate restore point")
  writeState(storage, home, "points", [value, ...list]); return value
}
export function deletePoint(storage, home, id) { writeState(storage, home, "points", listPoints(storage, home).filter(p => p.id !== id)) }
// Never follow symlink descriptors or aliases in any ancestor. Filesystem writes
// follow symlinks, so this check is required both before preview and before write.
function checkedPath(index, home, relative) {
  if (!validHome(home) || !validRelative(relative)) throw new Error("Unsafe restore path")
  const path = `${home}/${relative}`
  const parts = path.slice(1).split("/")
  for (let i = 1; i < parts.length; i++) {
    const dir = "/" + parts.slice(0, i).join("/")
    if (!index.isDir(dir) || index.isLink(dir)) throw new Error(`Not a real directory: ${dir}`)
  }
  if (index.has(path) && (!index.isFile(path) || index.isLink(path))) throw new Error(`Not a regular file: ${path}`)
  return path
}
export async function readApprovedFile(fs, index, home, relative) {
  const path = checkedPath(index, home, relative)
  if (!index.has(path)) return null
  // Bound reads even if an otherwise approved file contains an enormous blob.
  const reader = fs.source(path).getReader()
  const decoder = new TextDecoder("utf-8", { fatal: true }); let text = "", bytes = 0
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > MAX_FILE) throw new Error(`File too large: ${relative}`)
      text += decoder.decode(value, { stream: true })
    }
    return text + decoder.decode()
  } finally { try { await reader.cancel() } finally { reader.releaseLock() } }
}
export async function capturePoint({ fs, index, home, name, parse, now = Date.now, id = () => crypto.randomUUID() }) {
  const entries = []
  for (const path of CONFIG_FILES) {
    const text = await readApprovedFile(fs, index, home, path)
    if (text !== null) entries.push({ path, text })
  }
  // A missing half of the Appearance pair is not a valid restore state.
  if (entries.some(e => e.path === "config/themes.json5") !== entries.some(e => e.path === "config/style.css")) {
    for (let i = entries.length - 1; i >= 0; i--) if (["config/themes.json5", "config/style.css"].includes(entries[i].path)) entries.splice(i, 1)
  }
  for (const file of index.readDir(`${home}/desktop`, { sort: false })) {
    const path = `desktop/${file}`
    if (!validRelative(path) || index.isLink(`${home}/${path}`)) continue
    if (entries.length >= MAX_ENTRIES) throw new Error("Too many files for a bounded restore point")
    const text = await readApprovedFile(fs, index, home, path)
    if (text !== null) entries.push({ path, text })
  }
  const point = validatePoint({ version: 1, home, id: id(), name: String(name || "Last Known Adequate Configuration").trim().slice(0, 100), time: now(), entries }, home)
  validateContents(point.entries, parse)
  return point
}
const record = value => !!value && typeof value === "object" && !Array.isArray(value)
export const SHELL_BOOLEAN_KEYS = Object.freeze(["nags", "trails", "activated"])
export function editShellConfig(text, values, format) {
  const current = text === null ? {} : format.parse(text)
  if (!record(current)) throw new Error("Invalid shell configuration; original left unchanged")
  const next = { ...current }
  for (const key of SHELL_BOOLEAN_KEYS) {
    if (!Object.hasOwn(values, key) || typeof values[key] !== "boolean") throw new Error(`Expected boolean for ${key}`)
    next[key] = values[key]
  }
  if (SHELL_BOOLEAN_KEYS.every(key => current[key] === next[key])) return text
  return text === null ? format.stringify(next) : format.patch(text, next, { guessIndent: true, guessQuote: true, guessNewlines: true })
}
export function validateContents(entries, parse) {
  for (const { path, text } of entries) {
    if (text === null) continue
    if (path.endsWith(".json5")) {
      const value = parse(text)
      if (!record(value)) throw new Error(`Expected configuration object: ${path}`)
      if (path === "config/desktop.json5" && (!record(value.icons) || Object.values(value.icons).some(v => !record(v)))) throw new Error("Invalid desktop icon layout")
      if (path === "config/shell.json5" && (SHELL_BOOLEAN_KEYS.some(key => Object.hasOwn(value, key) && typeof value[key] !== "boolean") || (Object.hasOwn(value, "recent") && !Array.isArray(value.recent)))) throw new Error("Invalid shell preferences")
      if (path === "config/themes.json5" && (typeof value.current !== "string" || !value.current.startsWith("/") || !value.current.endsWith(".theme.css") || value.current.includes("..") || /[?#\\$%]/.test(value.current) || (value.options !== undefined && !record(value.options)) || (value.overrides !== undefined && !record(value.overrides)))) throw new Error("Invalid Appearance configuration")
    } else if (/\.desktop$/i.test(path) && !/^\s*\[Desktop Entry\]/m.test(text)) throw new Error(`Invalid desktop shortcut: ${path}`)
  }
}
export async function previewPoint({ fs, index, home, point, parse }) {
  const value = validatePoint(point, home)
  validateContents(value.entries, parse)
  const theme = value.entries.find(e => e.path === "config/themes.json5")
  if (theme && !index.isFile(parse(theme.text).current)) throw new Error("The saved theme is no longer installed")
  const changes = []
  for (const { path, text } of value.entries) {
    const previous = await readApprovedFile(fs, index, home, path)
    if (previous !== text) changes.push({ path, before: previous, after: text })
  }
  return changes
}
export function queueRestore(storage, home, point, changes) {
  if (readState(storage, home, "pending", null) !== null) throw new Error("A restore is already pending. Restart to finish it before scheduling another.")
  const value = validatePoint(point, home)
  const expected = validateEntries(changes.map(e => ({ path: e.path, text: e.before })), true)
  writeState(storage, home, "pending", { version: 1, status: "queued", point: value, expected })
}
export function cancelQueuedRestore(storage, home) {
  const pending = readState(storage, home, "pending", null)
  if (pending?.status !== "queued") return false
  storage.removeItem(stateKey(home, "pending")); return true
}
async function replaceFile(fs, index, home, entry) {
  const path = checkedPath(index, home, entry.path)
  if (entry.text === null) { if (index.has(path)) await fs.delete(path) }
  else await fs.writeText(path, entry.text)
}
// Boot-only recovery journal. If interrupted after staging backups, roll back
// rather than guessing whether all files reached durable storage.
export async function applyPendingRestore({ fs, index, storage, home, parse, onCommit = async () => {} }) {
  let pending = readState(storage, home, "pending", null)
  if (!pending) return null
  if (pending.version !== 1) throw new Error("Invalid pending restore format")
  const point = validatePoint(pending.point, home)
  validateContents(point.entries, parse)
  const key = stateKey(home, "pending")
  if (pending.status === "committed") { await onCommit(point); storage.removeItem(key); return { ok: true, name: point.name, recovered: true } }
  async function rollback(journal) {
    const backups = validateEntries(journal.backups, true)
    const targets = new Map(point.entries.map(e => [e.path, e.text]))
    for (const backup of backups) {
      if (!targets.has(backup.path)) throw new Error("Invalid rollback target")
      const current = await readApprovedFile(fs, index, home, backup.path)
      // Refuse to clobber a concurrent or external edit.
      if (current !== backup.text && current !== targets.get(backup.path)) throw new Error(`Concurrent change: ${backup.path}; backup retained`)
      if (current !== backup.text) await replaceFile(fs, index, home, backup)
    }
    await index.flush()
    storage.removeItem(key)
  }
  if (pending.status === "applying") { await rollback(pending); return { ok: false, name: point.name, recovered: true, message: "Interrupted restore rolled back." } }
  if (pending.status !== "queued") throw new Error("Unknown restore status")
  const changes = await previewPoint({ fs, index, home, point, parse })
  const backups = validateEntries(changes.map(e => ({ path: e.path, text: e.before })), true)
  const expected = validateEntries(pending.expected, true)
  if (JSON.stringify(backups) !== JSON.stringify(expected)) throw new Error("Files changed after preview; cancel the queued restore and preview again")
  pending = { ...pending, status: "applying", backups }
  writeState(storage, home, "pending", pending) // quota failure here changes no files
  try {
    for (const change of changes) {
      const current = await readApprovedFile(fs, index, home, change.path)
      if (current !== change.before) throw new Error(`Concurrent change: ${change.path}`)
      await replaceFile(fs, index, home, { path: change.path, text: change.after })
    }
    await index.flush()
    writeState(storage, home, "pending", { version: 1, status: "committed", point })
  } catch (error) {
    try { await rollback(pending) } catch (failure) { throw new AggregateError([error, failure], "Restore failed; recovery journal retained") }
    return { ok: false, name: point.name, message: `Restore rolled back: ${error.message}` }
  }
  await onCommit(point)
  storage.removeItem(key)
  return { ok: true, name: point.name, count: changes.length }
}
