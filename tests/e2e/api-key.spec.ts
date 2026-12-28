import { createUser, expect, signIn, test } from "./helpers";

test("adds, replaces, and removes a personal key", async ({ page }) => {
  const user = await createUser({ onboarded: true });
  await signIn(page, user.email);
  await page.goto("/settings");

  const input = page.getByLabel("Gemini API key");
  const badge = page.getByTestId("key-status");
  const secret = "AIzaEndToEndSecretKey";

  await page.getByRole("button", { name: "Save key" }).click();
  await expect(page.getByText("Enter your API key.")).toBeVisible();

  await input.fill(secret);
  await page.getByRole("button", { name: "Save key" }).click();
  await expect(badge).toHaveText("Active");
  await expect(input).toHaveValue("");

  const bodies: Promise<string>[] = [];
  page.on("response", (response) => {
    bodies.push(response.text().catch(() => ""));
  });
  await page.reload();
  await expect(badge).toHaveText("Active");
  await expect(input).toHaveValue("");
  expect(await page.content()).not.toContain(secret);
  for (const body of await Promise.all(bodies)) expect(body).not.toContain(secret);

  await input.fill("invalid-key");
  await page.getByRole("button", { name: "Replace key" }).click();
  await expect(badge).toHaveText("Invalid Key");

  await input.fill("quota-key");
  await page.getByRole("button", { name: "Replace key" }).click();
  await expect(badge).toHaveText("Quota Exceeded");

  await input.fill("down-key");
  await page.getByRole("button", { name: "Replace key" }).click();
  await expect(page.getByText("We couldn't check this key right now.")).toBeVisible();
  await expect(badge).toHaveText("Quota Exceeded");

  await page.getByRole("button", { name: "Remove key" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(badge).toHaveText("Quota Exceeded");

  await page.getByRole("button", { name: "Remove key" }).click();
  await dialog.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(badge).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("No personal key saved.")).toBeVisible();
});
