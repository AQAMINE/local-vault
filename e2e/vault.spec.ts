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

test("saves with the File System Access API", async ({ page }) => {
  // The system file dialog cannot be automated, so the pickers return a real
  // file handle from the browser's private file system instead.
  await page.addInitScript(() => {
    const pick = async () =>
      (await navigator.storage.getDirectory()).getFileHandle("picked.vault", { create: true });
    window.showSaveFilePicker = pick;
    window.showOpenFilePicker = async () => [await pick()];
  });
  await createVault(page);
  await page.getByRole("button", { name: "Save as…" }).click();
  await expect(page.getByRole("status")).toHaveText("Unlocked. All changes saved.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Saved.");

  await page.reload();
  await page.getByRole("button", { name: "Open and edit in place" }).click();
  await unlock(page, PASSWORD);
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
