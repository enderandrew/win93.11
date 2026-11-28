import { command } from "../_lib/cli.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: whoami\nPrints your user name. (Existential questions not included.)",
		run({ out }) {
			out("windows93");
		},
	});
