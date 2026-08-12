import { defineConfig } from "vitest/config";

// 2026-08-12: labs を eval-lab へ一本化（ADR-0009）したため対象テストは無し。
// passWithNoTests でグリーンを維持する。
export default defineConfig({
  test: {
    include: ["labs/**/*.test.{ts,mjs}"],
    passWithNoTests: true,
    environment: "node",
  },
});
