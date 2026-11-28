import { fs } from "/42/api/fs.js";
import { exec } from "/42/api/os/exec.js";
import { appsManager } from "/42/api/os/managers/appsManager.js";
import { resolvePath } from "/42/lib/syntax/path/resolvePath.js";
import { getBasename } from "/42/lib/syntax/path/getBasename.js";
import { ansi } from "/42/api/log/ansi.js";

const fileIndex = fs.fileIndex;

const help = `\
Usage: cp SOURCE DEST [OPTIONS]
       cp SOURCE... FOLDER [OPTIONS]
Copies a file into a new name.
If DEST is a folder, copy into the folder.

  -R: Can copy directories
  -T: Don't copy if DEST is a folder`;
// todo -n (no overwrite) -v (verbose)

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

		const recurse = config.R ?? config.r;
		const noTargetDirectories = config.T;

		if (
			typeof recurse === "string" ||
			typeof noTargetDirectories === "string"
		) {
			printError("Put options at the end, e.g. “cp folder backup -R”\nThis is a limitation in Windows93's command parsing.");
			return;
		}

		if (_.length === 0) {
			printError(`Missing file names.\nUsage: ${app.command} SOURCE DEST\nUse ‘${app.command} --help’ for more information.`);
			return;
		}
	
		if (_.length === 1) {
			printError(`Missing destination after ‘${_[0]}’.\nUsage: ${app.command} SOURCE DEST`);
			return;
		}
		
		const sources = _.slice(0, -1);
		const dest = _.at(-1);
		const sourcePaths = sources.map(path => resolvePath(config.cwd, path));
		const destPath = resolvePath(config.cwd, dest);

		async function copy(source, dest) {
			const baseSource = getBasename(source);
			if (!recurse && await fs.isDir(source)) {
				printError(`Source ‘${baseSource}’ is a folder\nUse the -R flag to copy folders`);
				return;
			}
			if (!await fs.access(source)) {
				printError(`No such file ‘${baseSource}’`);
				return;				
			}
			await fs.copy(source, dest);
		}

		const destIsFolder = await fs.isDir(destPath);
		if (!destIsFolder && destPath.endsWith("/"))  {
			printError(`Target “${dest}” not a directory`);
			return;
		}
		
		if (destIsFolder) {
			if (noTargetDirectories) {
				printError(`Target “${dest}” is a folder`);
				return;
			}
			for (const sourcePath of sourcePaths) {
				const finalDestination = resolvePath(destPath, getBasename(sourcePath));
				await copy(sourcePath, finalDestination);
			}
		} else {
			if (sourcePaths.length >= 2) {
				printError(`Target ‘${dest}’ is not a folder`);
				return;
			}
			for (const sourcePath of sourcePaths) {
				await copy(sourcePath, destPath);
			}
		}
	} finally {
		setTimeout(() => {
			app.destroy();
		}, 0);
	}
}
