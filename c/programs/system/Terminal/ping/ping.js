import { command, sleep, C } from "../_lib/cli.js";

const SOUNDS = ["*click click*", "*eee-eee*", "*splash*", "*happy dolphin noises*", "*click*", "*squeak*"];

export const launchApp = (app) =>
	command(app, {
		help: "Usage: ping [HOST] [-n COUNT]\nSends pings. Default host: the dolphin.\n\n  -n COUNT  How many pings (also -c)",
		async run({ _, out, err, flag }) {
			const host = _[0] ?? "dolphin";
			const n = Number(flag("n", "c") ?? 4);
			if (!Number.isInteger(n) || n < 1) return err("Put options at the end, e.g. “ping dolphin -n 3”");
			const count = Math.min(n, 20);
			const local = /^(localhost|127\.0\.0\.1|::1)$/i.test(host);
			const dolphin = !local;
			const name = dolphin && host === "dolphin" ? "dolphin.windows93.net" : host;
			out(`\nPinging ${name} [${local ? "127.0.0.1" : "93.93.93.93"}] with 32 bytes of data:`);
			const times = [];
			for (let i = 0; i < count; i++) {
				const t = local ? 1 : 80 + Math.floor(Math.random() * 30);
				times.push(t);
				await sleep(Math.min(1000, 300 + t * 3));
				out(`Reply from ${local ? "127.0.0.1" : "93.93.93.93"}: bytes=32 time=${t}ms TTL=93${dolphin ? "  " + C.cyan + SOUNDS[i % SOUNDS.length] + C.reset : ""}`);
			}
			out(`\nPing statistics for ${local ? "127.0.0.1" : "93.93.93.93"}:\n    Packets: Sent = ${count}, Received = ${count}, Lost = 0 (0% loss),`);
			out(`Approximate round trip times in milli-seconds:\n    Minimum = ${Math.min(...times)}ms, Maximum = ${Math.max(...times)}ms, Average = ${Math.round(times.reduce((a, b) => a + b) / times.length)}ms`);
			if (dolphin) out(`${C.dim}So long, and thanks for all the packets.${C.reset}`);
		},
	});
