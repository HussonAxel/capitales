import { spawn } from 'node:child_process'
import { request as httpRequest } from 'node:http'
import { createServer, type AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'

const ORIGIN = 'https://capitule.exemple.fr'
const cleanups: Array<() => void> = []

afterEach(() => {
  while (cleanups.length > 0) cleanups.pop()?.()
})

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as AddressInfo
      probe.close(() => resolve(port))
    })
  })
}

async function startServer(env: Record<string, string> = {}) {
  const port = await freePort()
  const child = spawn(process.execPath, ['server/index.ts'], {
    env: {
      PATH: process.env.PATH,
      NODE_ENV: 'production',
      PORT: String(port),
      BETTER_AUTH_URL: ORIGIN,
      BETTER_AUTH_SECRET: 'prod-secret-with-plenty-of-entropy-1234567890!',
      MERIDIEN_DB_PATH: ':memory:',
      ...env,
    },
    stdio: 'ignore',
  })
  cleanups.push(() => child.kill('SIGKILL'))
  const base = `http://127.0.0.1:${port}`
  await expect
    .poll(
      () =>
        fetch(`${base}/api/health`).then(
          (res) => res.status,
          () => 0,
        ),
      { timeout: 15_000 },
    )
    .toBe(200)
  return { base, port }
}

function signIn(base: string, forwardedFor: string): Promise<number> {
  return fetch(`${base}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: ORIGIN,
      'x-forwarded-for': forwardedFor,
    },
    body: JSON.stringify({ email: 'absent@exemple.fr', password: 'password-123456' }),
  }).then((res) => res.status)
}

describe('serveur de production derrière un proxy', () => {
  it(
    'limite chaque visiteur séparément quand le proxy est déclaré',
    { timeout: 30_000 },
    async () => {
      const { base } = await startServer({ TRUSTED_PROXIES: '127.0.0.1', AUTH_RATE_LIMIT_MAX: '2' })

      expect(await signIn(base, '198.51.100.1')).toBe(401)
      expect(await signIn(base, '198.51.100.1')).toBe(401)
      expect(await signIn(base, '198.51.100.1')).toBe(429)
      // Une adresse ajoutée par le client avant celle du proxy ne compte pas.
      expect(await signIn(base, '203.0.113.9, 198.51.100.1')).toBe(429)
      expect(await signIn(base, '198.51.100.2')).toBe(401)
    },
  )

  it('ignore X-Forwarded-For quand aucun proxy n’est déclaré', { timeout: 30_000 }, async () => {
    const { base } = await startServer({ AUTH_RATE_LIMIT_MAX: '2' })

    expect(await signIn(base, '198.51.100.1')).toBe(401)
    expect(await signIn(base, '198.51.100.2')).toBe(401)
    expect(await signIn(base, '198.51.100.3')).toBe(429)
  })

  it('coupe un envoi fragmenté trop long sans le lire en entier', { timeout: 30_000 }, async () => {
    const { port } = await startServer()

    const outcome = await new Promise<{ status: number | null; sent: number }>((resolve) => {
      let sent = 0
      let status: number | null = null
      const req = httpRequest(
        {
          port,
          host: '127.0.0.1',
          path: '/api/auth/sign-in/email',
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: ORIGIN,
            'transfer-encoding': 'chunked',
          },
        },
        (res) => {
          status = res.statusCode ?? null
          res.resume()
        },
      )
      const chunk = Buffer.alloc(64 * 1024, 'a')
      const timer = setInterval(() => {
        sent += chunk.length
        req.write(chunk)
        if (sent > 20 * 1024 * 1024) req.destroy()
      }, 5)
      req.on('error', () => {})
      req.on('close', () => {
        clearInterval(timer)
        resolve({ status, sent })
      })
    })

    expect(outcome.status).toBe(413)
    expect(outcome.sent).toBeLessThan(5 * 1024 * 1024)
  })
})
