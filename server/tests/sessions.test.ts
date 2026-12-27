import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { formatUtcDate } from '../../src/shared/stats.ts'
import { BASE, cleanups, signUp, startApp } from './helpers.ts'

describe('mots de passe et sessions', () => {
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
})
