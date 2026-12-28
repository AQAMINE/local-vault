import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { pagePolicy, SECURITY_HEADERS } from "./security-headers.ts";

export default defineConfig({
  plugins: [react(), pagePolicy()],
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1", headers: SECURITY_HEADERS },
  build: { sourcemap: false },
  test: {
    environment: "jsdom",
    include: ["src/tests/**/*.test.{ts,tsx}"],
    setupFiles: ["src/tests/setup.ts"],
  },
});
