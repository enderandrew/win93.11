//
// DOS Emulation

// Usage:
//   var dos = new DOS( tty )    // hooks tty's writeChar/readChar/readLine
//   dos.reset()                 // Close all open buffers

import basic from "./basic.js"

export default function DOS(tty) {
  const DOSErrors = {
    LANGUAGE_NOT_AVAILABLE: [1, "Language not available"],
    RANGE_ERROR: [2, "Range error"],
    WRITE_PROTECTED: [4, "Write protected"],
    END_OF_DATA: [5, "End of data"],
    FILE_NOT_FOUND: [6, "File not found"],
    VOLUME_MISMATCH: [7, "Volume mismatch"],
    IO_ERROR: [8, "I/O error"],
    DISK_FULL: [9, "Disk full"],
    FILE_LOCKED: [10, "File locked"],
    INVALID_OPTION: [11, "Invalid option"],
    NO_BUFFERS_AVAILABLE: [12, "No buffers available"],
    FILE_TYPE_MISMATCH: [13, "File type mismatch"],
    PROGRAM_TOO_LARGE: [14, "Program too large"],
    NOT_DIRECT_COMMAND: [15, "Not direct command"],

    // Re-used
    SYNTAX_ERROR: [16, "Syntax error"],
  }
  // STORAGE_PREFIX = "vfs/",
  const STORAGE_PREFIX = new URL("../vfs/", import.meta.url).pathname
  // For MON/NOMON
  const MON_I = 1
  const MON_C = 2
  const MON_O = 4
  // Original versions of hooked I/O routines
  let tty_readLine
  let tty_readChar
  let tty_writeChar
  // character output state
  let commandBuffer = ""
  let commandMode = false
  // I/O buffers
  let buffers = {}
  let activebuffer = null
  let mode = ""
  // other state
  let monico = 0

  function doserror(msg) {
    throw new basic.RuntimeError(msg[1], msg[0])
  }

  // Internal - crack arguments e.g. ",S6,D1"
  function parseArgs(str, opts) {
    str = str || ""
    opts = opts || ""

    // Set these to zero so they're always defined when passed into command handlers
    const args = {
      V: 0, // Volume
      D: 0, // Drive
      S: 0, // Slot
      L: 0, // Length
      R: 0, // Record/Relative
      B: 0, // Byte
      A: 0, // Address
      C: undefined, // Echo Commands
      I: undefined, // Echo Input
      O: undefined, // Echo Output
    }

    let m
    while (
      (m = str.match(
        /^,?\s*([A-DILORSV])\s*(\d+|\$[\dA-Fa-f]+)?\s*([\x20-\x7E]*)/
      ))
    ) {
      if (!opts.includes(m[1])) {
        doserror(DOSErrors.INVALID_OPTION)
      }

      args[m[1]] = Number(m[2])
      str = m[3]
    }

    if (str.length > 0) {
      doserror(DOSErrors.INVALID_OPTION)
    }

    return args
  }

  //----------------------------------------------------------------------
  // Browser-side VFS
  //----------------------------------------------------------------------

  function vfs_set(key, value) {
    return window.localStorage.setItem(
      STORAGE_PREFIX + key,
      encodeURIComponent(value)
    )
  }

  function vfs_get(key) {
    const item = window.localStorage.getItem(STORAGE_PREFIX + key)
    return item === null ? null : decodeURIComponent(item)
  }

  function vfs_remove(key) {
    return window.localStorage.removeItem(STORAGE_PREFIX + key)
  }

  //----------------------------------------------------------------------
  // Implementation
  //----------------------------------------------------------------------

  this.reset = function reset() {
    buffers = {}
    activebuffer = null
    mode = ""
  }

  function unlink(filename) {
    const item = vfs_get(filename)

    if (item === null) {
      doserror(DOSErrors.FILE_NOT_FOUND)
    }

    vfs_remove(filename)
  }

  function rename(oldname, newname) {
    const item = vfs_get(oldname)

    if (item === null) {
      doserror(DOSErrors.FILE_NOT_FOUND)
    }

    vfs_remove(oldname)
    vfs_set(newname, item)
  }

  function open(filename, recordlength) {
    if (recordlength === 0) {
      // Sequential access
      recordlength = 1
    }

    // Peek in the VFS cache first
    let file = vfs_get(filename)
    let req
    let url
    let async
    if (file === null) {
      // Not cached - do a synchronous XmlHttpRequest for the file here
      req = new XMLHttpRequest()
      try {
        // const base = new URL("../vfs/", import.meta.url).href
        url =
          STORAGE_PREFIX +
          encodeURIComponent(filename.replace(/\./g, "_")) +
          ".txt"
        async = false
        req.open("GET", url, async)
        req.send(null)
        if (req.status === 200 || req.status === 0) {
          // 0 for file:// protocol
          file = req.responseText.replace(/\r\n/g, "\r")
          vfs_set(filename, file)
        }
      } catch (err) {
        // File doesn't exist - APPEND/READ will fail
        throw err
      }
    }

    // Create a buffer for the file
    buffers[filename] = {
      file,
      recordlength,
      recordnum: 0,
      filepointer: 0,
    }
  }

  function append(filename, recordlength) {
    // Normal open logic
    open(filename, recordlength)

    if (!buffers.hasOwnProperty(filename)) {
      doserror(DOSErrors.FILE_NOT_FOUND)
    }

    const buf = buffers[filename]

    // Then seek to the end of the file
    buf.filepointer = buf.file.length
    buf.recordnum = Math.floor(buf.filepointer / buf.recordlength)
  }

  function close(filename) {
    let fn

    // If not specified, close all buffers
    if (!filename) {
      for (fn in buffers) {
        if (buffers.hasOwnProperty(fn)) {
          close(fn)
        }
      }

      return
    }

    const buf = buffers[filename]
    if (buf) {
      // flush changes to "disk"
      vfs_set(filename, buf.file)

      delete buffers[filename]
      if (buf === activebuffer) {
        activebuffer = null
        mode = ""
      }
    }
  }

  function read(filename, recordnum, bytenum) {
    let buf = buffers[filename]
    if (!buf) {
      // Open file if no such named buffer, but don't create it
      open(filename, 0)
      buf = buffers[filename]
    }

    if (buf.file === null) {
      doserror(DOSErrors.FILE_NOT_FOUND)
    }

    // Set the file position
    buf.recordnum = recordnum
    buf.filepointer = buf.recordlength * recordnum + bytenum

    // Set the active buffer into read mode
    activebuffer = buf
    mode = "r"
  }

  function write(filename, recordnum, bytenum) {
    const buf = buffers[filename]
    if (!buf) {
      // Must open the file before writing
      doserror(DOSErrors.FILE_NOT_FOUND)
    }

    if (buf.file === null) {
      // If we still don't have it, create in VFS if necessary
      vfs_set(filename, "")
      buf.file = ""
    }

    // Set up the file position
    buf.recordnum = recordnum
    if (buf.recordlength > 1) {
      buf.filepointer = buf.recordlength * recordnum
    }

    buf.filepointer += bytenum

    // Set the active buffer into write mode
    activebuffer = buf
    mode = "w"
  }

  function position(filename, records) {
    let buf = buffers[filename]
    if (!buf) {
      // Open file if no such named buffer, but don't create it
      open(filename, 0, false)
      buf = buffers[filename]
    }

    // Set up the file position
    buf.recordnum += records
    buf.filepointer += buf.recordlength * records
  }

  //----------------------------------------------------------------------
  // Command Dispatch
  //----------------------------------------------------------------------
  function executeCommand(command) {
    // Delegate to various commands
    // http://www.xs4all.nl/~fjkraan/comp/apple2faq/app2doscmdfaq.html
    // http://www.textfiles.com/apple/ANATOMY/

    let filename
    let filename2
    let args
    let slot

    if (monico & MON_C && tty) {
      tty.writeString(command + "\r")
    }

    let m
    if ((m = command.match(/^MON([\x20-\x7E]*)/))) {
      // MON[,C][,I][,O]                 Traces DOS 3.3 commands ('Commands', 'Input' and 'Output')
      args = parseArgs(m[1], "ICO")

      if (args.I !== undefined) {
        monico |= MON_I
      }

      if (args.C !== undefined) {
        monico |= MON_C
      }

      if (args.O !== undefined) {
        monico |= MON_O
      }
    } else if ((m = command.match(/^NOMON([\x20-\x7E]*)/))) {
      // NOMON[,C][,I][,O]               Cancels tracing of DOS 3.3 commands ('Commands', 'Input' and 'Output')
      args = parseArgs(m[1], "ICO")
      if (args.I !== undefined) {
        monico &= ~MON_I
      }

      if (args.C !== undefined) {
        monico &= ~MON_C
      }

      if (args.O !== undefined) {
        monico &= ~MON_O
      }
    } else if (
      (m = command.match(/^OPEN\s*([\x20-\x2B\x2D-\x7E]+)(,[\x20-\x7E]*)?/))
    ) {
      // OPEN filename[,Llen]            Opens a text file.
      filename = m[1]
      args = parseArgs(m[2], "L")
      open(filename, args.L)
    } else if (
      (m = command.match(/^APPEND\s*([\x20-\x2B\x2D-\x7E]+)(,[\x20-\x7E]*)?/))
    ) {
      // APPEND filename                 Appends to a text file.
      filename = m[1]
      args = parseArgs(m[2])
      append(filename, args.L)
    } else if (
      (m = command.match(/^CLOSE\s*([\x20-\x2B\x2D-\x7E]+)?(,[\x20-\x7E]*)?/))
    ) {
      // CLOSE [filename]                Closes specified (or all) open text files.
      filename = m[1]
      close(filename)
    } else if (
      (m = command.match(/^POSITION\s*([\x20-\x2B\x2D-\x7E]+)(,[\x20-\x7E]*)?/))
    ) {
      // POSITION filename[,Rnum]        Advances position in text file.
      filename = m[1]
      args = parseArgs(m[2], "R")
      position(filename, args.R)
    } else if (
      (m = command.match(/^READ\s*([\x20-\x2B\x2D-\x7E]+)(,[\x20-\x7E]*)?/))
    ) {
      // READ filename[,Rnum][,Bbyte]    Reads from a text file.
      filename = m[1]
      args = parseArgs(m[2], "RB")
      read(filename, args.R, args.B)
    } else if (
      (m = command.match(/^WRITE\s*([\x20-\x2B\x2D-\x7E]+)(,[\x20-\x7E]*)?/))
    ) {
      // WRITE filename[,Rnum][,Bbyte]   Writes to a text file.
      filename = m[1]
      args = parseArgs(m[2], "RB")
      write(filename, args.R, args.B)
    } else if (
      (m = command.match(/^DELETE\s*([\x20-\x2B\x2D-\x7E]+)(,[\x20-\x7E]*)?/))
    ) {
      // DELETE filename                 Delete a file
      filename = m[1]
      args = parseArgs(m[2])
      unlink(filename)
    } else if (
      (m = command.match(
        /^RENAME\s*([\x20-\x2B\x2D-\x7E]+),\s*([\x20-\x2B\x2D-\x7E]+)(,[\x20-\x7E]*)?/
      ))
    ) {
      // RENAME filename,filename        Rename a file
      filename = m[1]
      filename2 = m[2]
      args = parseArgs(m[3])
      rename(filename, filename2)
    } else if (
      (m = command.match(/^PR#\s*([\x20-\x2B\x2D-\x7E]+)(,[\x20-\x7E]*)?/))
    ) {
      // PR# slot                        Direct output to slot
      slot = Number(m[1])
      args = parseArgs(m[2])
      if (slot === 0) {
        if (tty.setFirmwareActive) {
          tty.setFirmwareActive(false)
        }
      } else if (slot === 3) {
        if (tty.setFirmwareActive) {
          tty.setFirmwareActive(true)
        }
      } else {
        doserror(DOSErrors.RANGE_ERROR)
      }
    } else if ((m = command.match(/^$/))) {
      // Null command - terminates a READ/WRITE, but doesn't CLOSE
      // (leaves record length intact on open buffer)
      activebuffer = null
      mode = ""
    } else {
      doserror(DOSErrors.SYNTAX_ERROR)
    }
  }

  //----------------------------------------------------------------------
  // Install TTY Hooks
  //----------------------------------------------------------------------
  tty_readLine = tty.readLine
  tty_readChar = tty.readChar
  tty_writeChar = tty.writeChar

  tty.readLine = function dos_readLine(callback, prompt) {
    let string = ""
    let c
    let data
    let len
    let fp
    let buffer
    if (mode === "r") {
      // Cache for performance
      data = activebuffer.file
      len = data.length
      fp = activebuffer.filepointer

      if (fp >= len) {
        doserror(DOSErrors.END_OF_DATA)
      }

      buffer = []
      while (fp < len) {
        // Sequential Access
        c = data[fp]
        fp += 1
        if (c === "\r" || c === "\n" || c === "\x00") {
          break
        } else {
          buffer.push(c)
        }
      }

      activebuffer.filepointer = fp
      string = buffer.join("")

      if (monico & MON_I) {
        tty.writeString(prompt + string + "\r")
      }

      // Non-blocking return
      setTimeout(() => {
        callback(string)
      }, 0)
    } else {
      tty_readLine(callback, prompt)
    }
  }

  tty.readChar = function dos_readChar(callback) {
    let character = ""
    if (mode === "r") {
      if (activebuffer.filepointer >= activebuffer.file.length) {
        doserror(DOSErrors.END_OF_DATA)
      }

      character = activebuffer.file[activebuffer.filepointer]
      activebuffer.filepointer += 1

      if (monico & MON_I && tty) {
        tty_writeChar(character)
      }

      // Non-blocking return
      setTimeout(() => {
        callback(character)
      }, 0)
    } else {
      tty_readChar(callback)
    }
  }

  tty.writeChar = function dos_writeChar(c) {
    if (commandMode) {
      if (c === "\r") {
        commandMode = false
        executeCommand(commandBuffer)
        commandBuffer = ""
      } else {
        commandBuffer += c
      }

      return
    }

    if (c === "\x04") {
      commandBuffer = ""
      commandMode = true
      return
    }

    if (mode === "w") {
      let buf
      let d

      if (monico & MON_O) {
        tty_writeChar(c)
      }

      buf = activebuffer
      // Extend file to necessary length
      while (buf.filepointer > buf.file.length) {
        buf.file += "\x00"
      }

      // Append or insert character
      if (buf.filepointer === buf.file.length) {
        buf.file += c
      } else {
        d = buf.file.slice(0, Math.max(0, buf.filepointer))
        d += c
        d += buf.file.slice(Math.max(0, buf.filepointer + 1))
        buf.file = d
      }

      buf.filepointer += 1
    } else {
      tty_writeChar(c)
    }
  } // writeChar
}
