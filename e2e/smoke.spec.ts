// The M4 smoke test: setup wizard → creator page → tip → settlement webhook → paid status page → tip history.
import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import { SECRET, SERVER_KEY, startMock } from "./mock";

let stopMock: () => void;
test.beforeAll(async () => (stopMock = await startMock()));
test.afterAll(() => stopMock());

test("setup → tip → paid → history", async ({ page, request }) => {
	// snap.js comes from Midtrans in the browser; this stand-in reports the QRIS payment as pending at once.
	await page.route("**/snap/snap.js", (r) =>
		r.fulfill({ contentType: "text/javascript", body: "window.snap = { pay: (token, o) => o.onPending() };" }),
	);

	// Step 1: admin account
	await page.goto("/setup?lang=en");
	await page.locator("#secret").fill(SECRET);
	await page.locator("#email").fill("creator@example.com");
	await page.locator("#password").fill("correct horse battery");
	await page.locator("#password2").fill("correct horse battery");
	await page.getByRole("button", { name: "Create account & continue" }).click();

	// Step 2: Midtrans keys, tested against the mock
	await page.locator("#serverKey").fill(SERVER_KEY);
	await page.locator("#clientKey").fill("SB-Mid-client-e2e");
	await page.getByRole("button", { name: "Test connection" }).click();
	await expect(page.getByText("Connected to Midtrans Sandbox")).toBeVisible();
	await page.getByRole("button", { name: "Save & continue" }).click();

	// Step 3: profile
	await page.locator("#name").fill("Sekar Ayu");
	await page.getByRole("button", { name: "Finish & open admin" }).click();
	await expect(page.getByRole("heading", { name: "Your page is ready, Sekar!" })).toBeVisible();

	// Creator page: send 3 coffees (Rp5.000 each by default)
	await page.goto("/?lang=en");
	await page.getByRole("radio", { name: /3 coffees/ }).check();
	await page.locator("#tip-name").fill("Dewi");
	await page.locator("#tip-msg").fill("Semangat!");
	await page.getByRole("button", { name: /^Send 3 coffees/ }).click();
	await expect(page).toHaveURL(/\/tip\/kk-/);
	const orderId = new URL(page.url()).pathname.split("/").pop()!;

	// Midtrans's settlement notification, signed the way Midtrans signs it
	const n = { order_id: orderId, status_code: "200", gross_amount: "15000.00", transaction_status: "settlement" };
	const signature_key = createHash("sha512").update(n.order_id + n.status_code + n.gross_amount + SERVER_KEY).digest("hex");
	const res = await request.post("/api/midtrans/notification", { data: { ...n, signature_key } });
	expect(res.ok()).toBe(true);

	// The status page polls and turns to paid
	await expect(page.getByRole("heading", { name: "Thank you, Dewi!" })).toBeVisible({ timeout: 20_000 });

	// Tip history lists it as paid
	await page.goto("/admin/tips?lang=en");
	const row = page.getByRole("row").filter({ hasText: "Dewi" });
	await expect(row).toContainText("Rp15.000");
	await expect(row).toContainText("Paid");
});
