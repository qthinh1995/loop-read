import "server-only";
import { GoogleGenAI, type GenerateContentParameters, type GenerateContentResponse } from "@google/genai";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { classifyProviderError, InvalidOutputError } from "./errors";

export type AiClient = {
  generateStructured<S extends z.ZodType>(input: {
    model: string;
    prompt: string;
    schema: S;
  }): Promise<z.infer<S>>;
  generateRaw(input: GenerateContentParameters): Promise<GenerateContentResponse>;
};

const DEFAULT_TIMEOUT_MS = 60_000;
const STRUCTURED_ATTEMPTS = 2;

function toJsonSchema(schema: z.ZodType): unknown {
  try {
    const json = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as Record<string, unknown>;
    delete json.$schema;
    return json;
  } catch {
    return undefined;
  }
}

export function createAiClient(
  apiKey: string,
  options: { baseUrl?: string; timeoutMs?: number } = {},
): AiClient {
  const baseUrl = options.baseUrl ?? getEnv().GEMINI_BASE_URL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const sdk = new GoogleGenAI({
    apiKey,
    vertexai: false,
    httpOptions: {
      ...(baseUrl ? { baseUrl } : {}),
      timeout: timeoutMs,
      retryOptions: { attempts: 1 },
    },
  });

  async function generateRaw(input: GenerateContentParameters): Promise<GenerateContentResponse> {
    // Transport options stay under the runner's control so the key only reaches Gemini.
    const { abortSignal, ...config } = input.config ?? {};
    delete config.httpOptions;
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      const response = await sdk.models.generateContent({
        model: input.model,
        contents: input.contents,
        config: { ...config, abortSignal: abortSignal ? AbortSignal.any([abortSignal, timeout]) : timeout },
      });
      delete response.sdkHttpResponse;
      return response;
    } catch (error) {
      throw classifyProviderError(error);
    }
  }

  async function generateStructured<S extends z.ZodType>(input: {
    model: string;
    prompt: string;
    schema: S;
  }): Promise<z.infer<S>> {
    const responseJsonSchema = toJsonSchema(input.schema);
    for (let attempt = 0; attempt < STRUCTURED_ATTEMPTS; attempt++) {
      const response = await generateRaw({
        model: input.model,
        contents: input.prompt,
        config: {
          responseMimeType: "application/json",
          ...(responseJsonSchema ? { responseJsonSchema } : {}),
        },
      });
      let value: unknown;
      try {
        value = JSON.parse(response.text ?? "");
      } catch {
        continue;
      }
      const parsed = input.schema.safeParse(value);
      if (parsed.success) return parsed.data;
    }
    throw new InvalidOutputError();
  }

  return Object.freeze({ generateStructured, generateRaw });
}
