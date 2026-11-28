// Zip worker, uses fflate (MIT, ../vendor/fflate.js).
// Replaces the old libzip build borrowed from js-dos.

import { unzipSync, zipSync, strToU8 } from "../vendor/fflate.js"
import { isHashmapLike } from "../../../lib/type/any/isHashmapLike.js"
import { flatten } from "../../../lib/type/object/flatten.js"

async function toUint8Array(src) {
  if (src instanceof Uint8Array) return src
  if (src instanceof ArrayBuffer) return new Uint8Array(src)
  if (ArrayBuffer.isView(src)) {
    return new Uint8Array(src.buffer, src.byteOffset, src.byteLength)
  }
  if (typeof src === "string") {
    const res = await fetch(src)
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${src}`)
    return new Uint8Array(await res.arrayBuffer())
  }
  if (typeof src?.arrayBuffer === "function") {
    return new Uint8Array(await src.arrayBuffer())
  }
  throw new TypeError("zip: unsupported source")
}

const getBasename = (path) => path.slice(path.lastIndexOf("/") + 1)

/**
 * @param {string | Blob | ArrayBuffer | Uint8Array} src
 * @param {{ filter?: (name: string) => boolean }} [options]
 * @returns {Promise<{ name: string, type: "file", size: number, file: File }[]>}
 */
export async function extract(src, options) {
  const bytes = await toUint8Array(src)
  const filter = options?.filter
  const entries = unzipSync(bytes, {
    // skip folders and anything the caller filters out
    filter: ({ name }) => !name.endsWith("/") && (!filter || filter(name)),
  })

  const items = []
  for (const [path, data] of Object.entries(entries)) {
    // strip "./" and leading slashes, refuse "../" escapes
    const name = path.replaceAll("\\", "/").replace(/^(\.?\/)+/, "")
    if (!name || name.split("/").includes("..")) continue
    const file = new File([data], getBasename(name))
    items.push({ name, type: "file", size: file.size, file })
  }

  return items
}

/**
 * Same inputs as tar.pack: an array of [{ name }, blob] or a nested object
 * ({ "dir": { "a.txt": "hello" } }).
 * @param {any} files
 * @param {{ level?: number }} [options]
 * @returns {Promise<Blob>}
 */
export async function pack(files, options) {
  const level = options?.level ?? 6
  const tree = {}

  const add = async (name, val) => {
    name = name.replace(/^\/+/, "")
    if (val === undefined || isHashmapLike(val)) {
      tree[name.endsWith("/") ? name : `${name}/`] = new Uint8Array(0)
    } else {
      tree[name] = typeof val === "string" ? strToU8(val) : await toUint8Array(val)
    }
  }

  if (Array.isArray(files)) {
    for (const item of files) {
      const [header, val] = Array.isArray(item) ? item : [item, item.file]
      await add(header.name, header.type === "directory" ? undefined : val)
    }
  } else {
    for (const [name, val] of flatten(files, "/")) await add(name, val)
  }

  return new Blob([zipSync(tree, { level })], { type: "application/zip" })
}
