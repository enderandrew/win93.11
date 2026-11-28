import { fs } from "/42/api/fs.js";
import { exec } from "/42/api/os/exec.js";
import { appsManager } from "/42/api/os/managers/appsManager.js";
import { resolvePath } from "/42/lib/syntax/path/resolvePath.js";
import { ansi } from "/42/api/log/ansi.js";

const help = `Usage: touch FILE...
Creates empty files, or updates the time of existing ones.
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
			shell.stderr.write(ansi(`{redBright touch: ${message}}\n`));
		}

		if (_.length === 0) {
			printError("Missing file name.\nUsage: touch FILE...\nUse ‘touch --help’ for more information.");
			return;
		}

		for (const target of _) {
			let targetPath = resolvePath(config.cwd, target);

			if (await fs.isDir(targetPath)) {
				printError(`Cannot touch ‘${target}’: Is a directory`);
				continue;
			}

			if (await fs.isFile(targetPath)) {
				let inode = fs.fileIndex.get(targetPath);
				// resolve symlinks
				while (typeof inode === "string") {
					targetPath = inode;
					inode = fs.fileIndex.get(inode);
				}
				// save cached files
				if (inode === 0) {
					await fs.write(targetPath, await fs.read(targetPath));
					continue;
				}
				const newInode = structuredClone(inode);
				const now = Date.now();
				newInode[2].a = now; // access
				newInode[2].m = now; // modify
				fs.fileIndex.set(targetPath, newInode);
				continue;
			}

			await fs.writeText(targetPath, "");
		}
	} finally {
		setTimeout(() => {
			app.destroy();
		}, 0);
	}
}
