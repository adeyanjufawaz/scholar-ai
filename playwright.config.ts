import { defineConfig, devices } from "@playwright/test";
import { AUTH_ENV } from "./tests/session";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  use: { baseURL, trace: "retain-on-failure" },
  // Uses the installed Google Chrome, so no separate browser download is needed.
  projects: [
    { name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
  ],
  webServer: {
    // The test database is reset first, then the production build is tested.
    command: `node tests/prepare-db.mts && npm run build && npm run start -- -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      ...AUTH_ENV,
      DATABASE_URL: "postgres://scholar:scholar@127.0.0.1:5433/scholar_test",
    },
  },
});
