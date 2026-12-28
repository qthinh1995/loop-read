import "server-only";
import { z } from "zod";

const base64Key = z
  .string()
  .min(1)
  .refine((value) => Buffer.from(value, "base64").length === 32, "must be 32 bytes encoded as base64");

const envSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().min(1),
  API_KEY_ENCRYPTION_KEY: base64Key,
  THROTTLE_HASH_SECRET: base64Key,
  GEMINI_MASTER_API_KEY: z.string().min(1),
  GEMINI_VALIDATION_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  // Optional override used by automated tests to reach a fake Gemini server.
  GEMINI_BASE_URL: z.url().optional(),
});

export type ServerEnv = z.infer<typeof envSchema>;

let cached: ServerEnv | undefined;

export function getEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = envSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    API_KEY_ENCRYPTION_KEY: process.env.API_KEY_ENCRYPTION_KEY,
    THROTTLE_HASH_SECRET: process.env.THROTTLE_HASH_SECRET,
    GEMINI_MASTER_API_KEY: process.env.GEMINI_MASTER_API_KEY,
    GEMINI_VALIDATION_MODEL: process.env.GEMINI_VALIDATION_MODEL || undefined,
    GEMINI_BASE_URL: process.env.GEMINI_BASE_URL || undefined,
  });
  if (!parsed.success) {
    // Report variable names only so secret values never appear in errors.
    const names = [...new Set(parsed.error.issues.map((issue) => issue.path.join(".")))];
    throw new Error(`Invalid or missing environment variables: ${names.join(", ")}`);
  }
  cached = parsed.data;
  return cached;
}
