import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import app from "./index";
import { issueSession, keys, SESSION_COOKIE, SESSION_MAX_AGE } from "./auth";
import { hashPassword } from "./crypto";

const EMAIL = "sekar@example.com";
const PASSWORD = "kopi-susu-gula-aren";

const call = (path: string, init: RequestInit = {}) => app.request(path, init, env);
const JSON_HEADERS = { "content-type": "application/json" };
const login = (email: string, password: string) =>
	call("/api/admin/login", {
		method: "POST",
		headers: JSON_HEADERS,
		body: JSON.stringify({ email, password }),
	});
const account = (cookie?: string) =>
	call("/api/admin/account", cookie ? { headers: { cookie: `${SESSION_COOKIE}=${cookie}` } } : {});
/** The session value from a Set-Cookie header. */
const sessionFrom = (res: Response) => res.headers.get("set-cookie")!.match(/kk_session=([^;]*)/)![1];

beforeEach(async () => {
	// 1,000 iterations keeps the tests fast; the count is read from the stored hash.
	const hash = await hashPassword((await keys(env)).password, PASSWORD, 1_000);
	await env.DB.batch([
		env.DB.prepare("DELETE FROM attempts"),
		env.DB.prepare("DELETE FROM admin"),
		env.DB.prepare("INSERT INTO admin (id, email, password_hash) VALUES (1, ?, ?)").bind(EMAIL, hash),
	]);
});

describe("admin routes need a session", () => {
	it("returns 401 without a cookie, and for unknown admin paths", async () => {
		expect((await account()).status).toBe(401);
		expect((await call("/api/admin/nope")).status).toBe(401);
	});

	it("returns 401 for a tampered or expired cookie", async () => {
		const k = await keys(env);
		const good = await issueSession(k, 0);
		expect((await account(good)).status).toBe(200);
		expect((await account(good.replace("v1.0.", "v1.1."))).status).toBe(401);
		expect((await account(`${good}x`)).status).toBe(401);
		expect((await account("garbage")).status).toBe(401);
		const old = await issueSession(k, 0, Date.now() - (SESSION_MAX_AGE + 60) * 1000);
		expect((await account(old)).status).toBe(401);
	});

	it("rejects old cookies once session_epoch is bumped", async () => {
		const cookie = sessionFrom(await login(EMAIL, PASSWORD));
		expect((await account(cookie)).status).toBe(200);
		await env.DB.prepare("UPDATE admin SET session_epoch = session_epoch + 1").run();
		expect((await account(cookie)).status).toBe(401);
	});
});

describe("POST /api/admin/login", () => {
	it("sets an HttpOnly, Secure, SameSite=Strict cookie that opens admin routes", async () => {
		const res = await login(" Sekar@Example.com ", PASSWORD);
		expect(res.status).toBe(200);
		const setCookie = res.headers.get("set-cookie")!;
		expect(setCookie).toMatch(/HttpOnly/);
		expect(setCookie).toMatch(/Secure/);
		expect(setCookie).toMatch(/SameSite=Strict/);
		expect(setCookie).toMatch(/Path=\/api/);
		expect(await (await account(sessionFrom(res))).json()).toEqual({ email: EMAIL });
	});

	it("counts down attempts, then locks for 15 minutes on the 5th failure", async () => {
		for (const left of [4, 3, 2, 1]) {
			const res = await login(EMAIL, "wrong");
			expect(res.status).toBe(401);
			expect(await res.json()).toEqual({ error: "invalid_credentials", attemptsLeft: left });
		}
		const locked = await login("other@example.com", PASSWORD);
		expect(locked.status).toBe(429);
		expect(await locked.json()).toEqual({ error: "rate_limited", retryAfterSeconds: 900 });
		// Even the right password is refused while locked.
		expect((await login(EMAIL, PASSWORD)).status).toBe(429);
	});

	it("clears the failures after a successful login", async () => {
		await login(EMAIL, "wrong");
		await login(EMAIL, "wrong");
		expect((await login(EMAIL, PASSWORD)).status).toBe(200);
		expect(await (await login(EMAIL, "wrong")).json()).toMatchObject({ attemptsLeft: 4 });
	});

	it("refuses a wrong email with the right password", async () => {
		expect((await login("someone@example.com", PASSWORD)).status).toBe(401);
	});

	it("returns 400 for a malformed body", async () => {
		expect((await call("/api/admin/login", { method: "POST", headers: JSON_HEADERS, body: "{" })).status).toBe(400);
		expect((await call("/api/admin/login", { method: "POST", headers: JSON_HEADERS, body: '{"email":1}' })).status).toBe(400);
	});

	it("refuses a cross-site form post", async () => {
		const res = await call("/api/admin/login", {
			method: "POST",
			headers: { "content-type": "text/plain", origin: "https://evil.example" },
			body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
		});
		expect(res.status).toBe(403);
	});
});

