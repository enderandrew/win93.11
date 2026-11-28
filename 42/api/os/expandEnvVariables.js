import { locate } from "../../lib/type/object/locate.js"

/**
 * @param {string} str
 * @param {object} env
 * @param {number} [status] value of $?
 * @param {{ keepUnknown?: boolean }} [options] keepUnknown leaves `$name`
 * as is when there's no such variable (file names like "price$100.txt")
 */
export function expandEnvVariables(str, env, status = 0, options) {
  return str
    .replaceAll(/^~/g, () => env.HOME)
    .replaceAll(/\$(\?|[\w.]+)|\${([^}]+)}/g, (match, a, b) => {
      const name = a || b

      if (name in env) return env[name]

      switch (name) {
        case "?":
          return status
        default:
          return locate(env, name) ?? (options?.keepUnknown ? match : "")
      }
    })
}
