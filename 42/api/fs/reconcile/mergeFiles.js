import { isDirDescriptor as isDir } from "../isDirDescriptor.js"

const HOME = "/c/users/windows93"
const PERSONAL_ROOTS = ["/c/users/", "/c/libs/", "/c/programs/"]

/**
 * Merge shipped descriptors without reading user file contents. Local writes have
 * their own inode; missing baseline paths represent user deletions.
 * @param {object | undefined} previous
 * @param {object} current
 * @param {object} next
 * @param {string[]} [ownedFolders] Persisted user-owned folder paths.
 * @param {string[]} [deletedPaths] Persisted deletions in the default home.
 * @returns {{files: object, ownedFolders: string[], deletedPaths: string[]}}
 */
export function mergeFiles(
  previous,
  current,
  next,
  ownedFolders = [],
  deletedPaths = [],
) {
  const owned = new Set(ownedFolders)
  const hasShippedFile = (value) =>
    value === 0 || (isDir(value) && Object.values(value).some(hasShippedFile))
  // On first migration only zero descriptors prove a missing system file was
  // shipped. Home absences remain conservative because its baseline is unknown.
  const legacy = (local, incoming, path = "") => {
    if (path === HOME) return incoming
    if (
      isDir(local) &&
      PERSONAL_ROOTS.some((root) => path.startsWith(root)) &&
      !hasShippedFile(local)
    ) {
      owned.add(path)
      return incoming
    }
    if (!isDir(local)) return incoming ?? (local === 0 ? 0 : undefined)
    const result = { ...(isDir(incoming) ? incoming : {}) }
    for (const [key, value] of Object.entries(local)) {
      const entry = legacy(value, result[key], path + "/" + key)
      if (entry !== undefined) result[key] = entry
    }
    return Object.keys(result).length > 0 || isDir(incoming)
      ? result
      : undefined
  }
  previous ??= legacy(current, next)
  const deleted = new Set(deletedPaths)
  const merge = (before, local, incoming, path, removing = false) => {
    if (owned.has(path)) return local
    if (
      before === undefined &&
      isDir(local) &&
      PERSONAL_ROOTS.some((root) => path.startsWith(root))
    ) {
      owned.add(path)
      return local
    }

    const personal = path === HOME || path.startsWith(HOME + "/")
    if (personal) {
      if (local === undefined && (before !== undefined || deleted.has(path))) {
        deleted.add(path)
        return
      }
      deleted.delete(path)
      if (!isDir(local) && local !== before) return local
    }

    // These are runtime state, even if a future release ships the same paths.
    if (path === "/users.json5" && local !== undefined) return local
    if (path === "/style.css" && typeof local === "string") return local

    if (isDir(incoming) || (isDir(before) && isDir(local))) {
      const result = {}
      for (const key of new Set([
        ...Object.keys(isDir(local) ? local : {}),
        ...Object.keys(isDir(before) ? before : {}),
        ...Object.keys(isDir(incoming) ? incoming : {}),
      ])) {
        const value = merge(
          isDir(before) ? before[key] : undefined,
          isDir(local) ? local[key] : undefined,
          isDir(incoming) ? incoming[key] : undefined,
          path + "/" + key,
          removing || (isDir(before) && !isDir(incoming)),
        )
        if (value !== undefined) result[key] = value
      }
      if (isDir(incoming) || Object.keys(result).length > 0) return result
      return incoming
    }

    if (personal && isDir(local)) return local
    if (before === undefined && incoming === undefined) {
      return personal || !removing ? local : undefined
    }
    return incoming
  }

  const files = merge(previous, current, next, "")
  return { files, ownedFolders: [...owned], deletedPaths: [...deleted] }
}
