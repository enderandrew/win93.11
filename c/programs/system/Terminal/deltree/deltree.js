import { command, hal, sleep } from "../_lib/cli.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: deltree [/Y] FOLDER\nDeletes a folder and everything in it. Allegedly.\n(For real deleting, use “rm FOLDER -r”.)",
		async run({ _, out, write }) {
			const targets = _.filter((a) => !/^\/y$/i.test(a));
			if (!targets.length) {
				out("Required parameter missing");
				await sleep(600);
				out("Assuming you meant C:\\. Everybody always means C:\\.");
			}
			const target = targets[0] ?? "C:\\";
			const shown = target === "/" || /^[a-z]:\\?$/i.test(target) ? target.slice(0, 1).toUpperCase().replace("/", "C") + ":\\" : target;
			write(`Delete directory "${shown}" and all its subdirectories? [yn] `);
			await sleep(800);
			out("y");
			await sleep(300);
			out("Deleting " + shown + "...");
			await hal(out, write);
		},
	});
