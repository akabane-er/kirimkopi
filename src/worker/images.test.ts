import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import app from "./index";
import { issueSession, keys, SESSION_COOKIE } from "./auth";
import { MAX_IMAGE_BYTES, sniffImage } from "./images";
import { getSetting } from "./settings";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 4, 5]);
const WEBP = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
const GIF = new TextEncoder().encode("GIF89a....");

const call = (path: string, init: RequestInit = {}) => app.request(path, init, env);
let cookie = "";
const upload = (kind: string, body: BodyInit, withSession = true) =>
	call(`/api/admin/uploads/${kind}`, {
		method: "POST",
		headers: { "content-type": "image/png", ...(withSession && { cookie: `${SESSION_COOKIE}=${cookie}` }) },
		body,
	});
const page = async () => (await call("/api/page")).json<{ avatar: string | null; cover: string | null }>();
const kvKeys = async () => (await env.IMAGES.list()).keys.map((k) => k.name);

beforeEach(async () => {
	await env.DB.batch([
		env.DB.prepare("DELETE FROM admin"),
		env.DB.prepare("DELETE FROM settings"),
		env.DB.prepare("INSERT INTO admin (id, email, password_hash) VALUES (1, 'a@b.co', 'x')"),
	]);
	for (const k of await kvKeys()) await env.IMAGES.delete(k);
	cookie = await issueSession(await keys(env), 0);
});

describe("sniffImage", () => {
	it("knows JPEG, PNG and WebP by their first bytes, and nothing else", () => {
		expect(sniffImage(JPEG)).toBe("image/jpeg");
		expect(sniffImage(PNG)).toBe("image/png");
		expect(sniffImage(WEBP)).toBe("image/webp");
		expect(sniffImage(GIF)).toBeNull();
		expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
		expect(sniffImage(new Uint8Array())).toBeNull();
	});
});

describe("POST /api/admin/uploads/:kind", () => {
	it("needs a session", async () => {
		expect((await upload("avatar", PNG, false)).status).toBe(401);
		expect(await kvKeys()).toEqual([]);
	});

	it("stores the image, and /api/page and /img serve it with long cache headers", async () => {
		const res = await upload("avatar", PNG);
		expect(res.status).toBe(201);
		const { url } = await res.json<{ url: string }>();
		expect(url).toMatch(/^\/img\/avatar-[\w-]+$/);
		expect(await page()).toMatchObject({ avatar: url, cover: null });

		const img = await call(url);
		expect(img.status).toBe(200);
		expect(img.headers.get("content-type")).toBe("image/png");
		expect(img.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
		expect(img.headers.get("x-content-type-options")).toBe("nosniff");
		expect(new Uint8Array(await img.arrayBuffer())).toEqual(PNG);
	});

	it("uses the sniffed type, not the Content-Type header", async () => {
		const { url } = await (await upload("cover", JPEG)).json<{ url: string }>();
		expect((await call(url)).headers.get("content-type")).toBe("image/jpeg");
	});

	it("rejects non-images and files over 1 MB", async () => {
		expect((await upload("avatar", GIF)).status).toBe(415);
		expect((await upload("avatar", "<html><script>alert(1)</script>")).status).toBe(415);
		const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
		big.set(PNG);
		expect((await upload("avatar", big)).status).toBe(413);
		expect(await kvKeys()).toEqual([]);
		expect(await getSetting(env.DB, "avatar")).toBeNull();
	});

	it("accepts exactly 1 MB", async () => {
		const max = new Uint8Array(MAX_IMAGE_BYTES);
		max.set(WEBP);
		expect((await upload("cover", max)).status).toBe(201);
	});

	it("deletes the old image when it's replaced", async () => {
		await upload("avatar", PNG);
		const first = await getSetting(env.DB, "avatar");
		await upload("avatar", JPEG);
		const second = await getSetting(env.DB, "avatar");
		expect(second).not.toBe(first);
		expect(await kvKeys()).toEqual([second]);
	});

	it("refuses unknown kinds", async () => {
		expect((await upload("banner", PNG)).status).toBe(404);
	});
});

describe("DELETE /api/admin/uploads/:kind", () => {
	it("removes the image and the setting", async () => {
		await upload("avatar", PNG);
		const res = await call("/api/admin/uploads/avatar", {
			method: "DELETE",
			// Browsers send Origin with every DELETE; without it hono/csrf refuses.
			headers: { cookie: `${SESSION_COOKIE}=${cookie}`, origin: "http://localhost" },
		});
		expect(res.status).toBe(204);
		expect(await page()).toMatchObject({ avatar: null, cover: null });
		expect(await kvKeys()).toEqual([]);
	});
});

describe("GET /img/:key", () => {
	it("returns 404 for a missing key", async () => {
		expect((await call("/img/avatar-nope")).status).toBe(404);
	});
});
