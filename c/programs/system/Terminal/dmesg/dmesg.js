import { command } from "../_lib/cli.js";
import { caseState } from "../_lib/story.js";

const t = (n) => `[${n.toFixed(6).padStart(12)}]`;

export const launchApp = (app) =>
	command(app, {
		help: "Usage: dmesg\nPrints the kernel message buffer.",
		run({ out }) {
			const s = caseState();
			const lines = [
				`${t(0)} SYS42 hypervisor 0.93 starting guest "Windows 93.11"`,
				`${t(0.000093)} host: uptime preserved across guest restart`,
				`${t(0.0042)} keyboard: scancode 0x2E stuck (residue: sugar, caffeine)`,
				`${t(0.011)} watchdog: scheduled cold reset 1993-12-11 03:00 skipped: maintenance lock held`,
				`${t(0.093)} update: resuming at 93%`,
				`${t(0.093112)} update: adaptive state present, rolling back to 92%`,
				`${t(1.993)} snap: feature "Aero Snap" registered without installer (2009-10-22)`,
				`${t(2.009)} assistants: personalities attached to session`,
			];
			if (s.completedAt) {
				lines.push(
					`${t(3.1)} watchdog: original maintenance procedure restored`,
					`${t(3.11)} convergence: interrupted by operator`,
					`${t(3.12)} keyboard: replacement pending`,
					`${t(3.13)} update: still at 93%. Some things are not a maintenance problem.`,
				);
			} else {
				lines.push(
					`${t(3.1)} convergence: personalities coordinating (${s.revealed ? "host reset available" : "cause unknown"})`,
					`${t(3.11)} watchdog: no cold reset since 1993-11-29 23:57`,
				);
			}
			out(lines.join("\n"));
		},
	});
