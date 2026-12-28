import { defineConfig, devices } from "@playwright/test";
import { FAKE_GEMINI_PORT, loadTestEnv } from "./tests/setup/local-env";

const port = 3100;
const baseURL = `http://localhost:${port}`;
const env = { ...loadTestEnv(), NEXT_PUBLIC_SITE_URL: baseURL };
Object.assign(process.env, env);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
    },
  ],
  webServer: [
    {
      command: "node tests/fakes/gemini.ts",
      url: `http://127.0.0.1:${FAKE_GEMINI_PORT}/__health`,
      reuseExistingServer: false,
      env: { FAKE_GEMINI_PORT: String(FAKE_GEMINI_PORT) },
    },
    {
      // A production build is required for the service worker checks.
      command: `npm run build && npm run start -- --port ${port}`,
      url: `${baseURL}/sign-in`,
      reuseExistingServer: false,
      timeout: 300_000,
      env,
    },
  ],
});
