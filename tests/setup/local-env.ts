import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";

export const FAKE_GEMINI_PORT = 55390;
export const TEST_MASTER_KEY = "test-master-key";

type LocalSupabase = {
  url: string;
  publishableKey: string;
  secretKey: string;
  dbUrl: string;
  mailUrl: string;
};

function readSupabaseStatus(): LocalSupabase {
  const output = execSync("npx supabase status -o env", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const values = new Map<string, string>();
  for (const line of output.split(/\r?\n/)) {
    const match = /^([A-Z_]+)="?(.*?)"?$/.exec(line.trim());
    if (match?.[1] && match[2] !== undefined) values.set(match[1], match[2]);
  }
  const get = (...names: string[]) => {
    for (const name of names) {
      const value = values.get(name);
      if (value) return value;
    }
    throw new Error(`Missing ${names.join(" or ")} in supabase status. Is local Supabase running?`);
  };
  return {
    url: get("API_URL"),
    publishableKey: get("PUBLISHABLE_KEY", "ANON_KEY"),
    secretKey: get("SECRET_KEY", "SERVICE_ROLE_KEY"),
    dbUrl: get("DB_URL"),
    mailUrl: get("MAILPIT_URL", "INBUCKET_URL"),
  };
}

function assertLocal(url: string) {
  const { hostname } = new URL(url);
  if (!["127.0.0.1", "localhost", "::1", "[::1]"].includes(hostname)) {
    throw new Error("Tests only run against a local Supabase instance.");
  }
}

/** Builds an environment for automated tests against local Supabase and the fake Gemini server. */
export function loadTestEnv(): Record<string, string> {
  if (process.env.LOOP_READ_TEST_ENV) {
    return JSON.parse(process.env.LOOP_READ_TEST_ENV) as Record<string, string>;
  }
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");

  const supabase = readSupabaseStatus();
  assertLocal(supabase.url);

  const secret = () => randomBytes(32).toString("base64");
  const env = {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    SUPABASE_URL: supabase.url,
    SUPABASE_PUBLISHABLE_KEY: supabase.publishableKey,
    SUPABASE_SECRET_KEY: supabase.secretKey,
    API_KEY_ENCRYPTION_KEY: process.env.API_KEY_ENCRYPTION_KEY || secret(),
    THROTTLE_HASH_SECRET: process.env.THROTTLE_HASH_SECRET || secret(),
    GEMINI_MASTER_API_KEY: TEST_MASTER_KEY,
    GEMINI_VALIDATION_MODEL: "gemini-3.5-flash-lite",
    GEMINI_BASE_URL: `http://127.0.0.1:${FAKE_GEMINI_PORT}`,
    TEST_DB_URL: supabase.dbUrl,
    TEST_MAIL_URL: supabase.mailUrl,
  };
  // Child processes and test workers reuse the same values.
  process.env.LOOP_READ_TEST_ENV = JSON.stringify(env);
  return env;
}
