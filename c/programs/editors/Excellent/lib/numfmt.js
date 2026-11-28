/*
  A small Excel number-format engine: enough to show dates, times, currency,
  percentages, thousands separators, decimals and scientific notation the way
  the file asks for. Spreadsheets store the raw number (a date is a count of
  days since 1900), so without this every date would show up as 45231.
*/

export const BUILTIN = {
  0: "General", 1: "0", 2: "0.00", 3: "#,##0", 4: "#,##0.00", 5: '"$"#,##0_);("$"#,##0)', 6: '"$"#,##0_);[Red]("$"#,##0)',
  7: '"$"#,##0.00_);("$"#,##0.00)', 8: '"$"#,##0.00_);[Red]("$"#,##0.00)', 9: "0%", 10: "0.00%", 11: "0.00E+00", 12: "# ?/?",
  13: "# ??/??", 14: "m/d/yyyy", 15: "d-mmm-yy", 16: "d-mmm", 17: "mmm-yy", 18: "h:mm AM/PM", 19: "h:mm:ss AM/PM", 20: "h:mm",
  21: "h:mm:ss", 22: "m/d/yyyy h:mm", 37: "#,##0_);(#,##0)", 38: "#,##0_);[Red](#,##0)", 39: "#,##0.00_);(#,##0.00)",
  40: "#,##0.00_);[Red](#,##0.00)", 41: '_(* #,##0_);_(* (#,##0);_(* "-"_);_(@_)', 42: '_("$"* #,##0_);_("$"* (#,##0);_("$"* "-"_);_(@_)',
  43: '_(* #,##0.00_);_(* (#,##0.00);_(* "-"??_);_(@_)', 44: '_("$"* #,##0.00_);_("$"* (#,##0.00);_("$"* "-"??_);_(@_)',
  45: "mm:ss", 46: "[h]:mm:ss", 47: "mm:ss.0", 48: "##0.0E+0", 49: "@",
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

/** Excel serial date → parts. date1904 for old Mac workbooks. */
export function serialToDate(serial, date1904 = false) {
  let days = Math.floor(serial)
  if (date1904) days += 1462
  // Excel thinks 1900 was a leap year (serial 60 = Feb 29, 1900)
  if (!date1904 && days < 61) days += 1
  const ms = Math.round((serial - Math.floor(serial)) * 864e5)
  const d = new Date(Date.UTC(1899, 11, 30) + days * 864e5 + ms)
  return d
}

export function dateToSerial(date) {
  const s = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()) - Date.UTC(1899, 11, 30)) / 864e5
  return s < 61 ? s - 1 : s
}

// Split a format into its ;-separated sections, ignoring ; inside quotes
function sections(fmt) {
  const out = []
  let cur = ""
  let quoted = false
  for (let i = 0; i < fmt.length; i++) {
    const ch = fmt[i]
    if (ch === '"') quoted = !quoted
    if (ch === "\\" && !quoted) {
      cur += ch + (fmt[i + 1] ?? "")
      i++
      continue
    }
    if (ch === ";" && !quoted) {
      out.push(cur)
      cur = ""
    } else cur += ch
  }
  out.push(cur)
  return out
}

// Pull [Red], [$€-409], [>100] etc. out of a section
function brackets(section) {
  let color = null
  let condition = null
  let elapsed = false
  const body = section.replace(/\[([^\]]*)\]/g, (m, inner) => {
    if (/^(black|blue|cyan|green|magenta|red|white|yellow)$/i.test(inner)) color = inner.toLowerCase()
    else if (/^color\s*\d+$/i.test(inner)) color = null
    else if (/^[<>=]/.test(inner)) condition = inner
    else if (/^\$/.test(inner)) return `"${inner.slice(1).split("-")[0]}"`
    else if (/^(h+|m+|s+)$/i.test(inner)) {
      elapsed = true
      return `[${inner}]`
    }
    return ""
  })
  return { body, color, condition, elapsed }
}

const isDateFormat = (body) => /(^|[^"\\])[ymdhs]/i.test(body.replace(/"[^"]*"/g, "").replace(/\\./g, "").replace(/[_*]./g, ""))

function testCondition(cond, v) {
  const m = /^([<>=]=?|<>)\s*(-?[\d.]+)/.exec(cond)
  if (!m) return true
  const n = Number(m[2])
  return { "<": v < n, ">": v > n, "=": v === n, "<=": v <= n, ">=": v >= n, "<>": v !== n }[m[1]]
}

function generalNumber(v) {
  if (!Number.isFinite(v)) return "#NUM!"
  const abs = Math.abs(v)
  if (abs !== 0 && (abs >= 1e11 || abs < 1e-4)) {
    const [m, e] = v.toExponential(5).split("e")
    const exp = Number(e)
    return `${String(Number(m))}E${exp < 0 ? "-" : "+"}${String(Math.abs(exp)).padStart(2, "0")}`
  }
  return String(Number(v.toPrecision(10)))
}

function groupThousands(intStr) {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}

// Turn the literal parts of a format into text, leaving placeholders as \u0000
function tokenize(body) {
  const tokens = []
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    if (ch === '"') {
      const end = body.indexOf('"', i + 1)
      tokens.push({ lit: body.slice(i + 1, end < 0 ? undefined : end) })
      i = end < 0 ? body.length : end
    } else if (ch === "\\") {
      tokens.push({ lit: body[i + 1] ?? "" })
      i++
    } else if (ch === "_") {
      tokens.push({ lit: " " })
      i++
    } else if (ch === "*") {
      i++ // fill character: ignore
    } else tokens.push({ code: ch })
  }
  return tokens
}

