// Plain fetch calls to Midtrans, no SDK. Basic auth: server key as the user, empty password.
import type { MidtransMode } from "../shared/midtrans";

const API_HOST: Record<MidtransMode, string> = {
	sandbox: "https://api.sandbox.midtrans.com",
	production: "https://api.midtrans.com",
};

const auth = (serverKey: string) => `Basic ${btoa(`${serverKey}:`)}`;

export type TestResult = "ok" | "unauthorized" | "unreachable";

/**
 * Asks for the status of an order that can't exist. "Transaction doesn't exist" (404) means Midtrans accepted
 * the key; 401 means it didn't. No transaction is created.
 */
export async function testKeys(mode: MidtransMode, serverKey: string): Promise<TestResult> {
	let res: Response;
	try {
		res = await fetch(`${API_HOST[mode]}/v2/kk-test-${crypto.randomUUID()}/status`, {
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
