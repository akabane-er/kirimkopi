// Sliding-window rate limits on the `attempts` table. Keys look like "login:<ip_hash>".

export interface Limit {
  max: number;
  windowMs: number;
}

const MIN = 60_000;
export const LIMITS = {
  /** Wrong logins: locked for 15 minutes after 5 failures (admin/login.html). */
  login: { max: 5, windowMs: 15 * MIN },
  /** Wrong setup secrets: same rule (setup/step-1-admin.html). */
  setup: { max: 5, windowMs: 15 * MIN },
  /** Tips created: about 10 per IP per 10 minutes (plan, Payments). */
  tip: { max: 10, windowMs: 10 * MIN },
} satisfies Record<string, Limit>;

const LONGEST_WINDOW = Math.max(...Object.values(LIMITS).map((l) => l.windowMs));

export type LimitResult = { ok: true; remaining: number } | { ok: false; retryAfterSeconds: number };

/** An attempt at time t counts while now - t < windowMs. */
export async function checkLimit(db: D1Database, key: string, limit: Limit, now = Date.now()): Promise<LimitResult> {
  const { results } = await db
    .prepare("SELECT created_at FROM attempts WHERE key = ? AND created_at > ? ORDER BY created_at DESC LIMIT ?")
    .bind(key, now - limit.windowMs, limit.max)
    .all<{ created_at: number }>();
  if (results.length < limit.max) return { ok: true, remaining: limit.max - results.length };
  // Unblocked once the max-th most recent attempt leaves the window.
  const retryAt = results[limit.max - 1].created_at + limit.windowMs;
  return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((retryAt - now) / 1000)) };
}

/** Records one attempt and prunes rows older than every window. */
export async function recordAttempt(db: D1Database, key: string, now = Date.now()): Promise<void> {
  await db.batch([
    db.prepare("INSERT INTO attempts (key, created_at) VALUES (?, ?)").bind(key, now),
    db.prepare("DELETE FROM attempts WHERE created_at <= ?").bind(now - LONGEST_WINDOW),
  ]);
}

/** Forgets a key's attempts, e.g. after a successful login. */
export async function clearAttempts(db: D1Database, key: string): Promise<void> {
  await db.prepare("DELETE FROM attempts WHERE key = ?").bind(key).run();
}
