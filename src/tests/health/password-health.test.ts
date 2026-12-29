import { expect, test } from "vitest";
import { createEmptyPayload } from "../../core/vault/vault-schema";
import type { PasswordRecord } from "../../core/vault/vault.types";
import { checkPasswordHealth } from "../../features/health/password-health";
import { addPasswords } from "../../features/passwords/services/password.service";

const STRONG = "xK9#mQ2vLp7w";

function records(...entries: [title: string, password: string, changedAt?: string][]) {
  const inputs = entries.map(([title, password]) => ({
    title,
    password,
    icon: "",
    url: "",
    username: "",
    notes: "", tags: []
  }));
  return addPasswords(inputs)(createEmptyPayload()).passwords.map(
    (record, i): PasswordRecord => ({
      ...record,
      passwordChangedAt: entries[i]![2] ?? record.passwordChangedAt,
    }),
  );
}

test("finds weak, reused and old passwords, the most urgent first", async () => {
  const list = records(
    ["Fine", STRONG],
    ["Old", "vT7!qLz2@Wn8", "2020-01-01T00:00:00.000Z"],
    ["Reused A", "correct horse battery staple"],
    ["Reused B", "correct horse battery staple"],
    ["Weak", "sunshine1"],
  );
  const items = await checkPasswordHealth(list, new AbortController().signal);
  const title = (id: string) => list.find((record) => record.id === id)!.title;
  expect(items!.map((item) => [title(item.id), item.problems, item.sharedWith])).toEqual([
    ["Weak", ["weak"], []],
    ["Reused A", ["reused"], ["Reused B"]],
    ["Reused B", ["reused"], ["Reused A"]],
    ["Old", ["old"], []],
  ]);
  expect(JSON.stringify(items)).not.toMatch(/sunshine1|battery/);
});

test("stops when asked, and checks a large vault in a reasonable time", async () => {
  const many = records(
    ...Array.from({ length: 1_000 }, (_, i): [string, string] => ["x", `${STRONG}${i}`]),
  );
  const controller = new AbortController();
  const stopped = checkPasswordHealth(many, controller.signal);
  controller.abort();
  expect(await stopped).toBeNull();
  expect(await checkPasswordHealth(many, new AbortController().signal)).toEqual([]);
});
