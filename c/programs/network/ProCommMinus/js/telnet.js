// Telnet over a WebSocket, with a pretend modem in the middle.
//
// Browsers can't open raw telnet (TCP) connections, so the bytes go through a
// WebSocket-to-telnet proxy: wss://PROXY/HOST/PORT, the scheme used by fTelnet's
// public proxies and by proxy/telnet-proxy.mjs in this folder. Some BBSes
// (Synchronet, for one) also accept WebSockets directly.
//
// The "modem" throttles incoming bytes to the chosen baud rate, adds latency
// and, if you ask for it, line noise.

const IAC = 255
const DONT = 254
const DO = 253
const WONT = 252
const WILL = 251
const SB = 250
const SE = 240

const BINARY = 0
const ECHO = 1
const SGA = 3
const TTYPE = 24
const NAWS = 31

const NOISE = [..."~{}#$%^&*`|\\¿¡ÿ±¬¦§°"].map((c) => c.charCodeAt(0) & 255)

export function proxyURL(template, host, port) {
  return template.replaceAll("{host}", encodeURIComponent(host)).replaceAll("{port}", String(port))
}

export class TelnetLink {
  /**
   * @param {object} o
   * @param {string} o.url WebSocket URL
   * @param {(bytes: Uint8Array) => void} o.onData bytes for the screen (already throttled)
   * @param {() => void} [o.onOpen]
   * @param {(why: string) => void} [o.onClose]
   * @param {(on: boolean) => void} [o.onEcho] true when we should echo locally
   * @param {() => {baud: number, latency: number, noise: boolean}} o.modem live modem settings
   */
  constructor(o) {
    this.o = o
    this.queue = [] // bytes waiting for the "modem"
    this.state = 0
    this.sbData = []
    this.sent = new Set()
    this.opened = false
    this.closed = false
    // a proxy can accept the WebSocket and then fail to reach the BBS,
    // so "open" isn't proof of a connection: first data (or staying up) is
    this.gotData = new Promise((r) => (this.dataArrived = r))
    this.wentAway = new Promise((r) => (this.socketClosed = r))
  }

  connect(timeout = 9000) {
    return new Promise((resolve, reject) => {
      let ws
      try {
        ws = new WebSocket(this.o.url, ["binary", "base64", "plain"])
      } catch (err) {
        return reject(err)
      }
      ws.binaryType = "arraybuffer"
      this.ws = ws
      const timer = setTimeout(() => {
        if (!this.opened) {
          ws.close()
          reject(new Error("timed out"))
        }
      }, timeout)
      ws.onopen = () => {
        clearTimeout(timer)
        this.opened = true
        this.pump = setInterval(() => this.deliver(), 20)
        this.lastTick = performance.now()
        this.o.onOpen?.()
        resolve(this)
      }
      ws.onerror = () => {
        if (!this.opened) {
          clearTimeout(timer)
          reject(new Error("could not connect"))
        }
      }
      ws.onclose = () => {
        clearTimeout(timer)
        this.socketClosed()
        if (!this.opened) return reject(new Error("refused"))
        this.finish("NO CARRIER")
      }
      ws.onmessage = (e) => {
        this.dataArrived()
        let bytes
        if (typeof e.data === "string") {
          const text = ws.protocol === "base64" ? atob(e.data) : e.data
          bytes = Uint8Array.from(text, (c) => c.charCodeAt(0) & 255)
        } else bytes = new Uint8Array(e.data)
        const { latency } = this.o.modem()
        if (latency) setTimeout(() => this.receive(bytes), latency)
        else this.receive(bytes)
      }
    })
  }

  finish(why) {
    if (this.closed) return
    // let the last bytes reach the screen first
    const wait = () => {
      if (this.queue.length && !this.closed) return setTimeout(wait, 50)
      this.closed = true
      clearInterval(this.pump)
      this.o.onClose?.(why)
    }
    wait()
  }

  close() {
    this.queue.length = 0
    this.ws?.close()
    this.finish("NO CARRIER")
  }

  /* ---------------- telnet protocol ---------------- */

  receive(bytes) {
    for (const b of bytes) {
      switch (this.state) {
        case 0:
          if (b === IAC) this.state = 1
          else this.queue.push(b)
          break
        case 1: // after IAC
          if (b === IAC) {
            this.queue.push(255)
            this.state = 0
          } else if (b === DO || b === DONT || b === WILL || b === WONT) {
            this.verb = b
            this.state = 2
          } else if (b === SB) {
            this.sbData = []
            this.state = 3
          } else this.state = 0
          break
        case 2:
          this.negotiate(this.verb, b)
          this.state = 0
          break
        case 3: // subnegotiation
          if (b === IAC) this.state = 4
          else if (this.sbData.length < 256) this.sbData.push(b)
          break
        case 4:
          if (b === SE) {
            this.subnegotiation(this.sbData)
            this.state = 0
          } else {
            if (b === IAC) this.sbData.push(255)
            this.state = 3
          }
          break
      }
    }
  }

