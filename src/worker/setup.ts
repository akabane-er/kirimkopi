// First-run wizard. Step 1: whoever knows KIRIMKOPI_SECRET creates the one admin account.
import { Hono } from "hono";
import { getAdmin, ipHash, keys, sessionAdmin, startSession } from "./auth";
import { hashPassword } from "./crypto";
import { checkLimit, clearAttempts, LIMITS, recordAttempt } from "./rate-limit";
import { EMAIL, MIN_PASSWORD } from "../shared/validate";

const enc = new TextEncoder();
const sha256 = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)));

/** Constant-time comparison; hashing first makes the lengths equal. */
async function secretMatches(input: string, secret: string) {
	return crypto.subtle.timingSafeEqual(await sha256(input), await sha256(secret));
}

export const setup = new Hono<{ Bindings: Env }>();

/** `admin`: an account exists. `session`: this visitor is logged in as it. */
setup.get("/status", async (c) =>
	c.json({ admin: (await getAdmin(c.env.DB)) !== null, session: (await sessionAdmin(c)) !== null }),
);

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
