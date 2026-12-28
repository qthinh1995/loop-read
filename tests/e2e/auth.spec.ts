import type { Page } from "@playwright/test";
import { createUser, expect, PASSWORD, readEmailLink, signIn, test, uniqueEmail } from "./helpers";

test("signs up, confirms, signs out, signs in, and resets the password", async ({ page }) => {
  const email = uniqueEmail("auth");

  await page.goto("/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/check-email/);
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  await page.goto(await readEmailLink(email, "email"));
  await expect(page).toHaveURL(/\/(onboarding)?$/);

  await leave(page);

  await page.goto("/settings");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fsettings/);

  await signIn(page, email);
  await page.reload();
  await expect(page).not.toHaveURL(/\/sign-in/);
  await leave(page);

  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("If an account exists");

  await page.goto(await readEmailLink(email, "recovery"));
  await expect(page).toHaveURL(/\/reset-password/);
  await page.getByLabel("New password").fill("a-brand-new-password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page).not.toHaveURL(/\/reset-password/);

  await leave(page);
  await signIn(page, email, "a-brand-new-password");
});

test("shows a generic error for wrong credentials", async ({ page }) => {
  const user = await createUser();
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("The email or password is incorrect.")).toBeVisible();
});

test("explains invalid sign-up fields", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill("nope");
  await page.getByLabel("Password").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
});

test("offers to resend confirmation for an unconfirmed account", async ({ page }) => {
  const email = uniqueEmail("pending");
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/check-email/);

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Please confirm your email address before signing in.")).toBeVisible();
  await page.getByRole("button", { name: "Resend confirmation email" }).click();
  await expect(page.getByRole("status")).toContainText("confirmation email");
});

test("rejects invalid email links and redirects signed-in learners", async ({ page }) => {
  await page.goto("/auth/confirm?token_hash=invalid&type=email");
  await expect(page).toHaveURL(/\/sign-in\?error=link_invalid/);
  await expect(page.getByText("That link is invalid or has expired.")).toBeVisible();

  const user = await createUser();
  await signIn(page, user.email);
  await page.goto("/sign-in");
  await expect(page).not.toHaveURL(/\/sign-in/);
  const cookies = await page.context().cookies();
  const session = cookies.filter((cookie) => cookie.name.includes("auth-token"));
  expect(session.length).toBeGreaterThan(0);
  for (const cookie of session) expect(cookie.httpOnly).toBe(true);
});

async function leave(page: Page) {
  if (new URL(page.url()).pathname === "/") await page.goto("/settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
}

test("starts Google sign-in and returns after cancellation", async ({ page, baseURL }) => {
  await page.route("**/auth/v1/authorize**", (route) =>
    route.fulfill({ status: 302, headers: { location: `${baseURL}/auth/callback?error=access_denied` } }),
  );
  await page.goto("/sign-up");
  const request = page.waitForRequest("**/auth/v1/authorize**");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  const url = new URL((await request).url());
  expect(url.searchParams.get("provider")).toBe("google");
  expect(url.searchParams.get("code_challenge")).toBeTruthy();
  await expect(page).toHaveURL(/\/sign-in$/);
});
