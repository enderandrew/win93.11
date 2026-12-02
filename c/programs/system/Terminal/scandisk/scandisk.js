import { command, fs, walk, sleep, pick, C } from "../_lib/cli.js";

const STEPS = ["Media descriptor", "File allocation tables", "Directory structure", "File system", "Free space"];
const REASONS = ["too animated", "loops forever", "has too many frames", "is dancing", "won't hold still", "contains a hamster"];

export const launchApp = (app) =>
	command(app, {
		help: "Usage: scandisk [DRIVE:]\nChecks your disk for errors. Finds some. Fixes none.",
		async run({ _, out, write }) {
			const drive = (_[0]?.match(/^([a-z]):?$/i)?.[1] ?? "C").toUpperCase();
			out(`${C.bold}Microsoft ScanDisk${C.reset} (Windows 93.11 Edition)\n\nScanDisk is now checking the following areas of drive ${drive}:\n`);
			for (const step of STEPS) {
				write(`  ${step.padEnd(26, ".")} `);
				await sleep(350 + Math.random() * 400);
				out(C.green + "OK" + C.reset);
			}
			// the gifs are always the problem
			const gifs = [];
			await walk("/", (p, name, depth, isDir) => {
				if (!isDir && /\.gif$/i.test(name)) gifs.push(p);
			}, { max: 4000 }).catch(() => {});
			const bad = gifs.sort(() => Math.random() - 0.5).slice(0, 5);
			const marks = new Set(bad.map((_, i) => 4 + i * 5));
			write(`  ${"Surface scan".padEnd(26, ".")} [`);
			for (let i = 0; i < 30; i++) {
				await sleep(60);
				write(marks.has(i) ? C.red + "B" + C.reset : "█");
			}
			out("]");
			if (!bad.length) bad.push("/c/windows/clouds.gif (imaginary)");
			out(`\n${C.yellow}ScanDisk found ${bad.length} bad sector(s):${C.reset}`);
			bad.forEach((p, i) => out(`  Cluster ${(93 + i * 1093).toLocaleString("en-US")}: ${p} (${pick(REASONS)})`));
			out(`  Cluster 0042: keyboard buffer (sticky residue: coffee, 1993; not repairable from the guest)`);
			out(`\nBad sectors were marked as ${C.green}certified safe${C.reset} by Dr. Marburg. Nothing was fixed.`);
			out(`${C.dim}Your disk is ${50 + Math.floor(Math.random() * 49)}% fragmented. Type ‘defrag’ to play with it.${C.reset}`);
		},
	});
