import { command, fs, exec, appsManager, C } from "../_lib/cli.js";

export const launchApp = (app) =>
	command(app, {
		help: "Usage: edit [FILE]\nThe MS-DOS Editor. (Opens WordPad 93. Close enough.)",
		async run({ _, path, out, err }) {
			const file = _[0] ? path(_[0]) : undefined;
			if (file && (await fs.isDir(file))) return err(`‘${_[0]}’ is a folder`);
			const exists = file ? await fs.access(file) : false;
			out(`${C.dim}MS-DOS Editor not found. Starting WordPad 93 instead (DOS mode not included).${C.reset}`);
			if (file && !exists) out(`${C.dim}‘${_[0]}’ doesn't exist yet: WordPad opens empty. Save it with that name.${C.reset}`);
			try {
				if (exists) await appsManager.launch("wordpad", { _: [file] });
				else await appsManager.launch("wordpad");
			} catch {
				try {
					await exec(exists ? `wordpad "${file}"` : "wordpad");
				} catch (e) {
					err("Couldn't start WordPad 93: " + (e?.message ?? e));
				}
			}
		},
	});
