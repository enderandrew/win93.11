/* Excellent 93's comedy department */

export const pick = (list) => list[Math.floor(Math.random() * list.length)]

/* Formulas: Excellent 93 does not calculate. It estimates. Emotionally. */
export const FUNCTIONS = {
  SUM: ["a lot", "not enough", 42, "more than last quarter", "about tree fiddy"],
  AVERAGE: ["mid", "meh", "average, probably", "C+"],
  COUNT: ["1, ah ah ah", "2, ah ah ah", "3, ah ah ah!", "too many to count"],
  IF: ["it depends", "maybe", "only if you ask nicely", "TRUE-ish"],
  VLOOKUP: ["#WHO_KNOWS?", "#LOOKED_EVERYWHERE!", "#IT_WAS_HERE_A_MINUTE_AGO"],
  HLOOKUP: ["#WRONG_DIRECTION!", "#TRY_VLOOKUP"],
  XLOOKUP: ["#NOT_INVENTED_YET!"],
  NOW: ["now-ish", "right now (give or take)", "time to go home"],
  TODAY: ["today, probably", "a weekday", "Monday (it's always Monday)"],
  RAND: [4], // chosen by fair dice roll, guaranteed to be random
  MAX: ["the most", "maximum effort", "all of it"],
  MIN: ["the least", "the bare minimum", "minimum wage"],
  PMT: ["never", "after the next reorg", "#INSUFFICIENT_FUNDS!"],
  ROUND: ["roughly", "round-ish", "○"],
  CONCATENATE: ["glued together", "&&&&&&"],
  MEDIAN: ["the middle one", "the one in the middle, no, the other middle"],
  STDEV: ["deviant", "pretty standard"],
  PI: ["3", "🥧", "delicious"],
  ABS: ["💪", "rock hard"],
  MODE: ["Turbo Mode", "Airplane Mode"],
  NPV: ["Not Particularly Valuable"],
  IRR: ["Irrelevant"],
  HOPE: ["#DIV/0!"],
}
export const ERRORS = ["#BUSINESS!", "#SYNERGY?", "#MONDAY!", "#NEEDS_MORE_MEETINGS", "#VALUE!", "#NAME?", "#REF!", "#NOT_MY_JOB!", "#PIVOT!", "#CIRCLE_BACK"]

