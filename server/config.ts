import { randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { Context, Effect, Layer, Redacted } from 'effect'
import { IpNetwork } from 'effect/net'

export interface AppConfigData {
  readonly port: number
  readonly host: string
  readonly isProduction: boolean
  readonly baseUrl: string
  readonly trustedOrigins: ReadonlyArray<string>
  readonly trustedProxies: ReadonlyArray<IpNetwork.IpNetwork>
  readonly dbPath: string
  readonly authSecret: Redacted.Redacted<string>
  readonly resendApiKey: Redacted.Redacted<string> | null
  readonly emailFrom: string
  readonly emailEnabled: boolean
  readonly requireEmailVerification: boolean
  readonly serveStaticDir: string | null
  readonly apiRateLimitMax: number
  readonly authRateLimitMax: number
}

export class AppConfig extends Context.Service<AppConfig, AppConfigData>()('Meridien/AppConfig') {}

export interface AppConfigOverrides {
  readonly port?: number
  readonly host?: string
  readonly isProduction?: boolean
  readonly baseUrl?: string
  readonly trustedOrigins?: ReadonlyArray<string>
  readonly trustedProxies?: ReadonlyArray<string>
  readonly dbPath?: string
  readonly authSecret?: string
  readonly resendApiKey?: string | null
  readonly emailFrom?: string
  readonly hasCustomEmailSender?: boolean
  readonly requireEmailVerification?: boolean
  readonly serveStaticDir?: string | null
  readonly apiRateLimitMax?: number
  readonly authRateLimitMax?: number
}

function normalizeOrigin(value: string): string | null {
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

/**
 * En production, l’adresse publique décide des origines acceptées et de
 * l’attribut `Secure` des cookies. Une valeur absente ou en HTTP refuserait
 * toutes les connexions ou enverrait la session en clair.
 */
function assertProductionBaseUrl(value: string | undefined): void {
  const url = value && URL.canParse(value) ? new URL(value) : null
  const isLoopback = url !== null && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (!url || (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopback))) {
    throw new Error(
      'BETTER_AUTH_URL est obligatoire en production : indiquer l’adresse publique en https:// (http:// est réservé à localhost).',
    )
  }
}

function parseTrustedProxies(values: ReadonlyArray<string>): ReadonlyArray<IpNetwork.IpNetwork> {
  return values
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      const cidr = value.includes('/') ? value : `${value}/${value.includes(':') ? 128 : 32}`
      try {
        return IpNetwork.fromStringUnsafe(cidr)
      } catch {
        throw new Error(`TRUSTED_PROXIES contient une adresse ou un réseau invalide : ${value}`)
      }
    })
}

function parseBoolean(name: string, value: string | undefined): boolean | undefined {
  if (value === undefined || value === '') return undefined
  if (value === '1' || value.toLowerCase() === 'true') return true
  if (value === '0' || value.toLowerCase() === 'false') return false
  throw new Error(`${name} doit valoir 1/0 ou true/false.`)
}

function parseLimit(name: string, value: string | undefined, fallback: number): number {
  if (!value) return fallback
  const limit = Number(value)
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error(`${name} doit être un entier supérieur à 0.`)
  }
  return limit
}

function loadOrCreateDevSecret(dbPath: string): string {
  if (dbPath === ':memory:') {
    return randomBytes(32).toString('base64url')
  }
  const dir = path.dirname(path.resolve(dbPath))
  const secretFile = path.join(dir, '.auth-secret')
  if (existsSync(secretFile)) {
    const existing = readFileSync(secretFile, 'utf8').trim()
    if (existing.length >= 32) return existing
  }
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const generated = randomBytes(32).toString('base64url')
  writeFileSync(secretFile, generated + '\n', { encoding: 'utf8', mode: 0o600 })
  try {
    chmodSync(secretFile, 0o600)
  } catch {
    // Certains systèmes de fichiers ne supportent pas chmod.
  }
  return generated
}

