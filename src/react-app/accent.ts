import { accentVars, kkAccent, type Accent } from "../shared/accent";

/** Write the computed accent tokens inline on an element (default <html>). */
export function applyAccent(hex: string, el: HTMLElement = document.documentElement): Accent | null {
	const a = kkAccent(hex);
	if (!a) return null;
	for (const [k, v] of Object.entries(accentVars(a))) el.style.setProperty(k, v);
	el.setAttribute("data-kk-accent", a.status);
	return a;
}
