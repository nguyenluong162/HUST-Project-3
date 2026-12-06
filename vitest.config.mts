import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Unit test (npm test): không gọi model, không cần CSDL. */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./evals/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
