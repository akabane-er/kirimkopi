import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { checkLimit, clearAttempts, LIMITS, recordAttempt } from "./rate-limit";

const MIN = 60_000;
const T0 = 1_767_000_000_000;
let n = 0;
const freshKey = () => `test:${++n}`;

/** Records `count` attempts one minute apart, starting at T0. */
async function fail(key: string, count: number) {
  for (let i = 0; i < count; i++) await recordAttempt(env.DB, key, T0 + i * MIN);
}

describe("login limit: 5 failures lock for 15 minutes", () => {
  it("counts down the remaining attempts", async () => {
    const key = freshKey();
    expect(await checkLimit(env.DB, key, LIMITS.login, T0)).toEqual({ ok: true, remaining: 5 });
    await fail(key, 4);
    expect(await checkLimit(env.DB, key, LIMITS.login, T0 + 4 * MIN)).toEqual({ ok: true, remaining: 1 });
  });

  it("locks on the 5th failure until the oldest one leaves the window", async () => {
    const key = freshKey();
    await fail(key, 5); // T0 … T0+4min
    const locked = await checkLimit(env.DB, key, LIMITS.login, T0 + 4 * MIN);
    expect(locked).toEqual({ ok: false, retryAfterSeconds: 11 * 60 });
  });

  it("is still locked just inside the window", async () => {
    const key = freshKey();
    await fail(key, 5);
    const r = await checkLimit(env.DB, key, LIMITS.login, T0 + 15 * MIN - 1);
    expect(r).toEqual({ ok: false, retryAfterSeconds: 1 });
  });

  it("unlocks exactly when the oldest failure is 15 minutes old", async () => {
    const key = freshKey();
    await fail(key, 5);
    expect(await checkLimit(env.DB, key, LIMITS.login, T0 + 15 * MIN)).toEqual({ ok: true, remaining: 1 });
  });

  it("resets fully once every failure is outside the window", async () => {
    const key = freshKey();
    await fail(key, 5);
    expect(await checkLimit(env.DB, key, LIMITS.login, T0 + 4 * MIN + 15 * MIN)).toEqual({ ok: true, remaining: 5 });
  });

  it("clearAttempts resets the key, e.g. after a successful login", async () => {
    const key = freshKey();
    await fail(key, 5);
    await clearAttempts(env.DB, key);
    expect(await checkLimit(env.DB, key, LIMITS.login, T0 + 5 * MIN)).toEqual({ ok: true, remaining: 5 });
  });

  it("keeps keys apart", async () => {
    const a = freshKey();
    await fail(a, 5);
    expect(await checkLimit(env.DB, freshKey(), LIMITS.login, T0 + 5 * MIN)).toEqual({ ok: true, remaining: 5 });
  });
});

describe("tip limit: 10 per 10 minutes", () => {
  it("allows 10, blocks the 11th, frees one slot as each tip ages out", async () => {
    const key = freshKey();
    for (let i = 0; i < 10; i++) await recordAttempt(env.DB, key, T0 + i * 1000);
    expect(await checkLimit(env.DB, key, LIMITS.tip, T0 + 10_000)).toEqual({ ok: false, retryAfterSeconds: 590 });
    expect(await checkLimit(env.DB, key, LIMITS.tip, T0 + 10 * MIN)).toEqual({ ok: true, remaining: 1 });
  });
});

describe("pruning", () => {
  it("deletes rows older than the longest window when recording", async () => {
    const old = freshKey();
    await recordAttempt(env.DB, old, T0);
    await recordAttempt(env.DB, freshKey(), T0 + 15 * MIN);
    const left = await env.DB.prepare("SELECT count(*) AS n FROM attempts WHERE key = ?").bind(old).first("n");
    expect(left).toBe(0);
  });
});
