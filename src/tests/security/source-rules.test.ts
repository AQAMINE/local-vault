import { expect, test } from "vitest";

const files = import.meta.glob<string>(["../../**/*.{ts,tsx}", "!../../tests/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

/** The one file that may use browser storage. theme.test.ts checks what it stores. */
const STORAGE_FILE = "../../core/preferences/stored-choice.ts";

test.each([
  ["raw HTML", /dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|document\.write/],
  ["code from text", /\beval\(|new Function/],
  ["browser storage", /localStorage|sessionStorage|indexedDB|document\.cookie/],
  ["the console", /console\./],
  ["the network", /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/],
  ["weak randomness", /Math\.random/],
])("the application code never uses %s", (name, pattern) => {
  expect(Object.keys(files).length).toBeGreaterThan(20);
  const found = Object.entries(files).filter(([, source]) => pattern.test(source));
  expect(found.map(([path]) => path)).toEqual(name === "browser storage" ? [STORAGE_FILE] : []);
});
