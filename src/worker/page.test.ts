import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import app from "./index";
import { issueSession, keys, SESSION_COOKIE } from "./auth";
import { getSetting, putSetting } from "./settings";
import { DEFAULT_PROFILE } from "../shared/profile";

const page = async () => (await app.request("/api/page", {}, env)).text();

beforeEach(async () => {
	await env.DB.batch([
		env.DB.prepare("DELETE FROM settings"),
		env.DB.prepare("DELETE FROM admin"),
		env.DB.prepare("INSERT INTO admin (id, email, password_hash, session_epoch) VALUES (1, 'a@b.co', 'x', 0)"),
	]);
});

describe("GET /api/page", () => {
	it("is not accepting tips before setup", async () => {
		expect(JSON.parse(await page())).toEqual({
			profile: null,
			avatar: null,
			cover: null,
			tipping: { acceptingTips: false, mode: null, clientKey: null },
		});
	});

	it("needs both the profile and Midtrans to accept tips", async () => {
		const profile = { ...DEFAULT_PROFILE, name: "Sekar Ayu", price: 7_000 };
		await putSetting(env.DB, "profile", profile);
		expect(JSON.parse(await page()).tipping.acceptingTips).toBe(false);

		await putSetting(env.DB, "midtrans", { mode: "sandbox", server_key_enc: "SECRET-BLOB", client_key: "SB-Mid-client-abc" });
		const body = await page();
		expect(JSON.parse(body)).toMatchObject({
			profile,
			tipping: { acceptingTips: true, mode: "sandbox", clientKey: "SB-Mid-client-abc" },
		});
		expect(body).not.toContain("SECRET-BLOB");
	});
});

describe("PUT /api/admin/profile", () => {
	const SAVED = { ...DEFAULT_PROFILE, name: "Sekar Ayu", price: 7_000 };
	const put = async (body: object, session = true) =>
		app.request(
			"/api/admin/profile",
			{
				method: "PUT",
				headers: {
					"content-type": "application/json",
					...(session && { cookie: `${SESSION_COOKIE}=${await issueSession(await keys(env), 0)}` }),
				},
				body: JSON.stringify(body),
			},
			env,
		);

	it("needs a session", async () => {
		expect((await put(SAVED, false)).status).toBe(401);
	});

	it("saves links, contact and the credit switch, and the page shows them", async () => {
		const res = await put({
			...SAVED,
			links: [
				{ type: "instagram", url: " https://instagram.com/sekarayu " },
				{ type: "website", url: "" },
				{ type: "bogus", url: "https://warungbutini.example" },
			],
			legalName: "Sekar Ayu Pramesti",
			email: "halo@sekarayu.example",
			whatsapp: "+62 812-3456-7890",
			city: "Yogyakarta",
			credit: false,
		});
		expect(res.status).toBe(200);
		const want = {
			...SAVED,
			links: [
				{ type: "instagram", url: "https://instagram.com/sekarayu" },
				{ type: "other", url: "https://warungbutini.example" },
			],
			legalName: "Sekar Ayu Pramesti",
			email: "halo@sekarayu.example",
			whatsapp: "+62 812-3456-7890",
			city: "Yogyakarta",
			credit: false,
		};
		expect(await getSetting(env.DB, "profile")).toEqual(want);
		expect(JSON.parse(await page()).profile).toEqual(want);
	});

	it("refuses bad links and contact fields, naming the row as sent", async () => {
		await putSetting(env.DB, "profile", SAVED);
		const fields = async (body: object) => (await (await put({ ...SAVED, ...body })).json<{ fields: string[] }>()).fields;
		const links = [
			{ type: "website", url: "" },
			{ type: "website", url: "http://warungbutini.example" },
			{ type: "website", url: "javascript:alert(1)" },
			{ type: "website", url: "https://ok.example" },
		];
		expect(await fields({ links })).toEqual(["links.1", "links.2"]);
		const nine = Array.from({ length: 9 }, (_, i) => ({ type: "x", url: `https://x.com/${i}` }));
		expect(await fields({ links: nine })).toEqual(["links"]);
		expect(await fields({ email: "nope", whatsapp: "call me", legalName: "x".repeat(101), name: "" })).toEqual([
			"name",
			"legalName",
			"email",
			"whatsapp",
		]);
		expect(await getSetting(env.DB, "profile")).toEqual(SAVED);
	});

	it("fills defaults into a profile saved before these fields existed", async () => {
		await putSetting(env.DB, "profile", { name: "Old", bio: "", accent: "#b4532a", price: 5_000, locale: "id" } as never);
		expect(JSON.parse(await page()).profile).toEqual({ ...DEFAULT_PROFILE, name: "Old" });
	});
});
