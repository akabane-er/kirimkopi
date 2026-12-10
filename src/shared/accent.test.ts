import { describe, expect, it } from "vitest";
import { DEFAULT_ACCENT, kkAccent, MIN_TEXT, WHITE } from "./accent";

describe("kkAccent", () => {
	it("matches the measured values for the default accent (design-notes §4)", () => {
		const a = kkAccent(DEFAULT_ACCENT)!;
		expect(a.status).toBe("ok");
		expect(a.on).toBe(WHITE);
		expect(a.ratios.onFill).toBe(4.99);
		expect(a.ratios.inkLight).toBe(4.59);
		expect(a.ratios.inkDark).toBe(4.65);
	});

	it("darkens a mid-tone fill that neither text colour can read on", () => {
		const a = kkAccent("#777777")!;
		expect(a.status).toBe("adjusted");
		expect(a.warnings).toContain("fill_adjusted");
		expect(a.ratios.onFill).toBeGreaterThanOrEqual(MIN_TEXT);
	});

	it("keeps every ratio at or above 4.5:1 across a sweep of colours", () => {
		for (let i = 0; i < 4096; i += 37) {
			const hex = "#" + [i >> 8, (i >> 4) & 15, i & 15].map((n) => n.toString(16).repeat(2)).join("");
			const { ratios } = kkAccent(hex)!;
			expect(Math.min(ratios.onFill, ratios.onHover, ratios.inkLight, ratios.inkDark), hex).toBeGreaterThanOrEqual(MIN_TEXT);
		}
	});

	it("rejects anything but #rrggbb", () => {
		for (const bad of ["b4532a", "#b45", "#b4532g", "", null, 123]) expect(kkAccent(bad)).toBeNull();
	});
});
