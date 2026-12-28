import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SecretClipboard } from "../../core/security/clipboard";

let content = "";
let hasFocus = true;

beforeEach(() => {
  vi.useFakeTimers();
  content = "";
  hasFocus = true;
  vi.spyOn(document, "hasFocus").mockImplementation(() => hasFocus);
  vi.stubGlobal("navigator", {
    clipboard: { writeText: async (text: string) => void (content = text) },
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("clears a copied secret after the delay", async () => {
  await new SecretClipboard().copy("secret", 15_000);
  await vi.advanceTimersByTimeAsync(14_999);
  expect(content).toBe("secret");
  await vi.advanceTimersByTimeAsync(1);
  expect(content).toBe("");
});

test("a second copy restarts the delay", async () => {
  const clipboard = new SecretClipboard();
  await clipboard.copy("one", 15_000);
  await vi.advanceTimersByTimeAsync(10_000);
  await clipboard.copy("two", 15_000);
  await vi.advanceTimersByTimeAsync(10_000);
  expect(content).toBe("two");
});

test("waits for focus when the user is in another window", async () => {
  await new SecretClipboard().copy("secret", 15_000);
  hasFocus = false;
  await vi.advanceTimersByTimeAsync(15_000);
  expect(content).toBe("secret");
  hasFocus = true;
  window.dispatchEvent(new Event("focus"));
  await vi.advanceTimersByTimeAsync(0);
  expect(content).toBe("");
});

test("keeps something else that the user copied on the page", async () => {
  const clipboard = new SecretClipboard();
  await clipboard.copy("secret", 15_000);
  content = "a sentence";
  document.dispatchEvent(new Event("copy"));
  await vi.advanceTimersByTimeAsync(15_000);
  await clipboard.clear();
  expect(content).toBe("a sentence");
});
