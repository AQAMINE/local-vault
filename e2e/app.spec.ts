import { expect, test } from "@playwright/test";

test("opens locked and contacts no other server", async ({ page, baseURL }) => {
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(`${baseURL}/`)) externalRequests.push(request.url());
  });

  await page.goto("/");

  await expect(page.getByRole("status")).toHaveText("Locked. No vault is open.");
  expect(await page.evaluate(() => window.isSecureContext)).toBe(true);
  expect(externalRequests).toEqual([]);
});