import { defineConfig } from "vitest/config";

// Separate from vite.config.ts: the Cloudflare plugin can't run under Vitest's dev server.
export default defineConfig({
	test: { include: ["src/**/*.test.ts"] },
});
