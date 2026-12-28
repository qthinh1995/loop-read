import { randomInt, randomUUID } from "node:crypto";
import { expect, test as base, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

export const PASSWORD = "correct-horse-battery";

export const test = base.extend({
  page: async ({ page }, provide) => {
    // Give each test its own client address so sign-in throttles stay independent.
    await page.context().setExtraHTTPHeaders({
      "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`,
    });
    await provide(page);
  },
});

export { expect };

export function admin() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function uniqueEmail(prefix = "e2e") {
  return `${prefix}-${randomUUID()}@example.com`;
}

export async function createUser(options: { onboarded?: boolean } = {}) {
  const email = uniqueEmail();
  const { data, error } = await admin().auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Could not create user: ${error?.message}`);
  const id = data.user.id;
  if (options.onboarded) {
    const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await client.auth.signInWithPassword({ email, password: PASSWORD });
    const { error: profileError } = await client.rpc("save_profile", {
      p_target_level: "B1",
      p_native_language: "vi",
      p_topics: ["technology"],
    });
    if (profileError) throw new Error(`Could not create profile: ${profileError.message}`);
  }
  return { id, email, password: PASSWORD };
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).not.toHaveURL(/\/sign-in/);
}

export async function signOut(page: Page) {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in/);
}

type MailSummary = { ID: string; Subject: string };

export async function readEmailLink(email: string, type: "email" | "recovery"): Promise<string> {
  const mailUrl = process.env.TEST_MAIL_URL!;
  let link: string | undefined;
  await expect
    .poll(
      async () => {
        const search = await fetch(
          `${mailUrl}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
        );
        const { messages } = (await search.json()) as { messages: MailSummary[] };
        for (const message of messages) {
          const detail = await fetch(`${mailUrl}/api/v1/message/${message.ID}`);
          const { HTML } = (await detail.json()) as { HTML: string };
          const match = /href="([^"]*\/auth\/confirm[^"]*)"/.exec(HTML);
          const href = match?.[1]?.replaceAll("&amp;", "&");
          if (href && new URL(href).searchParams.get("type") === type) {
            const url = new URL(href);
            link = url.pathname + url.search;
            return true;
          }
        }
        return false;
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  return link!;
}
