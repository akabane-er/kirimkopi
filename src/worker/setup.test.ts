import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import app from "./index";
import { keys, SESSION_COOKIE } from "./auth";
import { decrypt } from "./crypto";
import { getSetting, putSetting } from "./settings";
import { DEFAULT_PROFILE } from "../shared/profile";

const SECRET = env.KIRIMKOPI_SECRET;
const GOOD = { secret: SECRET, email: " Sekar@Example.com ", password: "kopi-susu-gula-aren" };
const JSON_HEADERS = { "content-type": "application/json" };

const call = (path: string, init: RequestInit = {}) => app.request(path, init, env);
const claim = (body: object) =>
	call("/api/setup/admin", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) });
const sessionFrom = (res: Response) => res.headers.get("set-cookie")!.match(/kk_session=([^;]*)/)![1];
const withCookie = (cookie: string) => ({ headers: { cookie: `${SESSION_COOKIE}=${cookie}` } });
const login = (password: string) =>
	call("/api/admin/login", {
		method: "POST",
		headers: JSON_HEADERS,
		body: JSON.stringify({ email: "sekar@example.com", password }),
	});

beforeEach(async () => {
	await env.DB.batch([
		env.DB.prepare("DELETE FROM attempts"),
		env.DB.prepare("DELETE FROM admin"),
		env.DB.prepare("DELETE FROM settings"),
	]);
});
afterEach(() => vi.restoreAllMocks());

describe("GET /api/setup/status", () => {
	it("reports whether an admin exists and whether this visitor is logged in", async () => {
		const status = async (init?: RequestInit) => (await call("/api/setup/status", init)).json();
		const rest = { midtrans: null, done: false };
		expect(await status()).toEqual({ admin: false, session: false, ...rest });
		const cookie = sessionFrom(await claim(GOOD));
		expect(await status()).toEqual({ admin: true, session: false, ...rest });
		expect(await status(withCookie(cookie))).toEqual({ admin: true, session: true, ...rest });
	});
});

describe("POST /api/setup/admin", () => {
	it("creates the admin, logs them in, and stores the email lowercased", async () => {
		const res = await claim(GOOD);
		expect(res.status).toBe(201);
		const account = await call("/api/admin/account", withCookie(sessionFrom(res)));
		expect(await account.json()).toEqual({ email: "sekar@example.com" });
		expect((await login(GOOD.password)).status).toBe(200);
	});

	it("can't run twice", async () => {
		expect((await claim(GOOD)).status).toBe(201);
		const again = await claim({ ...GOOD, email: "attacker@example.com" });
		expect(again.status).toBe(409);
		expect(await env.DB.prepare("SELECT email FROM admin").first("email")).toBe("sekar@example.com");
	});

	it("rate limits wrong secrets: 5 failures lock for 15 minutes", async () => {
		for (const left of [4, 3, 2, 1]) {
			const res = await claim({ ...GOOD, secret: "wrong" });
			expect(res.status).toBe(403);
			expect(await res.json()).toEqual({ error: "wrong_secret", attemptsLeft: left });
		}
		const locked = await claim({ ...GOOD, secret: "wrong" });
		expect(locked.status).toBe(429);
		expect(await locked.json()).toEqual({ error: "rate_limited", retryAfterSeconds: 900 });
		// Even the right secret is refused while locked, and nothing is created.
		expect((await claim(GOOD)).status).toBe(429);
		expect(await env.DB.prepare("SELECT count(*) AS n FROM admin").first("n")).toBe(0);
	});

	it("rejects bad fields without counting an attempt", async () => {
		const res = await claim({ secret: "", email: "sekar@example", password: "kopi123" });
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ error: "invalid", fields: ["secret", "email", "password"] });
		expect((await call("/api/setup/admin", { method: "POST", headers: JSON_HEADERS, body: "{" })).status).toBe(400);
		expect(await env.DB.prepare("SELECT count(*) AS n FROM attempts").first("n")).toBe(0);
	});

	it("doesn't revive old sessions after a DELETE FROM admin reset", async () => {
		const old = sessionFrom(await claim(GOOD));
		await env.DB.prepare("DELETE FROM admin").run();
		const fresh = sessionFrom(await claim({ ...GOOD, password: "a-new-password" }));
		expect((await call("/api/admin/account", withCookie(old))).status).toBe(401);
		expect((await call("/api/admin/account", withCookie(fresh))).status).toBe(200);
	});
});

