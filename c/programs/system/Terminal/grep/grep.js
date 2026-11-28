import { command, fs, walk, readTextFile, splitLines, C } from "../_lib/cli.js";

const help = `Usage: $cmd PATTERN FILE... [-i] [-n] [-v] [-c] [-r]
Prints the lines of files that contain PATTERN (a regular expression).

  -i  Ignore upper/lower case
  -n  Show line numbers
  -v  Show the lines that DON'T match
  -c  Only count matching lines
  -r  Search inside folders too

DOS name: findstr. Put options at the end, e.g. “grep cat notes.txt -i”`;

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd PATTERN FILE...",
		minArgs: 1,
		missing: "pattern",
		async run({ _, path, out, err, flag }) {
			const [pattern, ...files] = _;
			const opts = Object.fromEntries(["i", "n", "v", "c", "r"].map((k) => [k, flag(k)]));
			if (Object.values(opts).some((v) => typeof v === "string")) return err("Put options at the end, e.g. “grep cat notes.txt -i”");
			if (!files.length) return err(`Missing file name after the pattern ‘${pattern}’.\nUsage: grep PATTERN FILE...`);
			let re;
			try {
				re = new RegExp(pattern, opts.i ? "gi" : "g");
			} catch {
				re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), opts.i ? "gi" : "g");
			}
			// expand folders when -r is on
			const targets = [];
			for (const f of files) {
				const p = path(f);
				if (await fs.isDir(p)) {
					if (!opts.r) {
						err(`‘${f}’ is a folder (use -r to search inside it)`);
						continue;
					}
					await walk(p, (child, name, depth, isDir) => {
						if (!isDir) targets.push([child, f.replace(/\/$/, "") + child.slice(p.replace(/\/$/, "").length)]);
					}, { max: 3000 });
				} else targets.push([p, f]);
			}
			const many = targets.length > 1;
			let found = 0;
			for (const [p, label] of targets) {
				let lines;
				try {
					lines = splitLines(await readTextFile(p, label));
				} catch (e) {
					if (!opts.r) err(e.message);
					continue;
				}
				let count = 0;
				lines.forEach((line, i) => {
					re.lastIndex = 0;
					const hit = re.test(line);
					if (hit === Boolean(opts.v)) return;
					count++;
					if (opts.c) return;
					re.lastIndex = 0;
					const shown = opts.v ? line : line.replace(re, (m) => C.red + C.bold + m + C.reset);
					out((many ? C.magenta + label + C.reset + ":" : "") + (opts.n ? C.green + (i + 1) + C.reset + ":" : "") + shown);
				});
				if (opts.c) out((many ? label + ":" : "") + count);
				found += count;
			}
			if (!found && !opts.c && targets.length) err("No matches.");
		},
	});