export function resolveAppConfig(
  overrides: AppConfigOverrides = {},
): Effect.Effect<AppConfigData, Error> {
  return Effect.try({
    try: () => {
      const env = process.env
      const isProduction = overrides.isProduction ?? env.NODE_ENV === 'production'
      const host = overrides.host ?? env.HOST ?? '127.0.0.1'
      const parsedPort = overrides.port ?? Number(env.PORT ?? '3001')
      const port =
        Number.isInteger(parsedPort) && parsedPort >= 0 && parsedPort <= 65535 ? parsedPort : 3001
      const baseUrl = (
        overrides.baseUrl ??
        env.BETTER_AUTH_URL ??
        `http://${host}:${port}`
      ).replace(/\/$/, '')
      const dbPath =
        overrides.dbPath ?? env.MERIDIEN_DB_PATH ?? path.resolve('data', 'meridien.sqlite')

      const envSecret = overrides.authSecret ?? env.BETTER_AUTH_SECRET
      if (isProduction && (!envSecret || envSecret.length < 32)) {
        throw new Error(
          'BETTER_AUTH_SECRET est obligatoire en production et doit contenir au moins 32 caractères aléatoires.',
        )
      }
      if (isProduction) assertProductionBaseUrl(overrides.baseUrl ?? env.BETTER_AUTH_URL)

      const rawSecret =
        envSecret && envSecret.length >= 32 ? envSecret : loadOrCreateDevSecret(dbPath)

      const rawResendKey =
        overrides.resendApiKey !== undefined ? overrides.resendApiKey : env.RESEND_API_KEY
      const trimmedResendKey = rawResendKey?.trim() || null
      const emailFrom = (
        overrides.emailFrom ??
        env.EMAIL_FROM ??
        'Capitule <noreply@send.axelhsn.fr>'
      ).trim()
      const emailEnabled = Boolean(trimmedResendKey || overrides.hasCustomEmailSender)
      if (emailEnabled && !emailFrom.includes('@')) {
        throw new Error('EMAIL_FROM doit contenir une adresse d’expédition valide.')
      }

      const requireEmailVerification =
        overrides.requireEmailVerification ??
        parseBoolean('REQUIRE_EMAIL_VERIFICATION', env.REQUIRE_EMAIL_VERIFICATION) ??
        emailEnabled
      if (requireEmailVerification && !emailEnabled) {
        throw new Error(
          'REQUIRE_EMAIL_VERIFICATION exige un service d’envoi d’e-mail configuré (RESEND_API_KEY).',
        )
      }

      const origins = new Set<string>()
      const baseOrigin = normalizeOrigin(baseUrl)
      if (baseOrigin) origins.add(baseOrigin)

      if (overrides.trustedOrigins) {
        for (const item of overrides.trustedOrigins) {
          const origin = normalizeOrigin(item)
          if (origin) origins.add(origin)
        }
      } else if (env.TRUSTED_ORIGINS) {
        for (const item of env.TRUSTED_ORIGINS.split(',')) {
          const origin = normalizeOrigin(item.trim())
          if (origin) origins.add(origin)
        }
      }

      if (!isProduction) {
        for (const localOrigin of [
          'http://localhost:5173',
          'http://127.0.0.1:5173',
          'http://localhost:4173',
          'http://127.0.0.1:4173',
          'http://localhost:3001',
          'http://127.0.0.1:3001',
        ]) {
          origins.add(localOrigin)
        }
      }

      const defaultDist = path.resolve(env.MERIDIEN_STATIC_DIR ?? 'dist')
      const serveStaticDir =
        overrides.serveStaticDir !== undefined
          ? overrides.serveStaticDir
          : env.MERIDIEN_SERVE_STATIC === '1' || (isProduction && existsSync(defaultDist))
            ? defaultDist
            : null

      return {
        port,
        host,
        isProduction,
        baseUrl,
        trustedOrigins: Array.from(origins),
        trustedProxies: parseTrustedProxies(
          overrides.trustedProxies ?? env.TRUSTED_PROXIES?.split(',') ?? [],
        ),
        dbPath,
        authSecret: Redacted.make(rawSecret),
        resendApiKey: trimmedResendKey ? Redacted.make(trimmedResendKey) : null,
        emailFrom,
        emailEnabled,
        requireEmailVerification,
        serveStaticDir,
        apiRateLimitMax:
          overrides.apiRateLimitMax ??
          parseLimit('API_RATE_LIMIT_MAX', env.API_RATE_LIMIT_MAX, 120),
        authRateLimitMax:
          overrides.authRateLimitMax ??
          parseLimit('AUTH_RATE_LIMIT_MAX', env.AUTH_RATE_LIMIT_MAX, 30),
      }
    },
    catch: (error) => (error instanceof Error ? error : new Error(String(error))),
  })
}

export const makeAppConfigLayer = (overrides: AppConfigOverrides = {}) =>
  Layer.effect(AppConfig, resolveAppConfig(overrides))
