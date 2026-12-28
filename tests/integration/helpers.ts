import { randomInt, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import pg from "pg";
import { RedirectSignal, requestContext } from "../setup/request-context";

export const TEST_PASSWORD = "correct-horse-battery";

let admin: SupabaseClient | undefined;
let pool: pg.Pool | undefined;
const createdUsers: string[] = [];

export function testAdmin(): SupabaseClient {
  admin ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return admin;
}

export async function sql<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  pool ??= new pg.Pool({ connectionString: process.env.TEST_DB_URL, max: 4 });
  const result = await pool.query<T>(text, values);
  return result.rows;
}

export function uniqueEmail(prefix = "learner") {
  return `${prefix}-${randomUUID()}@example.com`;
}

export function uniqueIp() {
  return `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
}

export type TestUser = { id: string; email: string; password: string };

export async function createConfirmedUser(): Promise<TestUser> {
  const email = uniqueEmail();
  const { data, error } = await testAdmin().auth.admin.createUser({
    email,
    password: TEST_PASSWORD,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Could not create test user: ${error?.message}`);
  createdUsers.push(data.user.id);
  return { id: data.user.id, email, password: TEST_PASSWORD };
}

export async function cleanupUsers() {
  for (const id of createdUsers.splice(0)) await testAdmin().auth.admin.deleteUser(id);
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}

export async function captureRedirect(promise: Promise<unknown>): Promise<string> {
  try {
    const result = await promise;
    throw new Error(`Expected a redirect but got ${JSON.stringify(result)}`);
  } catch (error) {
    if (error instanceof RedirectSignal) return error.location;
    throw error;
  }
}

/** Signs the user into the mocked request cookie jar. */
export async function signInAs(user: TestUser) {
  const { createSupabaseServerClient } = await import("@/lib/supabase/server");
  requestContext.reset(uniqueIp());
  const client = await createSupabaseServerClient();
  const { error } = await client.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw new Error(`Could not sign in test user: ${error.message}`);
}

export async function userClient(user: TestUser): Promise<SupabaseClient> {
  const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw new Error(`Could not sign in test user: ${error.message}`);
  return client;
}
