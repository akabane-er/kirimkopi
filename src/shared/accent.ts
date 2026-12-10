/*
 * Creator accent algorithm, ported unchanged from docs/design/accent.js.
 * The creator picks ONE colour; kkAccent() derives every accent token so text stays >= 4.5:1
 * in light and dark mode. See docs/design/accent-contrast.md for the reasoning and test runs.
 */

export const WHITE = "#ffffff";
export const ESPRESSO = "#1c120c";
export const MIN_TEXT = 4.5;
export const DEFAULT_ACCENT = "#b4532a";

type Mode = "light" | "dark";

/* Page surfaces per mode; must match tokens.css. */
export const SURFACES: Record<Mode, Record<string, string>> = {
	light: { bg: "#fbf5ee", surface: "#ffffff", raised: "#ffffff", sunken: "#f4eadf" },
	dark: { bg: "#16100c", surface: "#201812", raised: "#2a2018", sunken: "#120d0a" },
};
const SOFT = 0.12;
const SOFT_STRONG = 0.22;
const HOVER_STEP = 0.06;

type Lab = [number, number, number];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
function hexToRgb(h: string): number[] {
	h = h.replace("#", "");
	if (h.length === 3) h = h.split("").map((c) => c + c).join("");
	return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
const rgbToHex = (rgb: number[]) =>
	"#" + rgb.map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, "0")).join("");
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLin = (c: number) =>
	c <= 0.0031308 ? 12.92 * c : 1.055 * Math.sign(c) * Math.abs(c) ** (1 / 2.4) - 0.055;

export function luminance(hex: string): number {
	const [r, g, b] = hexToRgb(hex).map(toLin);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
	const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
	return (x + 0.05) / (y + 0.05);
}
function hexToOklab(hex: string): Lab {
	const [r, g, b] = hexToRgb(hex).map(toLin);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
}
function oklabToHex([L, A, B]: Lab): string {
	const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
	const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
	const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
	return rgbToHex(
		[
			4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
			-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
			-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
		].map(fromLin),
	);
}
const lightness = (hex: string) => hexToOklab(hex)[0];

/** color-mix(in oklab, a pct, b) */
export function mix(a: string, pct: number, b: string): string {
	const x = hexToOklab(a);
	const y = hexToOklab(b);
	return oklabToHex(x.map((v, i) => v * pct + y[i] * (1 - pct)) as Lab);
}
/** Shift OKLCH lightness by delta, keeping chroma and hue (gamut-clipped to sRGB). */
function shiftL(hex: string, delta: number): string {
	const [L, A, B] = hexToOklab(hex);
	return oklabToHex([clamp01(L + delta), A, B]);
}
/** Step lightness (dir -1 darker / +1 lighter) until ok(hex). Always terminates: black/white pass. */
function adjust(hex: string, dir: -1 | 1, ok: (x: string) => boolean): string {
	let out = hex;
	let L = lightness(hex);
	let guard = 0;
	const [, A, B] = hexToOklab(hex);
	while (!ok(out) && guard++ < 120) {
		L = clamp01(L + dir * 0.01);
		out = oklabToHex([L, A, B]);
	}
	if (!ok(out)) out = dir < 0 ? "#000000" : WHITE;
	return out;
}

/** Every background accent-ink may sit on in a mode, including the accent tints. */
function inkSurfaces(accent: string, mode: Mode): Record<string, string> {
	const s = SURFACES[mode];
	return { ...s, soft: mix(accent, SOFT, s.surface), softStrong: mix(accent, SOFT_STRONG, s.surface) };
}
const minContrast = (hex: string, surfaces: Record<string, string>) =>
	Math.min(...Object.values(surfaces).map((s) => contrast(hex, s)));

export type AccentWarning =
	| "fill_adjusted"
	| "ink_shifted_light"
	| "ink_shifted_dark"
	| "low_presence_light"
	| "low_presence_dark";

export interface Accent {
	accent: string;
	fill: string;
	on: string;
	hover: string;
	ink: Record<Mode, string>;
	status: "ok" | "adjusted";
	warnings: AccentWarning[];
	ratios: {
		onFill: number;
		onHover: number;
		inkLight: number;
		inkDark: number;
		fillVsBgLight: number;
		fillVsBgDark: number;
	};
	tints: Record<Mode, { soft: string; softStrong: string }>;
}

/** Derive every accent token from one "#rrggbb". Returns null for invalid input. */
export function kkAccent(input: unknown): Accent | null {
	if (typeof input !== "string" || !/^#[0-9a-fA-F]{6}$/.test(input)) return null;
	const accent = input.toLowerCase();
	const warnings: AccentWarning[] = [];
	let fill = accent;
	let on: string;
	let status: Accent["status"] = "ok";
	if (contrast(fill, WHITE) >= MIN_TEXT) on = WHITE;
	else if (contrast(fill, ESPRESSO) >= MIN_TEXT) on = ESPRESSO;
	else {
		status = "adjusted";
		on = WHITE;
		fill = adjust(fill, -1, (x) => contrast(x, WHITE) >= MIN_TEXT);
		warnings.push("fill_adjusted");
	}
	let hover = shiftL(fill, on === WHITE ? -HOVER_STEP : +HOVER_STEP);
	if (contrast(hover, on) < contrast(fill, on)) hover = fill; // gamut edge guard

	const surf = { light: inkSurfaces(accent, "light"), dark: inkSurfaces(accent, "dark") };
	const ink = {
		light: adjust(accent, -1, (x) => minContrast(x, surf.light) >= MIN_TEXT),
		dark: adjust(accent, +1, (x) => minContrast(x, surf.dark) >= MIN_TEXT),
	};
	for (const mode of ["light", "dark"] as const) {
		if (Math.abs(lightness(ink[mode]) - lightness(accent)) > 0.2) warnings.push(`ink_shifted_${mode}`);
		if (contrast(fill, SURFACES[mode].bg) < 1.5) warnings.push(`low_presence_${mode}`);
	}
	const r2 = (n: number) => Math.round(n * 100) / 100;
	return {
		accent,
		fill,
		on,
		hover,
		ink,
		status,
		warnings,
		ratios: {
			onFill: r2(contrast(fill, on)),
			onHover: r2(contrast(hover, on)),
			inkLight: r2(minContrast(ink.light, surf.light)),
			inkDark: r2(minContrast(ink.dark, surf.dark)),
			fillVsBgLight: r2(contrast(fill, SURFACES.light.bg)),
			fillVsBgDark: r2(contrast(fill, SURFACES.dark.bg)),
		},
		tints: {
			light: { soft: surf.light.soft, softStrong: surf.light.softStrong },
			dark: { soft: surf.dark.soft, softStrong: surf.dark.softStrong },
		},
	};
}

/** The inline custom properties tokens.css reads. The server can inline these into index.html. */
export function accentVars(a: Accent): Record<string, string> {
	return {
		"--kk-accent": a.accent,
		"--kk-accent-fill-computed": a.fill,
		"--kk-accent-on-computed": a.on,
		"--kk-accent-hover-computed": a.hover,
		"--kk-accent-ink-light": a.ink.light,
		"--kk-accent-ink-dark": a.ink.dark,
	};
}
