import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createEmptyPayload, validatePayload } from "../../core/vault/vault-schema";
import type { PasswordInput } from "../../features/passwords/password.types";
import {
  normalizeUrl,
  validatePasswordInput,
} from "../../features/passwords/password.validation";
import {
  addPassword,
  deletePassword,
  editPassword,
  findPasswords,
  toggleFavorite,
} from "../../features/passwords/services/password.service";

const input = (change: Partial<PasswordInput> = {}): PasswordInput => ({
  title: "Mail",
  icon: "",
  url: "https://mail.example.com/",
  username: "amina",
  password: " keep my spaces ",
  notes: "",
  ...change,
});

beforeEach(() => void vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") }));
afterEach(() => void vi.useRealTimers());

describe("add, edit and delete", () => {
  test("adds a valid record with a new id", () => {
    const one = addPassword(input({ title: "  Mail  " }))(createEmptyPayload());
    const two = addPassword(input())(one);
    expect(two.passwords).toHaveLength(2);
    expect(two.passwords[0]).toMatchObject({
      title: "Mail",
      password: " keep my spaces ",
      favorite: false,
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    expect(two.passwords[0]!.id).not.toBe(two.passwords[1]!.id);
    expect(validatePayload(two)).toEqual(two);
  });

  test("editing keeps the id, creation date, favorite mark and other records", () => {
    let payload = addPassword(input({ title: "Other" }))(
      addPassword(input())(createEmptyPayload()),
    );
    const { id } = payload.passwords[0]!;
    payload = toggleFavorite(id)(payload);
    vi.setSystemTime(new Date("2026-02-01T00:00:00Z"));
    const edited = editPassword(id, input({ username: "new" }))(payload);

    expect(edited.passwords[0]).toEqual({
      ...payload.passwords[0],
      username: "new",
      updatedAt: "2026-02-01T00:00:00.000Z",
    });
    expect(edited.passwords[1]).toBe(payload.passwords[1]);
  });

  test("deletes only the chosen record", () => {
    const payload = addPassword(input({ title: "B" }))(addPassword(input())(createEmptyPayload()));
    const left = deletePassword(payload.passwords[0]!.id)(payload);
    expect(left.passwords.map(({ title }) => title)).toEqual(["B"]);
  });
});

describe("search and favorites", () => {
  const payload = [
    input({ title: "Zebra bank", icon: "", url: "https://bank.example/", username: "u1" }),
    input({ title: "Apple", icon: "", url: "", username: "Karim" }),
    input({ title: "Forum", icon: "", url: "https://talk.example/", username: "u3" }),
  ].reduce((result, item) => addPassword(item)(result), createEmptyPayload());
  const titles = (query: string, favoritesOnly = false, records = payload.passwords) =>
    findPasswords(records, query, favoritesOnly).map(({ title }) => title);

  test("finds by title, website or username in any letter case", () => {
    expect(titles("ZEBRA")).toEqual(["Zebra bank"]);
    expect(titles("talk.ex")).toEqual(["Forum"]);
    expect(titles(" karim ")).toEqual(["Apple"]);
    expect(titles("")).toEqual(["Apple", "Forum", "Zebra bank"]);
    expect(titles("nothing")).toEqual([]);
  });

  test("does not search inside passwords", () => {
    expect(titles("keep my")).toEqual([]);
  });

  test("puts favorites first and can show only them", () => {
    const { passwords } = toggleFavorite(payload.passwords[0]!.id)(payload);
    expect(titles("", false, passwords)).toEqual(["Zebra bank", "Apple", "Forum"]);
    expect(titles("", true, passwords)).toEqual(["Zebra bank"]);
  });
});

describe("validation", () => {
  test("requires a title and a password", () => {
    expect(Object.keys(validatePasswordInput(input({ title: " ", password: "" })))).toEqual([
      "title",
      "password",
    ]);
    expect(validatePasswordInput(input({ url: "", username: "" }))).toEqual({});
  });

  test("rejects values that the vault would refuse", () => {
    const long = "x".repeat(2_001);
    const errors = validatePasswordInput(
      input({ title: long, username: long, password: long, notes: "x".repeat(20_001) }),
    );
    expect(Object.keys(errors).sort()).toEqual(["notes", "password", "title", "username"]);
  });

  test.each([
    ["example.com", "https://example.com/"],
    ["localhost:8080/x", "https://localhost:8080/x"],
    ["http://example.com/a?b=c", "http://example.com/a?b=c"],
  ])("accepts the address %s", (text, expected) => {
    expect(normalizeUrl(text)).toBe(expected);
  });

  test.each([
    "javascript:alert(1)",
    " JaVaScRiPt:alert(1)",
    "java\nscript:alert(1)",
    "data:text/html,x",
    "file:///etc/passwd",
    "not a url",
    "https://",
  ])("rejects the address %j", (text) => {
    expect(normalizeUrl(text)).toBeNull();
    expect(validatePasswordInput(input({ url: text })).url).toBeDefined();
  });
});
