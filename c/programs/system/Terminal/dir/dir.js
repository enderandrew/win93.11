import { command, fs, list, joinPath, sizeOf, timesOf, commas, globToRegExp } from "../_lib/cli.js";

const help = `Usage: $cmd [FOLDER or PATTERN]
Lists a folder the MS-DOS way.

Examples: dir   dir docs   dir *.txt`;

const pad2 = (n) => String(n).padStart(2, "0");
function dosDate(ms) {
	if (!ms) return "                    ";
	const d = new Date(ms);
	const h = d.getHours() % 12 || 12;
	return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}/${d.getFullYear()}  ${pad2(h)}:${pad2(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`;
}
// /c/users/windows93 → C:\users\windows93 (the first folder is the drive letter)
function dosPath(p) {
	const m = p.match(/^\/([a-z])(?:\/|$)(.*)$/i);
	if (!m) return "C:\\" + p.replace(/^\//, "").replaceAll("/", "\\");
	return `${m[1].toUpperCase()}:\\${m[2].replace(/\/$/, "").replaceAll("/", "\\")}`;
}

export const launchApp = (app) =>
	command(app, {
		help,
		usage: "$cmd [FOLDER]",
		async run({ _, path, out, err }) {
			let target = _[0] ?? ".";
			let pattern = null;
			if (/[*?]/.test(target)) {
				const at = target.lastIndexOf("/");
				pattern = globToRegExp(target.slice(at + 1));
				target = at >= 0 ? target.slice(0, at) || "/" : ".";
			}
			const dir = path(target);
			if (!(await fs.isDir(dir))) return err(`File Not Found: ‘${_[0]}’`);
			const lines = [" Volume in drive C is WINDOWS93", " Volume Serial Number is 1993-0093", "", ` Directory of ${dosPath(dir)}`, ""];
			let files = 0;
			let dirs = 0;
			let bytes = 0;
			for (const name of await list(dir)) {
				const isDir = name.endsWith("/");
				const base = name.replace(/\/$/, "");
				if (pattern && !pattern.test(base)) continue;
				const p = joinPath(dir, base);
				if (isDir) {
					dirs++;
					lines.push(`${dosDate()}    <DIR>          ${base}`);
				} else {
					files++;
					const size = await sizeOf(p);
					bytes += size ?? 0;
					lines.push(`${dosDate(timesOf(p)?.m)} ${(size === undefined ? "" : commas(size)).padStart(17)} ${base}`);
				}
			}
			if (!files && !dirs) return err("File Not Found");
			lines.push(`${String(files).padStart(16)} File(s) ${commas(bytes).padStart(14)} bytes`);
			lines.push(`${String(dirs).padStart(16)} Dir(s)  ${commas(93_093_093_093).padStart(14)} bytes free`);
			out(lines.join("\n"));
		},
	});
