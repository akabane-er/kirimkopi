// Admin sign-in. Sessions are signed cookies that carry admin.session_epoch, so there is no session table.
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { deriveKeys, hashPassword, sign, verify, verifyPassword, type Keys } from "./crypto";
import { uploads } from "./images";
import { history } from "./history";
import { pageSettings } from "./page";
import { integrations } from "./integrations";
import { stats } from "./stats";
import { checkLimit, clearAttempts, LIMITS, recordAttempt } from "./rate-limit";
import { EMAIL, MIN_PASSWORD } from "../shared/validate";

let cached: { secret: string; keys: Promise<Keys> } | undefined;

/** The HKDF keys, derived once per isolate. */
export function keys(env: Env): Promise<Keys> {
	if (cached?.secret !== env.KIRIMKOPI_SECRET) {
		cached = { secret: env.KIRIMKOPI_SECRET, keys: deriveKeys(env.KIRIMKOPI_SECRET) };
	}
	return cached.keys;
}

/** HMAC of the client IP, so raw IPs are never stored. */
export const ipHash = async (env: Env, req: Request) =>
	sign((await keys(env)).ip, req.headers.get("cf-connecting-ip") ?? "");

export const SESSION_COOKIE = "kk_session";
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // seconds
const COOKIE_OPTS = { path: "/api", httpOnly: true, secure: true, sameSite: "Strict" } as const;

/** Cookie value: "v1.<epoch>.<issued-at seconds>.<hmac>". */
export async function issueSession(k: Keys, epoch: number, now = Date.now()): Promise<string> {
	const data = `v1.${epoch}.${Math.floor(now / 1000)}`;
	return `${data}.${await sign(k.session, data)}`;
}

/** The epoch from a valid, unexpired cookie, or null. */
export async function readSession(k: Keys, value: string, now = Date.now()): Promise<number | null> {
	const dot = value.lastIndexOf(".");
	const data = value.slice(0, dot);
	const [v, epoch, iat] = data.split(".");
	if (dot < 0 || v !== "v1" || !(await verify(k.session, data, value.slice(dot + 1)))) return null;
	if (now / 1000 - Number(iat) > SESSION_MAX_AGE) return null;
	return Number(epoch);
}

type Admin = { email: string; password_hash: string; session_epoch: number };
export const getAdmin = (db: D1Database) =>
	db.prepare("SELECT email, password_hash, session_epoch FROM admin WHERE id = 1").first<Admin>();

/** Sets the session cookie for the given epoch. */
export async function startSession<E extends { Bindings: Env }>(c: Context<E>, epoch: number) {
	setCookie(c, SESSION_COOKIE, await issueSession(await keys(c.env), epoch), { ...COOKIE_OPTS, maxAge: SESSION_MAX_AGE });
}

/** The admin if the request carries a valid session, else null. */
export async function sessionAdmin<E extends { Bindings: Env }>(c: Context<E>): Promise<Admin | null> {
	const cookie = getCookie(c, SESSION_COOKIE);
	const epoch = cookie ? await readSession(await keys(c.env), cookie) : null;
	const admin = epoch === null ? null : await getAdmin(c.env.DB);
	return admin?.session_epoch === epoch ? admin : null;
}

export const auth = new Hono<{ Bindings: Env; Variables: { admin: Admin } }>();

// login and logout are registered before the session middleware, so they don't need a session.
auth.post("/login", async (c) => {
	const body = await c.req.json().catch(() => null);
	const { email, password } = body ?? {};
	if (typeof email !== "string" || typeof password !== "string") return c.json({ error: "bad_request" }, 400);

	const k = await keys(c.env);
	const key = `login:${await ipHash(c.env, c.req.raw)}`;
	const tooMany = (retryAfterSeconds: number) => c.json({ error: "rate_limited", retryAfterSeconds }, 429);
	const before = await checkLimit(c.env.DB, key, LIMITS.login);
	if (!before.ok) return tooMany(before.retryAfterSeconds);

	const admin = await getAdmin(c.env.DB);
	// Check the password even when the email is wrong, so timing doesn't tell which one was.
	const passwordOk = admin ? await verifyPassword(k.password, password, admin.password_hash) : false;
	if (admin && passwordOk && admin.email.toLowerCase() === email.trim().toLowerCase()) {
		await clearAttempts(c.env.DB, key);
		await startSession(c, admin.session_epoch);
		return c.json({ ok: true });
	}

	await recordAttempt(c.env.DB, key);
	const after = await checkLimit(c.env.DB, key, LIMITS.login);
	return after.ok
		? c.json({ error: "invalid_credentials", attemptsLeft: after.remaining }, 401)
		: tooMany(after.retryAfterSeconds);
});

auth.post("/logout", (c) => {
	deleteCookie(c, SESSION_COOKIE, COOKIE_OPTS);
	return c.body(null, 204);
});

auth.use("*", async (c, next) => {
	const admin = await sessionAdmin(c);
	if (!admin) return c.json({ error: "unauthorized" }, 401);
	c.set("admin", admin);
	await next();
});

auth.get("/account", (c) => c.json({ email: c.get("admin").email }));

/** Changes the email and/or password. A new password bumps session_epoch, logging out every other session. */
auth.put("/account", async (c) => {
	const body = await c.req.json().catch(() => null);
	const { email, password = "", currentPassword } = body ?? {};
	const fields = [
		typeof email === "string" && EMAIL.test(email.trim()) ? null : "email",
		typeof password === "string" && (password === "" || password.length >= MIN_PASSWORD) ? null : "password",
		typeof currentPassword === "string" && currentPassword !== "" ? null : "currentPassword",
	].filter((f) => f !== null);
	if (fields.length) return c.json({ error: "invalid", fields }, 400);

	// Shares the login counter, so a stolen session can't be used to guess the password faster.
	const key = `login:${await ipHash(c.env, c.req.raw)}`;
	const tooMany = (retryAfterSeconds: number) => c.json({ error: "rate_limited", retryAfterSeconds }, 429);
	const before = await checkLimit(c.env.DB, key, LIMITS.login);
	if (!before.ok) return tooMany(before.retryAfterSeconds);

	const k = await keys(c.env);
	const admin = c.get("admin");
	if (!(await verifyPassword(k.password, currentPassword, admin.password_hash))) {
		await recordAttempt(c.env.DB, key);
		const after = await checkLimit(c.env.DB, key, LIMITS.login);
		return after.ok ? c.json({ error: "wrong_password", attemptsLeft: after.remaining }, 403) : tooMany(after.retryAfterSeconds);
	}
	await clearAttempts(c.env.DB, key);

	const newEmail = email.trim().toLowerCase();
	if (!password) {
		await c.env.DB.prepare("UPDATE admin SET email = ? WHERE id = 1").bind(newEmail).run();
		return c.json({ email: newEmail, loggedOutOthers: false });
	}
	const hash = await hashPassword(k.password, password);
	const row = await c.env.DB.prepare(
		"UPDATE admin SET email = ?, password_hash = ?, session_epoch = session_epoch + 1 WHERE id = 1 RETURNING session_epoch",
	)
		.bind(newEmail, hash)
		.first<{ session_epoch: number }>();
	await startSession(c, row!.session_epoch); // this browser stays signed in on the new epoch
	return c.json({ email: newEmail, loggedOutOthers: true });
});
auth.route("/", uploads);
auth.route("/", stats);
auth.route("/", history);
auth.route("/", pageSettings);
auth.route("/", integrations);
