export const SPECIAL_CHARS = [";", "#", "[", "]", "="]

export function parseINI(source, delimiters = []) {
  // files saved by Windows editors often start with a byte order mark
  if (source.charCodeAt(0) === 0xfe_ff) source = source.slice(1)

  const tokens = []

  let type = "key"
  let buffer = ""
  let current = 0

  const specialChars = new Set([...SPECIAL_CHARS, ...delimiters])

  const eatWhitespace = () => {
    let i = current
    let n = source.codePointAt(i)

    while ((n === 32 /* space */ || n === 9) /* tab */ && i < source.length - 1) {
      n = source.codePointAt(++i)
    }

    current = i
  }

  const flush = () => {
    // keys and values are trimmed ("key with spaces = value" keeps its spaces)
    if (type === "key" || type === "value") buffer = buffer.trim()
    if (buffer) {
      tokens.push({ type, buffer })
      buffer = ""
    } else if (type === "value") {
      tokens.push({ type, buffer: undefined })
      buffer = ""
    }
  }

  let lastCharEscaped = false
  let isNewline = true

  while (current < source.length) {
    const char = source[current]

    if (char === "\\") {
      if (specialChars.has(source[current + 1])) {
        lastCharEscaped = true
        current++
        continue
      }

      buffer += char
      current++
      continue
    }

    if (lastCharEscaped) {
      lastCharEscaped = false
      buffer += char
      current++
      continue
    }

    if (isNewline) {
      // indentation before a key, a comment or a section
      if (char === " " || char === "\t") {
        current++
        continue
      }

      if (char === ";" || char === "#") {
        type = "comment"
        current++
        eatWhitespace()
        continue
      }

      if (char === "[") {
        type = "section"
        current++
        continue
      }

      isNewline = false
    }

    if (type !== "value") {
      if (char === "[" && source[current + 1] === "]") {
        type = "array"
        flush()
        type = "key"
        current += 2
        eatWhitespace()
        continue
      }

      if (char === "]") {
        flush()
        type = "key"
        current++
        continue
      }

      if (char === "=") {
        flush()
        type = "value"
        current++
        eatWhitespace()
        continue
      }
    }

    if (char === "\r") {
      current++
      continue
    }

    if (char === "\n") {
      isNewline = true
      flush()
      type = "key"
      current++
      continue
    }

    buffer += char
    current++
  }

  flush()

  return tokens
}
