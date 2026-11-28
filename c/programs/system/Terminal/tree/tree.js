import { command, fs, walk, C } from "../_lib/cli.js";

const help = `Usage: $cmd [FOLDER] [-L DEPTH] [-a]
Draws the folders and files inside a folder as a tree.

  -L DEPTH  Only go DEPTH levels deep
  -d        Folders only`;

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd [FOLDER]",
		async run({ _, path, out, err, flag }) {
			const target = _[0] ?? ".";
			const root = path(target);
			if (!(await fs.isDir(root))) return err(`‘${target}’ is not a folder`);
			const maxDepth = Number(flag("L") ?? 32) - 1;
			if (Number.isNaN(maxDepth)) return err("Put options at the end, e.g. “tree docs -L 2”");
			const foldersOnly = flag("d");
			const lines = [C.blue + target + C.reset];
			let dirs = 0;
			let files = 0;
			// draw each level after reading it, so we know which entry is last
			async function draw(dir, prefix, depth) {
				const entries = [];
				await walk(dir, (p, name, d, isDir) => {
					if (!isDir && foldersOnly) return false;
					entries.push({ p, name, isDir });
					return false;
				}, { maxDepth: 0 });
				for (let i = 0; i < entries.length; i++) {
					if (lines.length > 2000) return;
					const { p, name, isDir } = entries[i];
					const last = i === entries.length - 1;
					lines.push(prefix + (last ? "└── " : "├── ") + (isDir ? C.blue + name + C.reset : name));
					if (isDir) {
						dirs++;
						if (depth < maxDepth) await draw(p, prefix + (last ? "    " : "│   "), depth + 1);
					} else files++;
				}
			}
			await draw(root, "", 0);
			if (lines.length > 2000) lines.push(C.dim + "… (stopped after 2,000 lines)" + C.reset);
			out(lines.join("\n"));
			out(`\n${dirs} ${dirs === 1 ? "directory" : "directories"}${foldersOnly ? "" : `, ${files} ${files === 1 ? "file" : "files"}`}`);
		},
	});
