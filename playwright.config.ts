import { defineConfig } from '@playwright/test'

function serve(port: number, build: string, env: Record<string, string> = {}) {
  return {
    command: `${build} && node server/index.ts`,
    url: `http://127.0.0.1:${port}/api/health`,
    reuseExistingServer: !process.env.CI,
    env: {
      HOST: '127.0.0.1',
      PORT: String(port),
      MERIDIEN_SERVE_STATIC: '1',
      MERIDIEN_DB_PATH: ':memory:',
      API_RATE_LIMIT_MAX: '500',
      AUTH_RATE_LIMIT_MAX: '200',
      ...env,
    },
  }
}

const accountsDir = 'node_modules/.cache/dist-accounts'

// Deux versions du site : celle qui est publiée, et celle où les comptes sont activés.
export default defineConfig({
  testDir: './tests',
  use: { reducedMotion: 'reduce', trace: 'retain-on-failure' },
  projects: [
    { name: 'jeu', testDir: './tests/game', use: { baseURL: 'http://127.0.0.1:4173' } },
    { name: 'comptes', testDir: './tests/accounts', use: { baseURL: 'http://127.0.0.1:4174' } },
  ],
  webServer: [
    serve(4173, 'pnpm build'),
    serve(4174, `pnpm exec vite build --outDir ${accountsDir} --emptyOutDir`, {
      VITE_ACCOUNTS: '1',
      MERIDIEN_STATIC_DIR: accountsDir,
    }),
  ],
  fullyParallel: true,
  workers: 3,
})
