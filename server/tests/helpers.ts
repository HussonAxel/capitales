import { afterEach } from 'vitest'
import { createTestWebApp } from '../app.ts'

export const BASE = 'http://127.0.0.1:3001'

export function extractCookieHeader(response: Response): string {
  const setCookies = response.headers.getSetCookie?.() ?? []
  if (setCookies.length > 0) {
    return setCookies.map((c) => c.split(';')[0]).join('; ')
  }
  const single = response.headers.get('set-cookie')
  return single ? single.split(';')[0] : ''
}

export async function signUp(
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

export const cleanups: Array<() => Promise<void> | void> = []

afterEach(async () => {
  while (cleanups.length > 0) {
    await cleanups.pop()?.()
  }
})

export function startApp(overrides: Parameters<typeof createTestWebApp>[0] = {}) {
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
