import { system } from "./system.js"
import { FileIndex } from "./fs/FileIndex.js"
import { loadCBOR } from "./load/loadCBOR.js"
import { CBOR } from "../formats/data/CBOR.js"

const populate = async (options) => {
  const revision = system.releaseRevision
  if (revision && globalThis.caches) {
    const response = await caches.match("/files.cbor", { cacheName: `sys42-release-${revision}` })
    if (!response?.ok) throw new Error("Active release file catalog is missing")
    return CBOR.decode(await response.arrayBuffer())
  }
  return loadCBOR("/files.cbor", options)
}

/** @type {FileIndex} */
export let fileIndex

if (system.fileIndex) fileIndex = system.fileIndex
else {
  fileIndex = new FileIndex({}, { populate })
  await fileIndex.init()
  system.fileIndex = fileIndex
}
