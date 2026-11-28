import { command, C } from "../_lib/cli.js";
import { os } from "/42/api/os.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: wall MESSAGE\nBroadcasts MESSAGE to everyone, by posting it in the Trollbox.\n(Open the Trollbox first.)",
		usage: "$cmd MESSAGE",
		minArgs: 1,
		missing: "message",
		run({ _, out, err }) {
			const message = _.join(" ");
			let trollbox;
			try {
				for (const item of os.apps.launched.values()) {
					if (item.command !== "trollbox") continue;
					trollbox = item.iframeEl?.contentWindow?.trollbox;
					if (trollbox) break;
				}
			} catch {}
			if (!trollbox) return err("The Trollbox isn't open. Type ‘trollbox’ to open it, then try again.");
			if (!trollbox.send?.(message)) return err("The Trollbox isn't connected yet. Give it a second and try again.");
			const d = new Date();
			out(`\n${C.bold}Broadcast message from windows93@w93 (pts/0) (${d.toDateString()} ${d.toTimeString().slice(0, 5)}):${C.reset}\n\n${message}\n`);
		},
	});
