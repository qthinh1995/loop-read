import { describe, expect, it } from "vitest";
import { safeRedirect } from "@/lib/auth/redirect";
import { emailSchema, signInSchema, signUpSchema, updatePasswordSchema } from "@/lib/auth/schemas";

describe("auth schemas", () => {
  it("accepts a valid email and password", () => {
    expect(signUpSchema.parse({ email: " Reader@Example.com ", password: "12345678" })).toEqual({
      email: "reader@example.com",
      password: "12345678",
    });
  });

  it("rejects a malformed email", () => {
    const result = signUpSchema.safeParse({ email: "not-an-email", password: "12345678" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["email"]);
  });

  it("rejects passwords shorter than 8 characters", () => {
    const result = signUpSchema.safeParse({ email: "a@example.com", password: "1234567" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["password"]);
    expect(updatePasswordSchema.safeParse({ password: "short" }).success).toBe(false);
  });

  it("requires an email and password to sign in", () => {
    expect(signInSchema.safeParse({ email: "a@example.com", password: "" }).success).toBe(false);
    expect(signInSchema.safeParse({ email: "a@example.com", password: "x", next: "/settings" }).success).toBe(true);
  });

  it("validates standalone email input", () => {
    expect(emailSchema.safeParse({ email: "a@example.com" }).success).toBe(true);
    expect(emailSchema.safeParse({ email: "" }).success).toBe(false);
  });
});

describe("safeRedirect", () => {
  it("keeps relative paths", () => {
    expect(safeRedirect("/settings")).toBe("/settings");
    expect(safeRedirect("/settings?tab=ai")).toBe("/settings?tab=ai");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "javascript:alert(1)",
    "settings",
    "/\t/evil.example",
    "",
    undefined,
    null,
  ])("falls back to / for %s", (value) => {
    expect(safeRedirect(value)).toBe("/");
  });
});
