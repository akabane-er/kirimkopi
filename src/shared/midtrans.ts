// Midtrans key checks shared by the API and the SPA (from the step-2 design).
export type MidtransMode = "sandbox" | "production";
export const isMode = (v: unknown): v is MidtransMode => v === "sandbox" || v === "production";

/** A server key pasted into the client key field. */
export const looksLikeServerKey = (key: string) => /^(SB-)?Mid-server-/i.test(key.trim());

/** "SB-" keys only work in Sandbox. (Newer sandbox keys may lack the prefix, so only this direction is checked.) */
export const isSandboxKey = (key: string) => /^SB-/i.test(key.trim());
