import { mergeFiles } from "./mergeFiles.js"
import { mergeDesktop } from "./mergeDesktop.js"
import { isDirDescriptor } from "../isDirDescriptor.js"

function restoreDefaults(current, defaults, previous) {
  if (current === undefined) return defaults
  if (!isDirDescriptor(current) || !isDirDescriptor(defaults)) return current
  if (previous === undefined) return current
  const result = { ...current }
  for (const [name, value] of Object.entries(defaults)) {
    result[name] = restoreDefaults(current[name], value, previous[name])
  }
  return result
}

/**
 * Propose the new layout once to pre-3.2.1 users, including deleted defaults.
 * Local files and edited shortcuts retain their descriptors.
 * @param {{previous: object, current: object, next: object,
 *   currentDesktop?: object, nextDesktop: object}} options
 * @returns {{files: object, desktop: object | undefined}}
 */
export function mergeLegacyDesktop({
  previous,
  current,
  next,
  currentDesktop,
  nextDesktop,
}) {
  const restored = restoreDefaults(current, next, previous.files)
  const { files } = mergeFiles(previous.files, restored, next)
  if (!currentDesktop) return { files, desktop: undefined }

  // Restored defaults with no saved position should adopt their new position.
  const baseline = {
    ...previous.desktop,
    icons: Object.fromEntries(
      Object.entries(previous.desktop.icons).filter(
        ([path]) => path in (currentDesktop.icons ?? {}),
      ),
    ),
  }
  return {
    files,
    desktop: mergeDesktop(baseline, currentDesktop, nextDesktop, files),
  }
}
