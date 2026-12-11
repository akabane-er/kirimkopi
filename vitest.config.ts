import { defineConfig } from "vitest/config";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";

// Separate from vite.config.ts: tests run inside workerd with the bindings from wrangler.json.
export default defineConfig(async () => ({
	plugins: [
		cloudflareTest({
			wrangler: { configPath: "./wrangler.json" },
			miniflare: {
				bindings: {
					TEST_MIGRATIONS: await readD1Migrations("./migrations"),
					KIRIMKOPI_SECRET: "test-secret-test-secret-test-secret-0123",
				},
			},
		}),
	],
	test: {
		include: ["src/**/*.test.ts"],
		setupFiles: ["./src/worker/test/apply-migrations.ts"],
	},
}));
