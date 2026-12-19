// A stand-in for Midtrans's Snap and status APIs. The Worker reaches it through MIDTRANS_MOCK_URL.
import { createServer } from "node:http";

export const WORKER = "http://localhost:8788";
export const MOCK_PORT = 8789;
export const SECRET = "e2e-secret-e2e-secret-e2e-secret-e2e";
export const SERVER_KEY = "SB-Mid-server-e2e";

const orders = new Map<string, number>(); // order id → amount

export function startMock() {
	const server = createServer((req, res) => {
		const json = (body: unknown) => res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(body));
		let data = "";
		req.on("data", (c) => (data += c));
		req.on("end", () => {
			if (req.method === "POST" && req.url === "/snap/v1/transactions") {
				const { transaction_details: t } = JSON.parse(data);
				orders.set(t.order_id, t.gross_amount);
				return json({ token: `tok-${t.order_id}` });
			}
			const id = decodeURIComponent(req.url?.match(/^\/v2\/([^/]+)\/status$/)?.[1] ?? "");
			const amount = orders.get(id);
			// Unknown order (including the key test's made-up one): Midtrans answers 404 in the body.
			if (amount === undefined) return json({ status_code: "404" });
			json({ status_code: "200", transaction_status: "settlement", transaction_id: "tx-e2e", gross_amount: `${amount}.00` });
		});
	});
	return new Promise<() => void>((resolve) => server.listen(MOCK_PORT, () => resolve(() => server.close())));
}
