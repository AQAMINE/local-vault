import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

const MASTER = "a long master password";

async function createVault(page: Page) {
  await page.goto("/");
  await page.getByLabel("New master password").fill(MASTER);
  await page.getByLabel("Repeat it").fill(MASTER);
  await page.getByRole("button", { name: "Create vault" }).click();
}

async function addPassword(page: Page, title: string, password: string) {
  await page.getByRole("button", { name: "Add password" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Website").fill("example.com");
  await page.getByLabel("Username").fill("someone");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Add", exact: true }).click();
}

test("passwords survive export, reload and import", async ({ page }) => {
  await createVault(page);
  await addPassword(page, "Mail", "mail-secret");
  await addPassword(page, "Bank", "bank-secret");

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export a copy" }).click();
  const file = await readFile(await (await downloading).path());
  expect(file.toString()).not.toContain("bank-secret");
  await page.getByRole("button", { name: "The file is there" }).click();

  await page.reload();
  await page
    .getByLabel("Import a vault file")
    .setInputFiles({ name: "my-vault.vault", mimeType: "application/octet-stream", buffer: file });
  await page.getByLabel("Master password", { exact: true }).fill(MASTER);
  await page.getByRole("button", { name: "Unlock" }).click();

  await expect(page.getByRole("listitem")).toHaveCount(2);
  await page.getByLabel("Search passwords").fill("bank");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByText("bank-secret")).toBeVisible();
});

test("copying works and locking clears the clipboard and the screen", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await createVault(page);
  await addPassword(page, "Mail", "mail-secret");
  await page.getByRole("button", { name: "Show password" }).click();
  await page.getByRole("button", { name: "Copy password" }).click();
  await expect(page.getByRole("alert")).toContainText("Password copied");
  const readClipboard = () => page.evaluate(() => navigator.clipboard.readText());
  expect(await readClipboard()).toBe("mail-secret");

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Lock" }).click();
  await expect(page.getByRole("status")).toHaveText("Locked. No vault is open.");
  await expect.poll(readClipboard).toBe("");
  expect(await page.content()).not.toContain("mail-secret");
});

test("an open form blocks saving and warns before locking", async ({ page }) => {
  await createVault(page);
  await page.getByRole("button", { name: "Add password" }).click();
  await page.getByLabel("Title").fill("Half typed");
  await expect(page.getByRole("button", { name: "Export a copy" })).toBeDisabled();

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Lock" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("Half typed");
});
