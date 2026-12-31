import { expect, type Page, test } from "@playwright/test";
import {
  addPassword,
  button,
  click,
  createVault,
  expectLocked,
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

test("choose what to import, and compare the duplicates", async ({ page }) => {
  await createVault(page);
  await addPassword(page, "Mine", "mine");
  await click(page, "Import");
  await chooseCsv(
    page,
    `name,url,username,password,note
example.com,https://www.example.com/,me,from-chrome,
shop.example,https://shop.example/,me,old-one,
shop.example,https://www.shop.example/,me,"right,""one",
bank.example,https://bank.example/,me,bank-secret,
forum.example,https://forum.example/,me,forum-secret,
`,
  );
  const dialog = page.getByRole("dialog");
  const row = (name: string) => dialog.getByRole("listitem").filter({ hasText: name });
  await expect(dialog.getByRole("listitem")).toHaveCount(5);
  await expect(dialog).toContainText("4 of 5 selected");
  const known = row("www.example.com");
  await expect(dialog).not.toContainText("In your vault");
  await known.hover();
  await expect(known).toContainText("In your vault");
  await expect(known).not.toContainText("mine");
  await known.getByRole("button", { name: "Show password" }).click();
  await expect(known.locator("[popover]")).toContainText(/from-chrome.*Mine.*mine/s);
  await known.getByRole("button", { name: "Hide password" }).click();
  await dialog.getByRole("searchbox").hover();
  await expect(known).not.toContainText("In your vault");
  // Without a mouse. Escape closes the comparison first.
  await known.getByRole("button", { name: "Duplicate" }).press("Enter");
  await expect(known).toContainText("In your vault");
  await page.keyboard.press("Escape");
  await expect(known).not.toContainText("In your vault");
  await click(page, "Duplicates 1");
  await expect(dialog.getByRole("listitem")).toHaveCount(1);
  await click(page, "All 5");
  await expect(dialog).not.toContainText(/old-one|bank-secret/);

  const second = row("shop.example").nth(1);
  await second.getByRole("button", { name: "Show password" }).click();
  await expect(second).toContainText('right,"one');
  await click(page, "Select none");
  await expect(button(page, "Import 0 passwords")).toBeDisabled();
  await click(page, "Select all");
  await row("shop.example").first().getByRole("checkbox").uncheck();
  await second.getByRole("checkbox").check();
  await dialog.getByRole("searchbox").fill("forum");
  await row("forum.example").getByRole("checkbox").uncheck();
  await click(page, "Import 3 passwords");
  await expect(dialog).toContainText("Duplicate 1 of 1");
  await expect(dialog).toContainText("Mine");
  await page.keyboard.press("Escape");
  await click(page, "Import 3 passwords");
  await dialog.getByRole("button", { name: /^Replace/ }).click();
  await expect(dialog).toContainText("1 password was replaced");

  // A second profile with the same accounts.
  await click(page, "Import another file");
  await chooseCsv(
    page,
    "name,url,username,password\nbank,https://bank.example/x,ME,other\nshop,shop.example,me,s\nmine,example.com,me,m\nnew.example,https://new.example/,me,n",
  );
  await expect(dialog).toContainText("4 of 4 selected");
  await click(page, "Import 4 passwords");
  await expect(dialog).toContainText("Duplicate 1 of 3");
  await dialog.getByRole("button", { name: /^Keep both/ }).click();
  await expect(dialog).toContainText("Duplicate 2 of 3");
  await dialog.getByRole("checkbox", { name: "Do the same for the other duplicate" }).check();
  await dialog.getByRole("button", { name: /^Do not import/ }).click();
  await expect(dialog).toContainText("2 passwords were added");
  await click(page, "Done");

  await expect(page.getByRole("listitem")).toHaveCount(5);
  await expect(page.getByRole("listitem", { name: "forum.example" })).toHaveCount(0);
  const mine = page.getByRole("listitem", { name: "Mine" });
  await mine.getByRole("button", { name: "Show password" }).click();
  await expect(mine).toContainText("from-chrome");
  await expect(mine).toContainText("Old passwords (1)");
  const shop = page.getByRole("listitem", { name: "shop.example" });
  await shop.getByRole("button", { name: "Show password" }).click();
  await expect(shop).toContainText('right,"one');
});

test("every duplicate has its answers on the row, also an identical one", async ({ page }) => {
  await createVault(page);
  await click(page, "Import");
  const header = "name,url,username,password\n";
  await chooseCsv(page, `${header}a,a.example,me,1\nb,b.example,me,2\nc,c.example,me,3`);
  await click(page, "Import 3 passwords");
  await click(page, "Import another file");
  await chooseCsv(page, `${header}a,a.example,me,1\nb,b.example,me,2b\nc,c.example,me,3c`);

  const dialog = page.getByRole("dialog");
  const row = (name: string) => dialog.getByRole("listitem").filter({ hasText: `${name}.example` });
  const answer = (name: string, text: string) => row(name).getByRole("button", { name: text });
  await expect(answer("a", "Do not import")).toHaveAttribute("aria-pressed", "true");
  await expect(row("a").getByRole("checkbox")).not.toBeChecked();
  await answer("a", "Keep both").click();
  await expect(row("a").getByRole("checkbox")).toBeChecked();

  // One click for the two with another password, then a different answer for one of them.
  const all = dialog.getByRole("group", { name: "For the 2 duplicates with another password:" });
  await all.getByRole("button", { name: "Replace" }).click();
  await expect(answer("b", "Replace")).toHaveAttribute("aria-pressed", "true");
  await answer("c", "Do not import").click();
  await expect(row("c").getByRole("checkbox")).not.toBeChecked();
  // Selected again without an answer, so it is the only one with a question.
  await row("c").getByRole("checkbox").check();
  await click(page, "Import 3 passwords");
  await expect(dialog).toContainText("c.example");
  await dialog.getByRole("button", { name: /^Do not import/ }).click();
  await expect(dialog).toContainText("1 password was added");
  await expect(dialog).toContainText("1 password was replaced");
  await click(page, "Done");
  await expect(page.getByRole("listitem")).toHaveCount(4);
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

test("notes and tags are saved, found by tag and never shown by themselves", async ({ page }) => {
  await createVault(page);
  await openTab(page, "Notes");
  await click(page, "Add note");
  await fill(page, { Title: "Home Wi-Fi", "Secret text": "router-code\nline 2" });
  await click(page, "Gold");
  await click(page, "Add tag Family");
  await page.getByLabel("Add a tag").fill("internet");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await click(page, "Add");
  await openTab(page, "Passwords");
  await click(page, "Add password");
  await fill(page, { Title: "Bank", Password: "x" });
  await expect(button(page, "Add tag internet")).toBeVisible();
  await click(page, "Add tag Bank");
  await click(page, "Add");
  await addPassword(page, "Mail");
  await click(page, "Bank");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  const file = await exportVault(page);
  expect(file.toString()).not.toMatch(/router-code|internet/);

  await page.reload();
  await importVault(page, file);
  await unlock(page, MASTER);
  await openTab(page, "Notes");
  const note = page.getByRole("listitem", { name: "Home Wi-Fi" });
  await expect(note).toContainText("Family");
  await expect(note).toHaveCSS("--note-color", "#c9a24a");
  expect(await page.content()).not.toContain("router-code");
  await click(page, "Show text");
  await expect(note).toContainText("router-code");
  await click(page, "Delete");
  await openTab(page, "Trash");
  await click(page, "Restore");
  await openTab(page, "Notes");
  await expect(note).toBeVisible();
});

test("keyboard shortcuts search, save and lock", async ({ page }) => {
  await createVault(page);
  await addPassword(page, "Mail");
  await openTab(page, "Trash");
  await page.keyboard.press("ControlOrMeta+k");
  await expect(page.getByRole("searchbox", { name: "Search passwords" })).toBeFocused();
  await page.keyboard.type("mai");
  await expect(page.getByRole("listitem")).toHaveCount(1);

  await page.evaluate(() => {
    window.showSaveFilePicker = async () =>
      (await navigator.storage.getDirectory()).getFileHandle("keys.vault", { create: true });
  });
  await page.keyboard.press("ControlOrMeta+s");
  await expectState(page, "All changes saved");
  await page.keyboard.press("Alt+l");
  await expectLocked(page);
});
