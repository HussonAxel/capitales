import { createAuthClient } from 'better-auth/react'

export const authClient = /* @__PURE__ */ createAuthClient({
  baseURL: typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3001',
  basePath: '/api/auth',
})

export interface AccountUser {
  readonly id: string
  readonly name: string
  readonly email: string
}
