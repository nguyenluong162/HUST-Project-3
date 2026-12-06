import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Cấu hình riêng cho bộ đánh giá AI (gọi model thật, cần .env + Postgres). */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./evals/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["evals/**/*.eval.ts"],
    setupFiles: ["dotenv/config"],
    testTimeout: 15 * 60 * 1000,
  },
});
