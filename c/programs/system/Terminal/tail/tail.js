import { command, readTextFile, splitLines } from "../_lib/cli.js";

const help = `Usage: $cmd FILE... [-n LINES]
Prints the $where lines of files (10 unless you say otherwise).`;

export const launchApp = (app) =>
	command(app, {
		help: help.replace("$where", app.command === "head" ? "first" : "last"),
		usage: "$cmd FILE... [-n LINES]",
		minArgs: 1,
		missing: "file name",
		async run({ name, _, path, out, err, flag }) {
			const n = flag("n") ?? 10;
			const count = Number(n);
			if (!Number.isInteger(count) || count < 0) return err(`Invalid number of lines: ‘${n}’\nPut options at the end, e.g. “${name} log.txt -n 5”`);
			for (const file of _) {
				let lines;
				try {
					lines = splitLines(await readTextFile(path(file), file));
				} catch (e) {
					err(e.message);
					continue;
				}
				if (_.length > 1) out(`==> ${file} <==`);
				const part = name === "head" ? lines.slice(0, count) : count === 0 ? [] : lines.slice(-count);
				if (part.length) out(part.join("\n"));
			}
		},
	});
