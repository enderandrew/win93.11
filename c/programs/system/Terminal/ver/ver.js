import { command, C } from "../_lib/cli.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: ver\nShows the Windows version.",
		run({ out }) {
			out(`\nWindows 93.11 [Version 4.10.1993]\n${C.dim}(C) Copyright 1981-1993 Windows 93 Corp. Certified safe by Dr. Marburg.${C.reset}\n`);
		},
	});
