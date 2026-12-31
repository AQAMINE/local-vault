import type { Plugin } from "vite";

const COMMON_POLICY = [
  "default-src 'none'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "worker-src 'self'",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
];

/** For the page: only this application's own script files can run. */
const PAGE_POLICY = [...COMMON_POLICY, "script-src 'self'"].join("; ");

/**
 * For every response. The Argon2id worker follows the policy of its own
 * response, and it needs 'wasm-unsafe-eval' to start WebAssembly. That does not
 * allow JavaScript eval(). The page must satisfy both policies, so it stays strict.
 */
const RESPONSE_POLICY = [
  ...COMMON_POLICY,
  "script-src 'self' 'wasm-unsafe-eval'",
  "frame-ancestors 'none'",
].join("; ");

/** Any server that hosts the built files should send these headers too. */
export const SECURITY_HEADERS = {
  "Content-Security-Policy": RESPONSE_POLICY,
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  // The camera is only for taking the color of a card. The browser still asks first.
  "Permissions-Policy": "camera=(self), geolocation=(), microphone=(), payment=(), usb=()",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

/** Writes the page policy into the built index.html, so it applies on any server. */
export function pagePolicy(): Plugin {
  return {
    name: "page-policy",
    apply: "build",
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: PAGE_POLICY },
        injectTo: "head-prepend",
      },
      {
        tag: "meta",
        attrs: { name: "referrer", content: "no-referrer" },
        injectTo: "head-prepend",
      },
    ],
  };
}

/** Writes dist/_headers, the file where Cloudflare reads the headers to send. */
export function cloudflareHeaders(): Plugin {
  const lines = [
    "/*",
    ...Object.entries(SECURITY_HEADERS).map(([name, value]) => `  ${name}: ${value}`),
    // "no-transform" tells Cloudflare not to add its own scripts to the page.
    "  ! Cache-Control",
    "  Cache-Control: no-cache, no-transform",
    "/assets/*",
    "  ! Cache-Control",
    "  Cache-Control: public, max-age=31536000, immutable, no-transform",
  ];
  return {
    name: "cloudflare-headers",
    apply: "build",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "_headers", source: `${lines.join("\n")}\n` });
    },
  };
}
