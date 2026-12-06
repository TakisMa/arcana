import { defineConfig } from '@playwright/test'

// Browser tests against the production build. Each test gets a new, empty browser profile, so IndexedDB starts empty.
// The port differs from the dev server's, so a running `npm run dev` is neither used nor disturbed.
const url = 'http://127.0.0.1:4183'

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: url,
    viewport: { width: 1400, height: 900 },
    locale: 'en-US',
    timezoneId: 'UTC',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Set PLAYWRIGHT_CHROMIUM_PATH to use a preinstalled Chromium instead of `npx playwright install`.
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } : {},
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4183',
    url,
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
