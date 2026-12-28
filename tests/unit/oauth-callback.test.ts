import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const exchangeCodeForSession = vi.fn();
vi.mock("@/lib/supabase/auth-client", () => ({
  createAuthClient: async () => ({ exchangeCodeForSession }),
}));

const { GET } = await import("@/app/auth/callback/route");

const call = (query: string) => GET(new NextRequest(`http://localhost:3000/auth/callback${query}`));

beforeEach(() => exchangeCodeForSession.mockReset());

describe("OAuth callback", () => {
  it("exchanges the code and redirects home", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    const response = await call("?code=abc");
    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
    expect(response.headers.get("location")).toBe("/");
  });

  it("follows a safe next path", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    expect((await call("?code=abc&next=/settings")).headers.get("location")).toBe("/settings");
    expect((await call("?code=abc&next=//evil.example")).headers.get("location")).toBe("/");
  });

  it("returns to sign-in when the learner cancels", async () => {
    const response = await call("?error=access_denied");
    expect(response.headers.get("location")).toBe("/sign-in");
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("reports other provider errors", async () => {
    expect((await call("?error=server_error")).headers.get("location")).toBe("/sign-in?error=oauth_failed");
  });

  it("reports a missing code", async () => {
    expect((await call("")).headers.get("location")).toBe("/sign-in?error=oauth_failed");
  });

  it("reports a failed exchange", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: { message: "bad code" } });
    expect((await call("?code=bad")).headers.get("location")).toBe("/sign-in?error=oauth_failed");
  });
});
