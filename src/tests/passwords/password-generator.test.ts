import { expect, test } from "vitest";
import {
  GENERATED_LENGTHS,
  generatePassword,
} from "../../features/passwords/services/password-generator";

test.each(GENERATED_LENGTHS)("makes %i characters with every kind in it", (length) => {
  for (let i = 0; i < 200; i++) {
    const password = generatePassword(length, true);
    expect(password).toHaveLength(length);
    for (const kind of [/[A-Z]/, /[a-z]/, /[2-9]/, /[!#$%&*+\-=?@^_]/]) {
      expect(password).toMatch(kind);
    }
  }
});

test("leaves out symbols on request, and characters that look alike always", () => {
  for (let i = 0; i < 200; i++) {
    expect(generatePassword(32, false)).toMatch(/^[A-HJ-NP-Za-kmnp-z2-9]{32}$/);
  }
});

test("never repeats a password and uses all characters about equally", () => {
  const passwords = Array.from({ length: 2_000 }, () => generatePassword(32, true));
  expect(new Set(passwords).size).toBe(2_000);

  const counts = new Map<string, number>();
  for (const char of passwords.join("")) counts.set(char, (counts.get(char) ?? 0) + 1);
  expect(counts.size).toBe(24 + 24 + 8 + 13);
  const average = (2_000 * 32) / counts.size;
  for (const count of counts.values()) {
    expect(count / average).toBeGreaterThan(0.75);
    expect(count / average).toBeLessThan(1.25);
  }
});
