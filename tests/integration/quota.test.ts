import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getUsage, reserveFreeAction, commitFreeAction, releaseFreeAction } from "@/lib/ai/quota";
import { runAiAction } from "@/lib/ai/run-ai-action";
import type { FakeGemini } from "../fakes/gemini";
import { TEST_MASTER_KEY } from "../setup/local-env";
import { resetQuota, simulate, startGemini, usedToday } from "./ai-helpers";
import { cleanupUsers, createConfirmedUser, sql, userClient, type TestUser } from "./helpers";

let gemini: FakeGemini;
let user: TestUser;

const run = (overrides: Partial<Parameters<typeof runAiAction<{ answer: string }>>[0]> = {}) =>
  runAiAction({ userId: user.id, action: "test.simulate", origin: "user", execute: simulate, ...overrides });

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

describe("free AI quota", () => {
  it("allows five actions and refuses the sixth before calling the provider", async () => {
    for (let i = 0; i < 5; i++) {
      expect(await run()).toEqual({ ok: true, data: { answer: "ok" }, source: "free", fellBack: false });
    }
    const refused = await run();
    expect(refused).toMatchObject({ ok: false, reason: "user_limit" });
    if (!refused.ok) {
      const resetsAt = new Date(refused.resetsAt!);
      expect(resetsAt.getUTCHours()).toBe(0);
      expect(resetsAt.getTime()).toBeGreaterThan(Date.now());
    }
    expect(gemini.requests).toHaveLength(5);
    expect(gemini.requests.every((request) => request.apiKey === TEST_MASTER_KEY)).toBe(true);
    expect(await getUsage(user.id)).toMatchObject({ used: 5, limit: 5 });
  });

  it("never exceeds the limit under concurrency", async () => {
    gemini.setKey(TEST_MASTER_KEY, { kind: "ok", delayMs: 100 });
    const results = await Promise.all(Array.from({ length: 10 }, () => run()));
    expect(results.filter((result) => result.ok)).toHaveLength(5);
    expect(gemini.requests).toHaveLength(5);
    expect(await usedToday(user.id)).toBe(5);
  });

  it("enforces the platform limit without counting the refusal", async () => {
    await resetQuota({ platform: 1 });
    expect((await run()).ok).toBe(true);
    const other = await createConfirmedUser();
    const refused = await run({ userId: other.id });
    expect(refused).toMatchObject({ ok: false, reason: "platform_limit" });
    expect(await usedToday(other.id)).toBe(0);
  });

  it("enforces the platform limit under concurrency", async () => {
    await resetQuota({ platform: 3 });
    const users = await Promise.all(Array.from({ length: 6 }, () => createConfirmedUser()));
    const results = await Promise.all(users.map((u) => run({ userId: u.id })));
    expect(results.filter((result) => result.ok)).toHaveLength(3);
  });

  it.each([429, 500, 503])("releases the reservation when the provider returns %i", async (status) => {
    gemini.script([{ kind: "status", status }]);
    expect(await run()).toEqual({ ok: false, reason: "provider_unavailable" });
    expect(await usedToday(user.id)).toBe(0);
    expect(await sql("select 1 from private.ai_reservations")).toHaveLength(0);
  });

  it("counts one action across a retry and releases on invalid output", async () => {
    gemini.script([{ kind: "ok", text: "nope" }]);
    expect((await run()).ok).toBe(true);
    expect(await usedToday(user.id)).toBe(1);

    gemini.script([
      { kind: "ok", text: "nope" },
      { kind: "ok", text: "nope" },
    ]);
    expect(await run()).toEqual({ ok: false, reason: "invalid_output" });
    expect(await usedToday(user.id)).toBe(1);
  });

  it("releases and rethrows unexpected errors", async () => {
    await expect(
      run({
        execute: async () => {
          throw new Error("boom");
        },
      }),
    ).rejects.toThrow("boom");
    expect(await sql("select 1 from private.ai_reservations")).toHaveLength(0);
  });

  it("returns saved results without spending quota", async () => {
    await resetQuota({ user: 0 });
    const result = await run({ findSaved: async () => ({ answer: "saved" }) });
    expect(result).toEqual({ ok: true, data: { answer: "saved" }, source: "saved", fellBack: false });
    expect(gemini.requests).toHaveLength(0);
  });

  it("counts automatic actions", async () => {
    expect((await run({ origin: "automatic" })).ok).toBe(true);
    expect(await usedToday(user.id)).toBe(1);
  });

  it("resets on a new UTC day", async () => {
    await sql(
      "insert into public.ai_usage_daily (user_id, quota_day, used) values ($1, (now() at time zone 'utc')::date - 1, 5)",
      [user.id],
    );
    expect((await getUsage(user.id)).used).toBe(0);
    expect((await run()).ok).toBe(true);
  });

  it("commits to the reservation day and is idempotent", async () => {
    const reservation = await reserveFreeAction(user.id, "test", "user");
    if (!reservation.ok) throw new Error("expected reservation");
    await sql("update private.ai_reservations set quota_day = quota_day - 1 where id = $1", [
      reservation.reservationId,
    ]);
    await commitFreeAction(reservation.reservationId);
    await commitFreeAction(reservation.reservationId);
    await releaseFreeAction(reservation.reservationId);
    const rows = await sql<{ used: number }>("select used from public.ai_usage_daily where user_id = $1 and used > 0", [
      user.id,
    ]);
    expect(rows).toEqual([{ used: 1 }]);
    expect(await usedToday(user.id)).toBe(0);
  });

  it("ignores expired reservations", async () => {
    await resetQuota({ user: 1 });
    const reservation = await reserveFreeAction(user.id, "test", "user");
    expect(reservation.ok).toBe(true);
    expect((await reserveFreeAction(user.id, "test", "user")).ok).toBe(false);
    await sql("update private.ai_reservations set expires_at = now() - interval '1 second'");
    expect((await reserveFreeAction(user.id, "test", "user")).ok).toBe(true);
  });

  it("isolates usage between learners", async () => {
    await run();
    const other = await createConfirmedUser();
    const client = await userClient(other);
    const { data } = await client.from("ai_usage_daily").select("*").eq("user_id", user.id);
    expect(data).toEqual([]);
    const { error } = await client.rpc("reserve_free_action", {
      p_user_id: other.id,
      p_action: "x",
      p_origin: "user",
    });
    expect(error).not.toBeNull();
  });
});
