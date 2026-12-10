import { describe, expect, it } from "vitest";
import { decrypt, deriveKeys, encrypt, hashPassword, PBKDF2_ITERATIONS, sign, verify, verifyPassword } from "./crypto";

const SECRET = "q7Vb2mX9kR4tLw8nZc1pHs6yDf3gJa0eUo5iTv2bNx8=";
const OTHER = "a-completely-different-secret-of-32+chars";

describe("deriveKeys", () => {
  it("rejects a secret shorter than 32 characters", async () => {
    await expect(deriveKeys("too-short")).rejects.toThrow(/32 characters/);
  });

  it("gives each purpose its own key", async () => {
    const k = await deriveKeys(SECRET);
    expect(await sign(k.session, "x")).not.toBe(await sign(k.ip, "x"));
  });

  it("is deterministic for the same secret", async () => {
    const [a, b] = await Promise.all([deriveKeys(SECRET), deriveKeys(SECRET)]);
    expect(await sign(a.ip, "1.2.3.4")).toBe(await sign(b.ip, "1.2.3.4"));
  });
});

describe("server key encryption", () => {
  it("round-trips, with a fresh IV each time", async () => {
    const { serverKey } = await deriveKeys(SECRET);
    const a = await encrypt(serverKey, "SB-Mid-server-abc123");
    const b = await encrypt(serverKey, "SB-Mid-server-abc123");
    expect(a).not.toBe(b);
    expect(a).not.toContain("abc123");
    expect(await decrypt(serverKey, a)).toBe("SB-Mid-server-abc123");
  });

  it("fails under another secret or after tampering", async () => {
    const { serverKey } = await deriveKeys(SECRET);
    const other = (await deriveKeys(OTHER)).serverKey;
    const value = await encrypt(serverKey, "SB-Mid-server-abc123");
    await expect(decrypt(other, value)).rejects.toThrow();
    const [v, iv, ct] = value.split(".");
    const flipped = `${v}.${iv}.${ct.startsWith("A") ? "B" : "A"}${ct.slice(1)}`;
    await expect(decrypt(serverKey, flipped)).rejects.toThrow();
    await expect(decrypt(serverKey, "garbage")).rejects.toThrow(/format/);
  });
});

describe("sign / verify", () => {
  it("accepts its own MAC and rejects changed data, MACs or keys", async () => {
    const { session } = await deriveKeys(SECRET);
    const mac = await sign(session, "1.0.1767000000");
    expect(mac).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(await verify(session, "1.0.1767000000", mac)).toBe(true);
    expect(await verify(session, "1.1.1767000000", mac)).toBe(false);
    expect(await verify(session, "1.0.1767000000", mac.slice(0, -2) + "AA")).toBe(false);
    expect(await verify(session, "1.0.1767000000", "%%%")).toBe(false);
    expect(await verify((await deriveKeys(OTHER)).session, "1.0.1767000000", mac)).toBe(false);
  });
});

describe("password hashing", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const { password } = await deriveKeys(SECRET);
    const stored = await hashPassword(password, "kopi-susu-gula-aren");
    expect(stored).toMatch(new RegExp(`^pbkdf2-sha256\\$${PBKDF2_ITERATIONS}\\$`));
    expect(await verifyPassword(password, "kopi-susu-gula-aren", stored)).toBe(true);
    expect(await verifyPassword(password, "kopi-susu-gula-aren ", stored)).toBe(false);
  });

  it("needs the same KIRIMKOPI_SECRET (pepper) to verify", async () => {
    const stored = await hashPassword((await deriveKeys(SECRET)).password, "kopi-susu-gula-aren");
    expect(await verifyPassword((await deriveKeys(OTHER)).password, "kopi-susu-gula-aren", stored)).toBe(false);
  });

  it("salts every hash", async () => {
    const { password } = await deriveKeys(SECRET);
    expect(await hashPassword(password, "same", 1000)).not.toBe(await hashPassword(password, "same", 1000));
  });

  it("reads the iteration count from the stored hash", async () => {
    const { password } = await deriveKeys(SECRET);
    const stored = await hashPassword(password, "old-password", 1000);
    expect(await verifyPassword(password, "old-password", stored)).toBe(true);
  });

  it("rejects malformed stored values", async () => {
    const { password } = await deriveKeys(SECRET);
    for (const bad of ["", "bcrypt$10$x$y", "pbkdf2-sha256$abc$x$y", "pbkdf2-sha256$0$x$y", "pbkdf2-sha256$1000$$"]) {
      expect(await verifyPassword(password, "x", bad)).toBe(false);
    }
  });
});
