// Plain fetch calls to Midtrans, no SDK. Basic auth: server key as the user, empty password.
import { env } from "cloudflare:workers";
import type { MidtransMode } from "../shared/midtrans";

const API_HOST: Record<MidtransMode, string> = {
	sandbox: "https://api.sandbox.midtrans.com",
	production: "https://api.midtrans.com",
};

const SNAP_HOST: Record<MidtransMode, string> = {
	sandbox: "https://app.sandbox.midtrans.com",
	production: "https://app.midtrans.com",
};

// Test hook: the Playwright smoke test (e2e/) points both hosts at a local mock. Never set it on a real deployment.
const mock = () => (env as { MIDTRANS_MOCK_URL?: string }).MIDTRANS_MOCK_URL;
const api = (mode: MidtransMode) => mock() ?? API_HOST[mode];
const snap = (mode: MidtransMode) => mock() ?? SNAP_HOST[mode];

const auth = (serverKey: string) => `Basic ${btoa(`${serverKey}:`)}`;

export type TestResult = "ok" | "unauthorized" | "unreachable";

/**
 * Asks for the status of an order that can't exist. "Transaction doesn't exist" (404) means Midtrans accepted
 * the key; 401 means it didn't. No transaction is created.
 */
export async function testKeys(mode: MidtransMode, serverKey: string): Promise<TestResult> {
	let res: Response;
	try {
		res = await fetch(`${api(mode)}/v2/kk-test-${crypto.randomUUID()}/status`, {
			headers: { authorization: auth(serverKey), accept: "application/json" },
			signal: AbortSignal.timeout(10_000),
		});
	} catch {
		return "unreachable";
	}
	// Midtrans sometimes answers HTTP 200 with the real code in the body.
	const body = await res.json<{ status_code?: string }>().catch(() => null);
	const code = Number(body?.status_code ?? res.status);
	if (code === 404) return "ok";
	if (code === 401 || code === 403) return "unauthorized";
	return "unreachable";
}

/** "2026-12-15 13:40:00 +0700", the time format Snap's expiry takes. */
const jakartaTime = (now: number) => new Date(now + 7 * 3600_000).toISOString().slice(0, 19).replace("T", " ") + " +0700";

/** Creates a QRIS-only Snap transaction that expires after 15 minutes. Returns the Snap token, or null on any failure. */
export async function createSnap(
	mode: MidtransMode,
	serverKey: string,
	orderId: string,
	amount: number,
	now = Date.now(),
): Promise<string | null> {
	try {
		const res = await fetch(`${snap(mode)}/snap/v1/transactions`, {
			method: "POST",
			headers: { authorization: auth(serverKey), accept: "application/json", "content-type": "application/json" },
			body: JSON.stringify({
				transaction_details: { order_id: orderId, gross_amount: amount },
				enabled_payments: ["other_qris"],
				expiry: { start_time: jakartaTime(now), unit: "minute", duration: 15 },
			}),
			signal: AbortSignal.timeout(10_000),
		});
		if (!res.ok) return null;
		const body = await res.json<{ token?: string }>();
		return typeof body.token === "string" ? body.token : null;
	} catch {
		return null;
	}
}

export interface TxStatus {
	transaction_status: string;
	transaction_id?: string;
	gross_amount?: string;
}

/** GET /v2/{order_id}/status. Null when Midtrans can't be reached or doesn't know the order. */
export async function getStatus(mode: MidtransMode, serverKey: string, orderId: string): Promise<TxStatus | null> {
	try {
		const res = await fetch(`${api(mode)}/v2/${encodeURIComponent(orderId)}/status`, {
			headers: { authorization: auth(serverKey), accept: "application/json" },
			signal: AbortSignal.timeout(10_000),
		});
		const body = await res.json<Partial<TxStatus> & { status_code?: string }>();
		// The real code can be in the body of an HTTP 200.
		if (!res.ok || !/^2/.test(body.status_code ?? "") || typeof body.transaction_status !== "string") return null;
		return body as TxStatus;
	} catch {
		return null;
	}
}
