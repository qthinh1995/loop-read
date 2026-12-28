import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createAiClient } from "@/lib/ai/client";
import { InvalidOutputError, ProviderError } from "@/lib/ai/errors";
import { startFakeGemini, type FakeGemini } from "../fakes/gemini";

let gemini: FakeGemini;
const schema = z.object({ answer: z.string() });
const input = { model: "test-model", prompt: "Say hi", schema };

beforeAll(async () => {
  gemini = await startFakeGemini();
});
afterAll(() => gemini.close());
beforeEach(() => gemini.reset());

const client = () => createAiClient("secret-test-key", { baseUrl: gemini.url });

describe("AiClient", () => {
  it("returns validated structured output", async () => {
    await expect(client().generateStructured(input)).resolves.toEqual({ answer: "ok" });
    expect(gemini.requests).toHaveLength(1);
    expect(gemini.requests[0]!.apiKey).toBe("secret-test-key");
    expect(JSON.stringify(gemini.requests[0]!.body)).toContain("application/json");
  });

  it("retries invalid output once", async () => {
    gemini.script([{ kind: "ok", text: "not json" }]);
    await expect(client().generateStructured(input)).resolves.toEqual({ answer: "ok" });
    expect(gemini.requests).toHaveLength(2);
  });

  it("fails after a second invalid output", async () => {
    gemini.script([
      { kind: "ok", text: JSON.stringify({ answer: 1 }) },
      { kind: "ok", text: JSON.stringify({ other: true }) },
    ]);
    await expect(client().generateStructured(input)).rejects.toBeInstanceOf(InvalidOutputError);
    expect(gemini.requests).toHaveLength(2);
  });

  it("classifies provider errors without exposing the key", async () => {
    gemini.script([{ kind: "status", status: 429, message: "limit for secret-test-key" }]);
    const error = await client().generateStructured(input).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ProviderError);
    expect((error as ProviderError).category).toBe("quota");
    expect(String((error as Error).message)).not.toContain("secret-test-key");
    expect(JSON.stringify(error)).not.toContain("secret-test-key");
  });

  it("does not expose the key on the client", () => {
    const ai = client();
    expect(Object.keys(ai).sort()).toEqual(["generateRaw", "generateStructured"]);
    expect(JSON.stringify(ai)).not.toContain("secret-test-key");
  });

  it("supports raw generation", async () => {
    gemini.script([{ kind: "ok", text: "raw" }]);
    const response = await client().generateRaw({ model: "test-model", contents: "hi" });
    expect(response.text).toBe("raw");
  });
});
