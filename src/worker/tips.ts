// POST /api/tips: turn the tip form into a pending tip and a Snap token. The amount is decided here, never by the browser.
import { Hono } from "hono";
import { ipHash, keys } from "./auth";
import { decrypt } from "./crypto";
import { createSnap } from "./midtrans";
import { checkLimit, LIMITS, recordAttempt } from "./rate-limit";
import { getSetting } from "./settings";
import { MESSAGE_MAX, SUPPORTER_NAME_MAX, tipAmount } from "../shared/tip";

export const tips = new Hono<{ Bindings: Env }>();

const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford

/** 10 characters of milliseconds then 16 random ones, so order IDs sort by time. */
export function ulid(now = Date.now()): string {
	let time = "";
	for (let n = now, i = 0; i < 10; i++, n = Math.floor(n / 32)) time = B32[n % 32] + time;
	return time + Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => B32[b & 31]).join("");
}

tips.post("/", async (c) => {
	const body = (await c.req.json().catch(() => null)) ?? {};
	const [profile, midtrans] = await Promise.all([getSetting(c.env.DB, "profile"), getSetting(c.env.DB, "midtrans")]);
	// shortcut: Production with empty contact fields should also refuse; AKA-47 adds that gate.
	if (!profile || !midtrans) return c.json({ error: "not_accepting" }, 409);

	const tip = tipAmount(body, profile.price);
	const anonymous = body.anonymous === true;
	const name = typeof body.name === "string" ? body.name.trim() : body.name;
	const message = typeof body.message === "string" ? body.message.trim() : body.message ?? "";
	const fields = [
		tip ? null : "amount",
		name == null || (typeof name === "string" && name.length <= SUPPORTER_NAME_MAX) ? null : "name",
		typeof message === "string" && message.length <= MESSAGE_MAX ? null : "message",
		body.locale === "id" || body.locale === "en" ? null : "locale",
	].filter((f) => f !== null);
	if (!tip || fields.length) return c.json({ error: "invalid", fields }, 400);

	const ip = await ipHash(c.env, c.req.raw);
	const limit = await checkLimit(c.env.DB, `tip:${ip}`, LIMITS.tip);
	if (!limit.ok) return c.json({ error: "rate_limited", retryAfterSeconds: limit.retryAfterSeconds }, 429);
	await recordAttempt(c.env.DB, `tip:${ip}`);

	const serverKey = await decrypt((await keys(c.env)).serverKey, midtrans.server_key_enc);
	const now = Date.now();
	const orderId = `kk-${ulid(now)}`;
	await c.env.DB.prepare(
		`INSERT INTO tips (id, env, amount, coffees, name, anonymous, message, locale, status, ip_hash, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
	)
		.bind(orderId, midtrans.mode, tip.amount, tip.coffees, anonymous ? null : name || null, anonymous ? 1 : 0, message || null, body.locale, ip, now)
		.run();

	const token = await createSnap(midtrans.mode, serverKey, orderId, tip.amount, now);
	if (!token) {
		// Nothing can be paid for this order, so don't keep it around as pending.
		await c.env.DB.prepare("DELETE FROM tips WHERE id = ?").bind(orderId).run();
		return c.json({ error: "payment_unavailable" }, 502);
	}
	return c.json({ orderId, token }, 201);
});

/** Snap's expiry. A pending tip older than this shows as expired even if the expire webhook never came. */
export const TIP_EXPIRY_MS = 15 * 60_000;

// GET /api/tips/:orderId: what the status page shows. The order ID is unguessable, so it works as the key.
tips.get("/:orderId", async (c) => {
	const tip = await c.env.DB.prepare("SELECT id, status, amount, coffees, name, created_at FROM tips WHERE id = ?")
		.bind(c.req.param("orderId"))
		.first<{ id: string; status: string; amount: number; coffees: number | null; name: string | null; created_at: number }>();
	if (!tip) return c.json({ error: "not_found" }, 404);
	const status = tip.status === "pending" && Date.now() - tip.created_at > TIP_EXPIRY_MS ? "expired" : tip.status;
	return c.json({ orderId: tip.id, status, amount: tip.amount, coffees: tip.coffees, name: tip.name });
});
