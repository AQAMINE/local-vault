import { expect, test } from "@playwright/test";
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

test("the complete workflow, from creating a vault to reopening it twice", async ({ page }) => {
  await createVault(page);
  await addPassword(page, "Mail", "mail-secret");
  await addPassword(page, "Bank", "bank-secret");

  await openTab(page, "Credit cards");
  for (const [name, number] of [
    ["Amina", "4111 1111 1111 1111"],
    ["Karim", "3782 822463 10005"],
  ] as const) {
    await click(page, "Add card");
    await fill(page, {
      "Name on card": name,
      "Card number": number,
      "Expiration date": "12/35",
      "Security code (CVV)": "7391",
    });
    await click(page, "Add");
  }

  const first = await exportVault(page);
  for (const secret of ["bank-secret", "4111111111111111", "Amina", "7391", MASTER]) {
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
  await openTab(page, "Passwords");
  await expect(page.getByRole("listitem")).toHaveCount(2);
  const mail = page.getByRole("listitem", { name: "Mail" });
  await mail.getByRole("button", { name: "Show password" }).click();
  await expect(mail).toContainText("mail-secret");
  await mail.getByRole("button", { name: "Edit" }).click();
  await fill(page, { Password: "changed-secret" });
  await click(page, "Choose icon");
  await expect(page.getByLabel("Search icons")).toBeFocused();
  await page.keyboard.type("outlook");
  await click(page, "Mail");
  await click(page, "Apply changes");

  await openTab(page, "Credit cards");
  const card = page.getByRole("listitem", { name: "Karim, ending in 0005" });
  await expect(card).toContainText("12/2035");
  await card.getByRole("button", { name: "Show card number" }).click();
  await expect(card).toContainText("3782 8224 6310 005");
  await expect(card).not.toContainText("7391");
  await card.getByRole("button", { name: "Show security code" }).click();
  await expect(card).toContainText("7391");

  await card.getByRole("button", { name: "Edit" }).click();
  await fill(page, { "Expiration date": "12/36" });
  await click(page, "Apply changes");
  await expectState(page, "Unsaved changes");

  const second = await exportVault(page);
  await page.reload();
  await importVault(page, second);
  await unlock(page, MASTER);
  await openTab(page, "Passwords");
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await mail.getByRole("button", { name: "Show password" }).click();
  await expect(mail).toContainText("changed-secret");
  await expect(mail.locator('[data-icon="mail"]')).toBeVisible();
  await openTab(page, "Credit cards");
  await expect(card).toContainText("12/2036");
});
