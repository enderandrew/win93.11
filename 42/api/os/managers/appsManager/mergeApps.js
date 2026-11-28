/**
 * Replace shipped registrations, retaining apps installed from other paths.
 * User commands take precedence if a new shipped app uses the same command.
 * @param {string[]} previousPaths
 * @param {Record<string, any>} current
 * @param {any[]} incoming Normalized shipped manifests.
 * @returns {Record<string, any>}
 */
export function mergeApps(previousPaths, current, incoming) {
  const shipped = new Set([
    ...previousPaths,
    ...incoming.map((manifest) => manifest.manifestPath),
  ])
  const result = Object.fromEntries(
    Object.entries(current).filter(([, app]) => !shipped.has(app.manifestPath)),
  )
  for (const manifest of incoming) result[manifest.command] ??= manifest
  return result
}