describe("POST /api/admin/logout", () => {
	it("expires the cookie, even without a session", async () => {
		const res = await call("/api/admin/logout", { method: "POST", headers: JSON_HEADERS });
		expect(res.status).toBe(204);
		expect(res.headers.get("set-cookie")).toMatch(/kk_session=;.*Max-Age=0/);
	});
});

describe("PUT /api/admin/account", () => {
	const put = (cookie: string, body: unknown) =>
		call("/api/admin/account", {
			method: "PUT",
			headers: { ...JSON_HEADERS, cookie: `${SESSION_COOKIE}=${cookie}` },
			body: JSON.stringify(body),
		});

	it("needs a session", async () => {
		const res = await call("/api/admin/account", { method: "PUT", headers: JSON_HEADERS, body: "{}" });
		expect(res.status).toBe(401);
	});

	it("changes the password, keeps this session and logs out the others", async () => {
		const mine = sessionFrom(await login(EMAIL, PASSWORD));
		const other = sessionFrom(await login(EMAIL, PASSWORD));
		const res = await put(mine, { email: EMAIL, password: "kopi-tubruk-panas", currentPassword: PASSWORD });
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ email: EMAIL, loggedOutOthers: true });

		expect((await account(other)).status).toBe(401);
		expect((await account(mine)).status).toBe(401); // the old cookie value is dead too...
		expect((await account(sessionFrom(res))).status).toBe(200); // ...but the response re-issued it
		expect((await login(EMAIL, PASSWORD)).status).toBe(401);
		expect((await login(EMAIL, "kopi-tubruk-panas")).status).toBe(200);
	});

	it("changes only the email when the new password is blank, without logging anyone out", async () => {
		const mine = sessionFrom(await login(EMAIL, PASSWORD));
		const other = sessionFrom(await login(EMAIL, PASSWORD));
		const res = await put(mine, { email: " Ayu@Example.com ", password: "", currentPassword: PASSWORD });
		expect(await res.json()).toEqual({ email: "ayu@example.com", loggedOutOthers: false });
		expect(res.headers.get("set-cookie")).toBeNull();
		expect(await (await account(other)).json()).toEqual({ email: "ayu@example.com" });
		expect((await login("ayu@example.com", PASSWORD)).status).toBe(200);
	});

	it("changes nothing with a wrong current password, and counts it as a failed login", async () => {
		const mine = sessionFrom(await login(EMAIL, PASSWORD));
		const res = await put(mine, { email: "x@example.com", password: "kopi-tubruk-panas", currentPassword: "nope" });
		expect(res.status).toBe(403);
		expect(await res.json()).toEqual({ error: "wrong_password", attemptsLeft: 4 });
		expect(await (await account(mine)).json()).toEqual({ email: EMAIL });
		for (let i = 0; i < 3; i++) await put(mine, { email: EMAIL, currentPassword: "nope" });
		expect((await put(mine, { email: EMAIL, currentPassword: "nope" })).status).toBe(429);
		expect((await put(mine, { email: EMAIL, currentPassword: PASSWORD })).status).toBe(429);
	});

	it("lists every invalid field", async () => {
		const mine = sessionFrom(await login(EMAIL, PASSWORD));
		const res = await put(mine, { email: "nope", password: "kopi" });
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ error: "invalid", fields: ["email", "password", "currentPassword"] });
	});
});
