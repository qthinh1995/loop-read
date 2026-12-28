import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { validateApiKey } from "@/lib/ai/validate-key";
import { startFakeGemini, type FakeGemini, type FakeResponse } from "../fakes/gemini";

let gemini: FakeGemini;
beforeAll(async () => {
  gemini = await startFakeGemini();
});
afterAll(() => gemini.close());
beforeEach(() => gemini.reset());

const check = () => validateApiKey("candidate-key", { baseUrl: gemini.url, timeoutMs: 300 });

describe("validateApiKey", () => {
  it("sends one minimal request", async () => {
    await expect(check()).resolves.toBe("active");
    expect(gemini.requests).toHaveLength(1);
    expect(gemini.requests[0]!.path).toContain("gemini-3.5-flash-lite:generateContent");
    expect(gemini.requests[0]!.body.generationConfig).toMatchObject({ maxOutputTokens: 1 });
  });

  it.each<[FakeResponse, string]>([
    [{ kind: "invalid_key" }, "invalid"],
    [{ kind: "status", status: 401 }, "invalid"],
    [{ kind: "status", status: 403 }, "invalid"],
    [{ kind: "status", status: 429 }, "quota_exceeded"],
    [{ kind: "status", status: 400, message: "bad request" }, "unavailable"],
    [{ kind: "status", status: 500 }, "unavailable"],
    [{ kind: "status", status: 503 }, "unavailable"],
    [{ kind: "hang" }, "unavailable"],
  ])("maps %o to %s", async (response, expected) => {
    gemini.script([response]);
    await expect(check()).resolves.toBe(expected);
  });

  it("treats network errors as unavailable", async () => {
    await expect(validateApiKey("candidate-key", { baseUrl: "http://127.0.0.1:1" })).resolves.toBe(
      "unavailable",
    );
  });
});
