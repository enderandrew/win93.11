import { loadArrayBuffer } from "../../api/load/loadArrayBuffer.js"
import { ensureURL } from "../../api/os/ensureURL.js"
import { getBasename } from "../../lib/syntax/path/getBasename.js"

const PROGRESS = 4
const FILE = 2
const DONE = 1
const ERROR = 8

/**
 * @param {string | File | Blob} src
 * @param {{ progress?: Function, password?: string }} [options]
 * @param {Transferable[]} [transfer]
 * @returns {Promise<any[]>}
 */
export async function extract(src, options, transfer) {
  src = await src
  if (typeof src === "string") src = await ensureURL(src)

  const arrayBuffer = await (typeof src === "string"
    ? loadArrayBuffer(src)
    : src.arrayBuffer())

  const name =
    typeof src === "string" ? getBasename(src) : src?.name || "archive"

  const worker = new Worker(import.meta.resolve("./sevenZip/sevenZip.w.js"), {
    type: "module",
  })

  const items = []

  return new Promise((resolve, reject) => {
    worker.onerror = (e) => {
      worker.terminate()
      reject(new Error(e.message || "7-Zip worker failed"))
    }

    worker.onmessage = ({ data }) => {
      if (!data) return

      if (data.t === PROGRESS) {
        if (options?.progress) {
          const num = Math.floor((data.current / data.total) * 100)
          if (Number.isNaN(num)) return
          options.progress(num, data.current, data.total)
        }
        return
      }

      if (data.t === FILE) {
        items.push({
          name: data.file,
          size: data.size,
          file: new File([data.data], getBasename(data.file)),
        })
        return
      }

      if (data.t === DONE) {
        resolve(items)
        worker.terminate()
        return
      }

      if (data.t === ERROR) {
        reject(new Error(data.message))
        worker.terminate()
      }
    }

    const bytes = new Uint8Array(arrayBuffer)
    worker.postMessage(
      { bytes, name, password: options?.password },
      transfer ?? [bytes.buffer],
    )
  })
}

// /**
//  * @param {any} files
//  * @param {{ progress?: Function, password?: string }} [options]
//  * @param {Transferable[]} [transfer]
//  * @returns {Promise<ReadableStream>}
//  */
// export async function pack(files, options, transfer) {
//   files = await files

//   return readable
// }

export const sevenZip = {
  extract,
  // pack,
}
