// POST /api/midtrans/notification: the only thing that marks a tip paid. Trust nothing in the body until
// the signature checks out, then take the status from Midtrans's status API, not from the notification.
import { Hono } from "hono";
import { keys } from "./auth";
import { decrypt } from "./crypto";
import { getStatus } from "./midtrans";
import { getSetting, putSetting } from "./settings";

export const webhook = new Hono<{ Bindings: Env }>();

export type TipStatus = "pending" | "paid" | "expired" | "failed" | "refunded";

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

/** signature_key == SHA512(order_id + status_code + gross_amount + server_key), with gross_amount exactly as sent ("15000.00"). */
export async function checkSignature(
	n: { order_id: string; status_code: string; gross_amount: string; signature_key: string },
	serverKey: string,
): Promise<boolean> {
	const enc = new TextEncoder();
	const want = enc.encode(hex(await crypto.subtle.digest("SHA-512", enc.encode(n.order_id + n.status_code + n.gross_amount + serverKey))));
	const got = enc.encode(n.signature_key.toLowerCase());
	return got.byteLength === want.byteLength && crypto.subtle.timingSafeEqual(got, want);
}

/** Midtrans transaction_status → tip status. Anything else (e.g. authorize) changes nothing. */
export function mapStatus(transactionStatus: string): TipStatus | null {
	switch (transactionStatus) {
		case "pending":
			return "pending";
		case "settlement":
			return "paid";
		case "expire":
			return "expired";
		case "cancel":
		case "deny":
		case "failure":
			return "failed";
		case "refund":
		case "partial_refund":
			return "refunded";
		default:
			return null;
	}
}

// Forward-only: a tip never goes back to pending, money taken beats an expiry, and only a paid tip can be refunded.
const NEXT: Record<TipStatus, TipStatus[]> = {
	pending: ["paid", "expired", "failed"],
	expired: ["paid"],
	failed: ["paid"],
	paid: ["refunded"],
	refunded: [],
};
export const canMove = (from: TipStatus, to: TipStatus) => NEXT[from].includes(to);

const isStr = (v: unknown): v is string => typeof v === "string";

webhook.post("/notification", async (c) => {
	const n = await c.req.json().catch(() => null);
	if (![n?.order_id, n?.status_code, n?.gross_amount, n?.signature_key].every(isStr)) return c.json({ error: "invalid" }, 400);

	const midtrans = await getSetting(c.env.DB, "midtrans");
	if (!midtrans) return c.json({ error: "not_configured" }, 404);
	const serverKey = await decrypt((await keys(c.env)).serverKey, midtrans.server_key_enc);
	if (!(await checkSignature(n, serverKey))) return c.json({ error: "bad_signature" }, 403);
	await putSetting(c.env.DB, "last_webhook_at", Date.now());

	const tip = await c.env.DB.prepare("SELECT status, amount FROM tips WHERE id = ?")
		.bind(n.order_id)
		.first<{ status: TipStatus; amount: number }>();
	// Not ours (e.g. the dashboard's test notification): acknowledge so Midtrans stops retrying.
	if (!tip) return c.json({ ok: true });

	const tx = await getStatus(midtrans.mode, serverKey, n.order_id);
	if (!tx) return c.json({ error: "unconfirmed" }, 503); // non-2xx: Midtrans retries later
	const next = mapStatus(tx.transaction_status);
	if (!next || !canMove(tip.status, next)) return c.json({ ok: true });
	if (next === "paid" && Number(tx.gross_amount) !== tip.amount) {
		console.error(`webhook: ${n.order_id} paid ${tx.gross_amount}, expected ${tip.amount}; left unchanged`);
		return c.json({ ok: true }); // a retry wouldn't change the amount
	}

	// `AND status = ?` keeps a concurrent duplicate from applying the same move twice.
	await c.env.DB.prepare(
		`UPDATE tips SET status = ?, midtrans_tx_id = COALESCE(?, midtrans_tx_id),
		 paid_at = CASE WHEN ? = 'paid' THEN ? ELSE paid_at END WHERE id = ? AND status = ?`,
	)
		.bind(next, tx.transaction_id ?? null, next, Date.now(), n.order_id, tip.status)
		.run();
	return c.json({ ok: true });
});
