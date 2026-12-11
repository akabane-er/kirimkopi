// Avatar and cover images in Workers KV. The browser shrinks them first; the Worker only checks and stores.
import { Hono } from "hono";
import { getSetting, putSetting } from "./settings";

export const MAX_IMAGE_BYTES = 1024 * 1024;
export type ImageKind = "avatar" | "cover";

/** The type from the file's first bytes; the Content-Type header isn't trusted. */
export function sniffImage(b: Uint8Array): string | null {
	const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
	if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
	if (ascii(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
	if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
	return null;
}

export const imageUrl = (key: string | null) => (key ? `/img/${key}` : null);

/** Mounted under /api/admin, so it needs a session. Body: the image bytes. */
export const uploads = new Hono<{ Bindings: Env }>();

uploads.post("/uploads/:kind{avatar|cover}", async (c) => {
	const kind = c.req.param("kind") as ImageKind;
	if (Number(c.req.header("content-length") ?? 0) > MAX_IMAGE_BYTES) return c.json({ error: "too_large" }, 413);
	const bytes = new Uint8Array(await c.req.arrayBuffer());
	if (bytes.length > MAX_IMAGE_BYTES) return c.json({ error: "too_large" }, 413);
	const type = sniffImage(bytes);
	if (!type) return c.json({ error: "unsupported_type" }, 415);

	// A new key per upload, so /img responses can be cached forever.
	const key = `${kind}-${crypto.randomUUID()}`;
	await c.env.IMAGES.put(key, bytes, { metadata: { type } });
	const old = await getSetting(c.env.DB, kind);
	await putSetting(c.env.DB, kind, key);
	if (old) await c.env.IMAGES.delete(old);
	return c.json({ url: imageUrl(key) }, 201);
});

uploads.delete("/uploads/:kind{avatar|cover}", async (c) => {
	const kind = c.req.param("kind") as ImageKind;
	const old = await getSetting(c.env.DB, kind);
	await c.env.DB.prepare("DELETE FROM settings WHERE key = ?").bind(kind).run();
	if (old) await c.env.IMAGES.delete(old);
	return c.body(null, 204);
});

/** GET /img/:key */
export const img = new Hono<{ Bindings: Env }>();

img.get("/:key", async (c) => {
	const { value, metadata } = await c.env.IMAGES.getWithMetadata<{ type: string }>(c.req.param("key"), "stream");
	if (!value || !metadata) return c.notFound();
	return c.body(value, 200, {
		"content-type": metadata.type,
		"cache-control": "public, max-age=31536000, immutable",
		"x-content-type-options": "nosniff",
		"content-security-policy": "default-src 'none'",
	});
});
