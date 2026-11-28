import { command, readTextFile } from "../_lib/cli.js";

const help = `Usage: $cmd FILE... [-l] [-w] [-c]
Counts lines, words and characters.

  -l  Lines only
  -w  Words only
  -c  Characters only`;

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd FILE...",
		minArgs: 1,
		missing: "file name",
		async run({ _, path, out, err, flag }) {
			const only = ["l", "w", "c"].filter((k) => flag(k));
			if (only.some((k) => typeof flag(k) === "string")) return err("Put options at the end, e.g. “wc notes.txt -l”");
			const show = only.length ? only : ["l", "w", "c"];
			const total = { l: 0, w: 0, c: 0 };
			const rows = [];
			for (const file of _) {
				let text;
				try {
					text = await readTextFile(path(file), file);
				} catch (e) {
					err(e.message);
					continue;
				}
				const counts = { l: (text.match(/\n/g) ?? []).length, w: (text.match(/\S+/g) ?? []).length, c: [...text].length };
				for (const k in total) total[k] += counts[k];
				rows.push([counts, file]);
			}
			if (rows.length > 1) rows.push([total, "total"]);
			for (const [counts, file] of rows) out(show.map((k) => String(counts[k]).padStart(7)).join(" ") + " " + file);
		},
	});
