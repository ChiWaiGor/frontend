import { defineConfig, devices } from '@playwright/test';

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? appUrl;
const port = process.env.PORT ?? (new URL(appUrl).port || '3000');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    env: {
      API_URL: process.env.API_URL ?? 'http://localhost:5000',
      NEXT_PUBLIC_APP_URL: appUrl,
      PORT: port,
    },
  },
});
