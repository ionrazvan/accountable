import { defineConfig } from '@playwright/test';

// Their own ports and database, so that a run never touches the app or your data.
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 60_000,
  // CI uploads the HTML report when a run fails.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:5174',
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: {
    // --bypass-lock lets this run beside `npm run dev`, on its own port.
    command: 'npx vite --config frontend/vite.config.ts --bypass-lock',
    url: 'http://127.0.0.1:5174',
    env: { ACCOUNTABLE_WEB_PORT: '5174', ACCOUNTABLE_API_PORT: '8001' },
    reuseExistingServer: false,
  },
});
