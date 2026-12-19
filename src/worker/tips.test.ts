import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import app from "./index";
import { keys } from "./auth";
import { encrypt } from "./crypto";
import { putSetting } from "./settings";
import { DEFAULT_PROFILE } from "../shared/profile";

const SERVER_KEY = "SB-Mid-server-abc123";
const tip = (body: object, ip = "203.0.113.7") =>
	app.request(
		"/api/tips",
		{ method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": ip }, body: JSON.stringify(body) },
		env,
	);
const TIER = { coffees: 3, name: " Dewi ", anonymous: false, message: " Semangat! ", locale: "id" };
const rows = () => env.DB.prepare("SELECT * FROM tips").all().then((r) => r.results);
const snapAnswers = (status: number, body: object) =>
	vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json(body, { status }));

beforeEach(async () => {
	await env.DB.batch(["tips", "settings", "attempts"].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
	await putSetting(env.DB, "profile", { ...DEFAULT_PROFILE, name: "Sekar Ayu", price: 7_000 });
	await putSetting(env.DB, "midtrans", {
		mode: "sandbox",
		server_key_enc: await encrypt((await keys(env)).serverKey, SERVER_KEY),
		client_key: "SB-Mid-client-abc",
	});
});
afterEach(() => vi.restoreAllMocks());

describe("production gate", () => {
	const CONTACT = { legalName: "Sekar Ayu Pramesti", email: "halo@sekarayu.example", whatsapp: "+62 812-3456-7890", city: "Yogyakarta" };
	const accepting = async () => (await (await app.request("/api/page", {}, env)).json<{ tipping: { acceptingTips: boolean } }>()).tipping.acceptingTips;

	it("refuses tips in production until every contact field is filled, then takes them", async () => {
		await putSetting(env.DB, "midtrans", {
			mode: "production",
			server_key_enc: await encrypt((await keys(env)).serverKey, "Mid-server-live"),
			client_key: "Mid-client-live",
		});
		const fetch = snapAnswers(201, { token: "snap-token", redirect_url: "https://example.test" });
		expect(await accepting()).toBe(false);
		expect((await tip(TIER)).status).toBe(409);

		await putSetting(env.DB, "profile", { ...DEFAULT_PROFILE, name: "Sekar Ayu", price: 7_000, ...CONTACT, city: "" });
		expect(await accepting()).toBe(false); // one empty field is enough to refuse
		expect((await tip(TIER)).status).toBe(409);
		expect(fetch).not.toHaveBeenCalled();
		expect(await rows()).toEqual([]);

		await putSetting(env.DB, "profile", { ...DEFAULT_PROFILE, name: "Sekar Ayu", price: 7_000, ...CONTACT });
		expect(await accepting()).toBe(true);
		expect((await tip(TIER)).status).toBe(201);
		expect(String(fetch.mock.calls[0][0])).toMatch(/^https:\/\/app\.midtrans\.com\//);
	});

	it("doesn't apply in sandbox", async () => {
		expect(await accepting()).toBe(true); // the beforeEach profile has no contact fields
	});
});

describe("POST /api/tips", () => {
	it("creates a pending tip and a QRIS-only Snap transaction", async () => {
		const fetch = snapAnswers(201, { token: "snap-token", redirect_url: "https://example.test" });
		const res = await tip(TIER);
		expect(res.status).toBe(201);
		const { orderId, token } = await res.json<{ orderId: string; token: string }>();
		expect(token).toBe("snap-token");
		expect(orderId).toMatch(/^kk-[0-9A-HJKMNP-TV-Z]{26}$/);

		const req = new Request(...(fetch.mock.calls[0] as [RequestInfo, RequestInit]));
		expect(req.url).toBe("https://app.sandbox.midtrans.com/snap/v1/transactions");
		expect(req.headers.get("authorization")).toBe(`Basic ${btoa(`${SERVER_KEY}:`)}`);
		const sent = await req.json<{ expiry: { start_time: string } }>();
		expect(sent).toEqual({
			transaction_details: { order_id: orderId, gross_amount: 21_000 },
			enabled_payments: ["other_qris"],
			expiry: { start_time: expect.stringMatching(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d \+0700$/), unit: "minute", duration: 15 },
		});

		expect(await rows()).toEqual([
			expect.objectContaining({
				id: orderId,
				env: "sandbox",
				amount: 21_000,
				coffees: 3,
				name: "Dewi",
				anonymous: 0,
				message: "Semangat!",
				locale: "id",
				status: "pending",
				ip_hash: expect.any(String),
			}),
		]);
		expect(JSON.stringify(await rows())).not.toContain("203.0.113.7");
	});

	it("stores no name for an anonymous custom-amount tip", async () => {
		snapAnswers(201, { token: "t" });
		await tip({ amount: 20_000, name: "Dewi", anonymous: true, locale: "en" });
		expect(await rows()).toEqual([expect.objectContaining({ amount: 20_000, coffees: null, name: null, anonymous: 1, message: null, locale: "en" })]);
	});

	it("rejects bad input without calling Midtrans", async () => {
		const fetch = snapAnswers(201, { token: "t" });
		const res = await tip({ coffees: 3, amount: 100, name: "x".repeat(31), message: 5, locale: "fr" });
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ error: "invalid", fields: ["amount", "name", "message", "locale"] });
		expect(fetch).not.toHaveBeenCalled();
		expect(await rows()).toEqual([]);
	});

	it("refuses while not accepting tips", async () => {
		await env.DB.prepare("DELETE FROM settings WHERE key = 'midtrans'").run();
		const res = await tip(TIER);
		expect(res.status).toBe(409);
		expect(await res.json()).toEqual({ error: "not_accepting" });
	});

	it("drops the tip and answers 502 when Snap fails", async () => {
		snapAnswers(401, { error_messages: ["Access denied"] });
		const res = await tip(TIER);
		expect(res.status).toBe(502);
		expect(await res.json()).toEqual({ error: "payment_unavailable" });
		expect(await rows()).toEqual([]);
	});

	it("allows 10 tips per IP per 10 minutes", async () => {
		snapAnswers(201, { token: "t" });
		for (let i = 0; i < 10; i++) expect((await tip(TIER)).status).toBe(201);
		const res = await tip(TIER);
		expect(res.status).toBe(429);
		expect(await res.json()).toMatchObject({ error: "rate_limited", retryAfterSeconds: expect.any(Number) });
		expect((await tip(TIER, "198.51.100.1")).status).toBe(201);
	});
});

