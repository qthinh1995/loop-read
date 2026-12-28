import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { createUser, expect, signIn, test } from "./helpers";

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes[0]?.target}`)).toEqual([]);
}

for (const path of ["/sign-in", "/sign-up", "/check-email", "/forgot-password", "/offline"]) {
  test(`${path} is accessible`, async ({ page }) => {
    await page.goto(path);
    await expectAccessible(page);
  });
}

test("onboarding and Settings are accessible", async ({ page }) => {
  const user = await createUser();
  await signIn(page, user.email);
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole("button", { name: "Start reading" }).click();
  await expect(page.getByText("Choose a target level.")).toBeVisible();
  await expectAccessible(page);

  await page.getByLabel("A1").check();
  await page.getByLabel("Native language").selectOption("vi");
  await page.getByLabel("Health").check();
  await page.getByRole("button", { name: "Start reading" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expectAccessible(page);

  await page.goto("/settings");
  await page.getByLabel("Gemini API key").fill("AIzaAccessibleKey");
  await page.getByRole("button", { name: "Save key" }).click();
  await expect(page.getByTestId("key-status")).toHaveText("Active");
  await expectAccessible(page);
});

test("forms can be completed with the keyboard", async ({ page }) => {
  const user = await createUser({ onboarded: true });
  await page.goto("/sign-in");
  await page.getByLabel("Email").focus();
  await page.keyboard.type(user.email);
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Password")).toBeFocused();
  await page.keyboard.type(user.password);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/settings");
  await page.getByLabel("B1").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByLabel("B2")).toBeChecked();
  await page.getByLabel("Travel").focus();
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Travel")).toBeChecked();
  await page.getByRole("button", { name: "Save profile" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Profile saved.")).toBeVisible();
});
