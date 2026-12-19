import { defineConfig } from "@playwright/test";
import { MOCK_PORT, SECRET, WORKER } from "./e2e/mock";

const STATE = ".wrangler/e2e"; // a fresh local D1 and KV for every run

export default defineConfig({
	testDir: "e2e",
	timeout: 60_000,
	use: { baseURL: WORKER, locale: "en-GB", trace: "retain-on-failure" },
	webServer: {
		// Runs the built Worker (npm run build first), as `wrangler dev` serves it.
		command: [
			`rm -rf ${STATE}`,
			`wrangler d1 migrations apply DB --local --persist-to ${STATE}`,
			`wrangler dev -c dist/kirimkopi/wrangler.json --port 8788 --persist-to ${STATE} --var KIRIMKOPI_SECRET:${SECRET} --var MIDTRANS_MOCK_URL:http://127.0.0.1:${MOCK_PORT}`,
		].join(" && "),
		url: `${WORKER}/api/health`,
		timeout: 120_000,
		reuseExistingServer: false,
	},
});
