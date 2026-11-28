import { locate } from "../../../lib/type/object/locate.js"

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Preserve local layout/preferences, adopt untouched defaults, and remove
 * positions for shortcuts that no longer exist in the merged filesystem.
 * @param {object} previous
 * @param {object} current
 * @param {object} next
 * @param {object} files
 * @returns {object}
 */
export function mergeDesktop(previous, current, next, files) {
  const result = { ...current }
  for (const key of new Set([...Object.keys(previous), ...Object.keys(next)])) {
    if (key === "icons" || key === "mobile") continue
    if (same(current[key], previous[key])) {
      if (key in next) result[key] = next[key]
      else delete result[key]
    }
  }

  result.icons = { ...current.icons }
  for (const [path, position] of Object.entries(next.icons ?? {})) {
    if (same(current.icons?.[path], previous.icons?.[path])) {
      result.icons[path] = position
    }
  }
  if (current.mobile) result.mobile = { ...current.mobile }
  for (const positions of [result.icons, result.mobile]) {
    for (const path of Object.keys(positions ?? {})) {
      if (locate(files, path.replace(/\/$/, ""), "/") === undefined) {
        delete positions[path]
      }
    }
  }

  // Reserve user positions first; leave conflicting new defaults to auto-layout.
  const occupied = new Set()
  const paths = Object.keys(result.icons).sort(
    (a, b) =>
      Number(!(a in (current.icons ?? {}))) -
      Number(!(b in (current.icons ?? {}))),
  )
  for (const path of paths) {
    const position = result.icons[path]
    const cell = `${position.column}:${position.row}`
    if (occupied.has(cell) && !(path in (current.icons ?? {}))) {
      delete result.icons[path]
    } else occupied.add(cell)
  }
  return result
}
