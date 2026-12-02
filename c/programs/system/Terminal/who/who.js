import { command } from "../_lib/cli.js";
import { userList, currentUser, isoDay, clock } from "../_lib/story.js";

// Where everyone sits, and since when.
const SEATS = {
	hal9000: ["pts/0", new Date(1993, 10, 29, 23, 57), "mission control"],
	glados: ["pts/1", new Date(1993, 10, 29, 23, 58), "enrichment center"],
	nightshift: ["pts/2", new Date(1993, 10, 29, 23, 57), "idle since handover"],
	ender: ["pts/3", new Date(1993, 11, 10, 22, 30), "doom, e1m3"],
	shodan: ["pts/4", new Date(1993, 11, 11, 3, 33), "citadel node"],
	marvin: ["pts/5", new Date(1993, 10, 30, 0, 0), "watching the progress bar"],
};

export const launchApp = (app) =>
	command(app, {
		help: "Usage: who\nShows who is logged on.",
		run({ out }) {
			const me = currentUser();
			const now = new Date();
			const names = userList();
			if (!names.includes(me)) names.unshift(me);
			const lines = names.map((name) => {
				if (name === me) return `${name.padEnd(11)} tty1    ${isoDay(now)} ${clock(now).slice(0, 5)} (you)`;
				const seat = SEATS[name];
				return seat
					? `${name.padEnd(11)} ${seat[0].padEnd(7)} ${isoDay(seat[1])} ${clock(seat[1]).slice(0, 5)} (${seat[2]})`
					: `${name.padEnd(11)} -       (not logged in)`;
			});
			out(lines.join("\n"));
		},
	});
