import { fs } from "/42/api/fs.js";
import { exec } from "/42/api/os/exec.js";
import { appsManager } from "/42/api/os/managers/appsManager.js";
import { FileSystemError } from "/42/api/fs/FileSystemError.js";
import { resolvePath } from "/42/lib/syntax/path/resolvePath.js";
import { getBasename } from "/42/lib/syntax/path/getBasename.js";
import { ansi } from "/42/api/log/ansi.js";

/**
 * Windows93's symlinks are different than Unix's:
 * In Unix, symlinks can be set to arbitrary text
 * whilst Windows93 checks if the path exists and
 * is non-circular before creation. (This doesn't
 * stop broken symlinks from existing if a file is
 * removed with links to it.) Windows93 also does
 * not support symlinks to directories and only has
 * absolute symlinks. This command ignore's POSIX
 * semantics for Windows93's API rules even though
 * it's technically implementable.
 */

const help = `Usage: ln SOURCE [DEST] [OPTIONS]
Creates a symbolic link from DEST to SOURCE.
If DEST is omitted, it defaults to the SOURCE's basename.

  -f: Remove existing destination files
  -T: Error if DEST is a folder.`;

export async function launchApp(app) {
	function printError(message) {
		app.shell.stderr.write(ansi(`{redBright ln: ${message}}\n`));
	}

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

		const force = config.f;
		const noTargetDirectory = config.T;

		if (_.length === 0) {
			printError("Missing file name.\nUsage: ln SOURCE [DEST]\nUse ‘ln --help’ for more information.");
			return;
		}

		if (
			typeof force === "string" ||
			typeof noTargetDirectory === "string"
		) {
			printError("Put options at the end, e.g. “ln source.txt link.txt -f”\nThis is a limitation in Windows93's command parsing.");
			return;
		}
		
		let [source, dest] = _;
		if (!dest) {
			dest = getBasename(source);
		}
		let sourcePath = resolvePath(config.cwd, source);
		let destPath = resolvePath(config.cwd, dest);

		if (await fs.isDir(destPath)) {
			if (noTargetDirectory) {
				printError(`‘${dest}’ is a folder`);
				return;
			}
			destPath = resolvePath(destPath, getBasename(sourcePath));
		}

		if (!force && await fs.access(destPath)) {
			printError(`File ‘${dest}’ already exists`);
			return;
		}

		await fs.link(sourcePath, destPath);

	} catch (err) {
		if (err instanceof FileSystemError) {
			printError(err.message);
		} else {
			throw err;
		}
	} finally {
		setTimeout(() => {
			app.destroy();
		}, 0);
	}
}
