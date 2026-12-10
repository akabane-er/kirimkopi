import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

describe("first migration", () => {
	it("creates every table and index from the plan", async () => {
		const { results } = await env.DB.prepare(
			"SELECT type, name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE 'd1_%' AND name != '_cf_KV' ORDER BY name",
		).all<{ type: string; name: string }>();
		expect(results.map((r) => `${r.type}:${r.name}`)).toEqual([
			"table:admin",
			"table:attempts",
			"index:attempts_key_created",
			"table:settings",
			"table:tips",
			"index:tips_env_status_created",
			"index:tips_ip_created",
		]);
	});

	it("reads and writes each table", async () => {
		await env.DB.batch([
			env.DB.prepare("INSERT INTO admin (id, email, password_hash) VALUES (1, 'a@b.c', 'h')"),
			env.DB.prepare("INSERT INTO settings (key, value) VALUES ('price', '5000')"),
			env.DB.prepare(
				"INSERT INTO tips (id, env, amount, coffees, locale, status, created_at) VALUES ('kk-1', 'sandbox', 15000, 3, 'id', 'pending', 1)",
			),
			env.DB.prepare("INSERT INTO attempts (key, created_at) VALUES ('login:x', 1)"),
		]);
		expect(await env.DB.prepare("SELECT session_epoch FROM admin").first("session_epoch")).toBe(0);
		expect(await env.DB.prepare("SELECT value FROM settings WHERE key = 'price'").first("value")).toBe("5000");
		expect(await env.DB.prepare("SELECT anonymous FROM tips WHERE id = 'kk-1'").first("anonymous")).toBe(0);
		expect(await env.DB.prepare("SELECT count(*) AS n FROM attempts").first("n")).toBe(1);
	});

	it("allows only one admin row", async () => {
		await expect(
			env.DB.prepare("INSERT INTO admin (id, email, password_hash) VALUES (2, 'x@y.z', 'h')").run(),
		).rejects.toThrow(/CHECK constraint/);
	});
});

describe("IMAGES binding", () => {
	it("stores and reads back bytes", async () => {
		await env.IMAGES.put("avatar", new Uint8Array([1, 2, 3]));
		expect(new Uint8Array((await env.IMAGES.get("avatar", "arrayBuffer"))!)).toEqual(new Uint8Array([1, 2, 3]));
	});
});
