import { command, commas } from "../_lib/cli.js";

const p2 = (n) => String(n).padStart(2, "0");

export const launchApp = (app) =>
	command(app, {
		help: "Usage: uptime\nShows how long the system has been running. (Since 1993.)",
		run({ out }) {
			const now = new Date();
			const days = Math.floor((now - new Date(1993, 0, 1)) / 86400000);
			const session = Math.floor(performance.now() / 60000);
			out(
				` ${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())} up ${commas(days)} days, ${Math.floor(session / 60)}:${p2(session % 60)},  1 user,  load average: 0.93, 0.93, 0.93`,
			);
		},
	});
