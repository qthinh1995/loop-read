import { createUser, expect, signIn, test } from "./helpers";

test("completes onboarding and updates the profile in Settings", async ({ page, browser, baseURL }) => {
  const user = await createUser();
  await signIn(page, user.email);
  await expect(page).toHaveURL(/\/onboarding$/);

  await page.goto("/settings");
  await expect(page).toHaveURL(/\/onboarding$/);

  await page.getByRole("button", { name: "Start reading" }).click();
  await expect(page.getByText("Choose a target level.")).toBeVisible();
  await expect(page.getByText("Choose your native language.")).toBeVisible();
  await expect(page.getByText("Choose at least one topic.")).toBeVisible();

  await page.getByLabel("B1").check();
  await page.getByLabel("Native language").selectOption("vi");
  await page.getByLabel("Technology").check();
  await page.getByLabel("Travel").check();
  await page.getByRole("button", { name: "Start reading" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/settings");
  await expect(page.getByLabel("B1")).toBeChecked();
  await page.getByLabel("C1").check();
  await page.getByLabel("Native language").selectOption("ja");
  await page.getByLabel("Travel").uncheck();
  await page.getByLabel("Music").check();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();

  const other = await browser.newContext({
    baseURL,
    extraHTTPHeaders: { "x-forwarded-for": "10.200.0.1" },
  });
  const otherPage = await other.newPage();
  await signIn(otherPage, user.email);
  await expect(otherPage).toHaveURL(/\/$/);
  await otherPage.goto("/settings");
  await expect(otherPage.getByLabel("C1")).toBeChecked();
  await expect(otherPage.getByLabel("Native language")).toHaveValue("ja");
  await expect(otherPage.getByLabel("Music")).toBeChecked();
  await expect(otherPage.getByLabel("Travel")).not.toBeChecked();
  await other.close();
});
