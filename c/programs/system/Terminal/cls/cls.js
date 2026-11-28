import { command } from "../_lib/cli.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: cls\nClears the screen.",
		run({ shell }) {
			shell.clear();
		},
	});
