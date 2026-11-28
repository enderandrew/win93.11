import { command, hal, sleep, C } from "../_lib/cli.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: format DRIVE:\nFormats a disk. Erases everything on it. Definitely does that.",
		async run({ _, out, write }) {
			// MS-DOS's own message for a missing drive
			if (!_.length) {
				out("Required parameter missing -");
				await sleep(600);
				out("Assuming you meant C:. You always mean C:.");
			}
			const drive = ((_[0] ?? "c:").match(/^([a-z]):?$/i)?.[1] ?? "C").toUpperCase();
			out(`\nWARNING, ALL DATA ON NON-REMOVABLE DISK\nDRIVE ${drive}: WILL BE LOST!`);
			write("Proceed with Format (Y/N)?");
			await sleep(900);
			out("Y");
			await sleep(400);
			write(`\nFormatting ${drive}:`);
			for (let i = 0; i < 3; i++) {
				await sleep(350);
				write(".");
			}
			out(`\n${C.dim}Format interrupted by HAL 9000.${C.reset}`);
			await hal(out, write);
		},
	});