  reply(...bytes) {
    this.raw(bytes)
  }

  // answer each option once, so we never get into a negotiation loop
  answer(verb, option) {
    const key = verb * 256 + option
    if (this.sent.has(key)) return
    this.sent.add(key)
    this.reply(IAC, verb, option)
  }

  negotiate(verb, option) {
    if (verb === DO) {
      if (option === BINARY || option === SGA || option === TTYPE) this.answer(WILL, option)
      else if (option === NAWS) {
        this.answer(WILL, NAWS)
        this.sendSize()
      } else this.answer(WONT, option)
    } else if (verb === WILL) {
      if (option === ECHO) {
        this.answer(DO, ECHO)
        this.o.onEcho?.(false)
      } else if (option === SGA || option === BINARY) this.answer(DO, option)
      else this.answer(DONT, option)
    } else if (verb === WONT && option === ECHO) {
      this.answer(DONT, ECHO)
      this.o.onEcho?.(true)
    }
  }

  subnegotiation([option, cmd]) {
    if (option === TTYPE && cmd === 1) {
      const name = [..."ANSI"].map((c) => c.charCodeAt(0))
      this.reply(IAC, SB, TTYPE, 0, ...name, IAC, SE)
    }
  }

  sendSize(cols = 80, rows = 25) {
    const size = [cols >> 8, cols & 255, rows >> 8, rows & 255].flatMap((b) => (b === IAC ? [IAC, IAC] : [b]))
    this.reply(IAC, SB, NAWS, ...size, IAC, SE)
  }

  /* ---------------- sending ---------------- */

  // user input: escape IAC bytes
  send(bytes) {
    const out = []
    for (const b of bytes) {
      out.push(b)
      if (b === IAC) out.push(IAC)
    }
    const { latency } = this.o.modem()
    if (latency) setTimeout(() => this.raw(out), latency)
    else this.raw(out)
  }

  raw(bytes) {
    if (this.ws?.readyState !== WebSocket.OPEN) return
    const data = Uint8Array.from(bytes)
    if (this.ws.protocol === "base64") this.ws.send(btoa(String.fromCharCode(...data)))
    else if (this.ws.protocol === "plain") this.ws.send(String.fromCharCode(...data))
    else this.ws.send(data)
  }

  /* ---------------- the modem ---------------- */

  deliver() {
    const now = performance.now()
    const dt = now - this.lastTick
    this.lastTick = now
    if (this.o.hold?.()) return
    if (!this.queue.length) return void (this.credit = 0)
    const { baud, noise } = this.o.modem()
    let n = this.queue.length
    if (baud) {
      // a byte is 10 bits on the wire (start + 8 data + stop): N81
      this.credit = Math.min((this.credit ?? 0) + ((baud / 10) * dt) / 1000, baud)
      n = Math.floor(this.credit)
      if (n < 1) return
      this.credit -= n
    }
    const chunk = this.queue.splice(0, n)
    if (noise) {
      for (let i = 0; i < chunk.length; i++) if (Math.random() < 0.003) chunk.splice(i++, 0, NOISE[Math.floor(Math.random() * NOISE.length)])
    }
    this.o.onData(Uint8Array.from(chunk))
  }
}

// The same interface, for things that aren't on the network (the demo BBS)
export class LocalLink {
  constructor(o, Board) {
    this.o = o
    this.queue = []
    this.board = new Board((bytes) => {
      const { latency } = this.o.modem()
      const push = () => this.queue.push(...bytes)
      if (latency) setTimeout(push, latency)
      else push()
    }, () => this.finish("NO CARRIER"))
  }

  async connect() {
    this.pump = setInterval(() => TelnetLink.prototype.deliver.call(this), 20)
    this.lastTick = performance.now()
    this.o.onOpen?.()
    this.o.onEcho?.(false)
    setTimeout(() => this.board.start(), 300)
    return this
  }

  finish(why) {
    return TelnetLink.prototype.finish.call(this, why)
  }

  close() {
    this.queue.length = 0
    this.finish("NO CARRIER")
  }

  send(bytes) {
    const { latency } = this.o.modem()
    if (latency) setTimeout(() => this.board.input(bytes), latency)
    else this.board.input(bytes)
  }
}
