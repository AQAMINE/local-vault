import { expect, type Page, test } from "@playwright/test";

const MASTER = "a long master password";
const SECRET = "very-secret-value";

async function createVaultWithPassword(page: Page) {
  await page.goto("/");
  await page.getByLabel("New master password").fill(MASTER);
  await page.getByLabel("Repeat it").fill(MASTER);
  await page.getByRole("button", { name: "Create vault" }).click();
  await page.getByRole("button", { name: "Add password" }).click();
  await page.getByLabel("Title").fill("Mail");
  await page.getByLabel("Password", { exact: true }).fill(SECRET);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("listitem")).toHaveCount(1);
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
    // The application has no icon yet, and the browser asks for one by itself.
    if (!message.location().url.endsWith("/favicon.ico")) messages.push(message.text());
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
  await page.getByRole("button", { name: "Show password" }).click();
  await page.clock.fastForward("04:50");
  await expect(page.getByText(SECRET)).toBeVisible();
  await page.clock.fastForward("00:15");

  await expect(page.getByRole("alert")).toHaveText("Locked after inactivity.");
  expect(await page.content()).not.toContain(SECRET);
  await expect(page.getByRole("button", { name: "Create vault" })).toHaveCount(0);

  await page.getByLabel("Master password", { exact: true }).fill(MASTER);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByRole("status")).toHaveText("Unlocked. You have unsaved changes.");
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
