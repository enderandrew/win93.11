# Your own telnet proxy

Browsers can't make telnet (raw TCP) connections, only WebSockets. So ProComm Minus
connects to a small proxy, which connects to the BBS:

```
ProComm Minus ──WebSocket──▶ proxy ──telnet──▶ BBS
   wss://proxy.example.com:8443/vert.synchro.net/23
```

By default ProComm Minus uses fTelnet's free public proxies (proxy-us-ga.ftelnet.ca and
friends). If those are down, or you'd rather not depend on them, run this one.

## Run it

Needs Node.js 18 or newer.

```sh
npm install
node telnet-proxy.mjs                 # plain ws:// on port 8023
```

Windows 93 is served over https, so the browser will only connect to **wss://**. Give the
proxy your site's certificate:

```sh
PORT=8443 CERT=/etc/letsencrypt/live/example.com/fullchain.pem \
  KEY=/etc/letsencrypt/live/example.com/privkey.pem node telnet-proxy.mjs
```

Or keep it on ws:// and let your web server (nginx, Caddy) handle TLS and forward
WebSocket upgrades to it, e.g. on the path `/telnet/`.

Then in ProComm Minus: **Options → Proxy Servers…** and put yours first:

```
wss://example.com:8443/{host}/{port}
```

## Settings (environment variables)

| Variable | Default | |
|---|---|---|
| `PORT` | 8023 | port to listen on |
| `CERT`, `KEY` | | certificate files: turns on wss:// |
| `ALLOW` | anyone public | comma-separated list of the only BBS hosts allowed |
| `ORIGINS` | any | comma-separated list of web pages allowed to connect, e.g. `https://example.com` |
| `MAX_PER_IP` | 4 | connections per visitor |
| `IDLE_MINUTES` | 30 | hang up after this long with no traffic |

Private and local addresses (10.x, 192.168.x, localhost…) are always refused unless the
host is listed in `ALLOW`, so the proxy can't be used to reach your own network. Setting
`ALLOW` to the boards in your dialing directory and `ORIGINS` to your site is the safest
setup for a public server.
