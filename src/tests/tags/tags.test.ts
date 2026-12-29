import { expect, test } from "vitest";
import {
  addTags,
  listTags,
  matchesFilter,
  suggestTags,
  usableFilter,
} from "../../features/tags/tags";

test("cleans what was typed, and never adds the same tag twice", () => {
  expect(addTags([], "  Work , family,, my   bank ")).toEqual(["Work", "family", "my bank"]);
  expect(addTags(["Work"], "work")).toEqual(["Work"]);
  expect(addTags([], "work", ["Work"])).toEqual(["Work"]);
  expect(addTags([], "العمل، البنك")).toEqual(["العمل", "البنك"]);
  expect(addTags([], "x".repeat(60))[0]).toHaveLength(40);
  expect(addTags([], Array.from({ length: 20 }, (_, i) => `t${i}`).join(","))).toHaveLength(10);
  expect(addTags(["a"], " ")).toEqual(["a"]);
});

test("filters by tag, and forgets a tag that nothing has any more", () => {
  const records = [{ tags: ["Bank", "Work"], favorite: true }, { tags: ["Work"] }];
  expect(listTags(records)).toEqual(["Bank", "Work"]);
  expect(records.filter((record) => matchesFilter(record, "tag:Bank"))).toHaveLength(1);
  expect(records.filter((record) => matchesFilter(record, "favorites"))).toHaveLength(1);
  expect(usableFilter("tag:Bank", records)).toBe("tag:Bank");
  expect(usableFilter("tag:Bank", records.slice(1))).toBe("all");
  expect(usableFilter("favorites", [])).toBe("favorites");
});

test("suggests each tag once, the ones of the vault first", () => {
  expect(suggestTags(["Home"], ["bank", "Home"], ["Work", "Bank"])).toEqual(["bank", "Work"]);
  expect(suggestTags(Array(10).fill("x"), ["a"], [])).toEqual([]);
});
