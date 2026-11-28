# ProComm Minus

**Version 2.4.93.** A modem terminal from the 1990s, for calling bulletin board systems that are still running today over telnet. It's like Procomm Plus, minus some things.

- A dialing directory of real BBSes (Vertrauen, Black Flag, Particles!, Reality Check, The Cave and more), plus The Dolphin's Lair, a pretend BBS that always answers
- ANSI-BBS terminal: CP437, 16 colors, iCE colors, block and line art drawn pixel-perfect
- The sound of a real 56K handshake
- Modem settings: baud rate from 300 to "unlimited", latency up to "via the Moon", line noise
- Somebody picking up the other phone, call waiting, and +++ATH0

Offline, type to the modem: `ATDT vert.synchro.net`. From the Terminal: `telnet vert.synchro.net`.

**How it connects:** browsers can't open telnet connections, so calls go through a WebSocket-to-telnet proxy (fTelnet's public ones by default). To run your own, see `proxy/README.md`.

*ProComm Minus is not affiliated with Datastorm, Procomm Plus, or your phone company. Long distance charges are imaginary.*
