import { JSON5 } from "./JSON5.js"
import { decodeINI } from "./INI/decodeINI.js"
import { encodeINI } from "./INI/encodeINI.js"

// Values become numbers/booleans only when nothing is lost: "Version=1.10",
// "Zip=007" or "Color=0x10" stay strings.
function parseValue(str) {
  const val = JSON5.parse(str)
  if (typeof val === "number" && String(val) !== str.trim()) return str
  return val
}

export const INI = {
  decode: (str, options) => decodeINI(str, { parseValue, ...options }),

  encode: (str, options) =>
    encodeINI(str, { stringifyValue: JSON5.stringify, ...options }),
}
