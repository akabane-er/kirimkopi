import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import app from "./index";
import { issueSession, keys, SESSION_COOKIE } from "./auth";
import { csvCell, wibDay } from "./history";
import { putSetting } from "./settings";
import { ulid } from "./tips";

const get = async (path: string, session = true) =>
	app.request(path, { headers: session ? { cookie: `${SESSION_COOKIE}=${await issueSession(await keys(env), 0)}` } : {} }, env);
const list = async (query = "") => (await get(`/api/admin/tips${query}`)).json<{ total: number; tips: { id: string; name: string; status: string }[]; next: string | null }>();

const NOV6 = Date.UTC(2026, 10, 6) - 7 * 3_600_000; // 2026-11-06 00:00 WIB
const addTip = (row: { env?: string; name: string | null; status: string; at: number; message?: string | null; amount?: number }) =>
	env.DB.prepare(
		`INSERT INTO tips (id, env, amount, coffees, name, anonymous, message, locale, status, midtrans_tx_id, created_at, paid_at)
		VALUES (?, ?, ?, 3, ?, ?, ?, 'id', ?, ?, ?, ?)`,
	)
		.bind(
			`kk-${ulid(row.at)}`,
			row.env ?? "sandbox",
			row.amount ?? 15_000,
			row.name,
			row.name === null ? 1 : 0,
			row.message ?? null,
			row.status,
			row.status === "paid" ? "tx-1" : null,
			row.at,
			row.status === "paid" || row.status === "refunded" ? row.at + 60_000 : null,
		)
		.run();

beforeEach(async () => {
	await env.DB.batch([
		env.DB.prepare("DELETE FROM admin"),
		env.DB.prepare("DELETE FROM settings"),
		env.DB.prepare("DELETE FROM tips"),
		env.DB.prepare("INSERT INTO admin (id, email, password_hash) VALUES (1, 'a@b.co', 'x')"),
	]);
	await putSetting(env.DB, "midtrans", { mode: "sandbox", server_key_enc: "x", client_key: "c" });
});

describe("GET /api/admin/tips", () => {
	beforeEach(async () => {
		await addTip({ name: "Dewi", status: "paid", at: NOV6 + 19 * 3_600_000 }); // 6 Nov 19:00 WIB
		await addTip({ name: "Malam", status: "paid", at: NOV6 - 1 }); // 5 Nov 23:59:59 WIB
		await addTip({ name: "Lama", status: "pending", at: NOV6 }); // long past the QRIS expiry
		await addTip({ name: "Baru", status: "pending", at: Date.now() - 1000 });
		await addTip({ env: "production", name: "Prod", status: "paid", at: NOV6 });
	});

	it("needs a session", async () => {
		expect((await get("/api/admin/tips", false)).status).toBe(401);
	});

	it("lists the current mode's tips, newest first, with stale pending ones as expired", async () => {
		const body = await list();
		expect(body.total).toBe(4);
		expect(body.tips.map((t) => [t.name, t.status])).toEqual([
			["Baru", "pending"],
			["Dewi", "paid"],
			["Lama", "expired"],
			["Malam", "paid"],
		]);
		expect(body.next).toBeNull();
	});

	it("filters by status, using the shown status", async () => {
		expect((await list("?status=pending")).tips.map((t) => t.name)).toEqual(["Baru"]);
		expect((await list("?status=expired")).tips.map((t) => t.name)).toEqual(["Lama"]);
	});

	it("filters by whole WIB days, both ends included", async () => {
		const body = await list("?from=2026-11-06&to=2026-11-06");
		expect(body.tips.map((t) => t.name)).toEqual(["Dewi", "Lama"]);
		expect((await list("?to=2026-11-05")).tips.map((t) => t.name)).toEqual(["Malam"]);
	});

	it("pages with a cursor", async () => {
		for (let i = 0; i < 50; i++) await addTip({ name: `t${i}`, status: "paid", at: NOV6 - 86_400_000 - i * 1000 });
		const first = await list();
		expect(first.tips).toHaveLength(50);
		expect(first.total).toBe(54);
		const second = await list(`?before=${first.next}`);
		expect(second.tips).toHaveLength(4);
		expect(second.next).toBeNull();
		expect(new Set([...first.tips, ...second.tips].map((t) => t.id)).size).toBe(54);
	});

	it("rejects malformed filters", async () => {
		const res = await get("/api/admin/tips?status=lunas&from=2026-02-30&to=nope");
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ error: "invalid", fields: ["from", "to", "status"] });
	});
});

describe("GET /api/admin/tips/export.csv", () => {
	it("exports paid and refunded tips with every field, quoted so a spreadsheet reads it cleanly", async () => {
		await addTip({ name: 'Budi, "si kopi"', status: "paid", at: NOV6 + 19 * 3_600_000 + 5 * 60_000, message: "Baris satu,\nbaris dua 🎉" });
		await addTip({ name: null, status: "refunded", at: NOV6 + 20 * 3_600_000, message: "=HYPERLINK(\"http://x\")", amount: 180_000 });
		await addTip({ name: "Gagal", status: "failed", at: NOV6 });
		await addTip({ env: "production", name: "Prod", status: "paid", at: NOV6 });

		const res = await get("/api/admin/tips/export.csv?from=2026-11-01&to=2026-11-06");
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
		expect(res.headers.get("content-disposition")).toBe('attachment; filename="kirimkopi-tips-2026-11-01-to-2026-11-06.csv"');
		const ids = (await env.DB.prepare("SELECT id FROM tips WHERE env = 'sandbox' AND status IN ('paid','refunded') ORDER BY id").all<{ id: string }>()).results.map((r) => r.id);
		expect(await res.text()).toBe(
			"﻿" +
				"order_id,created_at_wib,paid_at_wib,status,amount_idr,coffees,name,anonymous,message,locale,midtrans_transaction_id,mode\r\n" +
				`${ids[0]},2026-11-06 19:05:00,2026-11-06 19:06:00,paid,15000,3,"Budi, ""si kopi""",no,"Baris satu,\nbaris dua 🎉",id,tx-1,sandbox\r\n` +
				`${ids[1]},2026-11-06 20:00:00,2026-11-06 20:01:00,refunded,180000,3,,yes,"'=HYPERLINK(""http://x"")",id,,sandbox\r\n`,
		);
	});

	it("names an open range after today", async () => {
		const res = await get("/api/admin/tips/export.csv");
		expect(res.headers.get("content-disposition")).toMatch(/filename="kirimkopi-tips-start-to-\d{4}-\d\d-\d\d\.csv"/);
		expect((await res.text()).split("\r\n")).toHaveLength(2); // header and the final line break
	});
});

describe("helpers", () => {
	it("csvCell quotes only when needed and defuses formulas", () => {
		expect(csvCell("Dewi")).toBe("Dewi");
		expect(csvCell(15000)).toBe("15000");
		expect(csvCell(null)).toBe("");
		expect(csvCell("a\rb")).toBe('"a\rb"');
		expect(csvCell("+62 812")).toBe("'+62 812");
		expect(csvCell("@me, hi")).toBe(`"'@me, hi"`);
	});

	it("wibDay is WIB midnight and rejects impossible dates", () => {
		expect(wibDay("2026-11-06")).toBe(NOV6);
		expect(wibDay("2026-02-30")).toBeNull();
		expect(wibDay("6/11/2026")).toBeNull();
	});
});
