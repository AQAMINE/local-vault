import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test } from "vitest";
import { App } from "../../app/App";
import { LANGUAGES, loadLanguage, TEXTS } from "../../i18n/languages";

beforeEach(() => localStorage.clear());

/** Every text by its path. Functions get sample values. */
function flatten(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") {
    const isList = path.endsWith("sameAs");
    return [1, 2, 5, 11].map((n) => [`${path}(${n})`, value(isList ? ["N"] : n, n)]);
  }
  return Object.entries(value as object).flatMap(([key, one]) => flatten(one, `${path}.${key}`));
}

describe.each(["fr", "ar"] as const)("%s", (language) => {
  const english = new Map(flatten(TEXTS.en));
  const texts = flatten(TEXTS[language]);

  test("has the same entries as English, and none is empty", () => {
    expect(texts.map(([path]) => path)).toEqual([...english.keys()]);
    expect(texts.filter(([, text]) => !text.trim() || /undefined|~/.test(text))).toEqual([]);
  });

  test("leaves no sentence in English", () => {
    const same = texts.filter(([path, text]) => text === english.get(path) && text.includes(" "));
    expect(same).toEqual([]);
  });
});

test("Arabic texts are in Arabic, with the right plurals", () => {
  const latin = flatten(TEXTS.ar).filter(
    ([path, text]) =>
      !/^\.(locale|cards\.(month|year)Hint)/.test(path) && !/[\u0600-\u06ff]/.test(text),
  );
  expect(latin).toEqual([]);
  expect([1, 2, 3, 11].map(TEXTS.ar.trash.text).join(" ")).toMatch(
    /يوم واحد.*يومان.*3 أيام.*11 يومًا/,
  );
});

test("starts in the language of the browser, unless the user chose one", () => {
  expect(loadLanguage(["de-DE", "fr-MA", "en"])).toBe("fr");
  expect(loadLanguage(["AR-ma"])).toBe("ar");
  expect(loadLanguage(["de"])).toBe("en");
  localStorage.setItem("local-vault-language", "ar");
  expect(loadLanguage(["fr"])).toBe("ar");
  localStorage.setItem("local-vault-language", "<b>");
  expect(loadLanguage(["fr"])).toBe("fr");
});

test("the settings change the language and the direction at once", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Settings" }));
  fireEvent.click(screen.getByRole("button", { name: "العربية" }));
  expect(document.documentElement).toMatchObject({ lang: "ar", dir: "rtl" });
  expect(screen.getByRole("heading", { name: "الإعدادات" })).toBeDefined();
  expect({ ...localStorage }).toEqual({ "local-vault-language": "ar" });

  fireEvent.click(screen.getByRole("button", { name: "Français" }));
  expect(document.documentElement).toMatchObject({ lang: "fr", dir: "ltr" });
  expect(LANGUAGES).toHaveLength(3);
});
