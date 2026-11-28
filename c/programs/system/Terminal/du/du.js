import { command, fs, walk, sizeOf, human, commas, list, joinPath } from "../_lib/cli.js";

const help = `Usage: $cmd [FOLDER...] [-s] [-h]
Shows how much space folders use.

  -s  Only the total for each folder
  -h  Human-readable sizes (12K, 3.4M)

Only files stored on this computer are counted.`;

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd [FOLDER...]",
		async run({ _, path, out, err, flag }) {
			const summary = flag("s");
			const readable = flag("h");
			if (typeof summary === "string" || typeof readable === "string") return err("Put options at the end, e.g. “du docs -h”");
			const fmt = (n) => (readable ? human(n) : commas(Math.ceil(n / 1024)) + "K").padStart(8);
			async function total(dir) {
				let sum = 0;
				await walk(dir, async (p, name, depth, isDir) => {
					if (!isDir) sum += (await sizeOf(p)) ?? 0;
				});
				return sum;
			}
			for (const target of _.length ? _ : ["."]) {
				const p = path(target);
				if (await fs.isFile(p)) {
					out(`${fmt((await sizeOf(p)) ?? 0)}  ${target}`);
					continue;
				}
				if (!(await fs.isDir(p))) {
					err(`No such file or folder: ‘${target}’`);
					continue;
				}
				let grand = 0;
				for (const name of await list(p)) {
					const child = joinPath(p, name);
					const size = name.endsWith("/") ? await total(child) : (await sizeOf(child)) ?? 0;
					grand += size;
					if (!summary && name.endsWith("/")) out(`${fmt(size)}  ${joinPath(target, name.slice(0, -1))}`);
				}
				out(`${fmt(grand)}  ${target}`);
			}
		},
	});
