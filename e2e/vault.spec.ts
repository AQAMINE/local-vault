import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

const PASSWORD = "a long master password";

async function createVault(page: Page) {
  await page.goto("/");
  await page.getByLabel("New master password").fill(PASSWORD);
  await page.getByLabel("Repeat it").fill(PASSWORD);
  await page.getByRole("button", { name: "Create vault" }).click();
  await expect(page.getByRole("status")).toHaveText("Unlocked. You have unsaved changes.");
}

async function unlock(page: Page, password: string) {
  await page.getByLabel("Master password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Unlock" }).click();
}

test("create, export, reload, import and unlock", async ({ page }) => {
  await createVault(page);

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export a copy" }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("my-vault.vault");
  const path = await download.path();
  expect(JSON.parse(await readFile(path, "utf8"))).toMatchObject({ format: "MYVAULT", version: 1 });

  await page.getByRole("button", { name: "The file is there" }).click();
  await expect(page.getByRole("status")).toHaveText("Unlocked. All changes saved.");

  await page.reload();
  await expect(page.getByRole("status")).toHaveText("Locked. No vault is open.");
  await page.getByLabel("Import a vault file").setInputFiles({
    name: "my-vault.vault",
    mimeType: "application/octet-stream",
    buffer: await readFile(path),
  });
  await expect(page.getByRole("status")).toHaveText("Locked: my-vault.vault");

  await unlock(page, "the wrong password");
  await expect(page.getByRole("alert")).toContainText("Wrong master password");
  await unlock(page, PASSWORD);
  await expect(page.getByRole("status")).toHaveText("Unlocked. All changes saved.");

  const stored = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    databases: (await indexedDB.databases()).length,
    cookies: document.cookie,
  }));
  expect(stored).toEqual({ local: 0, session: 0, databases: 0, cookies: "" });
});

async function addPassword(page: Page, title: string) {
  await page.getByRole("button", { name: "Add password" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Password", { exact: true }).fill("secret");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Unlocked. You have unsaved changes.");
}

const save = (page: Page) => page.getByRole("button", { name: "Save", exact: true }).click();

test.describe("with the File System Access API", () => {
  let timesAsked = 0;

  // The system file dialog cannot be automated, so the pickers return a real
  // file handle from the browser's private file system instead.
  test.beforeEach(async ({ page }) => {
    timesAsked = 0;
    await page.exposeFunction("countQuestion", () => void timesAsked++);
    await page.addInitScript(() => {
      const pick = async () =>
        (await navigator.storage.getDirectory()).getFileHandle("picked.vault", { create: true });
      window.showOpenFilePicker = async () => [await pick()];
      window.showSaveFilePicker = async () => {
        await (window as unknown as { countQuestion: () => Promise<void> }).countQuestion();
        return pick();
      };
    });
  });

  test("Save asks for a file once, then keeps using it", async ({ page }) => {
    await createVault(page);
    for (const title of ["First", "Second", "Third"]) {
      await addPassword(page, title);
      await save(page);
      await expect(page.getByRole("status")).toHaveText("Unlocked. All changes saved.");
    }
    expect(timesAsked).toBe(1);

    await page.reload();
    await page.getByRole("button", { name: "Open and edit in place" }).click();
    await unlock(page, PASSWORD);
    await expect(page.getByRole("listitem")).toHaveCount(3);
    await addPassword(page, "Fourth");
    await save(page);
    await expect(page.getByRole("alert")).toHaveText("Saved.");
    expect(timesAsked).toBe(1);
  });

  test("an imported vault can be saved too", async ({ page }) => {
    await createVault(page);
    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export a copy" }).click();
    const buffer = await readFile(await (await downloading).path());
    await page.getByRole("button", { name: "The file is there" }).click();
    await page.reload();
    await page
      .getByLabel("Import a vault file")
      .setInputFiles({ name: "copy.vault", mimeType: "application/octet-stream", buffer });
    await unlock(page, PASSWORD);

    for (const title of ["First", "Second"]) {
      await addPassword(page, title);
      await save(page);
      await expect(page.getByRole("status")).toHaveText("Unlocked. All changes saved.");
    }
    expect(timesAsked).toBe(1);
  });
});

test("without the File System Access API, Save downloads the file", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { showOpenFilePicker: undefined, showSaveFilePicker: undefined });
  });
  await createVault(page);
  const downloading = page.waitForEvent("download");
  await save(page);
  expect((await downloading).suggestedFilename()).toBe("my-vault.vault");
  await page.getByRole("button", { name: "The file is there" }).click();
  await expect(page.getByRole("status")).toHaveText("Unlocked. All changes saved.");
});

test("warns before losing unsaved changes", async ({ page }) => {
  await createVault(page);

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Lock" }).click();
  await expect(page.getByRole("status")).toHaveText("Unlocked. You have unsaved changes.");

  const leaving = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await leaving;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();

  page.once("dialog", (confirm) => confirm.accept());
  await page.getByRole("button", { name: "Lock" }).click();
  await expect(page.getByRole("status")).toHaveText("Locked. No vault is open.");
});