export function fakeFormula(text) {
  const name = /^=?\s*([A-Z]+)\s*\(/i.exec(text)?.[1]?.toUpperCase()
  if (name && FUNCTIONS[name]) return pick(FUNCTIONS[name])
  if (/^=\s*-?[\d.]+\s*$/.test(text)) return Number(text.replace(/[=\s]/g, "")) // "=5" is allowed. We're not monsters.
  if (/^=\s*\d+\s*[+]\s*\d+\s*$/.test(text)) return 5 // 2 + 2 = 5, for extremely large values of 2
  return pick(ERRORS)
}

export const FUNCTION_LIST = [
  ["=SUM()  — adds things up, emotionally", "=SUM(A1:A10)"],
  ["=AVERAGE()  — finds the vibe of a range", "=AVERAGE(A1:A10)"],
  ["=COUNT()  — counts, with dramatic pauses", "=COUNT(A1:A10)"],
  ["=IF()  — makes a decision, eventually", '=IF(A1>0,"yes","no")'],
  ["=VLOOKUP()  — looks for things, finds excuses", "=VLOOKUP(A1,B:C,2,FALSE)"],
  ["=NOW()  — tells the time, approximately", "=NOW()"],
  ["=RAND()  — a random number, guaranteed", "=RAND()"],
  ["=PMT()  — when the loan gets paid off", "=PMT(5%,360,200000)"],
  ["=NPV()  — net present value", "=NPV(10%,A1:A5)"],
  ["=PI()  — mmm, pi", "=PI()"],
  ["=HOPE()  — financial forecasting's core function", "=HOPE()"],
]

/* Gut Feeling replaces numbers with how they feel */
export const GUT = ["a lot", "some", "too many", "ballpark", "eh", "probably fine", "👍", "yikes", "more or less", "a smidge", "an amount", "TBD", "~ish", "ask Bob"]

/* Make It Look Busy */
export const BUSY_HEADERS = ["Q1", "Q2", "Q3", "Q4", "YTD", "Variance", "Synergy", "Run Rate", "Burn", "KPI", "Delta", "Bandwidth"]
export const BUSY_ROWS = [
  "Revenue", "Expenses", "Synergies", "Paradigm Shifts", "Low-Hanging Fruit", "Core Competencies", "Action Items",
  "Deliverables", "Bandwidth", "Mindshare", "Thought Leadership", "Circle-Backs", "Deep Dives", "Pivots", "Stakeholders",
  "Value Adds", "Learnings", "Optics", "Headcount", "Staplers (red)",
]

/* the memo */
export const MEMOS = [
  "MEMO\n\nRe: TPS Reports\n\nAll TPS reports now require the new cover sheet. The old cover sheet is to be placed under the new cover sheet. The cover sheet's cover sheet is optional, but strongly encouraged.",
  "MEMO\n\nTo: All Staff\nFrom: Management\nRe: Memos\n\nPlease stop sending memos about memos. This memo is the last one.\n\n(See attached memo.)",
  "MEMO\n\nEffective immediately, Casual Friday has been moved to Saturday.\n\nAttendance is mandatory. It is still casual.",
  "MEMO\n\nThe printer on the 3rd floor is not broken. It is 'between jobs.'\n\nPlease be respectful.",
  "MEMO\n\nSomeone has been taking staplers. We know who you are. We have your stapler.",
]

export const SATURDAY = [
  "Sooo… about this weekend.\n\nWe're gonna need you here Saturday. Around 9-ish. That'd be terrific.\n\nAlso Sunday. Mmkay? Great. Thanks for being a team player.",
  "Calendar updated.\n\nSaturday: Work\nSunday: Work (casual)\nMonday: Recover from the weekend at work",
  "Good news: Saturday is now optional.\n\nBad news: optional means mandatory, but with less overtime.",
]

export const PRINT_ERRORS = [
  "PC LOAD LETTER\n\nWhat the &#@! does that mean?",
  "Printing… 1 page.\n\nPrinting… 2 pages. (Column H is on its own page. It always is.)\n\nPrinting… 47 pages. (Gridlines were included. You're welcome.)",
  "Paper jam in Tray 2.\n\nThere is no Tray 2.",
  "The printer requests that you stop printing spreadsheets.\n\nIt has seen things.",
  "Printing is complete. The last column was printed on 12 separate pages, one cell each.",
]

/* Stapleton the Stapler */
export const STAPLER_TRIGGERS = [
  [/budget/i, "It looks like you're making a budget.\n\nWould you like me to cry?"],
  [/\btps\b/i, "It looks like you're writing a TPS report.\n\nDid you remember the new cover sheet? Did you get the memo?"],
  [/\b(total|sum)\b/i, "It looks like you're adding things up.\n\nHave you considered NOT adding them up? Ignorance is a fiscal strategy."],
  [/salary|raise|bonus/i, "It looks like you're asking for a raise.\n\nWould you like me to draft a 'no'?"],
  [/forecast|projection/i, "It looks like you're forecasting.\n\nTip: the line goes up and to the right. It always goes up and to the right."],
  [/meeting/i, "It looks like you're planning a meeting.\n\nWould you like to schedule a pre-meeting to plan it?"],
  [/saturday/i, "Saturday? Yeah… that would be great."],
  [/stapler/i, "Hey. Hey! That's my stapler. I had it first. I've always had it."],
  [/expense/i, "It looks like you're filing expenses.\n\nThe 'Miscellaneous' category is for things you'd rather not explain."],
]

export const STAPLER_TIPS = [
  "Tip: You can make any number look bigger by adding decimal places. TPS 93 → Add More Decimal Places.",
  "Tip: If the numbers are bad, try a pie chart. Nobody can read pie charts.",
  "Tip: Merge & Center fixes everything. Merge everything. Center everything.",
  "Tip: Column widths are a state of mind.",
  "Tip: #DIV/0! is not an error. It is a cry for help.",
  "Tip: I'm red. Not because I'm angry. Because I'm the special stapler.",
  "Tip: Ctrl+Z undoes your last change. Nothing undoes your last meeting.",
  "Tip: Data → Filter Out Bad News hides every row with a negative number. Everything is fine now.",
]

/* charts: always the same few, whatever you selected */
export const CHARTS = [
  ["Pie: Time Spent in Meetings About Meetings", "pie"],
  ["Line: Synergy (Up and to the Right)", "line"],
  ["Bar: Things We Said vs. Things We Did", "bar"],
  ["Venn: Things I Know / Things in This Spreadsheet", "venn"],
  ["Gantt: Project Timeline (Actual)", "gantt"],
]

export function chartSVG(kind) {
  const W = 300
  const H = 200
  const t = (x, y, text, size = 11, extra = "") => `<text x="${x}" y="${y}" font-family="Arial" font-size="${size}" ${extra}>${text}</text>`
  let body = ""
  if (kind === "pie") {
    const slices = [
      [0.62, "#c0392b", "Meetings about meetings"],
      [0.2, "#2980b9", "Meetings"],
      [0.12, "#f1c40f", "Email about meetings"],
      [0.06, "#27ae60", "Work"],
    ]
    let a = -Math.PI / 2
    const cx = 90
    const cy = 110
    const r = 70
    slices.forEach(([f, color, label], i) => {
      const b = a + f * Math.PI * 2
      const large = f > 0.5 ? 1 : 0
      body += `<path d="M${cx} ${cy} L${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)} A${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(b)} ${cy + r * Math.sin(b)}Z" fill="${color}" stroke="#000"/>`
      body += `<rect x="178" y="${60 + i * 22}" width="12" height="12" fill="${color}" stroke="#000"/>` + t(194, 70 + i * 22, `${label} (${Math.round(f * 100)}%)`, 9)
      a = b
    })
    body += t(W / 2, 22, "Time Spent in Meetings About Meetings", 13, 'text-anchor="middle" font-weight="bold"')
  } else if (kind === "line") {
    body += `<path d="M40 30 V170 H285" stroke="#000" fill="none"/>`
    for (let i = 0; i < 5; i++) body += `<path d="M40 ${50 + i * 30} H285" stroke="#ddd"/>`
    body += `<polyline points="45,160 85,150 125,152 165,120 205,95 245,60 280,35" fill="none" stroke="#0a0" stroke-width="4"/>`
    body += `<polygon points="280,26 290,40 274,40" fill="#0a0"/>`
    body += t(160, 22, "Synergy", 14, 'text-anchor="middle" font-weight="bold"') + t(160, 190, "Time (any)", 10, 'text-anchor="middle"') + t(14, 110, "Synergy", 10, 'transform="rotate(-90 14 110)" text-anchor="middle"')
  } else if (kind === "bar") {
    const bars = [["Said", 160, "#2980b9"], ["Did", 18, "#c0392b"]]
    body += `<path d="M50 30 V170 H280" stroke="#000" fill="none"/>`
    bars.forEach(([label, h, color], i) => {
      body += `<rect x="${90 + i * 100}" y="${170 - h * 0.85}" width="60" height="${h * 0.85}" fill="${color}" stroke="#000"/>` + t(120 + i * 100, 185, label, 11, 'text-anchor="middle"')
    })
    body += t(165, 22, "Things We Said vs. Things We Did", 13, 'text-anchor="middle" font-weight="bold"')
  } else if (kind === "venn") {
    body += `<circle cx="120" cy="110" r="60" fill="#3498db" fill-opacity=".55" stroke="#000"/><circle cx="185" cy="110" r="60" fill="#e74c3c" fill-opacity=".55" stroke="#000"/>`
    body += t(95, 112, "Things", 10, 'text-anchor="middle"') + t(95, 124, "I know", 10, 'text-anchor="middle"')
    body += t(210, 112, "This", 10, 'text-anchor="middle"') + t(210, 124, "spreadsheet", 10, 'text-anchor="middle"')
    body += t(152, 116, "∅", 16, 'text-anchor="middle" font-weight="bold"')
    body += t(150, 22, "What I Understand About This Spreadsheet", 12, 'text-anchor="middle" font-weight="bold"')
  } else {
    const tasks = [["Plan", 0, 30, "#2980b9"], ["Re-plan", 30, 40, "#8e44ad"], ["Meeting", 70, 50, "#c0392b"], ["Panic", 120, 20, "#e67e22"], ["Work", 140, 8, "#27ae60"], ["Deadline", 148, 2, "#000"]]
    tasks.forEach(([name, start, len, color], i) => {
      body += t(8, 52 + i * 24, name, 10) + `<rect x="${70 + start * 1.4}" y="${42 + i * 24}" width="${Math.max(3, len * 1.4)}" height="14" fill="${color}"/>`
    })
    body += `<path d="M70 35 V185" stroke="#000"/>` + t(160, 22, "Project Timeline (Actual)", 13, 'text-anchor="middle" font-weight="bold"')
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${body}</svg>`
}

export const AUTOFORMATS = [
  ["Classic 1", { head: { b: true, bg: "C0C0C0" }, band: null }],
  ["Accounting 3", { head: { b: true, u: true }, band: null, fmt: '"$"#,##0.00_);("$"#,##0.00)' }],
  ["Colorful 2", { head: { b: true, bg: "000080", color: "FFFF00" }, band: ["FFFFCC", "CCFFFF"] }],
  ["Corporate Teal (1997)", { head: { b: true, bg: "008080", color: "FFFFFF" }, band: ["E0F0F0", "FFFFFF"] }],
  ["Holiday Party", { head: { b: true, bg: "C00000", color: "FFFFFF" }, band: ["CCFFCC", "FFCCCC"] }],
  ["Ransom Note", { ransom: true }],
]

export const NUMBER_FORMATS = [
  ["General", "General"],
  ["Number", "#,##0.00"],
  ["Currency", '"$"#,##0.00_);[Red]("$"#,##0.00)'],
  ["Accounting", '_("$"* #,##0.00_);_("$"* (#,##0.00);_("$"* "-"??_);_(@_)'],
  ["Date", "m/d/yyyy"],
  ["Long Date", "dddd, mmmm d, yyyy"],
  ["Time", "h:mm:ss AM/PM"],
  ["Percentage", "0.00%"],
  ["Fraction", "# ?/?"],
  ["Scientific (looks smart)", "0.00E+00"],
  ["Text", "@"],
  ["Thousands (K)", '#,##0,"K"'],
  ["Millions (sounds bigger)", '#,##0.0,,"M"'],
  ["Vibes", '"✨ vibes ✨"'],
  ["Redacted", '"█████"'],
]
