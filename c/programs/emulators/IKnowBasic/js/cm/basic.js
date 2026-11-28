/* globals CodeMirror */

// Really just a lexer
CodeMirror.defineMode("basic", () => {
  const STATEMENT = "basic-statement"
  const OPERATOR = "basic-operator"
  const FUNCTION = "basic-function"
  const UNSUPPORTED = "basic-unsupported"

  const reserved = {
    "ABS": FUNCTION,
    "AND": OPERATOR,
    "ASC": FUNCTION,
    "ATN": FUNCTION,
    "AT": STATEMENT,
    "CALL": STATEMENT,
    "CHR$": FUNCTION,
    "CLEAR": STATEMENT,
    "COLOR=": STATEMENT,
    "CONT": UNSUPPORTED,
    "COS": FUNCTION,
    "DATA": STATEMENT,
    "DEF": STATEMENT,
    "DEL": UNSUPPORTED,
    "DIM": STATEMENT,
    "DRAW": UNSUPPORTED,
    "END": STATEMENT,
    "EXP": FUNCTION,
    "FLASH": STATEMENT,
    "FN": STATEMENT,
    "FOR": STATEMENT,
    "FRE": FUNCTION,
    "GET": STATEMENT,
    "GOSUB": STATEMENT,
    "GOTO": STATEMENT,
    "GR": STATEMENT,
    "HCOLOR=": STATEMENT,
    "HGR2": STATEMENT,
    "HGR": STATEMENT,
    "HIMEM:": UNSUPPORTED,
    "HLIN": STATEMENT,
    "HOME": STATEMENT,
    "CLS": STATEMENT,
    "HPLOT": STATEMENT,
    "HTAB": STATEMENT,
    "IF": STATEMENT,
    "IN#": UNSUPPORTED,
    "INPUT": STATEMENT,
    "INT": FUNCTION,
    "INVERSE": STATEMENT,
    "LEFT$": FUNCTION,
    "LEN": FUNCTION,
    "LET": STATEMENT,
    "LIST": UNSUPPORTED,
    "LOAD": UNSUPPORTED,
    "LOG": FUNCTION,
    "LOMEM:": UNSUPPORTED,
    "MID$": FUNCTION,
    "NEW": UNSUPPORTED,
    "NEXT": STATEMENT,
    "NORMAL": STATEMENT,
    "NOTRACE": STATEMENT,
    "NOT": OPERATOR,
    "ONERR": STATEMENT,
    "ON": STATEMENT,
    "OR": OPERATOR,
    "PDL": FUNCTION,
    "PEEK": FUNCTION,
    "PLOT": STATEMENT,
    "POKE": STATEMENT,
    "POP": STATEMENT,
    "POS": FUNCTION,
    "PRINT": STATEMENT,
    "PR#": STATEMENT,
    "READ": STATEMENT,
    "RECALL": UNSUPPORTED,
    "REM": STATEMENT,
    "RESTORE": STATEMENT,
    "RESUME": STATEMENT,
    "RETURN": STATEMENT,
    "RIGHT$": FUNCTION,
    "RND": FUNCTION,
    "ROT=": UNSUPPORTED,
    "RUN": UNSUPPORTED,
    "SAVE": UNSUPPORTED,
    "SCALE=": UNSUPPORTED,
    "SCRN": FUNCTION,
    "SGN": FUNCTION,
    "SHLOAD": UNSUPPORTED,
    "SIN": FUNCTION,
    "SPC": FUNCTION,
    "SPEED=": STATEMENT,
    "SQR": FUNCTION,
    "STEP": STATEMENT,
    "STOP": STATEMENT,
    "STORE": UNSUPPORTED,
    "STR$": FUNCTION,
    "TAB": FUNCTION,
    "TAN": FUNCTION,
    "TEXT": STATEMENT,
    "THEN": STATEMENT,
    "TO": STATEMENT,
    "TRACE": STATEMENT,
    "USR": FUNCTION,
    "VAL": FUNCTION,
    "VLIN": STATEMENT,
    "VTAB": STATEMENT,
    "WAIT": UNSUPPORTED,
    "XDRAW": UNSUPPORTED,
    "&": UNSUPPORTED,
    "?": STATEMENT,
  }
  const reservedKeys = (function () {
    // Need longer stems first: ATN/AT, ONERR/ON, NOTRACE/NOT
    const keys = []
    let name
    for (name in reserved) {
      if (Object.prototype.hasOwnProperty.call(reserved, name)) {
        keys.push(name)
      }
    }

    keys.sort()
    keys.reverse()
    return keys
  })()

  // states are 'normal' and 'comment'

  return {
    startState() {
      return {
        state: "normal",
      }
    },

    token(stream, state) {
      let name
      let i

      if (state.state === "normal") {
        if (stream.eatSpace()) {
          return null
        }

        if (stream.match(/^\d*\.?\d+(?:[Ee]\s*[+\-]?\s*\d+)?/, true)) {
          return "basic-number"
        }

        if (stream.match(/^\$[\dA-Fa-f]+/, true)) {
          return "basic-number"
        }

        if (stream.match(/^[()*+,/;<=>^\-]/, true)) {
          return "basic-operator"
        }

        if (stream.match(/^:/, true)) {
          return "basic-separator"
        }

        if (stream.match(/^"([^"]*?)(?:"|(?=\n|\r|$))/, true)) {
          return "basic-string"
        }

        if (stream.match("REM", true, true)) {
          stream.eatWhile(/[ \u00a0]/)
          if (!stream.eol()) {
            state.state = "comment"
          }

          return "basic-statement"
        }

        // TODO: Applesoft-style space ignoring within reserved words

        for (i = 0; i < reservedKeys.length; i += 1) {
          name = reservedKeys[i]
          if (stream.match(name, true, true)) {
            return reserved[name]
          }
        }

        if (stream.match(/[A-Za-z][\dA-Za-z]*([$%])?/, true)) {
          return "basic-identifier"
        }

        stream.next()
        return "basic-error"
      }

      if (state.state === "comment") {
        while (!stream.eol()) {
          stream.next()
        }

        state.state = "normal"
        return "basic-comment"
      }

      throw new Error("WTF!?")
    },
  }
})

CodeMirror.defineMIME("text/x-basic", "basic")
CodeMirror.defineMIME("text/x-applesoft", "basic")
