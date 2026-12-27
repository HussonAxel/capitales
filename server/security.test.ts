import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Effect } from 'effect'
import { afterEach, describe, expect, it } from 'vitest'
import { formatUtcDate } from '../src/shared/stats.ts'
import { createTestWebApp } from './app.ts'
import { resolveAppConfig } from './config.ts'

const BASE = 'http://127.0.0.1:3001'

function extractCookieHeader(response: Response): string {
  const setCookies = response.headers.getSetCookie?.() ?? []
  if (setCookies.length > 0) {
    return setCookies.map((c) => c.split(';')[0]).join('; ')
  }
  const single = response.headers.get('set-cookie')
  return single ? single.split(';')[0] : ''
}

async function signUp(
  handler: (req: Request) => Promise<Response>,
  { name, email, password }: { name: string; email: string; password: string },
) {
  const res = await handler(
    new Request(`${BASE}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: BASE,
      },
      body: JSON.stringify({ name, email, password }),
    }),
  )
  return { res, cookie: extractCookieHeader(res) }
}

const cleanups: Array<() => Promise<void> | void> = []

afterEach(async () => {
  while (cleanups.length > 0) {
    await cleanups.pop()?.()
  }
})

function startApp(overrides: Parameters<typeof createTestWebApp>[0] = {}) {
  const app = createTestWebApp({
    dbPath: ':memory:',
    baseUrl: BASE,
    serveStaticDir: null,
    apiRateLimitMax: 200,
    authRateLimitMax: 200,
    ...overrides,
  })
  cleanups.push(() => app.dispose())
  return app
}

describe('audit sécurité — authentification, isolation, CSRF, validation et RGPD', () => {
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

  it('rejette les mots de passe faibles, pose des cookies HttpOnly/SameSite=Lax et hache les mots de passe', async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'meridien-hash-'))
    cleanups.push(() => rmSync(dir, { recursive: true, force: true }))
    const dbFile = path.join(dir, 'hash.sqlite')
    const app = startApp({ dbPath: dbFile })
    await app.ready()

    const weak = await signUp(app.handler, {
      name: 'Alice',
      email: 'alice@exemple.fr',
      password: 'short',
    })
    expect(weak.res.status).toBe(400)

    const plainPassword = 'Correct-Horse-Battery-2026!'
    const ok = await signUp(app.handler, {
      name: 'Alice',
      email: 'alice@exemple.fr',
      password: plainPassword,
    })
    expect(ok.res.status).toBe(200)
    const setCookies = ok.res.headers.getSetCookie?.() ?? []
    expect(setCookies.length).toBeGreaterThan(0)
    for (const cookie of setCookies) {
      expect(cookie.toLowerCase()).toContain('httponly')
      expect(cookie.toLowerCase()).toContain('samesite=lax')
    }

    // Vérifier en base que le mot de passe n’est jamais stocké en clair.
    const db = new DatabaseSync(dbFile, { readOnly: true })
    const row = db.prepare('SELECT password FROM account LIMIT 1').get() as { password: string }
    db.close()
    expect(row.password).toBeTruthy()
    expect(row.password).not.toContain(plainPassword)
  })

  it('bloque tous les endpoints privés sans session ou avec cookie falsifié (401)', async () => {
    const app = startApp()
    await app.ready()
    const today = formatUtcDate()

    const checks = [
      new Request(`${BASE}/api/stats`),
      new Request(`${BASE}/api/stats/practice?target=capital&size=10`),
      new Request(`${BASE}/api/account/export`),
      new Request(`${BASE}/api/progress/answer`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE },
        body: JSON.stringify({
          placeId: 'FR',
          target: 'capital',
          level: 'easy',
          attempts: 1,
          revealed: false,
          localDate: today,
        }),
      }),
      new Request(`${BASE}/api/stats`, {
        method: 'DELETE',
        headers: { origin: BASE },
      }),
      // Cookie forgé / falsifié
      new Request(`${BASE}/api/stats`, {
        headers: { cookie: 'better-auth.session_token=forged.token.value' },
      }),
    ]

    for (const req of checks) {
      const res = await app.handler(req)
      expect(res.status, req.url).toBe(401)
      const body = (await res.json()) as Record<string, unknown>
      expect(body.code).toBe('UNAUTHORIZED')
      expect(body.stack).toBeUndefined()
    }
  })

  it('garantit une isolation stricte entre utilisateurs (anti-IDOR)', async () => {
    const app = startApp()
    await app.ready()
    const today = formatUtcDate()

    const alice = await signUp(app.handler, {
      name: 'Alice',
      email: 'alice@meridien.test',
      password: 'Alice-Strong-Password-123!',
    })
    const bob = await signUp(app.handler, {
      name: 'Bob',
      email: 'bob@meridien.test',
      password: 'Bob-Strong-Password-456!',
    })
    const aliceBody = (await alice.res.json()) as { user: { id: string } }
    expect(alice.cookie).toBeTruthy()
    expect(bob.cookie).toBeTruthy()

    // Alice enregistre deux erreurs sur FR et IT.
    for (const placeId of ['FR', 'IT']) {
      const res = await app.handler(
        new Request(`${BASE}/api/progress/answer`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: BASE,
            cookie: alice.cookie,
          },
          body: JSON.stringify({
            placeId,
            target: 'capital',
            level: 'hard',
            attempts: 3,
            revealed: false,
            localDate: today,
          }),
        }),
      )
      expect(res.status).toBe(201)
    }

    // Bob tente de lire les stats d’Alice en injectant userId dans la query.
    const bobStatsRes = await app.handler(
      new Request(`${BASE}/api/stats?userId=${encodeURIComponent(aliceBody.user.id)}`, {
        headers: { cookie: bob.cookie },
      }),
    )
    expect(bobStatsRes.status).toBe(200)
    const bobStats = (await bobStatsRes.json()) as {
      totalAnswers: number
      recurringMistakes: Array<{ placeId: string }>
    }
    expect(bobStats.totalAnswers).toBe(0)
    expect(bobStats.recurringMistakes).toEqual([])

    // Bob tente d’injecter userId d’Alice dans un POST puis de supprimer ses stats.
    const bobPost = await app.handler(
      new Request(`${BASE}/api/progress/answer`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: BASE,
          cookie: bob.cookie,
        },
        body: JSON.stringify({
          userId: aliceBody.user.id,
          placeId: 'JP',
          target: 'capital',
          level: 'easy',
          attempts: 2,
          revealed: false,
          localDate: today,
        }),
      }),
    )
    expect(bobPost.status).toBe(201)

    await app.handler(
      new Request(`${BASE}/api/stats?userId=${encodeURIComponent(aliceBody.user.id)}`, {
        method: 'DELETE',
        headers: { origin: BASE, cookie: bob.cookie },
      }),
    )

    // Les données d’Alice restent intactes et ne contiennent jamais JP.
    const aliceStatsRes = await app.handler(
      new Request(`${BASE}/api/stats`, { headers: { cookie: alice.cookie } }),
    )
    const aliceStats = (await aliceStatsRes.json()) as {
      totalAnswers: number
      recurringMistakes: Array<{ placeId: string }>
    }
    expect(aliceStats.totalAnswers).toBe(2)
    expect(aliceStats.recurringMistakes.map((m) => m.placeId).sort()).toEqual(['FR', 'IT'])
  })

  it('bloque les attaques CSRF (Origin/Referer externe, Sec-Fetch-Site cross-site, Content-Type formulaire)', async () => {
    const app = startApp()
    await app.ready()
    const today = formatUtcDate()

    const { cookie } = await signUp(app.handler, {
      name: 'Camille',
      email: 'camille@meridien.test',
      password: 'Camille-Strong-Password-789!',
    })

    const payload = JSON.stringify({
      placeId: 'FR',
      target: 'capital',
      level: 'easy',
      attempts: 1,
      revealed: false,
      localDate: today,
    })

    // Origin malveillante
    const badOrigin = await app.handler(
      new Request(`${BASE}/api/progress/answer`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://evil.example',
          cookie,
        },
        body: payload,
      }),
    )
    expect(badOrigin.status).toBe(403)

    // Origin malveillante sur route Better Auth
    const badAuthOrigin = await app.handler(
      new Request(`${BASE}/api/auth/sign-out`, {
        method: 'POST',
        headers: { origin: 'https://evil.example', cookie },
      }),
    )
    expect(badAuthOrigin.status).toBe(403)

    // Sec-Fetch-Site: cross-site
    const crossSite = await app.handler(
      new Request(`${BASE}/api/progress/answer`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'sec-fetch-site': 'cross-site',
          cookie,
        },
        body: payload,
      }),
    )
    expect(crossSite.status).toBe(403)

    // Referer malveillant sans Origin
    const badReferer = await app.handler(
      new Request(`${BASE}/api/progress/answer`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          referer: 'https://evil.example/csrf.html',
          cookie,
        },
        body: payload,
      }),
    )
    expect(badReferer.status).toBe(403)

    // Content-Type texte brut (CSRF formulaire simple)
    const formContentType = await app.handler(
      new Request(`${BASE}/api/progress/answer`, {
        method: 'POST',
        headers: {
          'content-type': 'text/plain',
          origin: BASE,
          cookie,
        },
        body: payload,
      }),
    )
    expect(formContentType.status).toBe(400)
  })

  it('rejette les injections SQL, dates falsifiées, identifiants invalides et payloads trop volumineux', async () => {
    const app = startApp()
    await app.ready()
    const today = formatUtcDate()

    const { cookie } = await signUp(app.handler, {
      name: 'Léo',
      email: 'leo@meridien.test',
      password: 'Leo-Strong-Password-1011!',
    })

    const post = (body: unknown) =>
      app.handler(
        new Request(`${BASE}/api/progress/answer`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', origin: BASE, cookie },
          body: JSON.stringify(body),
        }),
      )

    // Tentative SQLi dans placeId
    expect(
      (
        await post({
          placeId: "FR'; DROP TABLE user_answer_events; --",
          target: 'capital',
          level: 'easy',
          attempts: 1,
          revealed: false,
          localDate: today,
        })
      ).status,
    ).toBe(400)

    // Code pays inconnu
    expect(
      (
        await post({
          placeId: 'ZZ',
          target: 'capital',
          level: 'easy',
          attempts: 1,
          revealed: false,
          localDate: today,
        })
      ).status,
    ).toBe(400)

    // Tentative de triche de streak dans le passé ou le futur
    expect(
      (
        await post({
          placeId: 'FR',
          target: 'capital',
          level: 'easy',
          attempts: 1,
          revealed: false,
          localDate: '2020-01-01',
        })
      ).status,
    ).toBe(400)
    expect(
      (
        await post({
          placeId: 'FR',
          target: 'capital',
          level: 'easy',
          attempts: 1,
          revealed: false,
          localDate: '2099-05-01',
        })
      ).status,
    ).toBe(400)

    // Compteur d’essais incohérent
    expect(
      (
        await post({
          placeId: 'FR',
          target: 'capital',
          level: 'easy',
          attempts: 0,
          revealed: false,
          localDate: today,
        })
      ).status,
    ).toBe(400)

    // Payload > 16 Ko (DoS)
    const huge = await app.handler(
      new Request(`${BASE}/api/progress/answer`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE, cookie },
        body: JSON.stringify({ pad: 'x'.repeat(20_000) }),
      }),
    )
    expect(huge.status).toBe(413)

    // Vérifier qu’après les tentatives SQLi, l’enregistrement légitime fonctionne toujours
    expect(
      (
        await post({
          placeId: 'FR',
          target: 'capital',
          level: 'easy',
          attempts: 1,
          revealed: false,
          localDate: today,
        })
      ).status,
    ).toBe(201)
  })

  it('pose les en-têtes de sécurité HTTP, bloque la traversée de répertoire et applique le rate-limiting', async () => {
    const staticDir = mkdtempSync(path.join(os.tmpdir(), 'meridien-dist-'))
    cleanups.push(() => rmSync(staticDir, { recursive: true, force: true }))
    writeFileSync(path.join(staticDir, 'index.html'), '<!doctype html><html><body>OK</body></html>')
    writeFileSync(path.join(staticDir, '.env'), 'SECRET=top-secret')

    const app = startApp({
      baseUrl: 'https://meridien.exemple.fr',
      serveStaticDir: staticDir,
      apiRateLimitMax: 3,
    })
    await app.ready()

    // En-têtes de sécurité sur /api/* + HSTS en HTTPS
    const apiRes = await app.handler(new Request('https://meridien.exemple.fr/api/health'))
    expect(apiRes.headers.get('x-content-type-options')).toBe('nosniff')
    expect(apiRes.headers.get('x-frame-options')).toBe('DENY')
    expect(apiRes.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
    expect(apiRes.headers.get('cross-origin-opener-policy')).toBe('same-origin')
    expect(apiRes.headers.get('cache-control')).toContain('no-store')
    expect(apiRes.headers.get('strict-transport-security')).toContain('max-age=31536000')

    // CSP sur HTML
    const htmlRes = await app.handler(new Request('https://meridien.exemple.fr/'))
    expect(htmlRes.status).toBe(200)
    expect(htmlRes.headers.get('content-security-policy')).toContain("default-src 'self'")
    expect(htmlRes.headers.get('content-security-policy')).toContain("frame-ancestors 'none'")

    // Traversée de répertoire et fichiers cachés bloqués
    const traversal = await app.handler(
      new Request('https://meridien.exemple.fr/%2e%2e/package.json'),
    )
    expect([400, 403, 404]).toContain(traversal.status)
    const dotfile = await app.handler(new Request('https://meridien.exemple.fr/.env'))
    expect(dotfile.status).toBe(403)

    // Rate limiting Effect (429 + Retry-After)
    const signup = await app.handler(
      new Request('https://meridien.exemple.fr/api/auth/sign-up/email', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://meridien.exemple.fr',
        },
        body: JSON.stringify({
          name: 'Nora',
          email: 'nora@meridien.test',
          password: 'Nora-Strong-Password-2026!',
        }),
      }),
    )
    const setCookies = signup.headers.getSetCookie?.() ?? []
    expect(setCookies.some((c) => c.toLowerCase().includes('secure'))).toBe(true)
    const cookie = extractCookieHeader(signup)

    for (let i = 0; i < 3; i++) {
      const ok = await app.handler(
        new Request('https://meridien.exemple.fr/api/stats', { headers: { cookie } }),
      )
      expect(ok.status).toBe(200)
    }
    const throttled = await app.handler(
      new Request('https://meridien.exemple.fr/api/stats', { headers: { cookie } }),
    )
    expect(throttled.status).toBe(429)
    expect(Number(throttled.headers.get('retry-after'))).toBeGreaterThanOrEqual(1)
  })

  it('exporte les données sans fuite de secrets et supprime tout en cascade lors de la suppression du compte', async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'meridien-cascade-'))
    cleanups.push(() => rmSync(dir, { recursive: true, force: true }))
    const dbFile = path.join(dir, 'cascade.sqlite')
    const app = startApp({ dbPath: dbFile })
    await app.ready()
    const today = formatUtcDate()
    const password = 'Claire-Strong-Password-2026!'

    const { cookie } = await signUp(app.handler, {
      name: 'Claire',
      email: 'claire@meridien.test',
      password,
    })

    // Enregistrer un lot avec 2 erreurs sur JP et 1 sur DE
    const batchRes = await app.handler(
      new Request(`${BASE}/api/progress/batch`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE, cookie },
        body: JSON.stringify({
          entries: [
            {
              placeId: 'JP',
              target: 'capital',
              level: 'hard',
              attempts: 0,
              revealed: true,
              localDate: today,
            },
            {
              placeId: 'JP',
              target: 'capital',
              level: 'hard',
              attempts: 3,
              revealed: false,
              localDate: today,
            },
            {
              placeId: 'DE',
              target: 'capital',
              level: 'easy',
              attempts: 2,
              revealed: false,
              localDate: today,
            },
            {
              placeId: 'FR',
              target: 'capital',
              level: 'easy',
              attempts: 1,
              revealed: false,
              localDate: today,
            },
          ],
        }),
      }),
    )
    expect(batchRes.status).toBe(201)

    // Vérifier l’ordre de la séance d’erreurs récurrentes (JP prioritaire sur DE, FR absent)
    const practiceRes = await app.handler(
      new Request(`${BASE}/api/stats/practice?target=capital&size=10`, { headers: { cookie } }),
    )
    expect(practiceRes.status).toBe(200)
    const practice = (await practiceRes.json()) as { placeIds: string[] }
    expect(practice.placeIds).toEqual(['JP', 'DE'])

    // Vérifier l’export JSON RGPD (aucun secret / hash / token)
    const exportRes = await app.handler(
      new Request(`${BASE}/api/account/export`, { headers: { cookie } }),
    )
    expect(exportRes.status).toBe(200)
    const exportText = await exportRes.text()
    expect(exportText).not.toContain(password)
    expect(exportText).not.toContain('session_token')
    const exported = JSON.parse(exportText) as {
      events: unknown[]
      summary: { streak: { current: number } }
    }
    expect(exported.events).toHaveLength(4)
    expect(exported.summary.streak.current).toBe(1)

    // Un mauvais mot de passe refuse la suppression du compte et conserve les données
    const wrongDeleteRes = await app.handler(
      new Request(`${BASE}/api/auth/delete-user`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE, cookie },
        body: JSON.stringify({ password: 'Mauvais-Mot-De-Passe-999!' }),
      }),
    )
    expect(wrongDeleteRes.status).toBeGreaterThanOrEqual(400)
    expect(wrongDeleteRes.status).toBeLessThan(500)

    // Une session récente ne dispense pas du mot de passe
    const noPasswordRes = await app.handler(
      new Request(`${BASE}/api/auth/delete-user`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE, cookie },
        body: '{}',
      }),
    )
    expect(noPasswordRes.status).toBe(400)

    // Supprimer le compte via Better Auth avec confirmation du mot de passe
    const deleteRes = await app.handler(
      new Request(`${BASE}/api/auth/delete-user`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE, cookie },
        body: JSON.stringify({ password }),
      }),
    )
    expect(deleteRes.status).toBe(200)

    // La session est révoquée immédiatement
    const afterDelete = await app.handler(new Request(`${BASE}/api/stats`, { headers: { cookie } }))
    expect(afterDelete.status).toBe(401)

    // Aucune ligne orpheline dans SQLite (ON DELETE CASCADE vérifié)
    const db = new DatabaseSync(dbFile, { readOnly: true })
    const eventsCount = (
      db.prepare('SELECT COUNT(*) AS c FROM user_answer_events').get() as { c: number }
    ).c
    const statsCount = (
      db.prepare('SELECT COUNT(*) AS c FROM user_place_stats').get() as { c: number }
    ).c
    db.close()
    expect(eventsCount).toBe(0)
    expect(statsCount).toBe(0)
  })

  it('refuse la réflexion d’en-tête Host en production (protection anti-CSRF stricte)', async () => {
    const app = startApp({
      isProduction: true,
      baseUrl: 'https://meridien.exemple.fr',
      trustedOrigins: ['https://meridien.exemple.fr'],
      authSecret: 'prod-secret-with-plenty-of-entropy-1234567890!',
    })
    await app.ready()

    const poisoned = await app.handler(
      new Request('https://evil.example/api/auth/sign-in/email', {
        method: 'POST',
        headers: {
          host: 'evil.example',
          origin: 'https://evil.example',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ email: 'a@b.fr', password: 'password-123456' }),
      }),
    )
    expect(poisoned.status).toBe(403)
  })
})
