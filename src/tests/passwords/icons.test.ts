import { expect, test } from "vitest";
import { BRAND_ICONS } from "../../features/passwords/icons/brand-icons";
import { findIcon, searchIcons } from "../../features/passwords/icons/find-icons";
import { GENERAL_ICONS } from "../../features/passwords/icons/general-icons";

const ALL = [...BRAND_ICONS, ...GENERAL_ICONS];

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

const names = (query: string) => {
  const { brands, general } = searchIcons(query);
  return [...brands, ...general].map(({ label }) => label);
};

test("searches names and keywords, and puts the best match first", () => {
  expect(names("")).toHaveLength(ALL.length);
  expect(names("  GMAIL ")[0]).toBe("Gmail");
  expect(names("google drive")).toEqual(["Google Drive"]);
  expect(names("amazon")).toContain("Shopping");
  expect(names("no such icon")).toEqual([]);
});

test("an unknown icon is not found", () => {
  expect(findIcon("")).toBeUndefined();
  expect(findIcon("constructor")).toBeUndefined();
});
