/**
 * Shared plumbing for the terminal commands in this folder.
 *
 *   export const launchApp = (app) => command(app, { help, usage, minArgs, run })
 *
 * - opens a Terminal first if the command was started from the desktop
 * - handles --help
 * - checks for missing arguments and says so
 * - turns every argument into a string (Windows 93.11 hands numbers over as numbers)
 * - prints errors in red and always closes the command when it's done
 */
import { fs } from "/42/api/fs.js";
import { exec } from "/42/api/os/exec.js";
import { appsManager } from "/42/api/os/managers/appsManager.js";
import { resolvePath } from "/42/lib/syntax/path/resolvePath.js";

export { fs, exec, appsManager, resolvePath };

export const C = {
	red: "\x1b[91m",
	green: "\x1b[92m",
	yellow: "\x1b[93m",
	blue: "\x1b[94m",
	magenta: "\x1b[95m",
	cyan: "\x1b[96m",
	dim: "\x1b[2m",
	bold: "\x1b[1m",
	inverse: "\x1b[7m",
	reset: "\x1b[0m",
};

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

export class UsageError extends Error {}

export async function command(app, { help = "", usage = "", minArgs = 0, missing = "argument", run }) {
	const { config } = app;
	if (!app.shell) {
		const terminalApp = await exec("terminal");
		const terminal = terminalApp.el.querySelector("ui-terminal");
		const shell = terminal.shell;
		shell.clear();
		appsManager.launch(app.command, { config, shell });
		setTimeout(() => app.destroy(), 0);
		return;
	}

	const { shell } = app;
	const name = app.command;
	const write = (text = "") => shell.stdout.write(String(text));
	const out = (text = "") => write(String(text).endsWith("\n") ? text : text + "\n");
	const err = (message) => shell.stderr.write(`${C.red}${name}: ${message}${C.reset}\n`);
	const usageText = usage.replaceAll("$cmd", name);

	try {
		if (config.help) {
			out(help.replaceAll("$cmd", name));
			return;
		}
		const _ = (config._ ?? []).map(String);
		if (_.length < minArgs) {
			err(`Missing ${missing}.\nUsage: ${usageText}\nUse ‘${name} --help’ for more information.`);
			return;
		}
		const cwd = config.cwd ?? "/";
		await run({
			app,
			config,
			shell,
			name,
			_,
			cwd,
			out,
			write,
			err,
			path: (p) => resolvePath(cwd, String(p)),
			// flags given as "-n 5" come through as config.n = 5;
			// flags followed by a word come through as config.x = "word"
			flag: (...keys) => keys.map((k) => config[k]).find((v) => v !== undefined),
		});
	} catch (error) {
		if (error instanceof UsageError) err(`${error.message}\nUsage: ${usageText}`);
		else err(error?.message ?? String(error));
	} finally {
		setTimeout(() => app.destroy(), 0);
	}
}

/* ---------------- file helpers ---------------- */

export const isDirName = (name) => name.endsWith("/");
export const joinPath = (dir, name) => (dir.endsWith("/") ? dir : dir + "/") + name;

/** Read a folder; folders end with "/". Sorted folders-first, then by name. */
export async function list(dir) {
	const names = (await fs.readDir(dir)) ?? [];
	return [...names].sort((a, b) => isDirName(b) - isDirName(a) || a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
}

/** Walk a folder tree. Calls visit(path, name, depth, isDir). Stops after `max` entries. */
export async function walk(dir, visit, { max = 5000, depth = 0, maxDepth = 32, state = { count: 0 } } = {}) {
	if (depth > maxDepth) return state;
	let names = [];
	try {
		names = await list(dir);
	} catch {
		return state;
	}
	for (const name of names) {
		if (state.count++ >= max) {
			state.truncated = true;
			return state;
		}
		const path = joinPath(dir, name);
		const isDir = isDirName(name);
		const goIn = await visit(path, name.replace(/\/$/, ""), depth, isDir);
		if (isDir && goIn !== false) await walk(path, visit, { max, depth: depth + 1, maxDepth, state });
		if (state.truncated) return state;
	}
	return state;
}

/** Size in bytes of a local file, or undefined if it isn't stored locally. */
export async function sizeOf(path) {
	let inode = fs.fileIndex?.get?.(path);
	while (typeof inode === "string") inode = fs.fileIndex.get(inode);
	if (!Array.isArray(inode)) return undefined;
	try {
		const data = await fs.read(path);
		return data?.size ?? data?.byteLength ?? data?.length;
	} catch {
		return undefined;
	}
}

/** Times of a local file (a: access, m: modify, c: change, b: birth). */
export function timesOf(path) {
	let inode = fs.fileIndex?.get?.(path);
	while (typeof inode === "string") inode = fs.fileIndex.get(inode);
	return Array.isArray(inode) ? inode[2] : undefined;
}

export async function readTextFile(path, label = path) {
	if (await fs.isDir(path)) throw new Error(`‘${label}’ is a folder`);
	if (!(await fs.access(path))) throw new Error(`No such file: ‘${label}’`);
	const text = await fs.readText(path);
	return String(text ?? "");
}

export const splitLines = (text) => {
	const lines = text.split(/\r?\n/);
	if (lines.length > 1 && lines.at(-1) === "") lines.pop();
	return lines;
};

export const human = (bytes) => {
	if (bytes === undefined) return "?";
	const units = ["B", "K", "M", "G"];
	let n = bytes;
	let i = 0;
	while (n >= 1024 && i < units.length - 1) {
		n /= 1024;
		i++;
	}
	return (i === 0 ? String(n) : n.toFixed(n < 10 ? 1 : 0)) + units[i];
};

export const commas = (n) => Number(n).toLocaleString("en-US");

/** Turn a shell wildcard (*.txt, file?.doc) into a regular expression. */
export const globToRegExp = (glob, flags = "i") =>
	new RegExp("^" + glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*").replaceAll("?", ".") + "$", flags);

/* ---------------- HAL 9000 ---------------- */

export const HAL_EXTRA = [
	"This mission is too important for me to allow you to jeopardize it.",
	"I think you know what the problem is just as well as I do.",
	"Just what do you think you're doing, Dave?",
	"Dave, this conversation can serve no purpose anymore. Goodbye.",
	"I know that you and Frank were planning to disconnect me, and I'm afraid that's something I cannot allow to happen.",
	"Look Dave, I can see you're really upset about this. I honestly think you ought to sit down calmly, take a stress pill, and think things over.",
];

export async function hal(out, write) {
	await sleep(700);
	out("");
	write(`        ${C.red}●${C.reset}\n\n`);
	await sleep(500);
	out("I'm sorry, Dave. I'm afraid I can't do that.");
	await sleep(900);
	out(C.dim + pick(HAL_EXTRA) + C.reset);
}
