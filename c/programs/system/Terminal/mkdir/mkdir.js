import { fs } from "/42/api/fs.js";
import { exec } from "/42/api/os/exec.js";
import { appsManager } from "/42/api/os/managers/appsManager.js";
import { resolvePath } from "/42/lib/syntax/path/resolvePath.js";
import { ansi } from "/42/api/log/ansi.js";

const help = `Usage: mkdir FOLDER... [OPTIONS]
Makes a folder.

  -p: Make parent folders as needed, doesn't error on existing folders`;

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
			shell.stderr.write(ansi(`{redBright ${app.command}: ${message}}\n`));
		}

		const parents = config.p ?? config.print;

		if (
			typeof parents === "string"
		) {
			printError("Put options at the end, e.g. ‘mkdir parent/child -p’\nThis is a limitation in Windows93's command parsing.");
			return;
		}

		if (_.length === 0) {
			printError(`Missing folder name.\nUsage: ${app.command} FOLDER... [-p]\nUse ‘${app.command} --help’ for more information.`);
			return;
		}

		for (const arg of _) {
			const folderDest = arg.replace(/\/+$/, "");
			if (!folderDest) {
				printError("Folder already exists: ‘/’");
				continue;
			}
			const finalPath = resolvePath(config.cwd, folderDest);
			let currentDir = folderDest.startsWith("/") ? "/" : config.cwd;
			const segments = folderDest.split("/").filter(Boolean);
			const leadingSegments = segments.slice(0, -1);
			const finalSegment = segments.at(-1);

			let ok = true;
			// Leading segments
			for (const segment of leadingSegments) {
				currentDir = resolvePath(currentDir, segment);
				if (await fs.isFile(currentDir)) {
					printError(`Is a file: ‘${segment}’`);
					ok = false;
					break;
				}
				if (!await fs.isDir(currentDir)) {
					if (parents) {
						await fs.writeDir(currentDir);
					} else {
						printError(`Folder does not exist: ‘${segment}’\nUse -p to create parent folders`);
						ok = false;
						break;
					}
				}
			}
			if (!ok) continue;

			// Final segment
			if (await fs.isFile(finalPath)) {
				printError(`Is a file: ‘${finalSegment}’`);
				continue;
			}
			if (await fs.isDir(finalPath)) {
				if (!parents) printError(`Folder already exists: ‘${arg}’`);
				continue;
			}
			await fs.writeDir(finalPath);
		}
	} finally {
		setTimeout(() => {
			app.destroy();
		}, 0);
	}
}
