import { admin, createUser, expect, signIn, test } from "./helpers";

test("shows today's free AI usage in Settings", async ({ page }) => {
  const user = await createUser({ onboarded: true });
  await signIn(page, user.email);
  await page.goto("/settings");
  await expect(page.getByText("0/5 free AI actions used today")).toBeVisible();

  const client = admin();
  for (let i = 0; i < 3; i++) {
    const { data, error } = await client.rpc("reserve_free_action", {
      p_user_id: user.id,
      p_action: "e2e",
      p_origin: "user",
    });
    if (error) throw error;
    await client.rpc("commit_free_action", { p_reservation_id: data[0].reservation_id });
  }

  await page.reload();
  await expect(page.getByText("3/5 free AI actions used today")).toBeVisible();
  await expect(page.getByTestId("usage-reset")).toContainText("Resets");
});
