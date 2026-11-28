import { command, readTextFile, splitLines, C } from "../_lib/cli.js";

const help = `Usage: $cmd FILE1 FILE2
Shows the lines that differ between two files.
Lines starting with - are only in FILE1, + only in FILE2.

DOS name: fc`;

// longest common subsequence, line by line
function diffLines(a, b) {
	const n = a.length;
	const m = b.length;
	const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
	for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
	const ops = [];
	let i = 0;
	let j = 0;
	while (i < n && j < m) {
		if (a[i] === b[j]) ops.push([" ", a[i++], j++]);
		else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push(["-", a[i++]]);
		else ops.push(["+", b[j++]]);
	}
	while (i < n) ops.push(["-", a[i++]]);
	while (j < m) ops.push(["+", b[j++]]);
	return ops;
}

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd FILE1 FILE2",
		minArgs: 2,
		missing: "file names (diff needs two)",
		async run({ _, path, out, err }) {
			const [f1, f2] = _;
			const a = splitLines(await readTextFile(path(f1), f1));
			const b = splitLines(await readTextFile(path(f2), f2));
			if (a.length * b.length > 4_000_000) return err("Those files are too big to compare here.");
			const ops = diffLines(a, b);
			if (ops.every(([op]) => op === " ")) return out("The files are identical. Suspiciously identical.");
			out(`${C.red}--- ${f1}${C.reset}\n${C.green}+++ ${f2}${C.reset}`);
			// show changes with 2 lines of context around them
			const keep = ops.map(() => false);
			ops.forEach(([op], k) => {
				if (op !== " ") for (let d = -2; d <= 2; d++) if (ops[k + d]) keep[k + d] = true;
			});
			const lines = [];
			let skipped = false;
			ops.forEach(([op, text], k) => {
				if (!keep[k]) return (skipped = true);
				if (skipped && lines.length) lines.push(C.cyan + "…" + C.reset);
				skipped = false;
				lines.push(op === "-" ? C.red + "-" + text + C.reset : op === "+" ? C.green + "+" + text + C.reset : " " + text);
			});
			out(lines.join("\n"));
			const del = ops.filter(([op]) => op === "-").length;
			const add = ops.filter(([op]) => op === "+").length;
			out(`${C.dim}${del} line(s) removed, ${add} line(s) added${C.reset}`);
		},
	});
