import { expect, test } from "@playwright/test";
import {
  addPassword,
  button,
  click,
  createVault,
  expectLocked,
  exportVault,
  fill,
  importVault,
  MASTER,
  unlock,
} from "./helpers";

test("passwords survive export, reload and import", async ({ page }) => {
  await createVault(page);
  await addPassword(page, "Mail", "mail-secret");
  await addPassword(page, "Bank", "bank-secret");
  const file = await exportVault(page);
  expect(file.toString()).not.toContain("bank-secret");

  await page.reload();
  await importVault(page, file);
  await unlock(page, MASTER);
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await page.getByLabel("Search passwords").fill("bank");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await click(page, "Show password");
  await expect(page.getByText("bank-secret")).toBeVisible();
});

test("copying works and locking clears the clipboard and the screen", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await createVault(page);
  await addPassword(page, "Mail", "mail-secret");
  await click(page, "Show password");
  await click(page, "Copy password");
  await expect(page.getByRole("status")).toContainText("Password copied");
  const readClipboard = () => page.evaluate(() => navigator.clipboard.readText());
  expect(await readClipboard()).toBe("mail-secret");

  await click(page, "Lock");
  await click(page, "Lock without saving");
  await expectLocked(page);
  await expect.poll(readClipboard).toBe("");
  expect(await page.content()).not.toContain("mail-secret");
});

test("an open form protects its text and blocks the page behind it", async ({ page }) => {
  await createVault(page);
  await click(page, "Add password");
  await fill(page, { Title: "Half typed" });
  await expect(button(page, "Save").click({ timeout: 500 })).rejects.toThrow();

  await page.keyboard.press("Escape");
  await expect(page.getByText("Discard what you typed?")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Discard what you typed?")).toHaveCount(0);
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("Half typed");
});

test("the icon picker keeps the form and works with the keyboard", async ({ page }) => {
  await createVault(page);
  await click(page, "Add password");
  await fill(page, { Title: "Half typed" });
  await click(page, "Choose icon");
  await page.keyboard.type("no such icon");
  await expect(page.getByText("No icon matches")).toBeVisible();
  // Enter in the search must not send the form behind it.
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Search icons")).toHaveCount(0);
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("Half typed");
  await expect(page.getByRole("alert")).toHaveCount(0);
});
