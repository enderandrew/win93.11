/*
  The workbook every reader produces and the grid displays.

  Workbook: { sheets: Sheet[], date1904 }
  Sheet:    { name, cells: Map<key, Cell>, colWidths: Map<col, px>, rowHeights: Map<row, px>,
              hiddenCols: Set, hiddenRows: Set, merges: [{r1, c1, r2, c2}], maxRow, maxCol,
              defaultColWidth, defaultRowHeight }
  Cell:     { v, t, f?, fmt?, style?, text? }
            t: "n" number, "s" string, "b" boolean, "e" error, "z" empty but formatted
            style: { b, i, u, s, color, bg, align, valign, wrap, size, font }
            text: display text supplied by the file (ODS), used instead of formatting v
  Rows and columns are 0-based.
*/

export const MAX_COLS = 16384
export const key = (r, c) => r * MAX_COLS + c
export const rowOf = (k) => Math.floor(k / MAX_COLS)
export const colOf = (k) => k % MAX_COLS

export function colName(c) {
  let s = ""
  for (c++; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + ((c - 1) % 26)) + s
  return s
}

export function colIndex(name) {
  let n = 0
  for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

/** "B3" → { r: 2, c: 1 } */
export function parseAddr(addr) {
  const m = /^\$?([A-Z]{1,3})\$?(\d+)$/i.exec(String(addr).trim())
  if (!m) return null
  return { r: Number(m[2]) - 1, c: colIndex(m[1]) }
}

/** "A1:C3" → { r1, c1, r2, c2 } */
export function parseRange(ref) {
  const [a, b = a] = String(ref).split(":")
  const p = parseAddr(a)
  const q = parseAddr(b)
  if (!p || !q) return null
  return { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) }
}

export const addr = (r, c) => `${colName(c)}${r + 1}`

export function newSheet(name) {
  return {
    name,
    cells: new Map(),
    colWidths: new Map(),
    rowHeights: new Map(),
    hiddenCols: new Set(),
    hiddenRows: new Set(),
    merges: [],
    maxRow: -1,
    maxCol: -1,
    defaultColWidth: 64,
    defaultRowHeight: 20,
  }
}

export function setCell(sheet, r, c, cell) {
  sheet.cells.set(key(r, c), cell)
  if (r > sheet.maxRow) sheet.maxRow = r
  if (c > sheet.maxCol) sheet.maxCol = c
}

// Excel column width (in characters of the default font) → pixels
export const charsToPx = (w) => Math.round(w * 7 + 5)
export const pxToChars = (px) => Math.max(0, Math.round(((px - 5) / 7) * 100) / 100)
