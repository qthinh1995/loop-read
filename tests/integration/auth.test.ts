import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  requestPasswordReset,
  resendConfirmation,
  signIn,
  signOut,
  signUp,
  updatePassword,
} from "@/actions/auth";
import { getCurrentUser } from "@/lib/auth/session";
import { requestContext } from "../setup/request-context";
import {
  captureRedirect,
  cleanupUsers,
  createConfirmedUser,
  signInAs,
  sql,
  TEST_PASSWORD,
  testAdmin,
  uniqueEmail,
  uniqueIp,
} from "./helpers";

const extraEmails: string[] = [];

beforeEach(() => requestContext.reset(uniqueIp()));

afterAll(async () => {
  for (const email of extraEmails) {
    const rows = await sql<{ id: string }>("select id from auth.users where email = $1", [email]);
    for (const row of rows) await testAdmin().auth.admin.deleteUser(row.id);
  }
  await cleanupUsers();
});

describe("signUp", () => {
  it("returns the same redirect for new and existing emails", async () => {
    const email = uniqueEmail("signup");
    extraEmails.push(email);
    expect(await captureRedirect(signUp({ email, password: TEST_PASSWORD }))).toBe("/check-email");

    const existing = await createConfirmedUser();
    expect(await captureRedirect(signUp({ email: existing.email, password: TEST_PASSWORD }))).toBe(
      "/check-email",
    );
    const rows = await sql("select id from auth.users where email = $1", [existing.email]);
    expect(rows).toHaveLength(1);
  });

  it("reports invalid fields", async () => {
    const result = await signUp({ email: "bad", password: "short" });
    expect(result).toMatchObject({ ok: false, error: "validation" });
    if (!result.ok) expect(Object.keys(result.fieldErrors ?? {}).sort()).toEqual(["email", "password"]);
  });
});

describe("signIn", () => {
  it("signs in and redirects to a safe next path", async () => {
    const user = await createConfirmedUser();
    const location = await captureRedirect(
      signIn({ email: user.email, password: user.password, next: "/settings" }),
    );
    expect(location).toBe("/settings");
    expect((await getCurrentUser())?.id).toBe(user.id);
  });

  it("uses one generic error for unknown emails and wrong passwords", async () => {
    const user = await createConfirmedUser();
    const wrong = await signIn({ email: user.email, password: "wrong-password" });
    const unknown = await signIn({ email: uniqueEmail(), password: "wrong-password" });
    expect(wrong).toEqual({ ok: false, error: "invalid_credentials" });
    expect(unknown).toEqual(wrong);
  });

  it("reports an unconfirmed email only with the right password", async () => {
    const email = uniqueEmail("unconfirmed");
    extraEmails.push(email);
    await captureRedirect(signUp({ email, password: TEST_PASSWORD }));
    requestContext.reset(uniqueIp());
    expect(await signIn({ email, password: "wrong-password" })).toEqual({
      ok: false,
      error: "invalid_credentials",
    });
    expect(await signIn({ email, password: TEST_PASSWORD })).toEqual({
      ok: false,
      error: "email_not_confirmed",
    });
  });

  it("blocks further attempts after 5 failures for one email", async () => {
    const user = await createConfirmedUser();
    for (let i = 0; i < 5; i++) {
      expect(await signIn({ email: user.email, password: "wrong-password" })).toEqual({
        ok: false,
        error: "invalid_credentials",
      });
    }
    requestContext.reset(uniqueIp());
    expect(await signIn({ email: user.email, password: user.password })).toEqual({
      ok: false,
      error: "rate_limited",
    });
    const stored = await sql("select subject_hash from private.throttle_events where subject_hash like $1", [
      `%${user.email}%`,
    ]);
    expect(stored).toHaveLength(0);
  });

  it("clears email failures after a successful sign-in", async () => {
    const user = await createConfirmedUser();
    for (let i = 0; i < 4; i++) await signIn({ email: user.email, password: "wrong-password" });
    await captureRedirect(signIn({ email: user.email, password: user.password }));
    requestContext.reset(uniqueIp());
    for (let i = 0; i < 4; i++) await signIn({ email: user.email, password: "wrong-password" });
    expect(await captureRedirect(signIn({ email: user.email, password: user.password }))).toBe("/");
  });
});

describe("email requests", () => {
  it("responds neutrally for unknown addresses", async () => {
    expect(await resendConfirmation({ email: uniqueEmail() })).toEqual({ ok: true, data: undefined });
    expect(await requestPasswordReset({ email: uniqueEmail() })).toEqual({ ok: true, data: undefined });
  });
});

describe("session actions", () => {
  it("requires a session to update a password", async () => {
    expect(await updatePassword({ password: "another-password" })).toEqual({
      ok: false,
      error: "unauthenticated",
    });
  });

  it("updates the password and signs out", async () => {
    const user = await createConfirmedUser();
    await signInAs(user);
    expect(await captureRedirect(updatePassword({ password: "another-password" }))).toBe("/");
    expect(await captureRedirect(signOut())).toBe("/sign-in");
    expect(await getCurrentUser()).toBeNull();
    expect(await captureRedirect(signIn({ email: user.email, password: "another-password" }))).toBe("/");
  });
});
