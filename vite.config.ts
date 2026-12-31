import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { cloudflareHeaders, pagePolicy, SECURITY_HEADERS } from "./security-headers.ts";

export default defineConfig({
  plugins: [react(), pagePolicy(), cloudflareHeaders()],
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1", headers: SECURITY_HEADERS },
  build: {
    sourcemap: false,
    // The word lists for the password check are large, but they come from this computer.
    chunkSizeWarningLimit: 1000,
  },
  test: {
    environment: "jsdom",
    include: ["src/tests/**/*.test.{ts,tsx}"],
    setupFiles: ["src/tests/setup.ts"],
  },
});
