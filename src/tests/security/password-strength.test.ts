import { afterEach, expect, test, vi } from "vitest";
import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import { checkMasterPassword } from "../../core/security/password-strength";

afterEach(() => vi.restoreAllMocks());

test.each([
  "password1234",
  "Password1234!",
  "P@ssw0rd2024!",
  "qwertyuiop12",
  "azertyuiop12",
  "motdepasse123",
  "123456789012",
  "aaaaaaaaaaaaaaaa",
  "amineamineamine",
  "casablanca2024",
  "local-vault-1234",
])("refuses %s", (password) => {
  expect(checkMasterPassword(password)).toMatchObject({ isLongEnough: true, isStrong: false });
});

test.each(["correct horse battery staple", "xK9#mQ2vLp7w", "lapin vert mange pizza"])(
  "accepts %s",
  (password) => {
    expect(checkMasterPassword(password)).toMatchObject({ isStrong: true, score: 4 });
  },
);

test("a short password is never strong", () => {
  expect(checkMasterPassword("xK9#mQ2vLp7")).toMatchObject({ isLongEnough: false, isStrong: false });
  expect(checkMasterPassword("").isStrong).toBe(false);
});

/** Looks for the text in everything that can be reached from the object. */
function holds(root: unknown, text: string): boolean {
  const seen = new Set<unknown>();
  const waiting: unknown[] = [root];
  while (waiting.length > 0) {
    const value = waiting.pop();
    if (typeof value === "string" && value.includes(text)) return true;
    if (typeof value !== "object" || value === null || seen.has(value)) continue;
    seen.add(value);
    if (ArrayBuffer.isView(value)) continue;
    if (value instanceof Map) for (const entry of value) waiting.push(...entry);
    // Not spread, because the word lists are too long for that.
    for (const child of Object.values(value)) waiting.push(child);
  }
  return false;
}

test("the estimator does not keep the password", () => {
  const original = ZxcvbnFactory.prototype.check;
  let estimator: unknown;
  let heldDuringCheck = false;
  vi.spyOn(ZxcvbnFactory.prototype, "check").mockImplementation(function (
    this: ZxcvbnFactory,
    ...args
  ) {
    estimator = this;
    const result = original.apply(this, args);
    if (args[0]) heldDuringCheck = holds(this, "zebra-lamp");
    return result;
  });
  checkMasterPassword("zebra-lamp-violin-77");
  // Proves that the search works: without the second check, the text would stay.
  expect(heldDuringCheck).toBe(true);
  expect(holds(estimator, "zebra-lamp")).toBe(false);
});
