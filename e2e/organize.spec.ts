import { expect, type Page, test } from "@playwright/test";
import {
  addPassword,
  click,
  createVault,
  expectState,
  exportVault,
  fill,
  importVault,
  MASTER,
  openTab,
  unlock,
} from "./helpers";

const chooseCsv = (page: Page, content: string) =>
  page.getByLabel("Password file", { exact: true }).setInputFiles({
    name: "Chrome Passwords.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(content),
  });

test("import from Chrome, then find and change a reused password", async ({ page }) => {
  await createVault(page);
  await click(page, "Import");
  await chooseCsv(page, "date,amount\n1,2");
  await expect(page.getByRole("alert")).toContainText("not a password file");
  await chooseCsv(
    page,
    `name,url,username,password,note
github.com,https://github.com/,me,sunshine1,
netflix.com,https://netflix.com/,me,sunshine1,
empty.example,https://empty.example/,me,,
`,
  );
  await expect(page.getByRole("dialog")).toContainText("2 new passwords in Chrome Passwords.csv");
  await click(page, "Import 2 passwords");
  await expect(page.getByRole("dialog")).toContainText("delete Chrome Passwords.csv");
  await click(page, "Done");
  await expect(page.locator('[data-icon="github"]')).toBeVisible();

  await openTab(page, "Health");
  await expect(page.getByRole("button", { name: /^Reused/ })).toContainText("2");
  const github = page.getByRole("listitem", { name: "github.com" });
  await expect(github).toContainText("Same as netflix.com");
  await github.getByRole("button", { name: "Change" }).click();
  await click(page, "Generate");
  await click(page, "Apply changes");
  await expect(github).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Reused/ })).toContainText("0");
  await expect(page.getByRole("listitem", { name: "netflix.com" })).toContainText("Weak");
});

test("the trash and old passwords survive saving, and can be restored", async ({ page }) => {
  await createVault(page);
  await addPassword(page, "Mail", "first-secret");
  await addPassword(page, "Bank", "bank-secret");
  const mail = page.getByRole("listitem", { name: "Mail" });
  await mail.getByRole("button", { name: "Edit" }).click();
  await fill(page, { Password: "second-secret" });
  await click(page, "Apply changes");
  await page
    .getByRole("listitem", { name: "Bank" })
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page.getByRole("listitem")).toHaveCount(1);
  const file = await exportVault(page);
  expect(file.toString()).not.toMatch(/first-secret|bank-secret/);

  await page.reload();
  await importVault(page, file);
  await unlock(page, MASTER);
  await mail.getByText("Old passwords (1)").click();
  await click(page, "Show old password");
  await expect(mail).toContainText("first-secret");

  await openTab(page, "Trash");
  await expect(page.getByRole("listitem", { name: "Bank" })).toContainText("30 days left");
  await click(page, "Restore");
  await expect(page.getByRole("heading", { name: "The trash is empty" })).toBeVisible();
  await openTab(page, "Passwords");
  await page
    .getByRole("listitem", { name: "Bank" })
    .getByRole("button", { name: "Delete" })
    .click();
  await openTab(page, "Trash");
  await click(page, "Empty trash");
  await click(page, "Delete everything");
  await expect(page.getByRole("heading", { name: "The trash is empty" })).toBeVisible();
});

test("reminds about a backup, and saves its date in the open file", async ({ page }) => {
  await page.addInitScript(() => {
    const pick = async () =>
      (await navigator.storage.getDirectory()).getFileHandle("picked.vault", { create: true });
    window.showOpenFilePicker = async () => [await pick()];
    window.showSaveFilePicker = pick;
  });
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") });
  await createVault(page);
  await addPassword(page, "Mail");
  await click(page, "Save");
  await expectState(page, "All changes saved");
  await expect(page.getByText("You have no backup yet")).toHaveCount(0);

  const reopen = async (date: string) => {
    await page.clock.setSystemTime(new Date(date));
    await page.reload();
    await click(page, "Open vault");
    await unlock(page, MASTER);
    await expectState(page, "All changes saved");
  };
  await reopen("2026-01-03T10:00:00Z");
  await expect(page.getByText("You have no backup yet")).toBeVisible();
  const downloading = page.waitForEvent("download");
  await click(page, "Make a backup");
  expect((await downloading).suggestedFilename()).toBe("picked-backup-2026-01-03.vault");
  await click(page, "The file is there");
  await expect(page.getByRole("status")).toContainText("Backup done");
  await expectState(page, "All changes saved");

  await reopen("2026-01-05T10:00:00Z");
  await expect(page.getByText("You have no backup yet")).toHaveCount(0);
});
