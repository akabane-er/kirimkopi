import { describe, expect, it } from "vitest";
import en from "./en.json";
import id from "./id.json";

// Flattened keys, with i18next plural suffixes folded (Indonesian has no plural forms, English needs _one/_other).
function keys(obj: object, prefix = ""): Set<string> {
	const out = new Set<string>();
	for (const [k, v] of Object.entries(obj)) {
		const key = prefix + k.replace(/_(one|other)$/, "");
		if (v && typeof v === "object" && !Array.isArray(v)) keys(v, key + ".").forEach((x) => out.add(x));
		else out.add(key);
	}
	return out;
}

describe("i18n catalogs", () => {
	it("have the same keys in id and en", () => {
		// fallbackLng is "id", so a key missing from en would show Indonesian text on an English page.
		expect([...keys(id)].sort()).toEqual([...keys(en)].sort());
	});

	it("have no empty strings", () => {
		const empty = (obj: object): boolean =>
			Object.values(obj).some((v) => (typeof v === "string" ? !v.trim() : v && typeof v === "object" && empty(v)));
		expect(empty(id)).toBe(false);
		expect(empty(en)).toBe(false);
	});
});
