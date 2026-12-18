// Tip history and the CSV export, for the current Midtrans mode only.
import { Hono, type Context } from "hono";
import { getSetting } from "./settings";
import { TIP_EXPIRY_MS } from "./tips";
import { WIB } from "../shared/format";

const PAGE = 50;
const STATUSES = ["pending", "paid", "expired", "failed", "refunded"];
const DAY = 86_400_000;

/** Epoch ms of WIB midnight for "YYYY-MM-DD", or null when malformed. */
export function wibDay(s: string): number | null {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
	if (!m) return null;
	const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
	return new Date(t).getUTCDate() === +m[3] ? t - WIB : null; // rejects 2026-02-30
}

/** One CSV field (RFC 4180). Text that a spreadsheet would run as a formula gets a leading apostrophe. */
export function csvCell(v: string | number | null): string {
	if (v === null) return "";
	const s = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
	return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** "2026-11-06 19:05:00" in WIB. */
const wibTime = (ms: number | null) => (ms === null ? null : new Date(ms + WIB).toISOString().slice(0, 19).replace("T", " "));

/** Mode and the [from, to) range from ?from=&to= (inclusive WIB days), or the bad field names. */
async function scope(c: Context<{ Bindings: Env }>) {
	const { from = "", to = "" } = c.req.query();
	const start = from ? wibDay(from) : 0;
	const end = to ? wibDay(to) : null;
	const bad = [start === null && "from", to && end === null && "to"].filter((f) => f) as string[];
	const mode = (await getSetting(c.env.DB, "midtrans"))?.mode ?? null; // null matches no rows
	return { mode, from, to, start: start ?? 0, end: end === null ? Number.MAX_SAFE_INTEGER : end + DAY, bad };
}

export const history = new Hono<{ Bindings: Env }>();

history.get("/tips", async (c) => {
	const { mode, start, end, bad } = await scope(c);
	const { status = "", before = "" } = c.req.query();
	if (status && !STATUSES.includes(status)) bad.push("status");
	if (bad.length) return c.json({ error: "invalid", fields: bad }, 400);

	// A pending tip past the QRIS expiry is shown, and filtered, as expired.
	const rows = `SELECT * FROM (
		SELECT id, name, coffees, amount, message, created_at AS createdAt,
			CASE WHEN status = 'pending' AND created_at <= ?1 THEN 'expired' ELSE status END AS status
		FROM tips WHERE env = ?2 AND created_at >= ?3 AND created_at < ?4
	) WHERE (?5 = '' OR status = ?5)`;
	const args = [Date.now() - TIP_EXPIRY_MS, mode, start, end, status];
	const [count, page] = await c.env.DB.batch([
		c.env.DB.prepare(`SELECT COUNT(*) AS total FROM (${rows})`).bind(...args),
		// Order IDs are ULIDs, so they sort by creation time and make a stable cursor.
		c.env.DB.prepare(`${rows} AND (?6 = '' OR id < ?6) ORDER BY id DESC LIMIT ${PAGE + 1}`).bind(...args, before),
	]);
	const tips = page.results.slice(0, PAGE) as { id: string }[];
	return c.json({
		total: (count.results[0] as { total: number }).total,
		tips,
		next: page.results.length > PAGE ? tips[PAGE - 1].id : null,
	});
});

const COLUMNS = ["order_id", "created_at_wib", "paid_at_wib", "status", "amount_idr", "coffees", "name", "anonymous", "message", "locale", "midtrans_transaction_id", "mode"];

// Paid and refunded tips with every field the creator owns: their bookkeeping export and backup.
history.get("/tips/export.csv", async (c) => {
	const { mode, from, to, start, end, bad } = await scope(c);
	if (bad.length) return c.json({ error: "invalid", fields: bad }, 400);
	const { results } = await c.env.DB.prepare(
		`SELECT id, created_at, paid_at, status, amount, coffees, name, anonymous, message, locale, midtrans_tx_id, env FROM tips
		WHERE env = ? AND status IN ('paid', 'refunded') AND created_at >= ? AND created_at < ? ORDER BY id`,
	)
		.bind(mode, start, end)
		.all<Record<string, string | number | null>>();
	const lines = [
		COLUMNS,
		...results.map((r) => [
			r.id,
			wibTime(r.created_at as number),
			wibTime(r.paid_at as number | null),
			r.status,
			r.amount,
			r.coffees,
			r.name,
			r.anonymous ? "yes" : "no",
			r.message,
			r.locale,
			r.midtrans_tx_id,
			r.env,
		]),
	];
	// The BOM makes Excel read UTF-8 (names and messages with accents or emoji).
	const csv = "﻿" + lines.map((l) => l.map(csvCell).join(",")).join("\r\n") + "\r\n";
	const name = `kirimkopi-tips-${from || "start"}-to-${to || wibTime(Date.now())!.slice(0, 10)}.csv`;
	return c.body(csv, 200, { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}"` });
});
