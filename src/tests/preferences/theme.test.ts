import { beforeEach, expect, test, vi } from "vitest";
import { loadThemeChoice, resolveTheme, saveThemeChoice } from "../../core/preferences/theme";

beforeEach(() => localStorage.clear());

const at = (hour: number, minute = 0) => new Date(2026, 5, 15, hour, minute);

test.each([
  [at(6, 59), "dark"],
  [at(7), "light"],
  [at(18, 59), "light"],
  [at(19), "dark"],
  [at(0), "dark"],
])("follows the local time: %s", (time, theme) => {
  expect(resolveTheme("auto", time)).toBe(theme);
});

test("a manual choice wins over the time", () => {
  expect(resolveTheme("light", at(23))).toBe("light");
  expect(resolveTheme("dark", at(12))).toBe("dark");
});

test("stores only a manual choice", () => {
  saveThemeChoice("dark");
  expect({ ...localStorage }).toEqual({ "local-vault-theme": "dark" });
  expect(loadThemeChoice()).toBe("dark");
  saveThemeChoice("auto");
  expect(localStorage).toHaveLength(0);
});

test("ignores an unknown stored value and blocked storage", () => {
  localStorage.setItem("local-vault-theme", "<script>");
  expect(loadThemeChoice()).toBe("auto");
  const blocked = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  expect(loadThemeChoice()).toBe("auto");
  blocked.mockRestore();
});
