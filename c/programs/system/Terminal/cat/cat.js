import { command, readTextFile, splitLines } from "../_lib/cli.js";

const help = `Usage: $cmd FILE... [-n]
Prints the contents of files.

  -n  Number the lines

DOS name: type`;

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd FILE...",
		minArgs: 1,
		missing: "file name",
		async run({ _, path, out, write, err, flag }) {
			const number = flag("n");
			if (typeof number === "string") return err("Put options at the end, e.g. “cat notes.txt -n”");
			for (const file of _) {
				let text;
				try {
					text = await readTextFile(path(file), file);
				} catch (e) {
					err(e.message);
					continue;
				}
				if (number) out(splitLines(text).map((l, i) => `${String(i + 1).padStart(6)}  ${l}`).join("\n"));
				else write(text.endsWith("\n") || text === "" ? text : text + "\n");
			}
		},
	});
