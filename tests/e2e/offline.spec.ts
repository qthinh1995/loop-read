import { createUser, expect, signIn, test } from "./helpers";

test("keeps non-secret input when a form is submitted offline", async ({ page, context }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("reader@example.com");
  await page.getByLabel("Password").fill("some-password");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("You're offline.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("reader@example.com");

  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(storage).not.toContain("some-password");
  await context.setOffline(false);
});

test("keeps profile choices offline and caches only static assets", async ({ page, context }) => {
  const user = await createUser({ onboarded: true });
  await signIn(page, user.email);
  await page.goto("/settings");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await page.getByLabel("Gemini API key").fill("AIzaOfflineSecret");
  await page.getByLabel("C2").check();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("You're offline.")).toBeVisible();
  await expect(page.getByLabel("C2")).toBeChecked();

  await page.getByRole("button", { name: "Save key" }).click();
  await expect(page.getByText("You're offline.")).toHaveCount(2);

  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) urls.push(new URL(request.url).pathname);
    }
    return urls;
  });
  expect(cached).toContain("/offline");
  for (const path of cached) {
    expect(path === "/offline" || path.startsWith("/_next/static/") || path.startsWith("/icons/")).toBe(true);
  }

  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(storage).not.toContain("AIzaOfflineSecret");

  await page.goto("/").catch(() => undefined);
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();
  await context.setOffline(false);
});
