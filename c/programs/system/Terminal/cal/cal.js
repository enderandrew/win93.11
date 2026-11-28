import { command, C, UsageError } from "../_lib/cli.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const launchApp = (app) =>
	command(app, {
		help: "Usage: $cmd [MONTH] [YEAR]\nShows a calendar. Today is highlighted.\n\nExamples: cal   cal 12   cal 7 1993",
		usage: "$cmd [MONTH] [YEAR]",
		run({ _, out }) {
			const now = new Date();
			const month = _[0] !== undefined ? Number(_[0]) : now.getMonth() + 1;
			const year = _[1] !== undefined ? Number(_[1]) : now.getFullYear();
			if (!Number.isInteger(month) || month < 1 || month > 12) throw new UsageError(`‘${_[0]}’ is not a month (1 to 12)`);
			if (!Number.isInteger(year) || year < 1 || year > 9999) throw new UsageError(`‘${_[1]}’ is not a year`);
			const first = new Date(year, month - 1, 1).getDay();
			const days = new Date(year, month, 0).getDate();
			const title = `${MONTHS[month - 1]} ${year}`;
			const lines = [" ".repeat(Math.floor((20 - title.length) / 2)) + title, "Su Mo Tu We Th Fr Sa"];
			let row = "   ".repeat(first);
			for (let d = 1; d <= days; d++) {
				const today = d === now.getDate() && month === now.getMonth() + 1 && year === now.getFullYear();
				row += (today ? C.inverse + String(d).padStart(2) + C.reset : String(d).padStart(2)) + " ";
				if ((first + d) % 7 === 0 || d === days) {
					lines.push(row.trimEnd());
					row = "";
				}
			}
			out(lines.join("\n"));
		},
	});
