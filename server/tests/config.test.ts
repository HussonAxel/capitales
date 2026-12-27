import { mkdtempSync, rmSync, statSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Effect } from 'effect'
import { describe, expect, it } from 'vitest'
import { resolveAppConfig } from '../config.ts'
import { BASE, cleanups, startApp } from './helpers.ts'

describe('configuration et fichiers', () => {
  it('refuse de démarrer en production sans BETTER_AUTH_SECRET fort (≥ 32 caractères)', async () => {
    const missing = await Effect.runPromise(
      Effect.flip(resolveAppConfig({ isProduction: true, authSecret: '' })),
    )
    expect(missing.message).toContain('BETTER_AUTH_SECRET')

    const short = await Effect.runPromise(
      Effect.flip(resolveAppConfig({ isProduction: true, authSecret: 'trop-court' })),
    )
    expect(short.message).toContain('32 caractères')
  })

  it('refuse une adresse publique absente ou non chiffrée en production', async () => {
    const authSecret = 'prod-secret-with-plenty-of-entropy-1234567890!'
    const resolve = (overrides: Parameters<typeof resolveAppConfig>[0]) =>
      Effect.runPromise(resolveAppConfig({ isProduction: true, authSecret, ...overrides }))

    await expect(resolve({ baseUrl: '' })).rejects.toThrow('BETTER_AUTH_URL')
    await expect(resolve({ baseUrl: 'http://meridien.exemple.fr' })).rejects.toThrow('https://')
    await expect(resolve({ baseUrl: 'http://localhost:3001' })).resolves.toBeDefined()
    await expect(resolve({ baseUrl: 'https://meridien.exemple.fr' })).resolves.toBeDefined()
    await expect(
      resolve({ baseUrl: 'https://meridien.exemple.fr', trustedProxies: ['partout'] }),
    ).rejects.toThrow('TRUSTED_PROXIES')
    await expect(
      resolve({ baseUrl: 'https://meridien.exemple.fr', requireEmailVerification: true }),
    ).rejects.toThrow('REQUIRE_EMAIL_VERIFICATION')
    await expect(
      resolve({
        baseUrl: 'https://meridien.exemple.fr',
        resendApiKey: 're_test_key',
        emailFrom: 'invalide',
      }),
    ).rejects.toThrow('EMAIL_FROM')
  })

  it('applique des permissions restrictives (0600) sur la base SQLite et le secret dev', async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'meridien-sec-'))
    cleanups.push(() => rmSync(dir, { recursive: true, force: true }))
    const dbFile = path.join(dir, 'test.sqlite')
    const app = startApp({ dbPath: dbFile, isProduction: false })
    await app.ready()

    const health = await app.handler(new Request(`${BASE}/api/health`))
    expect(health.status).toBe(200)

    const dbMode = statSync(dbFile).mode & 0o777
    const secretMode = statSync(path.join(dir, '.auth-secret')).mode & 0o777
    expect(dbMode).toBe(0o600)
    expect(secretMode).toBe(0o600)
  })
})
