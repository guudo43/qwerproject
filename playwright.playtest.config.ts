import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/playtest',
  timeout: 45000,
  use: {
    browserName: 'chromium',
    channel: process.env.RALLY_PLAYTEST_CHANNEL || undefined,
    locale: 'en-US',
    offline: true,
    viewport: { width: 1366, height: 768 },
  },
})
