// Everything secret comes from KIRIMKOPI_SECRET. WebCrypto only, no dependencies.

const enc = new TextEncoder();

const b64 = (bytes: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export interface Keys {
  /** AES-GCM key for the stored Midtrans server key. */
  serverKey: CryptoKey;
  /** HMAC-SHA256 key for session cookies. */
  session: CryptoKey;
  /** HMAC-SHA256 key for hashing IPs. */
  ip: CryptoKey;
  /** HMAC-SHA256 pepper mixed into passwords, so a leaked D1 copy alone can't be cracked offline. */
  password: CryptoKey;
}

/** Derives the keys from KIRIMKOPI_SECRET with HKDF-SHA256, one `info` label each. */
export async function deriveKeys(secret: string): Promise<Keys> {
  if (secret.length < 32) throw new Error("KIRIMKOPI_SECRET must be at least 32 characters");
  const ikm = await crypto.subtle.importKey("raw", enc.encode(secret), "HKDF", false, ["deriveKey"]);
  const derive = (info: string, alg: Parameters<SubtleCrypto["deriveKey"]>[2], usages: string[]) =>
    crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(), info: enc.encode(info) }, ikm, alg, false, usages);
  const hmac = { name: "HMAC", hash: "SHA-256", length: 256 };
  return {
    serverKey: await derive("kirimkopi/server-key/v1", { name: "AES-GCM", length: 256 }, ["encrypt", "decrypt"]),
    session: await derive("kirimkopi/session/v1", hmac, ["sign", "verify"]),
    ip: await derive("kirimkopi/ip/v1", hmac, ["sign"]),
    password: await derive("kirimkopi/password/v1", hmac, ["sign"]),
  };
}

/** AES-GCM with a random 96-bit IV. Output: "v1.<iv>.<ciphertext>" in base64. */
export async function encrypt(key: CryptoKey, plaintext: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plaintext));
  return `v1.${b64(iv)}.${b64(ct)}`;
}

/** Throws if the value was tampered with or encrypted under another secret. */
export async function decrypt(key: CryptoKey, value: string): Promise<string> {
  const [v, iv, ct] = value.split(".");
  if (v !== "v1" || !iv || !ct) throw new Error("unknown ciphertext format");
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, key, unb64(ct));
  return new TextDecoder().decode(pt);
}

/** HMAC-SHA256 of `data`, base64url without padding (safe in cookies). */
export async function sign(key: CryptoKey, data: string): Promise<string> {
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return b64(mac).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Constant-time check of a `sign()` output. */
export async function verify(key: CryptoKey, data: string, mac: string): Promise<boolean> {
  let raw: Uint8Array;
  try {
    raw = unb64(mac.replace(/-/g, "+").replace(/_/g, "/"));
  } catch {
    return false;
  }
  return crypto.subtle.verify("HMAC", key, raw, enc.encode(data));
}

// Measured on Cloudflare (AKA-30): ~0.23 ms CPU per 1,000 iterations, so 30k ≈ 7 ms, inside the Free plan's 10 ms.
// The pepper makes up for the low count. workerd rejects anything above 100,000.
export const PBKDF2_ITERATIONS = 30_000;

const pbkdf2 = async (pepper: CryptoKey, password: string, salt: Uint8Array, iterations: number) => {
  const peppered = await crypto.subtle.sign("HMAC", pepper, enc.encode(password));
  const key = await crypto.subtle.importKey("raw", peppered, "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256));
};

/**
 * PBKDF2-SHA256 over HMAC(pepper, password). Output: "pbkdf2-sha256$<iterations>$<salt>$<hash>" (base64),
 * so the count can change later. Changing KIRIMKOPI_SECRET invalidates every stored hash.
 */
export async function hashPassword(pepper: CryptoKey, password: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2-sha256$${iterations}$${b64(salt)}$${b64(await pbkdf2(pepper, password, salt, iterations))}`;
}

export async function verifyPassword(pepper: CryptoKey, password: string, stored: string): Promise<boolean> {
  const [alg, iter, salt, hash] = stored.split("$");
  const iterations = Number(iter);
  if (alg !== "pbkdf2-sha256" || !Number.isInteger(iterations) || iterations < 1 || !salt || !hash) return false;
  const expected = unb64(hash);
  const actual = await pbkdf2(pepper, password, unb64(salt), iterations);
  return actual.length === expected.length && crypto.subtle.timingSafeEqual(actual, expected);
}
