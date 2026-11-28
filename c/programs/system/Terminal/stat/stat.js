import { fs } from "/42/api/fs.js";
import { exec } from "/42/api/os/exec.js";
import { appsManager } from "/42/api/os/managers/appsManager.js";
import { resolvePath } from "/42/lib/syntax/path/resolvePath.js";
import { ansi } from "/42/api/log/ansi.js";

const help = `Usage: stat FILE
Gives information about a file.
`;

export async function launchApp(app) {
	try {
		const { config, shell } = app;
		const _ = (config._ ?? []).map(String);
		if (!shell) {
			const terminalApp = await exec("terminal");
			const terminal = terminalApp.el.querySelector("ui-terminal");
			const shell = terminal.shell;
			shell.clear();
			appsManager.launch(app.command, { config, shell });
			return;
		}
		
		if (config.help) {
			shell.stdout.write(help.endsWith("\n") ? help : help + "\n");
			return;
		}

		function printError(message) {
			shell.stderr.write(ansi(`{redBright stat: ${message}}\n`));
		}

		const target = _[0];

		if (!target) {
			printError("Missing file name.\nUsage: stat FILE\nUse ‘stat --help’ for more information.");
			return;
		}

		const targetPath = resolvePath(config.cwd, target);
		
		if (!await fs.access(targetPath)) {
			printError(`File ‘${target}’ does not exist.`);
			return;			
		}

		const inode = fs.fileIndex.get(targetPath);

		if (typeof inode === "string") {
			shell.stdout.write(`Type: Syslink\n${targetPath} → ${inode}\n`);
		} else if (Array.isArray(inode)) {
			const [id, _mount, amcb] = inode;
			
			function dateString(timestamp) {
				const date = new Date(timestamp);
				// JS yearns for format specifiers
				return (
					`${date.getFullYear()}-` +
					`${(date.getMonth() + 1).toString().padStart(2, "0")}-` +
					`${date.getDate().toString().padStart(2, "0")} ` +
					`${date.getHours().toString().padStart(2, "0")}:` +
					`${date.getMinutes().toString().padStart(2, "0")}:` +
					`${date.getSeconds().toString().padStart(2, "0")}.` +
					`${date.getMilliseconds().toString().padStart(3, "0")} ` +
					`${date.getTimezoneOffset() >= 0 ? "-" : "+"}` +
					`${Math.floor(Math.abs(date.getTimezoneOffset()) / 60).toString().padStart(2, "0")}:` +
					`${(Math.abs(date.getTimezoneOffset()) % 60).toString().padStart(2, "0")}`
				);
			}

			shell.stdout.write(
				`Type: File    ID: ${id}\n\n` +
				`Access: ${dateString(amcb.a)}\n` +
				`Modify: ${dateString(amcb.m)}\n` +
				`Change: ${dateString(amcb.c)}\n` +
				` Birth: ${dateString(amcb.b)}\n`
			);
		} else if (typeof inode === "object") {
			shell.stdout.write("Type: Directory\n");	
		} else if (inode === 0) {
			let result;
			for (const key of await caches.keys()) {
				const cache = await caches.open(key);
				const res = await cache.match(encodeURI(targetPath));
				if (res) {
					result = key;
					break;
				}
			}
			if (result) {
				shell.stdout.write(`Type: File (cached on cache “${result}”)\n`);
			} else {
				shell.stdout.write(`Type: File (uncached, not local)\n`);
			}
		} else {
			shell.stdout.write("Type: I don't know\n");
		}
	} finally {
		setTimeout(() => {
			app.destroy();
		}, 0);
	}
}
