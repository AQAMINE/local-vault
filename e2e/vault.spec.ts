import { expect, test } from "@playwright/test";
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
  unlock,
} from "./helpers";

test("create, export, reload, import and unlock", async ({ page }) => {
  await createVault(page);
  const file = await exportVault(page);
  expect(JSON.parse(file.toString())).toMatchObject({ format: "MYVAULT", version: 1 });

  await page.reload();
  await expectLocked(page);
  await importVault(page, file);
  await expect(page.getByRole("dialog")).toContainText("my-vault.vault");
  await unlock(page, "the wrong password");
  await expect(page.getByRole("alert")).toContainText("Wrong master password");
  await expect(page.getByLabel("Master password", { exact: true })).toBeFocused();
  await unlock(page, MASTER);
  await expectState(page, "All changes saved");
});

test("a bad file shows an error and does not close the open vault", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { showOpenFilePicker: undefined, showSaveFilePicker: undefined });
  });
  await createVault(page);
  await addPassword(page, "Mail");
  const good = await exportVault(page);
  await addPassword(page, "Unsaved");

  await importVault(page, Buffer.from("not a vault"));
  await expect(page.getByRole("alert")).toContainText("not a valid vault file");
  await expect(page.getByRole("listitem")).toHaveCount(2);

  await importVault(page, good);
  await click(page, "Cancel");
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await importVault(page, good);
  await click(page, "Open without saving");
  await unlock(page, MASTER);
  await expect(page.getByRole("listitem")).toHaveCount(1);
});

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
      await click(page, "Save");
      await expectState(page, "All changes saved");
    }
    expect(timesAsked).toBe(1);

    await page.reload();
    await click(page, "Open vault");
    await unlock(page, MASTER);
    await expect(page.getByRole("listitem")).toHaveCount(3);
    await addPassword(page, "Fourth");
    await click(page, "Save");
    await expect(page.getByRole("status")).toHaveText("Saved to picked.vault.");
    expect(timesAsked).toBe(1);
  });

  test("an imported vault can be saved too", async ({ page }) => {
    await createVault(page);
    const file = await exportVault(page);
    await page.reload();
    await importVault(page, file, "copy.vault");
    await unlock(page, MASTER);

    for (const title of ["First", "Second"]) {
      await addPassword(page, title);
      await click(page, "Save");
      await expectState(page, "All changes saved");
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
  await click(page, "Save");
  expect((await downloading).suggestedFilename()).toBe("my-vault.vault");
  await click(page, "The file is there");
  await expectState(page, "All changes saved");
});

test("warns before losing unsaved changes", async ({ page }) => {
  await createVault(page);

  await click(page, "Lock");
  await click(page, "Cancel");
  await expectState(page, "Unsaved changes");

  const leaving = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await leaving;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();

  await click(page, "Lock");
  await click(page, "Lock without saving");
  await expectLocked(page);
});

test("changing the master password", async ({ page }) => {
  const NEXT = "violet tractor hums at dawn";
  await createVault(page);
  await addPassword(page, "Mail");
  const old = await exportVault(page);

  const change = async (current: string) => {
    await fill(page, {
      "Current master password": current,
      "New master password": NEXT,
      "Repeat it": NEXT,
    });
    await click(page, "Change password");
  };
  await click(page, "Settings");
  await click(page, "Change master password");
  await change("not the password");
  await expect(page.getByRole("alert")).toContainText("current master password is wrong");
  await change(MASTER);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Save to finish changing the master password")).toBeVisible();

  await click(page, "Lock");
  await expect(page.getByRole("dialog")).toContainText("keeps its old master password");
  await click(page, "Cancel");
  const changed = await exportVault(page);
  await expect(page.getByText("Save to finish changing")).toHaveCount(0);

  await page.reload();
  await importVault(page, changed);
  await unlock(page, MASTER);
  await expect(page.getByRole("alert")).toContainText("Wrong master password");
  await unlock(page, NEXT);
  await expect(page.getByRole("listitem", { name: "Mail" })).toBeVisible();

  // The application warns about this: an old copy keeps the old password.
  await click(page, "Lock");
  await importVault(page, old);
  await unlock(page, MASTER);
  await expect(page.getByRole("listitem", { name: "Mail" })).toBeVisible();
  await click(page, "Lock");
  await click(page, "Settings");
  await expect(button(page, "Change master password")).toHaveCount(0);
});