describe("GET /api/tips/:orderId", () => {
	const get = (id: string) => app.request(`/api/tips/${id}`, {}, env);
	const insert = (id: string, status: string, created_at: number, name: string | null = "Dewi") =>
		env.DB.prepare("INSERT INTO tips (id, env, amount, coffees, name, locale, status, ip_hash, created_at) VALUES (?, 'sandbox', 15000, 3, ?, 'id', ?, 'secret-ip', ?)")
			.bind(id, name, status, created_at)
			.run();

	it("returns only what the status page shows", async () => {
		await insert("kk-A", "paid", Date.now() - 60 * 60_000);
		const res = await get("kk-A");
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ orderId: "kk-A", status: "paid", amount: 15000, coffees: 3, name: "Dewi" });
	});

	it("shows a pending tip older than 15 minutes as expired", async () => {
		await insert("kk-new", "pending", Date.now() - 14 * 60_000, null);
		await insert("kk-old", "pending", Date.now() - 16 * 60_000, null);
		expect(await (await get("kk-new")).json()).toMatchObject({ status: "pending", name: null });
		expect(await (await get("kk-old")).json()).toMatchObject({ status: "expired" });
		// Display only: the webhook still decides what's stored.
		expect(await env.DB.prepare("SELECT status FROM tips WHERE id = 'kk-old'").first("status")).toBe("pending");
	});

	it("answers 404 for an unknown order", async () => {
		const res = await get("kk-nope");
		expect(res.status).toBe(404);
		expect(await res.json()).toEqual({ error: "not_found" });
	});
});
