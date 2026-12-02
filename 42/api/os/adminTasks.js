// Browser-session task scheduler: explicit app IDs only, never arbitrary shell commands.
import { readState, writeState } from "./adminState.js"
const MINUTE = 60_000, MAX_TASKS = 32, MAX_INTERVAL = 7 * 24 * 60 * MINUTE
const BLOCKED = new Set(["js", "hydra", "crimewire", "shutdown", "reboot", "format", "taskschd93", "crashreport93"])
export function schedulable(manifest) {
  return !!manifest && typeof manifest.command === "string" && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(manifest.command) && !BLOCKED.has(manifest.command.toLowerCase()) && (typeof manifest.module === "string" || typeof manifest.document === "string") && !manifest.tray && !manifest.hasAudioInput
}
export function validateTask(task) {
  if (!task || typeof task.id !== "string" || !/^[a-z0-9-]{1,80}$/i.test(task.id) || typeof task.command !== "string" || !/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(task.command) || BLOCKED.has(task.command.toLowerCase()) || !Number.isSafeInteger(task.next) || task.next < 0 || task.next > 8.64e15 || !Number.isSafeInteger(task.interval) || (task.interval !== 0 && (task.interval < MINUTE || task.interval > MAX_INTERVAL)) || typeof task.enabled !== "boolean") throw new Error("Invalid scheduled task")
  return { id: task.id, command: task.command, next: task.next, interval: task.interval, enabled: task.enabled, status: String(task.status ?? "Waiting").slice(0, 200) }
}
export function loadTasks(storage, home) {
  const tasks = readState(storage, home, "tasks", [])
  if (!Array.isArray(tasks) || tasks.length > MAX_TASKS) throw new Error("Invalid scheduled task catalog")
  const result = tasks.map(validateTask)
  if (new Set(result.map(t => t.id)).size !== result.length) throw new Error("Duplicate task IDs")
  return result
}
export function saveTasks(storage, home, tasks) {
  if (tasks.length > MAX_TASKS || new Set(tasks.map(t => t.id)).size !== tasks.length) throw new Error("Maximum 32 unique tasks")
  writeState(storage, home, "tasks", tasks.map(validateTask))
}
// Claim every due task persistently before any app launch. On reload, hidden
// tabs and safe mode, skip missed occurrences; no burst of catch-up launches.
export function advanceTasks(tasks, now, { skip = false, grace = 60_000 } = {}) {
  const due = []
  const next = tasks.map(task => {
    if (!task.enabled || task.next > now) return task
    const missed = skip || now - task.next > grace
    if (!missed) due.push(task)
    return { ...task, enabled: task.interval > 0, next: task.interval ? task.next + (Math.floor((now - task.next) / task.interval) + 1) * task.interval : task.next, status: missed ? "Missed — not replayed" : "Claimed for launch" }
  })
  return { tasks: next, due }
}
export async function tickTasks({ storage, home, now = Date.now(), skip = false, getManifest, launch, canLaunch = () => true, report = () => {} }) {
  const current = loadTasks(storage, home)
  const result = advanceTasks(current, now, { skip })
  if (result.tasks.every((t, i) => t === current[i])) return 0
  saveTasks(storage, home, result.tasks) // if persistence fails, launch nothing
  for (const task of result.due) {
    let status, ok = false
    try {
      const manifest = getManifest(task.command)
      if (!schedulable(manifest) || manifest.command !== task.command) throw new Error("Application unavailable or not schedulable")
      if (!canLaunch()) throw new Error("Desktop became unavailable; occurrence skipped")
      const app = await launch(task.command)
      if (app?.signal?.aborted) throw new Error("Application closed or failed during launch")
      status = "Launch requested"; ok = true
    } catch (error) { status = `Failed: ${error.message ?? error}` }
    const latest = loadTasks(storage, home)
    const claimed = result.tasks.find(t => t.id === task.id)
    // An explicit edit/removal while an app loads must not resurrect a task.
    saveTasks(storage, home, latest.map(t => t.id === task.id && t.next === claimed.next && t.status === claimed.status ? { ...t, status } : t))
    try { report(task, ok, status) } catch {}
  }
  return result.due.length
}
