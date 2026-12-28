import { vi } from "vitest";
import { loadTestEnv } from "./local-env";

Object.assign(process.env, loadTestEnv());

vi.mock("next/headers", async () => {
  const { cookieStore, requestContext } = await import("./request-context");
  return {
    cookies: async () => cookieStore,
    headers: async () => requestContext.headers,
  };
});

vi.mock("next/navigation", async () => {
  const { RedirectSignal } = await import("./request-context");
  return {
    redirect: (location: string) => {
      throw new RedirectSignal(location);
    },
    unstable_rethrow: (error: unknown) => {
      if (error instanceof RedirectSignal) throw error;
    },
  };
});

vi.mock("next/cache", () => ({
  revalidatePath: () => undefined,
}));
