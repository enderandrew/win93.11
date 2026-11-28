import { command } from "../_lib/cli.js";

// A small block font, 5 rows tall. "#" becomes a solid block.
const FONT = {
	A: ".##.|#..#|####|#..#|#..#", B: "###.|#..#|###.|#..#|###.", C: ".###|#...|#...|#...|.###", D: "###.|#..#|#..#|#..#|###.",
	E: "####|#...|###.|#...|####", F: "####|#...|###.|#...|#...", G: ".###|#...|#.##|#..#|.###", H: "#..#|#..#|####|#..#|#..#",
	I: "###|.#.|.#.|.#.|###", J: "..##|...#|...#|#..#|.##.", K: "#..#|#.#.|##..|#.#.|#..#", L: "#...|#...|#...|#...|####",
	M: "#...#|##.##|#.#.#|#...#|#...#", N: "#...#|##..#|#.#.#|#..##|#...#", O: ".##.|#..#|#..#|#..#|.##.", P: "###.|#..#|###.|#...|#...",
	Q: ".##.|#..#|#..#|#.##|.###", R: "###.|#..#|###.|#.#.|#..#", S: ".###|#...|.##.|...#|###.", T: "#####|..#..|..#..|..#..|..#..",
	U: "#..#|#..#|#..#|#..#|.##.", V: "#...#|#...#|.#.#.|.#.#.|..#..", W: "#...#|#...#|#.#.#|##.##|#...#", X: "#...#|.#.#.|..#..|.#.#.|#...#",
	Y: "#...#|.#.#.|..#..|..#..|..#..", Z: "####|...#|.##.|#...|####",
	0: ".##.|#.##|##.#|#..#|.##.", 1: ".#.|##.|.#.|.#.|###", 2: "###.|...#|.##.|#...|####", 3: "###.|...#|.##.|...#|###.",
	4: "#..#|#..#|####|...#|...#", 5: "####|#...|###.|...#|###.", 6: ".##.|#...|###.|#..#|.##.", 7: "####|...#|..#.|.#..|.#..",
	8: ".##.|#..#|.##.|#..#|.##.", 9: ".##.|#..#|.###|...#|.##.",
	" ": "..|..|..|..|..", "!": "#|#|#|.|#", "?": "###.|...#|.##.|....|.#..", ".": ".|.|.|.|#", ",": "..|..|..|.#|#.",
	"-": "...|...|###|...|...", ":": ".|#|.|#|.", "'": "#|#|.|.|.", "+": "...|.#.|###|.#.|...", "=": "...|###|...|###|...",
	"/": "...#|..#.|.#..|#...|#...", "(": ".#|#.|#.|#.|.#", ")": "#.|.#|.#|.#|#.", "*": "#.#|.#.|#.#|...|...",
	"_": "....|....|....|....|####", "#": ".#.#.|#####|.#.#.|#####|.#.#.", "@": ".###.|#.###|#.#.#|#.##.|.##..",
	"&": ".#..|#.#.|.#..|#.#.|.#.#", "$": ".###|##..|.##.|..##|###.", "%": "#..#|..#.|.#..|#...|#..#", "<": "..#|.#.|#..|.#.|..#",
	">": "#..|.#.|..#|.#.|#..", "\"": "#.#|#.#|...|...|...", ";": ".|#|.|#|#",
};
const glyph = (ch) => (FONT[ch.toUpperCase()] ?? FONT["?"]).split("|");

function render(text, block) {
	const rows = ["", "", "", "", ""];
	for (const ch of text) {
		const g = glyph(ch);
		for (let r = 0; r < 5; r++) rows[r] += g[r].replaceAll("#", block).replaceAll(".", " ") + " ";
	}
	return rows.map((r) => r.trimEnd()).join("\n");
}

export const launchApp = (app) =>
	command(app, {
		help: "Usage: $cmd TEXT [-w WIDTH]\nPrints TEXT in big letters.\n\n  -w WIDTH  Wrap at WIDTH columns (default 80)\n\nAlso called: banner",
		usage: "$cmd TEXT",
		minArgs: 1,
		missing: "text",
		run({ _, out, err, flag }) {
			const width = Number(flag("w") ?? 80);
			if (!Number.isFinite(width) || width < 6) return err("Put options at the end, e.g. “figlet Hello -w 60”");
			const block = "█";
			// wrap by words so each printed line fits in the width
			const lines = [];
			for (const para of _.join(" ").split("\n")) {
				let line = "";
				for (const word of para.split(/\s+/).filter(Boolean)) {
					const attempt = line ? line + " " + word : word;
					if (line && render(attempt, block).split("\n")[0].length > width) {
						lines.push(line);
						line = word;
					} else line = attempt;
				}
				if (line) lines.push(line);
			}
			if (!lines.length) return err("Nothing to print. Usage: figlet TEXT");
			out(lines.map((l) => render(l, block)).join("\n\n"));
		},
	});
