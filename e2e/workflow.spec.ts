import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

const MASTER = "a long master password";

async function fill(page: Page, values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
}

const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

async function exportVault(page: Page) {
  const downloading = page.waitForEvent("download");
  await click(page, "Export a copy");
  const file = await readFile(await (await downloading).path());
  await click(page, "The file is there");
  await expect(page.getByRole("status")).toHaveText("Unlocked. All changes saved.");
  return file;
}

async function importVault(page: Page, buffer: Buffer) {
  await page
    .getByLabel("Import a vault file")
    .setInputFiles({ name: "my-vault.vault", mimeType: "application/octet-stream", buffer });
}

async function unlock(page: Page, password: string) {
  await fill(page, { "Master password": password });
  await click(page, "Unlock");
}

test("the complete workflow, from creating a vault to reopening it twice", async ({ page }) => {
  await page.goto("/");
  await fill(page, { "New master password": MASTER, "Repeat it": MASTER });
  await click(page, "Create vault");

  for (const [title, password] of [
    ["Mail", "mail-secret"],
    ["Bank", "bank-secret"],
  ] as const) {
    await click(page, "Add password");
    await fill(page, { Title: title, Website: "example.com", Username: "me", Password: password });
    await click(page, "Add");
  }
  for (const [name, number] of [
    ["Amina", "4111 1111 1111 1111"],
    ["Karim", "3782 822463 10005"],
  ] as const) {
    await click(page, "Add card");
    await fill(page, {
      "Name on card": name,
      "Card number": number,
      "Expiry month": "12",
      "Expiry year": "2035",
    });
    await click(page, "Add");
  }

  const first = await exportVault(page);
  for (const secret of ["bank-secret", "4111111111111111", "Amina", MASTER]) {
    expect(first.toString()).not.toContain(secret);
  }
  await click(page, "Lock");
  await expect(page.getByRole("listitem")).toHaveCount(0);

  // A reload proves that the file alone is enough to get everything back.
  await page.reload();
  await importVault(page, first);
  await unlock(page, "an incorrect password");
  await expect(page.getByRole("alert")).toContainText("Wrong master password");
  await expect(page.getByRole("listitem")).toHaveCount(0);

  await unlock(page, MASTER);
  await expect(page.getByRole("listitem")).toHaveCount(4);
  const mail = page.getByRole("listitem", { name: "Mail" });
  await mail.getByRole("button", { name: "Show password" }).click();
  await expect(mail).toContainText("mail-secret");
  const card = page.getByRole("listitem", { name: "Karim, ending in 0005" });
  await expect(card).toContainText("12/2035");
  await card.getByRole("button", { name: "Show card number" }).click();
  await expect(card).toContainText("3782 8224 6310 005");

  await mail.getByRole("button", { name: "Edit" }).click();
  await fill(page, { Password: "changed-secret" });
  await click(page, "Apply changes");
  await card.getByRole("button", { name: "Edit" }).click();
  await fill(page, { "Expiry year": "2036" });
  await click(page, "Apply changes");
  await expect(page.getByRole("status")).toHaveText("Unlocked. You have unsaved changes.");

  const second = await exportVault(page);
  await page.reload();
  await importVault(page, second);
  await unlock(page, MASTER);
  await expect(page.getByRole("listitem")).toHaveCount(4);
  await mail.getByRole("button", { name: "Show password" }).click();
  await expect(mail).toContainText("changed-secret");
  await expect(card).toContainText("12/2036");
});

test("two open forms both have to be closed before saving", async ({ page }) => {
  await page.goto("/");
  await fill(page, { "New master password": MASTER, "Repeat it": MASTER });
  await click(page, "Create vault");
  await click(page, "Add password");
  await click(page, "Add card");
  const save = page.getByRole("button", { name: "Export a copy" });

  await page.getByRole("form", { name: "Card details" }).getByText("Cancel").click();
  await expect(save).toBeDisabled();
  await page.getByRole("form", { name: "Password details" }).getByText("Cancel").click();
  await expect(save).toBeEnabled();
});
