import { system } from "../system.js"
import { resolveWithOptions } from "../../lib/syntax/path/resolvePath.js"
import { expandEnvVariables } from "../os/expandEnvVariables.js"

function safeDecodeURIComponent(str) {
  try {
    return decodeURIComponent(str)
  } catch {
    return str
  }
}

const KEEP_UNKNOWN = { keepUnknown: true }

/**
 * Paths can arrive URL-encoded ("/c/my%20file.txt"), but "%" is also a
 * legal character in a file name ("100%.txt", "a%20b.txt"). Only decode
 * when the path looks encoded and isn't the name of an existing file.
 */
function decodePath(str) {
  if (!str.includes("%")) return str
  if (/[ "?#]/.test(str)) return str // raw characters: not an encoded path
  if (!/%[\dA-Fa-f]{2}/.test(str)) return str
  if (system.fileIndex?.has?.(str)) return str
  return safeDecodeURIComponent(str)
}

const expand = (path, options) =>
  options?.expandEnvVariables === false
    ? path
    : expandEnvVariables(path, system.env, 0, KEEP_UNKNOWN)

export function normalizeFilename(path, options) {
  const out = decodePath(resolveWithOptions(options, expand(path, options)))

  if (options?.preserveDir && path.endsWith("/") && out !== "/") {
    return out + "/"
  }

  return out
}

export function normalizeDirname(path, options) {
  const out = decodePath(resolveWithOptions(options, expand(path, options)))

  if (out === "/") return out
  return out + "/"
}

export function shortenFilename(path) {
  path = safeDecodeURIComponent(path)
  const { HOME } = system.env

  if (globalThis.location) {
    path = path.startsWith(location.origin)
      ? path.replace(location.origin, "")
      : path
  } else if (globalThis.process?.cwd) {
    const cwd = process.cwd()
    path = path.startsWith(cwd) //
      ? path.replace(cwd, ".")
      : path
  }

  path = path.startsWith(HOME) ? path.replace(HOME, "~") : path

  return path
}

export function displayFilename(path, options) {
  const limit = options?.limit ?? 10

  const out = shortenFilename(path)
  if (out.length > limit) {
    const half = out.length / 2
    const start = out.slice(0, half)
    const end = out.slice(-half)
    return {
      tag: "span.truncate-center",
      content: [
        { tag: "span", content: start },
        { tag: "span", content: end },
      ],
    }
  }
  return out
}
