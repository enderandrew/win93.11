import { command } from "../_lib/cli.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: echo TEXT\nPrints TEXT.",
		run({ _, out }) {
			out(_.join(" "));
		},
	});
