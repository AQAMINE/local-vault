import { expect, type Page, test } from "@playwright/test";
import {
  addPassword,
  click,
  createVault,
  expectState,
  MASTER,
  unlock,
} from "./helpers";

const SECRET = "very-secret-value";

async function createVaultWithPassword(page: Page) {
  await createVault(page);
  await addPassword(page, "Mail", SECRET);
}

test("the browser blocks injected code and every network request", async ({ page }) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const blocked: string[] = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      blocked.push(event.effectiveDirective);
    });
    const inline = document.createElement("script");
    inline.textContent = "window.injected = true";
    document.head.append(inline);
    const external = document.createElement("script");
    external.src = "https://example.com/x.js";
    document.head.append(external);
    const image = document.createElement("img");
    image.src = "https://example.com/x.png";
    document.body.append(image);
    const holder = document.createElement("div");
    holder.innerHTML = '<button onclick="window.injected = true"></button>';
    holder.querySelector("button")?.click();

    const fetchFailed = await fetch("/index.html").then(
      () => false,
      () => true,
    );
    // Text passed to setTimeout is run like eval().
    setTimeout("window.injected = true");
    await new Promise((resolve) => setTimeout(resolve, 200));
    return { blocked: [...new Set(blocked)].sort(), fetchFailed, ran: "injected" in window };
  });
  expect(result).toEqual({
    blocked: ["connect-src", "img-src", "script-src", "script-src-attr", "script-src-elem"],
    fetchFailed: true,
    ran: false,
  });
});

test("normal use stores nothing, logs nothing and breaks no policy", async ({ page, baseURL }) => {
  const messages: string[] = [];
  const otherRequests: string[] = [];
  page.on("console", (message) => {
    messages.push(message.text());
  });
  page.on("pageerror", (error) => messages.push(error.message));
  page.on("request", (request) => {
    if (!/^(blob:)?http:\/\/127\.0\.0\.1:4173\//.test(request.url())) {
      otherRequests.push(request.url());
    }
  });
  await createVaultWithPassword(page);
  await page.getByRole("button", { name: "Export a copy" }).click();
  await expect(page.getByRole("button", { name: "The file is there" })).toBeVisible();

  const stored = await page.evaluate(async () => {
    const files: string[] = [];
    for await (const name of (await navigator.storage.getDirectory()).keys()) files.push(name);
    return {
      local: { ...localStorage },
      session: { ...sessionStorage },
      databases: await indexedDB.databases(),
      caches: await caches.keys(),
      cookies: document.cookie,
      files,
    };
  });
  expect(stored).toEqual({
    local: {},
    session: {},
    databases: [],
    caches: [],
    cookies: "",
    files: [],
  });
  expect(page.url()).toBe(`${baseURL}/`);
  expect(messages).toEqual([]);
  expect(otherRequests).toEqual([]);
});

test("locks after inactivity and keeps unsaved changes", async ({ page }) => {
  await page.clock.install();
  await createVaultWithPassword(page);
  await click(page, "Show password");
  await page.clock.fastForward("04:50");
  await expect(page.getByText(SECRET)).toBeVisible();
  // A question that is still open must not decide anything after the lock.
  await click(page, "Lock");
  await page.clock.fastForward("05:05");

  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveCount(1);
  await expect(dialog).toContainText("Locked after inactivity.");
  expect(await page.content()).not.toContain(SECRET);
  await expect(page.getByText("Create new vault")).toHaveCount(0);

  await unlock(page, MASTER);
  await expectState(page, "Unsaved changes");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByText(SECRET)).toHaveCount(0);
});

test("sends the security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).not.toMatch(/unsafe-inline|'unsafe-eval'/);
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("no-referrer");
});
