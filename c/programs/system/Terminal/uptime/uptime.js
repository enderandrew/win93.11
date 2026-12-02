import { command, commas, C } from "../_lib/cli.js";
import { caseState, award, span, guestBoot, userList, clock, isoDay, HOST_EPOCH } from "../_lib/story.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: uptime\nShows how long the system has been running: this session (the guest), and the machine underneath it (the host).",
		run({ out }) {
			const now = new Date();
			const s = caseState();
			award("protocol42.wtmp");
			const users = Math.max(1, userList().length);
			const load = s.completedAt ? "0.42, 0.42, 0.42" : "0.93, 0.93, 0.93";
			out(` ${clock(now)} up ${span(now - guestBoot())} (guest),  ${users} user${users === 1 ? "" : "s"},  load average: ${load}`);
			const since = s.completedAt || HOST_EPOCH;
			const days = commas(Math.floor((now - since) / 86_400_000));
			out(
				s.completedAt
					? `${C.green} host: up ${days} days since ${isoDay(new Date(since))}. Last cold reset: ${isoDay(new Date(since))}.${C.reset}`
					: `${C.yellow} host: up ${days} days since 1993-11-29 23:57. Last cold reset: never.${C.reset}`,
			);
		},
	});
