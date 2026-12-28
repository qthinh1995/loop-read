import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { deleteApiKey, getApiKeyView, putApiKey, setApiKeyStatus, type ApiKeyStatus } from "@/lib/ai/key-store";
import { runAiAction } from "@/lib/ai/run-ai-action";
import type { FakeGemini } from "../fakes/gemini";
import { TEST_MASTER_KEY } from "../setup/local-env";
import { resetQuota, simulate, startGemini, usedToday } from "./ai-helpers";
import { cleanupUsers, createConfirmedUser, type TestUser } from "./helpers";

let gemini: FakeGemini;
let user: TestUser;
const personal = "personal-key";

const run = () => runAiAction({ userId: user.id, action: "test.fallback", origin: "user", execute: simulate });
const store = (status: ApiKeyStatus = "active") => putApiKey(user.id, personal, status);
const status = async () => {
  const view = await getApiKeyView(user.id);
  return view.configured ? view.status : null;
};

beforeAll(async () => {
  gemini = await startGemini();
});
afterAll(async () => {
  await gemini.close();
  await resetQuota();
  await cleanupUsers();
});
beforeEach(async () => {
  gemini.reset();
  await resetQuota();
  user = await createConfirmedUser();
});

describe("personal key selection", () => {
  it("uses the personal key without spending quota", async () => {
    await store();
    expect(await run()).toEqual({ ok: true, data: { answer: "ok" }, source: "personal", fellBack: false });
    expect(gemini.requests.map((request) => request.apiKey)).toEqual([personal]);
    expect(await usedToday(user.id)).toBe(0);
  });

  it("works when the platform limit is reached", async () => {
    await resetQuota({ platform: 0 });
    await store();
    expect(await run()).toMatchObject({ ok: true, source: "personal" });
  });

  it("falls back to the master key on 429", async () => {
    await store();
    gemini.setKey(personal, { kind: "status", status: 429 });
    expect(await run()).toEqual({ ok: true, data: { answer: "ok" }, source: "free", fellBack: true });
    expect(gemini.requests.map((request) => request.apiKey)).toEqual([personal, TEST_MASTER_KEY]);
    expect(await status()).toBe("quota_exceeded");
    expect(await usedToday(user.id)).toBe(1);
  });

  it("refuses when fallback has no free actions left", async () => {
    await resetQuota({ user: 0 });
    await store();
    gemini.setKey(personal, { kind: "status", status: 429 });
    expect(await run()).toMatchObject({ ok: false, reason: "user_limit" });
    expect(await status()).toBe("quota_exceeded");
  });

  it("recovers a quota-exceeded key", async () => {
    await store("quota_exceeded");
    expect(await run()).toMatchObject({ ok: true, source: "personal" });
    expect(await status()).toBe("active");
  });

  it("refuses an invalid key without calling the provider", async () => {
    await store("invalid");
    expect(await run()).toEqual({ ok: false, reason: "invalid_personal_key" });
    expect(gemini.requests).toHaveLength(0);
  });

  it.each<ApiKeyStatus>(["active", "quota_exceeded"])("marks a %s key invalid when rejected", async (initial) => {
    await store(initial);
    gemini.setKey(personal, { kind: "invalid_key" });
    expect(await run()).toEqual({ ok: false, reason: "invalid_personal_key" });
    expect(await status()).toBe("invalid");
    expect(gemini.requests).toHaveLength(1);
  });

  it("does not fall back on other provider failures", async () => {
    await store();
    gemini.setKey(personal, { kind: "status", status: 503 });
    expect(await run()).toEqual({ ok: false, reason: "provider_unavailable" });
    expect(gemini.requests).toHaveLength(1);
    expect(await status()).toBe("active");
  });

  it("ignores status updates for a replaced key", async () => {
    const oldId = await store();
    await putApiKey(user.id, "replacement", "active");
    expect(await setApiKeyStatus(user.id, oldId, "invalid")).toBe(false);
    expect(await status()).toBe("active");
  });

  it("uses the free allowance after removal", async () => {
    await store();
    await deleteApiKey(user.id);
    expect(await run()).toMatchObject({ ok: true, source: "free", fellBack: false });
  });
});
