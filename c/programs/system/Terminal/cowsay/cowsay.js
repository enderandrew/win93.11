import { fs } from "/42/api/fs.js";
import { exec } from "/42/api/os/exec.js";
import { appsManager } from "/42/api/os/managers/appsManager.js";
import { ansi } from "/42/api/log/ansi.js";

// https://en.wikipedia.org/wiki/Cowsay

const help = `Usage: $cmd TEXT [OPTIONS]
Makes a cow $say a message.

faces: -d, -g, -p, -b, -s, -t, -Y

  -e EYES....Change the eyes (default oo)
  -T TONGUE..Change the tongue (default 2 spaces)
  -W WIDTH...Change where to word wrap (default 40)
  -f ANIMAL..Change animal
             Use $cmd -l for a list`;

const eyeTemplates = {
	__proto__: null,
	"d": "xx",
	"g": "$$",
	"p": "@@",
	"b": "==",
	"s": "**",
	"t": "--",
	"Y": "..", // y is defined as a number (Thank you Windows93's argv implementation)
};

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
			shell.stdout.write(
				help
					.replaceAll("$cmd", app.command)
					.replaceAll("$say", app.command === "cowsay" ? "say" : "think")
			);
			return;
		}

		function printError(message) {
			shell.stderr.write(ansi(`{redBright ${app.command}: ${message}}\n`));
		}

		const cowPath = app.manifest.dirPath + "cows/";
		const cows = (await fs.readDir(cowPath))
		                      .filter(file => file.endsWith(".txt"))
		                      .map(file => file.slice(0, -4));

		// the pretty one-liner
		if (Object.entries(config).find(([flag, value]) => eyeTemplates[flag] && typeof value === "string")) {
			printError("Put options at the end, e.g. “cowsay Bleh! -d”\nThis is a limitation in Windows93's command parsing.");
			return;
		}
		
		if (config.l) {
			shell.stdout.write(`Cows: ${cows.join(", ")}\n`);
			return;
		}

		// nothing to say: an empty bubble isn't much of a cow
		const source = _.join(" ");
		if (!source.trim()) {
			const verb = app.command === "cowsay" ? "say" : "think";
			printError(`The cow has nothing to ${verb}.\nUsage: ${app.command} TEXT [OPTIONS], e.g. “${app.command} Moo!”\nUse ‘${app.command} --help’ for more information.`);
			return;
		}

		let eyes = config.e?.slice(0, 2).padEnd(2);
		for (const flag of Object.keys(config).filter(flag => eyeTemplates[flag])) {
			if (eyes) {
				printError("Conflicting eyes. Only use one face at a time.");
				return;
			}
			eyes = eyeTemplates[flag];
		}
		eyes ??= "oo";

		let tongue = config.T?.slice(0, 2).padEnd(2) ?? (config.d ? "U " : "  ");

		const cow = config.f?.toLowerCase() ?? "cow";
		if (!cows.includes(cow)) {
			printError(`“${cow}” is not a valid cow.\nUse “${app.command} -l” for a list of cows.`);
			return;
		}
		const imageTemplate = await fs.readText(cowPath + cow + ".txt");
		const image = imageTemplate.replaceAll("$thought", app.command === "cowsay" ? "\\" : "o")
		                           .replaceAll("$eyes", eyes)
		                           .replaceAll("$tongue", tongue);

		// Wrap words to width
		const width = Math.max(1, Math.floor(Number(config.W)) || 40);
		const lines = [];
		for (const line of source.split("\n")) {
			let current = "";
			for (let word of line.split(" ").filter(Boolean)) {
				// Words longer than the width get split across lines
				while (word.length > width) {
					if (current) {
						lines.push(current);
						current = "";
					}
					lines.push(word.slice(0, width));
					word = word.slice(width);
				}
				if (!word) continue;
				if (!current) current = word;
				else if (current.length + 1 + word.length <= width) current += " " + word;
				else {
					lines.push(current);
					current = word;
				}
			}
			lines.push(current);
		}
		while (lines.length > 1 && lines.at(-1) === "") lines.pop();

		const longestLineLength = lines.reduce((max, line) => {
			return Math.max(max, line.trimEnd().length);
		}, 0);

		for (let i = 0; i < lines.length; i++) {
			lines[i] = lines[i].trimEnd().padEnd(longestLineLength);
		}

		const cap = ` ${"_".repeat(longestLineLength + 2)}`;
		const base = ` ${"-".repeat(longestLineLength + 2)}`;
		const bubble = `${cap}\n${
			lines.map((line, i) => {
				if (app.command === "cowthink") {
					return `( ${line} )`;
				} else {
					if (lines.length === 1) {
						return `< ${line} >`;
					} else {
						if (i === 0) {
							return `/ ${ line } \\`;
						} else if (i === lines.length - 1) {
							return `\\ ${ line } /`;
						} else {
							return `| ${ line } |`;
						}
					}
				}
			}).join("\n")
		}\n${base}`;

		shell.stdout.write(`${bubble}\n${image}`);
	} finally {
		setTimeout(() => {
			app.destroy();
		}, 0);
	}
}
