import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import app from "./index";
import { issueSession, keys, SESSION_COOKIE } from "./auth";
import { decrypt } from "./crypto";
import { getSetting, putSetting } from "./settings";

const SANDBOX = { mode: "sandbox", serverKey: "SB-Mid-server-abc", clientKey: "SB-Mid-client-abc" };
const PRODUCTION = { mode: "production", serverKey: "Mid-server-live", clientKey: "Mid-client-live" };

const send = async (method: string, path: string, body?: object, session = true) =>
	app.request(
		`/api/admin/integrations/midtrans${path}`,
		{
			method,
			headers: {
				"content-type": "application/json",
				...(session && { cookie: `${SESSION_COOKIE}=${await issueSession(await keys(env), 0)}` }),
			},
			body: body && JSON.stringify(body),
		},
		env,
	);
const card = async () => (await send("GET", "")).json();
const midtransAnswers = (status: number) => vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json({}, { status }));

beforeEach(async () => {
	await env.DB.batch([
		env.DB.prepare("DELETE FROM settings"),
		env.DB.prepare("DELETE FROM admin"),
		env.DB.prepare("INSERT INTO admin (id, email, password_hash, session_epoch) VALUES (1, 'a@b.co', 'x', 0)"),
	]);
});
afterEach(() => vi.restoreAllMocks());

describe("/api/admin/integrations/midtrans", () => {
	it("needs a session for every route", async () => {
		for (const [method, path] of [["GET", ""], ["PUT", ""], ["DELETE", ""], ["POST", "/test"]])
			expect((await send(method, path, method === "GET" ? undefined : SANDBOX, false)).status).toBe(401);
	});

	it("switches sandbox to production and back without a redeploy, never showing the server key", async () => {
		expect(await card()).toEqual({ mode: null, clientKey: null, lastTestedAt: null, lastWebhookAt: null });
		expect((await send("PUT", "", SANDBOX)).status).toBe(200);
		expect(await card()).toMatchObject({ mode: "sandbox", clientKey: SANDBOX.clientKey });

		expect((await send("PUT", "", PRODUCTION)).status).toBe(200);
		const text = await (await send("GET", "")).text();
		expect(JSON.parse(text)).toMatchObject({ mode: "production", clientKey: PRODUCTION.clientKey });
		expect(text).not.toContain("server");
		expect(JSON.parse(await (await app.request("/api/page", {}, env)).text()).tipping).toMatchObject({ mode: "production" });
		const saved = (await getSetting(env.DB, "midtrans"))!;
		expect(await decrypt((await keys(env)).serverKey, saved.server_key_enc)).toBe(PRODUCTION.serverKey);

		expect((await send("PUT", "", SANDBOX)).status).toBe(200);
		expect(await card()).toMatchObject({ mode: "sandbox" });
	});

	it("uses the setup checks", async () => {
		const res = await send("PUT", "", { ...SANDBOX, clientKey: "Mid-server-xyz" });
		expect(await res.json()).toEqual({ error: "invalid", fields: ["clientKey"] });
		expect(await getSetting(env.DB, "midtrans")).toBeNull();
	});

	it("tests typed keys, or the stored keys and records when they passed", async () => {
		const fetch = midtransAnswers(404);
		expect(await (await send("POST", "/test", PRODUCTION)).json()).toEqual({ result: "ok" });
		expect(String(fetch.mock.calls[0][0])).toMatch(/^https:\/\/api\.midtrans\.com\//);
		expect((await send("POST", "/test", {})).status).toBe(409); // nothing stored yet

		await send("PUT", "", SANDBOX);
		const res = await (await send("POST", "/test")).json<{ result: string; at: number }>();
		expect(res.result).toBe("ok");
		expect(new Request(...(fetch.mock.calls[1] as [RequestInfo, RequestInit])).headers.get("authorization")).toBe(
			`Basic ${btoa(`${SANDBOX.serverKey}:`)}`,
		);
		expect(await card()).toMatchObject({ lastTestedAt: res.at });

		vi.restoreAllMocks();
		midtransAnswers(401);
		expect(await (await send("POST", "/test")).json()).toEqual({ result: "unauthorized" });
		expect(await card()).toMatchObject({ lastTestedAt: res.at });

		await send("PUT", "", SANDBOX); // new keys need a new test
		expect(await card()).toMatchObject({ lastTestedAt: null });
	});

	it("disconnects: the keys are gone and the page stops accepting tips", async () => {
		await send("PUT", "", SANDBOX);
		await putSetting(env.DB, "last_webhook_at", 1234);
		expect((await send("DELETE", "")).status).toBe(200);
		expect(await getSetting(env.DB, "midtrans")).toBeNull();
		expect(await card()).toEqual({ mode: null, clientKey: null, lastTestedAt: null, lastWebhookAt: 1234 });
		expect(JSON.parse(await (await app.request("/api/page", {}, env)).text()).tipping.acceptingTips).toBe(false);
	});
});
