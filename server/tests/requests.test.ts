import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { places } from '../../src/data/places.ts'
import { formatUtcDate } from '../../src/shared/stats.ts'
import { BASE, cleanups, extractCookieHeader, signUp, startApp } from './helpers.ts'

describe('requêtes hostiles', () => {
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

    // Payload > 32 Ko (DoS)
    const huge = await app.handler(
      new Request(`${BASE}/api/progress/answer`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE, cookie },
        body: JSON.stringify({ pad: 'x'.repeat(40_000) }),
      }),
    )
    expect(huge.status).toBe(413)

    // La plus longue série possible passe en un seul envoi
    const batch = await app.handler(
      new Request(`${BASE}/api/progress/batch`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: BASE, cookie },
        body: JSON.stringify({
          entries: places.map(({ id }) => ({
            placeId: id,
            target: 'country',
            level: 'expert',
            attempts: 10,
            revealed: false,
            localDate: today,
          })),
        }),
      }),
    )
    expect(batch.status).toBe(201)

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
