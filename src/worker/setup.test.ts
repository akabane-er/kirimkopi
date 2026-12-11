import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import app from "./index";
import { SESSION_COOKIE } from "./auth";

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
	await env.DB.batch([env.DB.prepare("DELETE FROM attempts"), env.DB.prepare("DELETE FROM admin")]);
});

describe("GET /api/setup/status", () => {
	it("reports whether an admin exists and whether this visitor is logged in", async () => {
		expect(await (await call("/api/setup/status")).json()).toEqual({ admin: false, session: false });
		const cookie = sessionFrom(await claim(GOOD));
		expect(await (await call("/api/setup/status")).json()).toEqual({ admin: true, session: false });
		expect(await (await call("/api/setup/status", withCookie(cookie))).json()).toEqual({ admin: true, session: true });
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
