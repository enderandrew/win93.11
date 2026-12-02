import { command, commas } from "../_lib/cli.js";
import { caseState, award, guestBoot, stamp, clock, currentUser, HOST_EPOCH } from "../_lib/story.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: last [user | reboot]\nShows recent logins, or with 'reboot', when the system was started.",
		run({ out, _ }) {
			award("protocol42.wtmp");
			const s = caseState();
			const want = (_[0] ?? "").toLowerCase();
			const boot = guestBoot();
			const lines = [];
			if (!want || want === "reboot") {
				const days = Math.floor((Date.now() - HOST_EPOCH) / 86_400_000);
				lines.push(`reboot   system boot  93.11-guest   ${stamp(boot)}         still running`);
				lines.push(`reboot   system boot  93.11-guest   (${commas(Math.floor(days * 3.4))} earlier guest boots)`);
				if (s.completedAt) lines.push(`reboot   cold reset   sys42-host    ${stamp(new Date(s.completedAt))}         still running`);
				lines.push(`reboot   system boot  sys42-host    Mon Nov 29 23:57 1993   ${s.completedAt ? "- " + clock(new Date(s.completedAt)).slice(0, 5) : "still running"}`);
			}
			if (want !== "reboot") {
				const me = currentUser();
				const logins = [
					[me, `${me.padEnd(10)} tty1  local         ${stamp(boot)}         still logged in`],
					["ender", "ender      tty1  local         Fri Dec 10 22:30 1993   - crash (coffee)"],
					["nightshift", "nightshift tty1  local         Mon Nov 29 22:04 1993   - 23:57  (01:53)"],
					["operator", "operator   tty1  local         Tue Nov 30 09:00 1993   never arrived"],
				];
				for (const [user, line] of logins) if (!want || want === user) lines.push(line);
			}
			if (!lines.length) lines.push(`last: no records for ${_[0]}`);
			lines.push("", "wtmp begins Mon Nov 29 23:57:00 1993");
			out(lines.join("\n"));
		},
	});
