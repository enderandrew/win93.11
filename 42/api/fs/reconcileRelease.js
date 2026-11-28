import { fileIndex } from "../fileIndex.js"
import { fs } from "../fs.js"
import { CBOR } from "../../formats/data/CBOR.js"
import { JSON5 } from "../../formats/data/JSON5.js"
import { mergeFiles } from "./reconcile/mergeFiles.js"
import { mergeDesktop } from "./reconcile/mergeDesktop.js"

const DESKTOP = "/c/users/windows93/config/desktop.json5"

/**
 * Reconcile once per installed release, before user managers are initialized.
 * Both the baseline and index are committed together so retries remain safe.
 * @param {{revision: string}} release
 * @returns {Promise<void>}
 */
export async function reconcileRelease(release) {
  if ((await fileIndex.store.get("releaseRevision")) === release.revision) {
    return
  }
  const previous = await fileIndex.store.get("release")

  // Read both baseline files from the same verified release, not an
  // arbitrary cache or a newer network deployment.
  const name = `sys42-release-${release.revision}`
  if (!(await caches.has(name))) throw new Error("Installed release cache missing")
  const cache = await caches.open(name)
  const [indexResponse, desktopResponse] = await Promise.all([
    cache.match("/files.cbor"),
    cache.match(DESKTOP),
  ])
  if (!indexResponse?.ok) {
    throw new Error("Installed release has no file index")
  }
  const files = CBOR.decode(await indexResponse.arrayBuffer())
  if (desktopResponse && !desktopResponse.ok) {
    throw new Error("Installed release has an invalid desktop configuration")
  }
  const desktop = desktopResponse
    ? JSON5.parse(await desktopResponse.text())
    : (previous?.desktop ?? {})
  // Without an old baseline, absence in the home is conservatively a deletion.
  const merged = mergeFiles(
    previous?.files,
    fileIndex.value,
    files,
    previous?.ownedFolders,
    previous?.deletedPaths,
  )

  let currentDesktop
  if (fileIndex.has(DESKTOP)) {
    try {
      currentDesktop =
        fileIndex.get(DESKTOP) === 0
          ? (previous?.desktop ?? desktop)
          : await fs.readJSON5(DESKTOP)
    } catch {
      // Keep malformed local settings intact instead of replacing user bytes.
    }
  }

  await fileIndex.flush()
  fileIndex.value = merged.files
  if (desktopResponse && currentDesktop && fileIndex.has(DESKTOP)) {
    const value = mergeDesktop(
      previous?.desktop ?? desktop,
      currentDesktop,
      desktop,
      merged.files,
    )
    if (JSON.stringify(value) !== JSON.stringify(currentDesktop)) {
      await fs.writeJSON5(DESKTOP, value)
    }
  }
  await fileIndex.flush()
  await fileIndex.store.fromEntries([
    ["value", fileIndex.value],
    ["releaseRevision", release.revision],
    [
      "release",
      {
        ...release,
        files,
        desktop,
        ownedFolders: merged.ownedFolders,
        deletedPaths: merged.deletedPaths,
      },
    ],
  ])
  localStorage.removeItem("sys42_rootuser_timestamp")
}
