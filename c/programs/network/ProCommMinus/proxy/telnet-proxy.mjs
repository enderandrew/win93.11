#!/usr/bin/env node
// A WebSocket-to-telnet proxy for ProComm Minus (and fTelnet).
//
//   wss://YOUR.SERVER:PORT/HOST/PORT  ->  telnet HOST PORT
//
// Bytes go both ways untouched; the browser does the telnet protocol itself.
//
// Usage:
//   npm install ws
//   node telnet-proxy.mjs                      # ws://0.0.0.0:8023
//   PORT=8443 CERT=fullchain.pem KEY=privkey.pem node telnet-proxy.mjs   # wss://
//   ALLOW=vert.synchro.net,blackflag.acid.org node telnet-proxy.mjs     # only these hosts
//
// By default any public host is allowed, and private/local addresses are refused,
// so the proxy can't be used to poke around your own network.

import { createServer as createHttp } from "node:http"
import { createServer as createHttps } from "node:https"
import { readFileSync } from "node:fs"
import { lookup } from "node:dns/promises"
import net from "node:net"
import { WebSocketServer } from "ws"

const PORT = Number(process.env.PORT) || 8023
const ALLOW = (process.env.ALLOW ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
const ORIGINS = (process.env.ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean)
const MAX_PER_IP = Number(process.env.MAX_PER_IP) || 4
const IDLE_MS = (Number(process.env.IDLE_MINUTES) || 30) * 60_000

const server = process.env.CERT
  ? createHttps({ cert: readFileSync(process.env.CERT), key: readFileSync(process.env.KEY) })
  : createHttp()
server.on("request", (req, res) => {
  res.writeHead(200, { "content-type": "text/plain" })
  res.end("ProComm Minus telnet proxy. Connect with a WebSocket to /HOST/PORT.\n")
})

function isPrivate(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number)
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  }
  const v6 = ip.toLowerCase()
  if (v6.startsWith("::ffff:")) return isPrivate(v6.slice(7))
  return v6 === "::1" || v6 === "::" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe80")
}

const perIp = new Map()

const wss = new WebSocketServer({
  server,
  handleProtocols: (protocols) => (protocols.has("binary") ? "binary" : protocols.has("plain") ? "plain" : false),
  verifyClient: ({ origin }) => !ORIGINS.length || ORIGINS.includes(origin),
})

wss.on("connection", async (ws, req) => {
  const ip = req.socket.remoteAddress
  const [, rawHost, rawPort] = decodeURIComponent(req.url ?? "").split("/")
  const host = (rawHost ?? "").toLowerCase()
  const port = Number(rawPort) || 23
  const log = (...a) => console.log(new Date().toISOString(), ip, `${host}:${port}`, ...a)

  if (!host || port < 1 || port > 65535) return ws.close(1008, "use /HOST/PORT")
  if (ALLOW.length && !ALLOW.includes(host)) {
    log("refused (not allowed)")
    return ws.close(1008, "host not allowed")
  }
  if ((perIp.get(ip) ?? 0) >= MAX_PER_IP) return ws.close(1008, "too many connections")

  let address
  try {
    address = (await lookup(host)).address
  } catch {
    log("refused (no such host)")
    return ws.close(1011, "no such host")
  }
  if (isPrivate(address) && !ALLOW.includes(host)) {
    log("refused (private address)", address)
    return ws.close(1008, "private address")
  }

  perIp.set(ip, (perIp.get(ip) ?? 0) + 1)
  const sock = net.connect({ host: address, port })
  let idle
  const poke = () => {
    clearTimeout(idle)
    idle = setTimeout(() => (log("idle"), ws.close(), sock.destroy()), IDLE_MS)
  }
  poke()
  log("connecting", address)

  sock.on("data", (data) => {
    poke()
    if (ws.readyState !== ws.OPEN) return
    if (ws.protocol === "plain") ws.send(data.toString("latin1"))
    else ws.send(data, { binary: true })
  })
  ws.on("message", (data, isBinary) => {
    poke()
    sock.write(isBinary ? data : Buffer.from(data.toString(), "latin1"))
  })
  const done = (why) => {
    clearTimeout(idle)
    if (!done.once) {
      done.once = true
      perIp.set(ip, Math.max(0, (perIp.get(ip) ?? 1) - 1))
      log("closed", why ?? "")
    }
    if (ws.readyState === ws.OPEN) ws.close()
    sock.destroy()
  }
  sock.on("close", () => done("by the BBS"))
  sock.on("error", (e) => done(e.code))
  ws.on("close", () => done("by the caller"))
  ws.on("error", () => done("websocket error"))
})

server.listen(PORT, () => console.log(`telnet proxy listening on ${process.env.CERT ? "wss" : "ws"}://0.0.0.0:${PORT}/HOST/PORT`))
