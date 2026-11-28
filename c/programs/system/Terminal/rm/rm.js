import { fs } from "/42/api/fs.js";
import { exec } from "/42/api/os/exec.js";
import { appsManager } from "/42/api/os/managers/appsManager.js";
import { resolvePath } from "/42/lib/syntax/path/resolvePath.js";
import { ansi } from "/42/api/log/ansi.js";
import { hal } from "../_lib/cli.js";

const help = `Usage: rm FILES... [OPTIONS]
Removes FILES.

  -r      Remove folders and their contents recursively
  -f      Do not error on nonexistent files
  -v      Display deleted files
  --help  Display this help and exit
`;

async function deleteDirVerbose(dir, print) {
	const files = await fs.readDir(dir);
	for (const file of files) {
		const path = resolvePath(dir, file);
		if (file.endsWith("/")) {
			await deleteDirVerbose(path, print);
		} else {
			await fs.delete(path);
			print(`Removed ‘${path}’`);
		}
	}
	await fs.deleteDir(dir);
	print(`Removed directory ‘${dir}’`);
}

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
		
		const recurse = config.r;
		const force = config.f;
		const verbose = config.v;

		function printError(message) {
			shell.stderr.write(ansi(`{redBright ${app.command}: ${message}}\n`));
		}

		if (
			typeof recurse === "string" ||
			typeof force   === "string" ||
			typeof verbose === "string"
		) {
			printError("Put options at the end, e.g. “rm dir -r”\nThis is a limitation in Windows93's command parsing.");
			return;
		}

		if (!force && _.length === 0) {
			printError(`Missing file name.\nUsage: ${app.command} FILES... [-r] [-f] [-v]\nUse ‘${app.command} --help’ for more information.`);
			return;
		}
		
		// Loop not being parellel is intentional.
		for (const file of _) {
			const path = resolvePath(config.cwd, file);
			// rm -rf / : not on HAL's watch
			if (recurse && /^\/(?:[a-z]\/?)?$/i.test(path)) {
				const write = (t) => shell.stdout.write(t);
				await hal((t) => write(t + "\n"), write);
				continue;
			}
			if (!await fs.access(path)) {
				if (!force) printError(`No such file or directory: ‘${path}’`);
				continue;
			}
			if (await fs.isDir(path)) {
				if (!recurse) {
					printError(`Cannot remove ‘${path}’: is a directory`);
					continue;
				}
				if (verbose) {
					await deleteDirVerbose(path, (message) => {
						shell.stdout.write(`rm: ${message}\n`);
					});
				} else {
					await fs.deleteDir(path);
				}
			} else {
				await fs.delete(path);
				if (verbose) shell.stdout.write(`rm: Removed ‘${path}’\n`);
			}
		}
	} finally {
		setTimeout(() => {
			app.destroy();
		}, 0);
	}
}
