import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { removeApiKey, saveApiKey } from "@/actions/api-key";
import { getApiKeyView } from "@/lib/ai/key-store";
import type { FakeGemini } from "../fakes/gemini";
import { requestContext } from "../setup/request-context";
import { startGemini } from "./ai-helpers";
import { cleanupUsers, createConfirmedUser, signInAs, sql, uniqueIp, userClient, type TestUser } from "./helpers";

let gemini: FakeGemini;
let user: TestUser;
let logs: string[];
const secret = "AIzaIntegrationSecretKey0001";

beforeAll(async () => {
  gemini = await startGemini();
});
afterAll(async () => {
  await gemini.close();
  await cleanupUsers();
});
beforeEach(async () => {
  gemini.reset();
  user = await createConfirmedUser();
  await signInAs(user);
  logs = [];
  for (const method of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      logs.push(args.map(String).join(" "));
    });
  }
});
afterEach(() => vi.restoreAllMocks());

const storedRow = async () =>
  (
    await sql<{ key_id: string; ciphertext: Buffer; status: string }>(
      "select key_id, ciphertext, status from private.user_api_keys where user_id = $1",
      [user.id],
    )
  )[0];

describe("API key actions", () => {
  it("stores the key encrypted and returns only its status", async () => {
    const result = await saveApiKey({ apiKey: `  ${secret}  ` });
    expect(result).toEqual({ ok: true, data: { configured: true, status: "active" } });
    expect(gemini.requests[0]!.apiKey).toBe(secret);

    const row = await storedRow();
    expect(row!.ciphertext.toString("utf8")).not.toContain(secret);
    expect(await getApiKeyView(user.id)).toEqual({ configured: true, status: "active" });
    expect(logs.join("\n")).not.toContain(secret);
  });

  it("keeps keys out of errors and logs", async () => {
    gemini.script([{ kind: "status", status: 500, message: `failed for ${secret}` }]);
    const result = await saveApiKey({ apiKey: secret });
    expect(result).toEqual({ ok: false, error: "provider_unavailable" });
    expect(logs.join("\n")).not.toContain(secret);
    expect(await storedRow()).toBeUndefined();
  });

  it("replaces the stored key with a new key_id", async () => {
    await saveApiKey({ apiKey: secret });
    const first = await storedRow();
    expect(await saveApiKey({ apiKey: "invalid-replacement" })).toEqual({
      ok: true,
      data: { configured: true, status: "invalid" },
    });
    const second = await storedRow();
    expect(second!.key_id).not.toBe(first!.key_id);
    expect(second!.status).toBe("invalid");
  });

  it("keeps the previous key when the check cannot complete", async () => {
    await saveApiKey({ apiKey: secret });
    const before = await storedRow();
    expect(await saveApiKey({ apiKey: "down-key" })).toEqual({ ok: false, error: "provider_unavailable" });
    expect((await storedRow())!.key_id).toBe(before!.key_id);
  });

  it.each(["", "   ", "has space", "x".repeat(257)])("rejects invalid input %#", async (apiKey) => {
    const result = await saveApiKey({ apiKey });
    expect(result).toMatchObject({ ok: false, error: "validation" });
    expect(gemini.requests).toHaveLength(0);
  });

  it("limits key checks to five per ten minutes", async () => {
    for (let i = 0; i < 5; i++) expect((await saveApiKey({ apiKey: secret })).ok).toBe(true);
    expect(await saveApiKey({ apiKey: secret })).toEqual({ ok: false, error: "rate_limited" });
  });

  it("removes the key", async () => {
    await saveApiKey({ apiKey: secret });
    expect(await removeApiKey()).toEqual({ ok: true, data: { configured: false } });
    expect(await storedRow()).toBeUndefined();
  });

  it("requires a session", async () => {
    requestContext.reset(uniqueIp());
    expect(await saveApiKey({ apiKey: secret })).toEqual({ ok: false, error: "unauthenticated" });
    expect(await removeApiKey()).toEqual({ ok: false, error: "unauthenticated" });
  });

  it("denies learners direct access to key functions", async () => {
    await saveApiKey({ apiKey: secret });
    const client = await userClient(user);
    const { data, error } = await client.rpc("get_api_key", { p_user_id: user.id });
    expect(data).toBeNull();
    expect(error).not.toBeNull();
  });
});
