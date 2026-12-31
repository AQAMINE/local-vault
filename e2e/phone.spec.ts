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
  openTab,
  unlock,
} from "./helpers";

test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

test("a phone has everything near the thumb, and opens entries with a tap", async ({ page }) => {
  await page.addInitScript(() => {
    // Phones cannot write to a file in place.
    Reflect.deleteProperty(window, "showSaveFilePicker");
    Reflect.deleteProperty(window, "showOpenFilePicker");
  });
  await createVault(page);
  await addPassword(page, "Mail", "mail-secret");
  await addPassword(page, "Bank", "bank-secret");

  const navigation = page.getByRole("navigation");
  for (const control of [navigation, button(page, "Save"), button(page, "Add password")]) {
    const box = await control.boundingBox();
    expect(box!.y).toBeGreaterThan(740 / 2);
    expect(box!.y + box!.height).toBeLessThanOrEqual(740);
  }

  await click(page, "Open Mail");
  const dialog = page.getByRole("dialog", { name: "Mail" });
  await expect(dialog).not.toContainText("mail-secret");
  await dialog.getByRole("button", { name: "Show password" }).click();
  await expect(dialog).toContainText("mail-secret");
  await dialog.getByRole("button", { name: "Favorite" }).click();
  // A tap beside the window closes it.
  await page.touchscreen.tap(180, 30);
  await expect(dialog).toHaveCount(0);

  await click(page, "Open Mail");
  await dialog.getByRole("button", { name: "Edit" }).click();
  await fill(page, { Password: "changed-secret" });
  await click(page, "Apply changes");
  await click(page, "Open Bank");
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("listitem")).toHaveCount(1);

  await openTab(page, "Notes");
  await click(page, "Add note");
  await fill(page, { Title: "Wi-Fi", "Secret text": "note-secret" });
  await click(page, "Add");
  await click(page, "Open Wi-Fi");
  await expect(page.getByRole("dialog")).not.toContainText("note-secret");
  await click(page, "Show text");
  await expect(page.getByRole("dialog")).toContainText("note-secret");
  await click(page, "Close");

  await openTab(page, "Credit cards");
  await click(page, "Add card");
  await fill(page, {
    "Card number": "4111 1111 1111 1111",
    "Name on card": "Amina",
    "Expiration date": "05/31",
  });
  await click(page, "Add");
  await click(page, "Open Amina, ending in 1111");
  await click(page, "Show card number");
  await expect(page.getByRole("dialog")).toContainText("4111 1111 1111 1111");
  await click(page, "Close");

  await click(page, "Menu");
  const file = await exportVault(page);
  await expect(button(page, "Save")).toHaveCount(0);
  await click(page, "Lock");
  await expectLocked(page);

  // The file field stays in the menu, so opening another vault works from there too.
  await click(page, "Unlock");
  await unlock(page, MASTER);
  await expectState(page, "All changes saved");
  await click(page, "Menu");
  await importVault(page, file);
  await unlock(page, MASTER);
  await openTab(page, "Passwords");
  await click(page, "Open Mail");
  await click(page, "Show password");
  await expect(page.getByRole("dialog")).toContainText("changed-secret");
});

test("the window stays above the keyboard of a phone", async ({ page }) => {
  await page.goto("/");
  await click(page, "Create new vault");
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport, "height", { value: window.innerHeight - 300 });
    window.visualViewport?.dispatchEvent(new Event("resize"));
  });
  const dialog = page.getByRole("dialog");
  await expect
    .poll(async () => {
      const box = await dialog.boundingBox();
      return Math.round(box!.y + box!.height);
    })
    .toBe(440);
  await expect(dialog.getByRole("button", { name: "Create vault" })).toBeInViewport();
});
