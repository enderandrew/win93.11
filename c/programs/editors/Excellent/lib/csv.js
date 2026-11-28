/* Comma (or semicolon, or tab) separated values */
import { newSheet, setCell, rowOf, colOf } from "./model.js"

export function parseCSV(text, name = "Sheet1") {
  text = text.replace(/^﻿/, "")
  const firstLine = text.slice(0, text.indexOf("\n") >>> 0)
  const counts = [",", ";", "\t"].map((d) => [d, firstLine.split(d).length])
  const delim = counts.sort((a, b) => b[1] - a[1])[0][0]
  const sheet = newSheet(name)
  let r = 0
  let c = 0
  let field = ""
  let quoted = false
  let wasQuoted = false
  const push = () => {
    if (field !== "" || wasQuoted) {
      const num = !wasQuoted && /^\s*-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(field) ? Number(field) : null
      setCell(sheet, r, c, num !== null ? { t: "n", v: num } : { t: "s", v: field })
    }
    field = ""
    wasQuoted = false
    c++
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') (field += '"'), i++
      else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"' && field === "") (quoted = true), (wasQuoted = true)
    else if (ch === delim) push()
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++
      push()
      r++
      c = 0
    } else field += ch
  }
  if (field !== "" || wasQuoted) push()
  return { sheets: [sheet], date1904: false }
}

/** one sheet → CSV text, using the displayed text for each cell */
export function writeCSV(sheet, display) {
  const rows = []
  for (const [k, cell] of sheet.cells) {
    const r = rowOf(k)
    ;(rows[r] ??= [])[colOf(k)] = display(cell)
  }
  const width = sheet.maxCol + 1
  return Array.from({ length: sheet.maxRow + 1 }, (_, r) => rows[r] ?? [])
    .map((row) =>
      Array.from({ length: width }, (_, c) => {
        const v = row[c] ?? ""
        return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
      }).join(","),
    )
    .join("\r\n") + "\r\n"
}
