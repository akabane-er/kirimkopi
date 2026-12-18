export type Lang = "id" | "en";

/** Rupiah as "Rp15.000" in both languages (id-ID grouping, no space). */
export function formatRupiah(amount: number): string {
	return "Rp" + Math.trunc(amount).toLocaleString("id-ID");
}

const dateFormats: Record<Lang, Intl.DateTimeFormat> = {
	id: jakarta("id-ID"),
	en: jakarta("en-GB"),
};
function jakarta(locale: string) {
	return new Intl.DateTimeFormat(locale, {
		timeZone: "Asia/Jakarta",
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23",
	});
}

/** "5 Nov 2026, 19.05 WIB" (id) / "5 Nov 2026, 19:05 WIB" (en). */
export function formatDateTime(date: Date | number, lang: Lang): string {
	return dateFormats[lang].format(date) + " WIB";
}

export const WIB = 7 * 3_600_000; // Jakarta has no DST

/** Epoch ms where the WIB calendar month `offset` months from `now` starts. */
export function wibMonthStart(now: number, offset = 0): number {
	const d = new Date(now + WIB);
	return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1) - WIB;
}
