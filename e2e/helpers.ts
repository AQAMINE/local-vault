import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";

export const MASTER = "a long master password";

export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

export const click = (page: Page, name: string) => button(page, name).click();

export async function fill(page: Page, values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
}

export const openTab = (page: Page, name: "Passwords" | "Credit cards" | "Notes" | "Health" | "Trash") =>
  page.getByRole("navigation").getByRole("button", { name }).click();

export async function createVault(page: Page) {
  await page.goto("/");
  await click(page, "Create new vault");
  await fill(page, { "New master password": MASTER, "Repeat it": MASTER });
  await page.getByRole("checkbox").check();
  await click(page, "Create vault");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expectState(page, "Unsaved changes");
}

export async function addPassword(page: Page, title: string, password = "secret") {
  await click(page, "Add password");
  await fill(page, { Title: title, Website: "example.com", Username: "me", Password: password });
  await click(page, "Add");
  await expect(page.getByRole("listitem", { name: title })).toBeVisible();
}

export const expectState = (page: Page, text: string) =>
  expect(page.getByRole("toolbar")).toContainText(text);

export const expectLocked = (page: Page) =>
  expect(page.getByRole("heading", { level: 1, name: /in one file you keep/ })).toBeVisible();

/** The master password window opens by itself after the file is loaded. */
export const importVault = (page: Page, buffer: Buffer, name = "my-vault.vault") =>
  page
    .getByLabel("Vault file", { exact: true })
    .setInputFiles({ name, mimeType: "application/octet-stream", buffer });

export async function unlock(page: Page, password: string) {
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Master password").fill(password);
  await dialog.getByRole("button", { name: "Unlock" }).click();
}

export async function exportVault(page: Page): Promise<Buffer> {
  const downloading = page.waitForEvent("download");
  await click(page, "Export a copy");
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("my-vault.vault");
  const file = await readFile(await download.path());
  await click(page, "The file is there");
  await expectState(page, "All changes saved");
  return file;
}
