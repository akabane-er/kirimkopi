// First-run wizard. Step 1: whoever knows KIRIMKOPI_SECRET creates the one admin account.
// Steps 2–3 need that admin's session and close once setup is done.
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { getAdmin, ipHash, keys, sessionAdmin, startSession } from "./auth";
import { encrypt, hashPassword } from "./crypto";
import { testKeys } from "./midtrans";
import { checkLimit, clearAttempts, LIMITS, recordAttempt } from "./rate-limit";
import { getSetting, putSetting } from "./settings";
import { isMode, looksLikeServerKey } from "../shared/midtrans";
import { checkProfile } from "../shared/profile";
import { EMAIL, MIN_PASSWORD } from "../shared/validate";

const enc = new TextEncoder();
const sha256 = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)));

/** Constant-time comparison; hashing first makes the lengths equal. */
async function secretMatches(input: string, secret: string) {
	return crypto.subtle.timingSafeEqual(await sha256(input), await sha256(secret));
}

export const setup = new Hono<{ Bindings: Env }>();

/**
 * `admin`: an account exists. `session`: this visitor is logged in as it.
 * `midtrans`: the saved mode, or null without keys. `done`: the wizard has finished.
 */
setup.get("/status", async (c) =>
	c.json({
		admin: (await getAdmin(c.env.DB)) !== null,
		session: (await sessionAdmin(c)) !== null,
		midtrans: (await getSetting(c.env.DB, "midtrans"))?.mode ?? null,
		done: (await getSetting(c.env.DB, "setup_done")) !== null,
	}),
);

const duringSetup = createMiddleware<{ Bindings: Env }>(async (c, next) => {
	if (!(await sessionAdmin(c))) return c.json({ error: "unauthorized" }, 401);
	if (await getSetting(c.env.DB, "setup_done")) return c.json({ error: "setup_done" }, 409);
	await next();
});

/** Trimmed keys from the body, and the names of the fields that are wrong. */
export async function readKeys(req: Request, needClientKey: boolean) {
	const b: Record<string, unknown> = (await req.json<Record<string, unknown> | null>().catch(() => null)) ?? {};
	const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
	const mode = isMode(b.mode) ? b.mode : null;
	const serverKey = str(b.serverKey);
	const clientKey = str(b.clientKey);
	const fields = [
		mode ? null : "mode",
		serverKey ? null : "serverKey",
		!needClientKey || (clientKey && !looksLikeServerKey(clientKey)) ? null : "clientKey",
	].filter((f) => f !== null);
	return { mode, serverKey, clientKey, fields };
}

/** Tests keys typed in the form, before they're saved. */
setup.post("/midtrans/test", duringSetup, async (c) => {
	const { mode, serverKey, fields } = await readKeys(c.req.raw, false);
	if (!mode || fields.length) return c.json({ error: "invalid", fields }, 400);
	return c.json({ result: await testKeys(mode, serverKey) });
});

/** Checks and stores the keys from the body. Shared with /api/admin/integrations/midtrans. */
export async function saveKeys(env: Env, req: Request) {
	const { mode, serverKey, clientKey, fields } = await readKeys(req, true);
	if (!mode || fields.length) return { fields };
	const server_key_enc = await encrypt((await keys(env)).serverKey, serverKey);
	await putSetting(env.DB, "midtrans", { mode, server_key_enc, client_key: clientKey });
	return { fields: [] };
}

setup.put("/midtrans", duringSetup, async (c) => {
	const { fields } = await saveKeys(c.env, c.req.raw);
	return fields.length ? c.json({ error: "invalid", fields }, 400) : c.json({ ok: true });
});

setup.post("/admin", async (c) => {
	if (await getAdmin(c.env.DB)) return c.json({ error: "already_set_up" }, 409);

	const key = `setup:${await ipHash(c.env, c.req.raw)}`;
	const tooMany = (retryAfterSeconds: number) => c.json({ error: "rate_limited", retryAfterSeconds }, 429);
	const before = await checkLimit(c.env.DB, key, LIMITS.setup);
	if (!before.ok) return tooMany(before.retryAfterSeconds);

	const body = await c.req.json().catch(() => null);
	const { secret, email, password } = body ?? {};
	const fields = [
		typeof secret === "string" && secret !== "" ? null : "secret",
		typeof email === "string" && EMAIL.test(email.trim()) ? null : "email",
		typeof password === "string" && password.length >= MIN_PASSWORD ? null : "password",
	].filter((f) => f !== null);
	if (fields.length) return c.json({ error: "invalid", fields }, 400);

	if (!(await secretMatches(secret, c.env.KIRIMKOPI_SECRET))) {
		await recordAttempt(c.env.DB, key);
		const after = await checkLimit(c.env.DB, key, LIMITS.setup);
		return after.ok ? c.json({ error: "wrong_secret", attemptsLeft: after.remaining }, 403) : tooMany(after.retryAfterSeconds);
	}

	// A random epoch on every claim, so cookies from before a `DELETE FROM admin;` reset stay dead.
	// (Date.now() could repeat: workerd's clock stands still within a request.)
	const epoch = crypto.getRandomValues(new Uint32Array(1))[0];
	const hash = await hashPassword((await keys(c.env)).password, password);
	const { meta } = await c.env.DB.prepare(
		"INSERT INTO admin (id, email, password_hash, session_epoch) VALUES (1, ?, ?, ?) ON CONFLICT DO NOTHING",
	)
		.bind(email.trim().toLowerCase(), hash, epoch)
		.run();
	if (!meta.changes) return c.json({ error: "already_set_up" }, 409); // lost a race with another claim

	await clearAttempts(c.env.DB, key);
	await startSession(c, epoch);
	return c.json({ ok: true }, 201);
});

/** Step 3. Saving the profile finishes the wizard. */
setup.put("/profile", duringSetup, async (c) => {
	const body = await c.req.json<Record<string, unknown> | null>().catch(() => null);
	const { profile, fields } = checkProfile(body ?? {});
	if (fields.length) return c.json({ error: "invalid", fields }, 400);
	await putSetting(c.env.DB, "profile", profile);
	await putSetting(c.env.DB, "setup_done", true);
	return c.json({ ok: true });
});
