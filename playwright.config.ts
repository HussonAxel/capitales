import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: {
    command:
      'pnpm build && PORT=4173 HOST=127.0.0.1 MERIDIEN_SERVE_STATIC=1 MERIDIEN_DB_PATH=:memory: API_RATE_LIMIT_MAX=500 AUTH_RATE_LIMIT_MAX=200 node server/index.ts',
    url: 'http://127.0.0.1:4173/api/health',
    reuseExistingServer: !process.env.CI,
  },
  fullyParallel: true,
  workers: 3,
})
