import { command, readTextFile, splitLines } from "../_lib/cli.js";

const help = `Usage: $cmd FILE [-s SEPARATOR]
Prints a CSV (or tab-separated) file as a table.

  -s SEP  Split columns on SEP instead (default: guessed from the file)

Tip: open the same file in Excellent 93 to see it in a spreadsheet.`;

function parseDelimited(text, sep) {
	const rows = [];
	let row = [];
	let cell = "";
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (quoted) {
			if (ch === '"' && text[i + 1] === '"') (cell += '"'), i++;
			else if (ch === '"') quoted = false;
			else cell += ch;
		} else if (ch === '"' && cell === "") quoted = true;
		else if (text.startsWith(sep, i)) {
			row.push(cell);
			cell = "";
			i += sep.length - 1;
		} else if (ch === "\n" || ch === "\r") {
			if (ch === "\r" && text[i + 1] === "\n") i++;
			row.push(cell);
			rows.push(row);
			row = [];
			cell = "";
		} else cell += ch;
	}
	if (cell !== "" || row.length) (row.push(cell), rows.push(row));
	return rows;
}

const width = (s) => [...s].length;

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd FILE",
		minArgs: 1,
		missing: "file name",
		async run({ _, path, out, err, flag }) {
			const text = await readTextFile(path(_[0]), _[0]);
			if (!text.trim()) return err(`‘${_[0]}’ is empty`);
			let sep = flag("s");
			if (sep === true) return err("Missing separator after -s, e.g. “column data.txt -s ;”");
			if (sep === undefined) {
				const first = splitLines(text)[0];
				sep = [",", "\t", ";", "|"].sort((a, b) => first.split(b).length - first.split(a).length)[0];
				if (first.split(sep).length < 2) sep = /\s{2,}|\s/;
			}
			const rows = sep instanceof RegExp ? splitLines(text).map((l) => l.trim().split(sep)) : parseDelimited(text, String(sep));
			const cols = Math.max(...rows.map((r) => r.length));
			const widths = Array.from({ length: cols }, (_, c) => Math.min(40, Math.max(...rows.map((r) => width(r[c] ?? "")))));
			const fit = (s, w) => {
				s = String(s ?? "").replace(/\s+/g, " ");
				if (width(s) > w) s = [...s].slice(0, w - 1).join("") + "…";
				const numeric = /^-?[\d,.]+%?$/.test(s.trim());
				return numeric ? s.padStart(w) : s.padEnd(w);
			};
			const line = (l, m, r) => l + widths.map((w) => "─".repeat(w + 2)).join(m) + r;
			const lines = [line("┌", "┬", "┐")];
			rows.slice(0, 500).forEach((r, i) => {
				lines.push("│" + widths.map((w, c) => " " + fit(r[c], w) + " ").join("│") + "│");
				if (i === 0 && rows.length > 1) lines.push(line("├", "┼", "┤"));
			});
			lines.push(line("└", "┴", "┘"));
			if (rows.length > 500) lines.push(`… ${rows.length - 500} more rows`);
			out(lines.join("\n"));
		},
	});