function formatNumberSection(v, body) {
  const tokens = tokenize(body)
  const code = tokens.map((t) => t.code ?? "").join("")
  let value = v
  const percent = (code.match(/%/g) || []).length
  value *= 100 ** percent
  // commas right after the last digit placeholder divide by 1000 each
  const scale = /[0#?](,+)(?![0#?,])/.exec(code)
  if (scale) value /= 1000 ** scale[1].length
  const sci = /E[+-]/i.test(code)
  const fraction = /[0#?]\s*\/\s*[0-9#?]+/.test(code)
  if (!/[0#?]/.test(code)) return tokens.map((t) => t.lit ?? (t.code === "@" ? String(v) : t.code)).join("")

  const neg = value < 0
  const abs = Math.abs(value)
  let num
  if (sci) {
    const [mant, expCode = "00"] = code.split(/E[+-]/i)
    const decimals = (mant.split(".")[1] || "").replace(/[^0#?]/g, "").length
    let exp = abs === 0 ? 0 : Math.floor(Math.log10(abs))
    let m = abs / 10 ** exp
    if (Number(m.toFixed(decimals)) >= 10) (m /= 10), exp++
    num = `${m.toFixed(decimals)}E${exp < 0 ? "-" : "+"}${String(Math.abs(exp)).padStart(expCode.replace(/[^0#?]/g, "").length, "0")}`
  } else if (fraction) {
    const whole = Math.trunc(abs)
    const frac = abs - whole
    const denCode = /\/\s*([0-9#?]+)/.exec(code)[1]
    let best = [0, 1]
    if (/^\d+$/.test(denCode)) best = [Math.round(frac * Number(denCode)), Number(denCode)]
    else {
      let bestErr = 2
      for (let d = 1; d < 10 ** denCode.length; d++) {
        const n = Math.round(frac * d)
        const err = Math.abs(frac - n / d)
        if (err < bestErr - 1e-12) (best = [n, d]), (bestErr = err)
      }
    }
    num = best[0] === 0 ? String(whole) : best[0] === best[1] ? String(whole + 1) : `${whole ? whole + " " : ""}${best[0]}/${best[1]}`
  } else {
    const dot = code.indexOf(".")
    const decCode = dot >= 0 ? code.slice(dot + 1).replace(/[^0#?]/g, "") : ""
    const minDec = (decCode.match(/0/g) || []).length
    const intCode = dot >= 0 ? code.slice(0, dot) : code
    const minInt = (intCode.match(/0/g) || []).length
    const thousands = /[0#?],[0#?]/.test(intCode)
    let [i, d = ""] = abs.toFixed(decCode.length).split(".")
    d = d.replace(/0+$/, "")
    if (d.length < minDec) d = d.padEnd(minDec, "0")
    if (i === "0" && minInt === 0) i = ""
    i = i.padStart(minInt, "0")
    if (thousands) i = groupThousands(i)
    num = d ? `${i}.${d}` : i
  }
  if (neg && /[1-9]/.test(num)) num = "-" + num

  // the number goes where the first digit placeholder is; literals stay around it
  let out = ""
  let placed = false
  for (const t of tokens) {
    if (t.lit !== undefined) {
      out += t.lit
      continue
    }
    const c = t.code
    if (/[0#?]/.test(c)) {
      if (!placed) (out += num), (placed = true)
    } else if (c === "." || c === ",") {
      // part of the number
    } else if (placed && sci && /[Ee+\-]/.test(c)) {
      // part of the exponent
    } else if (placed && fraction && /[\/\d ]/.test(c)) {
      // part of the fraction
    } else if (c === "@") out += String(v)
    else out += c
  }
  return out
}

function formatDateSection(v, body, date1904, elapsed) {
  const d = serialToDate(v, date1904)
  const tokens = tokenize(body)
  // join codes into runs we can match
  const code = tokens.map((t) => (t.lit !== undefined ? "\u0000" + t.lit + "\u0001" : t.code)).join("")
  const hasAmPm = /AM\/PM|A\/P/i.test(code)
  let out = ""
  const re = /\u0000([^\u0001]*)\u0001|\[(h+|m+|s+)\]|AM\/PM|A\/P|yyyy|yy|mmmmm|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s|\.0+|./gi
  let lastWasHour = false
  const parts = [...code.matchAll(re)]
  parts.forEach((m, k) => {
    const tok = m[0]
    if (m[1] !== undefined) return void (out += m[1])
    if (m[2]) {
      const unit = m[2][0].toLowerCase()
      const total = v * (unit === "h" ? 24 : unit === "m" ? 1440 : 86400)
      out += String(Math.floor(total)).padStart(m[2].length, "0")
      lastWasHour = unit === "h"
      return
    }
    const lower = tok.toLowerCase()
    const H = d.getUTCHours()
    switch (lower) {
      case "yyyy": out += d.getUTCFullYear(); break
      case "yy": out += String(d.getUTCFullYear()).slice(-2); break
      case "mmmmm": out += MONTHS[d.getUTCMonth()][0]; break
      case "mmmm": out += MONTHS[d.getUTCMonth()]; break
      case "mmm": out += MONTHS[d.getUTCMonth()].slice(0, 3); break
      case "mm":
      case "m": {
        // m after an hour or before seconds means minutes
        const next = parts.slice(k + 1).find((p) => !/^[\s:.\u0000]/.test(p[0]) || /^s/i.test(p[0]))
        const isMinute = lastWasHour || /^s/i.test(next?.[0] ?? "")
        const n = isMinute ? d.getUTCMinutes() : d.getUTCMonth() + 1
        out += lower === "mm" ? String(n).padStart(2, "0") : n
        break
      }
      case "dddd": out += DAYS[d.getUTCDay()]; break
      case "ddd": out += DAYS[d.getUTCDay()].slice(0, 3); break
      case "dd": out += String(d.getUTCDate()).padStart(2, "0"); break
      case "d": out += d.getUTCDate(); break
      case "hh":
      case "h": {
        let h = hasAmPm ? H % 12 || 12 : H
        out += lower === "hh" ? String(h).padStart(2, "0") : h
        lastWasHour = true
        return
      }
      case "ss": out += String(d.getUTCSeconds()).padStart(2, "0"); break
      case "s": out += d.getUTCSeconds(); break
      case "am/pm": out += H < 12 ? (tok === "am/pm" ? "am" : "AM") : tok === "am/pm" ? "pm" : "PM"; break
      case "a/p": out += H < 12 ? "A" : "P"; break
      default:
        if (/^\.0+$/.test(tok)) out += (d.getUTCMilliseconds() / 1000).toFixed(tok.length - 1).slice(1)
        else out += tok
    }
    if (!/^[\s:]$/.test(tok)) lastWasHour = false
  })
  void elapsed
  return out
}

/**
 * Format a cell value for display.
 * @param {number|string|boolean} v
 * @param {string} fmt Excel format code (or "General")
 * @returns {{ text: string, color: string|null }}
 */
export function formatValue(v, fmt = "General", { date1904 = false } = {}) {
  if (typeof v === "boolean") return { text: v ? "TRUE" : "FALSE", color: null }
  if (typeof v !== "number") {
    // text: use the 4th section if there is one with @
    const secs = sections(fmt || "General")
    const textSec = secs.length >= 4 ? secs[3] : secs.find((s) => s.includes("@"))
    if (textSec) {
      const { body, color } = brackets(textSec)
      return { text: tokenize(body).map((t) => t.lit ?? (t.code === "@" ? v : t.code)).join(""), color }
    }
    return { text: String(v), color: null }
  }
  if (!fmt || /^general$/i.test(fmt)) return { text: generalNumber(v), color: null }
  try {
    const secs = sections(fmt).map(brackets)
    let sec
    let value = v
    const hasConditions = secs.some((s) => s.condition)
    if (hasConditions) {
      sec = secs.find((s) => s.condition && testCondition(s.condition, v)) ?? secs.find((s) => !s.condition) ?? secs[0]
      if (sec.condition && v < 0 && !/^</.test(sec.condition)) value = Math.abs(v)
    } else if (v > 0 || secs.length === 1) sec = secs[0]
    else if (v < 0) {
      sec = secs[1] ?? secs[0]
      if (secs[1]) value = -v // the negative section supplies its own sign or parentheses
    } else sec = secs[2] ?? secs[0]
    if (/^general$/i.test(sec.body.trim())) return { text: generalNumber(value), color: sec.color }
    if (sec.body.trim() === "") return { text: "", color: null }
    const text = isDateFormat(sec.body) ? formatDateSection(value, sec.body, date1904, sec.elapsed) : formatNumberSection(value, sec.body)
    return { text, color: sec.color }
  } catch {
    return { text: generalNumber(v), color: null }
  }
}

export function isDateFmt(fmt) {
  if (!fmt || /^general$/i.test(fmt)) return false
  const first = brackets(sections(fmt)[0]).body
  return isDateFormat(first)
}
