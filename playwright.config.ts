import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, devices } from '@playwright/test'
const localWebKit = resolve('.qa/webkit-local')
const webKitExecutable = process.env.RALLY_WEBKIT_EXECUTABLE || (existsSync(localWebKit) ? localWebKit : undefined)
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 35000,
  fullyParallel: true,
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort --mode e2e', url: 'http://127.0.0.1:4173', reuseExistingServer: false },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
    { name: 'webkit-tablet', use: { ...devices['iPad Pro 11 landscape'], browserName: 'webkit', viewport: { width: 1180, height: 820 }, launchOptions: { executablePath: webKitExecutable } } },
    { name: 'chromium-mobile', use: { ...devices['iPhone 13 landscape'], browserName: 'chromium', defaultBrowserType: 'chromium', viewport: { width: 844, height: 390 } } },
  ],
})
