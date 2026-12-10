import { expect, it } from "vitest";
import { formatDateTime, formatRupiah } from "./format";

it("formats Rupiah without a space and with id-ID grouping", () => {
	expect(formatRupiah(15000)).toBe("Rp15.000");
	expect(formatRupiah(10000000)).toBe("Rp10.000.000");
	expect(formatRupiah(5000)).toBe("Rp5.000");
});

it("formats dates in Asia/Jakarta, with the separator each language uses", () => {
	const d = new Date("2026-11-05T12:05:00Z"); // 19:05 in Jakarta
	expect(formatDateTime(d, "id")).toBe("5 Nov 2026, 19.05 WIB");
	expect(formatDateTime(d, "en")).toBe("5 Nov 2026, 19:05 WIB");
});
