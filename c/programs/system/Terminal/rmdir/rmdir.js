import { command, fs, list } from "../_lib/cli.js";

const help = `Usage: $cmd FOLDER...
Removes empty folders. (Use “rm FOLDER -r” for folders with things in them.)

DOS name: rd`;

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd FOLDER...",
		minArgs: 1,
		missing: "folder name",
		async run({ _, path, err }) {
			for (const target of _) {
				const p = path(target);
				if (!(await fs.isDir(p))) {
					err(`‘${target}’ is not a folder`);
					continue;
				}
				if ((await list(p)).length) {
					err(`‘${target}’ is not empty`);
					continue;
				}
				await fs.deleteDir(p);
			}
		},
	});
