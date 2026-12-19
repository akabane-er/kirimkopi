// /api/admin/integrations/midtrans: the Midtrans card on /admin/integrations. Behind the admin session.
import { Hono } from "hono";
import { keys } from "./auth";
import { decrypt } from "./crypto";
import { testKeys } from "./midtrans";
import { deleteSetting, getSetting, putSetting } from "./settings";
import { readKeys, saveKeys } from "./setup";

export const integrations = new Hono<{ Bindings: Env }>();

/** Never the server key. `mode` is null when Midtrans isn't connected. */
integrations.get("/integrations/midtrans", async (c) => {
	const [midtrans, lastWebhookAt] = await Promise.all([getSetting(c.env.DB, "midtrans"), getSetting(c.env.DB, "last_webhook_at")]);
	return c.json({
		mode: midtrans?.mode ?? null,
		clientKey: midtrans?.client_key ?? null,
		lastTestedAt: midtrans?.tested_at ?? null,
		lastWebhookAt,
	});
});

/** Same form and checks as setup step 2. New keys need a new test, so `tested_at` starts empty. */
integrations.put("/integrations/midtrans", async (c) => {
	const { fields } = await saveKeys(c.env, c.req.raw);
	return fields.length ? c.json({ error: "invalid", fields }, 400) : c.json({ ok: true });
});

integrations.delete("/integrations/midtrans", async (c) => {
	await deleteSetting(c.env.DB, "midtrans");
	return c.json({ ok: true });
});

/** With a server key in the body: tests the typed keys (the form). Without: tests the stored keys and records the time. */
integrations.post("/integrations/midtrans/test", async (c) => {
	const body = await c.req.raw.clone().json<{ serverKey?: unknown } | null>().catch(() => null);
	if (body?.serverKey !== undefined) {
		const { mode, serverKey, fields } = await readKeys(c.req.raw, false);
		if (!mode || fields.length) return c.json({ error: "invalid", fields }, 400);
		return c.json({ result: await testKeys(mode, serverKey) });
	}
	const midtrans = await getSetting(c.env.DB, "midtrans");
	if (!midtrans) return c.json({ error: "not_connected" }, 409);
	const result = await testKeys(midtrans.mode, await decrypt((await keys(c.env)).serverKey, midtrans.server_key_enc));
	if (result !== "ok") return c.json({ result });
	const at = Date.now();
	await putSetting(c.env.DB, "midtrans", { ...midtrans, tested_at: at });
	return c.json({ result, at });
});
