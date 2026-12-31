import { expect, test } from "@playwright/test";
import { ar } from "../src/i18n/ar";
import { fr } from "../src/i18n/fr";
import { button, click, createVault, expectLocked, MASTER } from "./helpers";

test("opens locked and contacts no other server", async ({ page, baseURL }) => {
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(`${baseURL}/`)) externalRequests.push(request.url());
  });
  await page.goto("/");
  await expectLocked(page);
  expect(await page.evaluate(() => window.isSecureContext)).toBe(true);
  expect(externalRequests).toEqual([]);
});

test("the theme follows the time until the user chooses one", async ({ page }) => {
  const root = page.locator("html");
  await page.clock.install({ time: new Date(2026, 0, 10, 18, 58) });
  await page.goto("/");
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.clock.runFor("03:00");
  await expect(root).toHaveAttribute("data-theme", "dark");

  await click(page, "Switch to light mode");
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({
    "local-vault-theme": "light",
  });

  await click(page, "Settings");
  await click(page, "Auto");
  await expect(root).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("creating a vault warns, checks the password and never keeps it", async ({ page }) => {
  await page.goto("/");
  await click(page, "Create new vault");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("It cannot be recovered");

  const fillBoth = async (first: string, second: string) => {
    await dialog.getByLabel("New master password").fill(first);
    await dialog.getByLabel("Repeat it").fill(second);
    await dialog.getByRole("button", { name: "Create vault" }).click();
  };
  await fillBoth("short", "short");
  await expect(dialog.getByRole("alert")).toContainText("at least 12 characters");
  await expect(dialog.getByLabel("New master password")).toHaveValue("");
  await fillBoth("password1234", "password1234");
  await expect(dialog.getByRole("alert")).toContainText("too easy to guess");

  const password = dialog.getByLabel("New master password");
  const meter = dialog.getByRole("meter");
  await password.fill("Password1234!");
  await expect(meter).toHaveAttribute("aria-valuetext", "Weak");
  await password.fill("a long master password");
  await expect(meter).toHaveAttribute("aria-valuetext", "Strong");
  await fillBoth("a long master password", "another long password");
  await expect(dialog.getByRole("alert")).toContainText("different");
  await fillBoth("a long master password", "a long master password");
  await expect(dialog.getByRole("alert")).toContainText("Tick the box");

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expectLocked(page);
});

test("the icons for the tab and the phone screen exist", async ({ page, request }) => {
  await page.goto("/");
  for (const [rel, type] of [
    ["icon", "image/svg+xml"],
    ["apple-touch-icon", "image/png"],
  ]) {
    const href = await page.locator(`link[rel="${rel}"]`).getAttribute("href");
    const response = await request.get(href!);
    expect(response.headers()["content-type"]).toBe(type);
  }
});

test("nothing is cut off on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await createVault(page);
  for (const tab of ["Passwords", "Credit cards", "Notes", "Health", "Trash"]) {
    await page.getByRole("navigation").getByRole("button", { name: tab }).click();
    const hidden = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(hidden).toBeLessThanOrEqual(0);
  }
  await expect(button(page, "Save")).toBeInViewport();
});

for (const { locale, title, isRtl } of [
  { locale: "fr-MA", title: /dans un fichier à vous/, isRtl: false },
  { locale: "ar", title: /في ملف واحد/, isRtl: true },
]) {
  test.describe(locale, () => {
    test.use({ locale, viewport: { width: 360, height: 740 } });

    test("the whole application speaks the language of the browser", async ({ page }) => {
      const texts = isRtl ? ar : fr;
      const press = (name: string) => click(page, name);
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("dir", isRtl ? "rtl" : "ltr");
      // The browser must not offer to send the page to a translation server.
      await expect(page.locator("html")).toHaveAttribute("translate", "no");

      await press(texts.start.create);
      await page.getByLabel(texts.masterPassword.new, { exact: true }).fill(MASTER);
      await page.getByLabel(texts.masterPassword.repeat, { exact: true }).fill(MASTER);
      await page.getByRole("checkbox").check();
      await press(texts.masterPassword.createAction);
      await press(texts.passwords.add);
      await page.getByLabel(texts.common.title, { exact: true }).fill("Mail");
      await press(texts.passwords.generate);
      await press(texts.common.add);
      await expect(page.getByRole("listitem", { name: "Mail" })).toBeVisible();

      for (const tab of await page.getByRole("navigation").getByRole("button").all()) {
        await tab.click();
        const isCut = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(isCut).toBe(false);
        // Only names of products and the user's own words stay in Latin letters.
        const text = await page.locator("main").innerText();
        expect(text).not.toMatch(/\b(password|save|trash|search|weak|unsaved|add)\b/i);
      }
    });
  });
}
