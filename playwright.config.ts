import { defineConfig, devices } from '@playwright/test'

const PORT = 3200

// E2E запускается на отдельной пустой базе (PGlite во временной папке), чтобы тесты не трогали рабочие данные.
// Нужен именно dev-режим: в нём работают параметры ?mutation=…, которыми тесты имитируют сбои сервера.
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'ru-RU',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx nuxt dev --port ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { PGLITE_DIR: `.data/e2e-${Date.now()}` }
  }
})
