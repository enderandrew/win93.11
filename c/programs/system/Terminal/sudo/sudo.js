import { command, sleep, C } from "../_lib/cli.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: sudo COMMAND\nRuns COMMAND as the administrator. In theory.",
		usage: "$cmd COMMAND",
		minArgs: 1,
		missing: "command",
		async run({ _, out, write }) {
			const what = _.join(" ").toLowerCase();
			if (what === "make me a sandwich") return out("Okay. 🥪");
			write("[sudo] password for windows93: ");
			await sleep(1200);
			out("\n" + "windows93 is not in the sudoers file. This incident will be reported.");
			await sleep(900);
			out(`${C.dim}Incident reported to Dr. Marburg Antivirus. Status: ✅ certified safe.${C.reset}`);
		},
	});
