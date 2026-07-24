import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["labs/**/*.test.{ts,mjs}"],
    environment: "node",
  },
});
