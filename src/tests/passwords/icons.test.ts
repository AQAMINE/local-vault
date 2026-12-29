import { expect, test } from "vitest";
import { BRAND_ICONS } from "../../features/passwords/icons/brand-icons";
import { findIcon, iconName, searchIcons } from "../../features/passwords/icons/find-icons";
import { GENERAL_ICONS } from "../../features/passwords/icons/general-icons";

const ALL = [...BRAND_ICONS, ...GENERAL_ICONS];

import { ICON_NAMES } from "../../features/passwords/icons/icon-names";
import type { Language } from "../../i18n/languages";

test("every icon has its own id, in the form that the vault accepts", () => {
  expect(new Set(ALL.map(({ id }) => id)).size).toBe(ALL.length);
  for (const { id } of ALL) expect(id).toMatch(/^[a-z0-9-]{1,40}$/);
});

test("icons are only drawings: no links, scripts or styles", () => {
  for (const { path, color } of BRAND_ICONS) {
    expect(path).toMatch(/^[\sMmLlHhVvCcSsQqTtAaZz\d.,e+-]+$/);
    expect(color).toMatch(/^#[0-9a-f]{6}$/);
  }
  const tags = new Set(GENERAL_ICONS.flatMap(({ shapes }) => shapes.map(([tag]) => tag)));
  for (const tag of tags) {
    expect(["path", "rect", "circle", "line", "polyline", "polygon", "ellipse"]).toContain(tag);
  }
});

const names = (query: string, language: Language = "en") => {
  const { brands, general } = searchIcons(query, language);
  return [...brands, ...general].map((icon) => iconName(icon, language));
};

test("searches names and keywords, and puts the best match first", () => {
  expect(names("")).toHaveLength(ALL.length);
  expect(names("  GMAIL ")[0]).toBe("Gmail");
  expect(names("google drive")).toEqual(["Google Drive"]);
  expect(names("amazon")).toContain("Shopping");
  expect(names("no such icon")).toEqual([]);
});

test("finds general icons in French and Arabic, and still in English", () => {
  expect(names("banque", "fr")[0]).toBe("Banque");
  expect(names("bank", "fr")).toContain("Banque");
  expect(names("بنك", "ar")[0]).toBe("بنك");
  expect(names("google drive", "ar")).toEqual(["Google Drive"]);
  // Every general icon has both names, and no name is for an icon that does not exist.
  expect(Object.keys(ICON_NAMES).sort()).toEqual(GENERAL_ICONS.map(({ id }) => id).sort());
});

test("an unknown icon is not found", () => {
  expect(findIcon("")).toBeUndefined();
  expect(findIcon("constructor")).toBeUndefined();
});
