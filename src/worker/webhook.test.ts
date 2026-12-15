import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import app from "./index";
import { keys } from "./auth";
import { encrypt } from "./crypto";
import { getSetting, putSetting } from "./settings";
import { canMove, checkSignature, mapStatus, type TipStatus } from "./webhook";

const SERVER_KEY = "SB-Mid-server-abc123";
const ORDER = "kk-01JTEST0000000000000000000";

async function sha512(s: string) {
	const buf = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(s));
	return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
/** A notification as Midtrans sends it, signed with `key`. */
async function notification(transaction_status: string, key = SERVER_KEY, gross_amount = "15000.00", status_code = "200") {
	return {
		order_id: ORDER,
		status_code,
		gross_amount,
		transaction_status,
		transaction_id: "tx-1",
		signature_key: await sha512(ORDER + status_code + gross_amount + key),
	};
}

describe("checkSignature", () => {
	it("accepts Midtrans's signature over the amount string as sent", async () => {
		expect(await checkSignature(await notification("settlement"), SERVER_KEY)).toBe(true);
	});
	it("rejects another key, a changed amount and junk", async () => {
		expect(await checkSignature(await notification("settlement", "SB-Mid-server-other"), SERVER_KEY)).toBe(false);
		expect(await checkSignature({ ...(await notification("settlement")), gross_amount: "15000" }, SERVER_KEY)).toBe(false);
		expect(await checkSignature({ ...(await notification("settlement")), signature_key: "abc" }, SERVER_KEY)).toBe(false);
	});
});

describe("mapStatus", () => {
	it("maps Midtrans statuses to tip statuses", () => {
		const cases: [string, TipStatus | null][] = [
			["pending", "pending"],
			["settlement", "paid"],
			["expire", "expired"],
			["cancel", "failed"],
			["deny", "failed"],
			["failure", "failed"],
			["refund", "refunded"],
			["partial_refund", "refunded"],
			["capture", null],
			["authorize", null],
		];
		for (const [from, to] of cases) expect(mapStatus(from)).toBe(to);
	});
});

describe("canMove", () => {
	it("only moves forward", () => {
		expect(canMove("pending", "paid")).toBe(true);
		expect(canMove("pending", "expired")).toBe(true);
		expect(canMove("expired", "paid")).toBe(true);
		expect(canMove("paid", "refunded")).toBe(true);
		expect(canMove("paid", "pending")).toBe(false);
		expect(canMove("paid", "expired")).toBe(false);
		expect(canMove("paid", "paid")).toBe(false);
		expect(canMove("refunded", "paid")).toBe(false);
		expect(canMove("pending", "refunded")).toBe(false);
	});
});

describe("POST /api/midtrans/notification", () => {
	const post = (body: object) =>
		app.request("/api/midtrans/notification", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }, env);
	const tip = () => env.DB.prepare("SELECT status, midtrans_tx_id, paid_at FROM tips WHERE id = ?").bind(ORDER).first();
	/** The status API answers with `transaction_status` for the order. */
	const midtransSays = (transaction_status: string) =>
		vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
			Response.json({ status_code: transaction_status === "pending" ? "201" : "200", transaction_status, transaction_id: "tx-1", gross_amount: "15000.00" }),
		);

	beforeEach(async () => {
		await env.DB.batch(["tips", "settings"].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
		await putSetting(env.DB, "midtrans", {
			mode: "sandbox",
			server_key_enc: await encrypt((await keys(env)).serverKey, SERVER_KEY),
			client_key: "SB-Mid-client-abc",
		});
		await env.DB.prepare(
			"INSERT INTO tips (id, env, amount, coffees, locale, status, created_at) VALUES (?, 'sandbox', 15000, 3, 'id', 'pending', 1)",
		)
			.bind(ORDER)
			.run();
	});
	afterEach(() => vi.restoreAllMocks());

	it("marks the tip paid after confirming with the status API", async () => {
		const fetch = midtransSays("settlement");
		const res = await post(await notification("settlement"));
		expect(res.status).toBe(200);
		expect(String(fetch.mock.calls[0][0])).toBe(`https://api.sandbox.midtrans.com/v2/${ORDER}/status`);
		expect(await tip()).toEqual({ status: "paid", midtrans_tx_id: "tx-1", paid_at: expect.any(Number) });
		expect(await getSetting(env.DB, "last_webhook_at")).toEqual(expect.any(Number));
	});

	it("changes nothing on a duplicate", async () => {
		midtransSays("settlement");
		await post(await notification("settlement"));
		const first = await tip();
		const res = await post(await notification("settlement"));
		expect(res.status).toBe(200);
		expect(await tip()).toEqual(first);
	});

	it("stays paid when the pending notification arrives after settlement", async () => {
		midtransSays("settlement");
		await post(await notification("settlement"));
		vi.restoreAllMocks();
		midtransSays("pending");
		expect((await post(await notification("pending", SERVER_KEY, "15000.00", "201"))).status).toBe(200);
		expect(await tip()).toMatchObject({ status: "paid" });
	});

	it("takes the status from Midtrans, not from the notification body", async () => {
		midtransSays("pending");
		await post(await notification("settlement"));
		expect(await tip()).toMatchObject({ status: "pending", paid_at: null });
	});

	it("changes nothing on a bad signature and doesn't call Midtrans", async () => {
		const fetch = midtransSays("settlement");
		const res = await post(await notification("settlement", "SB-Mid-server-forged"));
		expect(res.status).toBe(403);
		expect(fetch).not.toHaveBeenCalled();
		expect(await tip()).toMatchObject({ status: "pending" });
		expect(await getSetting(env.DB, "last_webhook_at")).toBeNull();
	});

	it("asks Midtrans to retry when the status API can't be reached", async () => {
		vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("down"));
		expect((await post(await notification("settlement"))).status).toBe(503);
		expect(await tip()).toMatchObject({ status: "pending" });
	});

	it("acknowledges orders it doesn't know", async () => {
		const fetch = midtransSays("settlement");
		await env.DB.prepare("DELETE FROM tips").run();
		expect((await post(await notification("settlement"))).status).toBe(200);
		expect(fetch).not.toHaveBeenCalled();
	});
});
