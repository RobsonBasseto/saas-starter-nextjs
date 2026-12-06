import { defineConfig } from "vitest/config";
import path from "node:path";
import "dotenv/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Os testes de webhook usam o Postgres de verdade (DATABASE_URL), em sequência.
    fileParallelism: false,
  },
});
