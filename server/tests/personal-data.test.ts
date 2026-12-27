import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { formatUtcDate } from '../../src/shared/stats.ts'
import { BASE, cleanups, signUp, startApp } from './helpers.ts'

describe('données personnelles', () => {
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
})
