import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import app from "./index";
import { putSetting } from "./settings";
import { DEFAULT_PROFILE } from "../shared/profile";

const page = async () => (await app.request("/api/page", {}, env)).text();

beforeEach(async () => {
	await env.DB.prepare("DELETE FROM settings").run();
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
