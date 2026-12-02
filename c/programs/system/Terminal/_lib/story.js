/**
 * Incident 0042 helpers for the Terminal commands (uptime, last, who, dmesg).
 * Read-only: they describe the case file, they never change it.
 */
import { findProtocol, HOST_EPOCH } from "/42/api/os/protocol42.js";

export { HOST_EPOCH };
export const DAY = 86_400_000;
export const p2 = (n) => String(n).padStart(2, "0");
export const clock = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
export const isoDay = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
// "Tue Dec  1 21:30" like last(1)
export const stamp = (d) => d.toDateString().slice(0, 10).replace(/ 0?(\d)$/, (_, n) => ` ${n.padStart(2, " ")}`) + " " + `${p2(d.getHours())}:${p2(d.getMinutes())}`;

export function caseState() {
	try {
		return findProtocol()?.snapshot() ?? {};
	} catch {
		return {};
	}
}

export function award(id) {
	try {
		findProtocol()?.unlock?.(id);
	} catch {}
}

export function span(ms) {
	const days = Math.floor(ms / DAY);
	const rest = ms - days * DAY;
	return `${days.toLocaleString("en-US")} day${days === 1 ? "" : "s"}, ${Math.floor(rest / 3_600_000)}:${p2(Math.floor((rest % 3_600_000) / 60_000))}`;
}

export function userList() {
	try {
		return [...(globalThis.sys42?.users?.value?.users ?? [])];
	} catch {
		return [];
	}
}

export function currentUser() {
	return globalThis.sys42?.env?.USER ?? "windows93";
}

// When the guest (this page) last booted.
export const guestBoot = () => new Date(Date.now() - performance.now());
