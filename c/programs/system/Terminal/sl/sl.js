import { command, sleep } from "../_lib/cli.js";

// You typed sl instead of ls. Here's a train.
const SMOKE = [
	["  (  )  (@@) ( )  (@)  ()", " (@@@)", "  ()"],
	["  ( )  (@)  (  )  (@@) (@)", "  (@@)", "   (  )"],
];
const TRAIN = (frame) => {
	const w = frame % 2 ? "(O)" : "(o)";
	return [
		...SMOKE[frame % 2],
		"     ___",
		"  __|___|__________   _______________   _______________",
		" |  _   93    |[] |  | WINDOWS 93.11 | |CERTIFIED SAFE |",
		" |_|_|________|___|==|_______________|=|_______________|",
		`   ${w}   ${w}${w}  ${w}    ${w}       ${w}     ${w}       ${w}`,
	];
};

export const launchApp = (app) =>
	command(app, {
		help: "Usage: sl\nA steam locomotive runs across your screen. You meant to type ls.",
		async run({ shell, write }) {
			const cols = 80;
			const width = Math.max(...TRAIN(0).map((l) => l.length));
			for (let x = cols, f = 0; x > -width; x -= 3, f++) {
				const frame = TRAIN(f).map((line) => {
					const padded = " ".repeat(Math.max(0, x)) + line.slice(Math.max(0, -x));
					return padded.slice(0, cols).trimEnd();
				});
				shell.clear();
				write(frame.join("\n") + "\n");
				await sleep(60);
			}
			shell.clear();
		},
	});
