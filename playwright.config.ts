import { defineConfig, devices } from "@playwright/test";

const porta = Number(process.env.PORTA_E2E ?? 3000);
const executavel = process.env.PLAYWRIGHT_CHROMIUM_PATH;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${porta}`,
    trace: "off",
    locale: "pt-BR",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], launchOptions: executavel ? { executablePath: executavel } : {} } }],
  webServer: {
    command: process.env.CI ? `npm run start -- -p ${porta}` : `npm run dev -- -p ${porta}`,
    url: `http://localhost:${porta}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
