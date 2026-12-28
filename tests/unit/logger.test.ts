import { afterEach, describe, expect, it, vi } from "vitest";
import { logger, type LogFields } from "@/lib/logger";

afterEach(() => vi.restoreAllMocks());

describe("logger", () => {
  it("writes allowlisted fields as JSON", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    logger.info({ event: "ai.action", accountId: "user-1", outcome: "ok", durationMs: 12 });
    expect(JSON.parse(spy.mock.calls[0]![0] as string)).toMatchObject({
      level: "info",
      event: "ai.action",
      accountId: "user-1",
      outcome: "ok",
      durationMs: 12,
    });
  });

  it("drops unlisted fields", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logger.error({ event: "key.save", apiKey: "AIza-secret", password: "hunter22" } as LogFields);
    const line = spy.mock.calls[0]![0] as string;
    expect(line).not.toContain("AIza-secret");
    expect(line).not.toContain("hunter22");
    expect(Object.keys(JSON.parse(line)).sort()).toEqual(["event", "level", "time"]);
  });

  it("drops non-primitive values in allowlisted fields", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    logger.warn({ event: "x", outcome: { key: "AIza-secret" } } as unknown as LogFields);
    expect(spy.mock.calls[0]![0]).not.toContain("AIza-secret");
  });
});
