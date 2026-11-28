import { command, fs, walk, globToRegExp, joinPath } from "../_lib/cli.js";

const help = `Usage: $cmd [FOLDER] [-name PATTERN] [-type f|d]
Lists files and folders, everything inside FOLDER (default: here).

  -name PATTERN  Only names matching PATTERN (wildcards: * and ?)
  -type f        Only files
  -type d        Only folders

Example: find . -name *.txt`;

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd [FOLDER] [-name PATTERN]",
		async run({ _, path, out, err, flag }) {
			const start = _[0] ?? ".";
			const root = path(start);
			if (!(await fs.isDir(root))) return err(`‘${start}’ is not a folder`);
			const name = flag("name", "iname");
			if (name === true) return err("Missing pattern after -name, e.g. “find . -name *.txt”");
			const type = flag("type");
			if (type !== undefined && type !== "f" && type !== "d") return err("-type must be f (files) or d (folders)");
			const re = name !== undefined ? globToRegExp(String(name)) : null;
			const lines = [];
			const shown = (p) => joinPath(start, p.slice(root.length + (root.endsWith("/") ? 0 : 1)));
			const state = await walk(root, (p, base, depth, isDir) => {
				if (re && !re.test(base)) return;
				if (type === "f" && isDir) return;
				if (type === "d" && !isDir) return;
				lines.push(shown(p).replace(/\/$/, ""));
			}, { max: 20000 });
			if (lines.length) out(lines.join("\n"));
			else if (re) err(`Nothing matches ‘${name}’`);
			if (state.truncated) err("Stopped after 20,000 entries.");
		},
	});
