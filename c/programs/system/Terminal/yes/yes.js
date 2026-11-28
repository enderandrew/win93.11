import { command, C } from "../_lib/cli.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: yes [TEXT]\nSays TEXT (or y) over and over. Stops after 93 times, for your own good.",
		run({ _, out }) {
			const text = _.length ? _.join(" ") : "y";
			out(Array(93).fill(text).join("\n"));
			out(C.dim + "yes: stopped after 93 lines. The rest were certified safe." + C.reset);
		},
	});
