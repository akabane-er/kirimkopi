import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import app from "./index";
import { issueSession, keys, SESSION_COOKIE } from "./auth";
import { putSetting } from "./settings";
import { wibMonthStart } from "../shared/format";
import { DEFAULT_PROFILE } from "../shared/profile";

const stats = async (session = true) =>
	app.request(
		"/api/admin/stats",
		{
			headers: session
				? {
						cookie: `${SESSION_COOKIE}=${await issueSession(await keys(env), 0)}`,
					}
				: {},
		},
		env,
	);
const connect = (mode: "sandbox" | "production") =>
	putSetting(env.DB, "midtrans", {
		mode,
		server_key_enc: "x",
		client_key: "c",
	});

let n = 0;
const addTip = (envName: string, amount: number, status: string, at: number, coffees: number | null = null) =>
	env.DB.prepare(
		"INSERT INTO tips (id, env, amount, coffees, name, locale, status, created_at, paid_at) VALUES (?, ?, ?, ?, ?, 'id', ?, ?, ?)",
	)
		.bind(`kk-${n++}`, envName, amount, coffees, `${envName}-${amount}`, status, at, status === "paid" ? at : null)
		.run();

beforeEach(async () => {
	await env.DB.batch([
		env.DB.prepare("DELETE FROM admin"),
		env.DB.prepare("DELETE FROM settings"),
		env.DB.prepare("DELETE FROM tips"),
		env.DB.prepare("INSERT INTO admin (id, email, password_hash) VALUES (1, 'a@b.co', 'x')"),
	]);
	await putSetting(env.DB, "profile", {
		...DEFAULT_PROFILE,
		name: "Sekar",
		price: 5_000,
	});
	const now = Date.now();
	const lastMonth = wibMonthStart(now, -1) + 1000;
	await addTip("sandbox", 15_000, "paid", now, 3);
	await addTip("sandbox", 7_000, "paid", lastMonth);
	await addTip("sandbox", 5_000, "pending", now - 1000, 1);
	await addTip("sandbox", 5_000, "pending", now - 60 * 60_000, 1); // past the QRIS expiry
	await addTip("sandbox", 5_000, "expired", now - 2000, 1);
	await addTip("production", 250_000, "paid", now, 5);
});

describe("GET /api/admin/stats", () => {
	it("needs a session", async () => {
		expect((await stats(false)).status).toBe(401);
	});

	it("counts sandbox tips only in sandbox mode", async () => {
		await connect("sandbox");
		const body = await (await stats()).json<Record<string, unknown> & { recent: { name: string; status: string }[] }>();
		expect(body).toMatchObject({
			name: "Sekar",
			price: 5_000,
			mode: "sandbox",
			acceptingTips: true,
			paidTotal: 22_000,
			paidCount: 2,
			coffeesTotal: 3,
			thisMonth: 15_000,
			thisMonthCount: 1,
			lastMonth: 7_000,
			lastMonthStart: wibMonthStart(Date.now(), -1),
		});
		// Newest first, without abandoned checkouts, never a production tip.
		expect(body.recent.map((r) => [r.name, r.status])).toEqual([
			["sandbox-15000", "paid"],
			["sandbox-5000", "pending"],
			["sandbox-7000", "paid"],
		]);
	});

	it("counts production tips only in production mode", async () => {
		await connect("production");
		const body = await (await stats()).json<Record<string, unknown> & { recent: { name: string }[] }>();
		expect(body).toMatchObject({
			mode: "production",
			paidTotal: 250_000,
			paidCount: 1,
			coffeesTotal: 5,
			lastMonth: 0,
			acceptingTips: false, // the profile has no contact fields yet
			missingContact: ["legalName", "email", "whatsapp", "city"],
		});
		expect(body.recent.map((r) => r.name)).toEqual(["production-250000"]);
	});

	it("shows nothing and refuses tips until Midtrans is connected", async () => {
		const body = await (await stats()).json<Record<string, unknown>>();
		expect(body).toMatchObject({
			mode: null,
			acceptingTips: false,
			missingContact: [],
			paidTotal: 0,
			paidCount: 0,
			recent: [],
		});
	});
});

describe("wibMonthStart", () => {
	it("starts months at midnight Jakarta time, across a year boundary", () => {
		const jan1Wib = Date.UTC(2026, 0, 1) - 7 * 3_600_000; // 2025-12-31 17:00 UTC
		expect(wibMonthStart(jan1Wib + 1)).toBe(jan1Wib);
		expect(wibMonthStart(jan1Wib - 1)).toBe(Date.UTC(2025, 11, 1) - 7 * 3_600_000);
		expect(wibMonthStart(jan1Wib + 1, -1)).toBe(Date.UTC(2025, 11, 1) - 7 * 3_600_000);
	});
});
