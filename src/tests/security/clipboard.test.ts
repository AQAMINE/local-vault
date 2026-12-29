import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SecretClipboard } from "../../core/security/clipboard";

let content = "";
let hasFocus = true;
/** Firefox and Safari allow writing only just after a click or a key. */
let isAllowed = true;

beforeEach(() => {
  vi.useFakeTimers();
  content = "";
  hasFocus = true;
  isAllowed = true;
  vi.spyOn(document, "hasFocus").mockImplementation(() => hasFocus);
  vi.stubGlobal("navigator", {
    clipboard: {
      writeText: async (text: string) => {
        if (!hasFocus || !isAllowed) throw new Error("Not allowed");
        content = text;
      },
    },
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

test("waits for a click where the browser asks for one, and says so once", async () => {
  const onBlocked = vi.fn();
  await new SecretClipboard().copy("secret", 15_000, onBlocked);
  isAllowed = false;
  await vi.advanceTimersByTimeAsync(15_000);
  window.dispatchEvent(new Event("focus"));
  await vi.advanceTimersByTimeAsync(0);
  expect(content).toBe("secret");
  expect(onBlocked).toHaveBeenCalledOnce();

  isAllowed = true;
  window.dispatchEvent(new Event("click"));
  await vi.advanceTimersByTimeAsync(0);
  expect(content).toBe("");
  content = "something new";
  window.dispatchEvent(new Event("click"));
  await vi.advanceTimersByTimeAsync(0);
  expect(content).toBe("something new");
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