describe("step 2: Midtrans", () => {
	const SERVER_KEY = "SB-Mid-server-abcdefghijklmnop";
	const KEYS = { mode: "sandbox", serverKey: ` ${SERVER_KEY} `, clientKey: "SB-Mid-client-1234567890" };
	const send = (method: string, path: string, cookie: string | null, body: object) =>
		call(path, {
			method,
			headers: { ...JSON_HEADERS, ...(cookie && withCookie(cookie).headers) },
			body: JSON.stringify(body),
		});
	const loggedIn = async () => sessionFrom(await claim(GOOD));
	/** Answers every fetch with `status` and `body`, and records the requests. */
	const midtransAnswers = (status: number, body: object = {}) =>
		vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json(body, { status }));

	it("needs a session, and closes once setup is done", async () => {
		const cookie = await loggedIn();
		expect((await send("PUT", "/api/setup/midtrans", null, KEYS)).status).toBe(401);
		expect((await send("POST", "/api/setup/midtrans/test", null, KEYS)).status).toBe(401);
		await putSetting(env.DB, "setup_done", true);
		expect((await send("PUT", "/api/setup/midtrans", cookie, KEYS)).status).toBe(409);
		expect((await send("POST", "/api/setup/midtrans/test", cookie, KEYS)).status).toBe(409);
	});

	it("passes valid keys: Midtrans says the made-up order doesn't exist", async () => {
		const cookie = await loggedIn();
		const fetch = midtransAnswers(404, { status_code: "404", status_message: "Transaction doesn't exist." });
		const res = await send("POST", "/api/setup/midtrans/test", cookie, KEYS);
		expect(await res.json()).toEqual({ result: "ok" });
		const req = new Request(...(fetch.mock.calls[0] as [RequestInfo, RequestInit]));
		expect(req.url).toMatch(/^https:\/\/api\.sandbox\.midtrans\.com\/v2\/kk-test-[\w-]+\/status$/);
		expect(req.headers.get("authorization")).toBe(`Basic ${btoa(`${SERVER_KEY}:`)}`);
	});

	it("uses the production host in production mode", async () => {
		const cookie = await loggedIn();
		const fetch = midtransAnswers(404);
		await send("POST", "/api/setup/midtrans/test", cookie, { ...KEYS, mode: "production" });
		expect(String(fetch.mock.calls[0][0])).toMatch(/^https:\/\/api\.midtrans\.com\//);
	});

	it("fails bad keys, and reports Midtrans being down separately", async () => {
		const cookie = await loggedIn();
		const result = async () => (await (await send("POST", "/api/setup/midtrans/test", cookie, KEYS)).json<{ result: string }>()).result;
		midtransAnswers(401, { error: "Unauthorized" });
		expect(await result()).toBe("unauthorized");
		vi.restoreAllMocks();
		midtransAnswers(200, { status_code: "401", status_message: "Unknown Merchant server_key/id" });
		expect(await result()).toBe("unauthorized");
		vi.restoreAllMocks();
		midtransAnswers(200, { status_code: "404" });
		expect(await result()).toBe("ok");
		vi.restoreAllMocks();
		midtransAnswers(503);
		expect(await result()).toBe("unreachable");
		vi.restoreAllMocks();
		vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("network down"));
		expect(await result()).toBe("unreachable");
	});

	it("saves the mode and client key, and the server key only encrypted", async () => {
		const cookie = await loggedIn();
		const res = await send("PUT", "/api/setup/midtrans", cookie, KEYS);
		expect(await res.json()).toEqual({ ok: true });
		const saved = (await getSetting(env.DB, "midtrans"))!;
		expect(saved).toMatchObject({ mode: "sandbox", client_key: KEYS.clientKey });
		expect(JSON.stringify(saved)).not.toContain(SERVER_KEY);
		expect(await decrypt((await keys(env)).serverKey, saved.server_key_enc)).toBe(SERVER_KEY);
		const status = await (await call("/api/setup/status", withCookie(cookie))).text();
		expect(JSON.parse(status)).toMatchObject({ midtrans: "sandbox" });
		expect(status).not.toContain("server");
	});

	it("rejects a server key in the client key field, and a missing mode or server key", async () => {
		const cookie = await loggedIn();
		const res = await send("PUT", "/api/setup/midtrans", cookie, { ...KEYS, clientKey: "Mid-server-xyz" });
		expect(await res.json()).toEqual({ error: "invalid", fields: ["clientKey"] });
		const bad = await send("PUT", "/api/setup/midtrans", cookie, { mode: "live", serverKey: " " });
		expect(await bad.json()).toEqual({ error: "invalid", fields: ["mode", "serverKey", "clientKey"] });
		expect(await getSetting(env.DB, "midtrans")).toBeNull();
	});
});

describe("step 3: profile", () => {
	const PROFILE = { name: " Sekar Ayu ", bio: "Ilustrator.", accent: "#2F7A4F", price: 15_000, locale: "en" };
	const put = (cookie: string | null, body: object) =>
		call("/api/setup/profile", {
			method: "PUT",
			headers: { ...JSON_HEADERS, ...(cookie && withCookie(cookie).headers) },
			body: JSON.stringify(body),
		});

	it("needs a session", async () => {
		await claim(GOOD);
		expect((await put(null, PROFILE)).status).toBe(401);
	});

	it("saves the profile normalised, finishes setup, and then closes", async () => {
		const cookie = sessionFrom(await claim(GOOD));
		expect((await put(cookie, PROFILE)).status).toBe(200);
		expect(await getSetting(env.DB, "profile")).toEqual({
			...DEFAULT_PROFILE,
			name: "Sekar Ayu",
			bio: "Ilustrator.",
			accent: "#2f7a4f",
			price: 15_000,
			locale: "en",
		});
		expect(await (await call("/api/setup/status", withCookie(cookie))).json()).toMatchObject({ done: true });
		expect((await put(cookie, PROFILE)).status).toBe(409);
	});

	it("checks every field, and keeps setup open when one is wrong", async () => {
		const cookie = sessionFrom(await claim(GOOD));
		const fields = async (body: object) => (await (await put(cookie, body)).json<{ fields: string[] }>()).fields;
		expect(await fields({})).toEqual(["name", "accent", "price", "locale"]);
		expect(await fields({ ...PROFILE, name: "creator" })).toEqual(["name"]);
		expect(await fields({ ...PROFILE, name: "x".repeat(51) })).toEqual(["name"]);
		expect(await fields({ ...PROFILE, bio: "x".repeat(501) })).toEqual(["bio"]);
		expect(await fields({ ...PROFILE, accent: "red" })).toEqual(["accent"]);
		for (const price of [4_999, 1_000_001, 5_000.5, "5000"]) expect(await fields({ ...PROFILE, price })).toEqual(["price"]);
		expect(await fields({ ...PROFILE, locale: "fr" })).toEqual(["locale"]);
		expect((await put(cookie, { ...PROFILE, price: 5_000 })).status).toBe(200);
		expect((await put(cookie, { ...PROFILE, price: 1_000_000 })).status).toBe(409); // already done
	});
});
