// GET /api/admin/stats: dashboard totals for the current Midtrans mode only, so sandbox and production never mix.
import { Hono } from "hono";
import { acceptingTips } from "./page";
import { wibMonthStart } from "../shared/format";
import { missingContact } from "../shared/profile";
import { getSetting } from "./settings";
import { TIP_EXPIRY_MS } from "./tips";

export const stats = new Hono<{ Bindings: Env }>();

stats.get("/stats", async (c) => {
	const [profile, midtrans] = await Promise.all([getSetting(c.env.DB, "profile"), getSetting(c.env.DB, "midtrans")]);
	const mode = midtrans?.mode ?? null; // null matches no rows: nothing to show until Midtrans is connected
	const now = Date.now();
	const lastMonthStart = wibMonthStart(now, -1);
	const [totals, recent] = await c.env.DB.batch([
		c.env.DB.prepare(
			`SELECT COALESCE(SUM(amount), 0) AS paidTotal, COUNT(*) AS paidCount, COALESCE(SUM(coffees), 0) AS coffeesTotal,
				COALESCE(SUM(CASE WHEN paid_at >= ?1 THEN amount END), 0) AS thisMonth,
				COUNT(CASE WHEN paid_at >= ?1 THEN 1 END) AS thisMonthCount,
				COALESCE(SUM(CASE WHEN paid_at >= ?2 AND paid_at < ?1 THEN amount END), 0) AS lastMonth
			FROM tips WHERE env = ?3 AND status = 'paid'`,
		).bind(wibMonthStart(now), lastMonthStart, mode),
		// Abandoned checkouts (expired, failed, or pending past the QRIS expiry) are noise here; history shows them.
		c.env.DB.prepare(
			`SELECT id, name, coffees, amount, message, status, created_at AS createdAt FROM tips
			WHERE env = ?1 AND (status IN ('paid', 'refunded') OR (status = 'pending' AND created_at > ?2))
			ORDER BY created_at DESC LIMIT 5`,
		).bind(mode, now - TIP_EXPIRY_MS),
	]);
	return c.json({
		name: profile?.name ?? "",
		price: profile?.price ?? null,
		mode,
		acceptingTips: acceptingTips(profile, midtrans),
		/** Only filled in production, where these block tips. */
		missingContact: mode === "production" && profile ? missingContact(profile) : [],
		...(totals.results[0] as object),
		lastMonthStart,
		recent: recent.results,
	});
});
