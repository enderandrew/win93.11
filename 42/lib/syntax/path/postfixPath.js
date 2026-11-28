import { getExtname } from "./getExtname.js"
import { getBasename } from "./getBasename.js"
import { getDirname } from "./getDirname.js"
import { joinPath } from "./joinPath.js"

/**
 * @param {string} path
 * @param {string} postfix
 */
export function postfixPath(path, postfix) {
  const type = typeof postfix
  if (type !== "string") {
    throw new TypeError(
      `The "postfix" argument must be a string. Received type ${type}`,
    )
  }

  // a folder ("/a/dir/") keeps its trailing slash and has no extension
  if (path.length > 1 && path.endsWith("/")) {
    return joinPath(getDirname(path), getBasename(path) + postfix) + "/"
  }

  const ext = getExtname(path, { preserveCase: true })
  const base = getBasename(path, ext)
  return joinPath(getDirname(path), base + postfix + ext)
}
