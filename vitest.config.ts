import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// vallomar's tests (vitest) run unchanged; "@/..." resolves like in Next.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.ts", "test/**/*.test.ts"] },
});
