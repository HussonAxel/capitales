import { ByteSize, Duration, Effect, Option, Schema } from 'effect'
import { HttpMiddleware, HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import {
  DatabaseError,
  ForbiddenError,
  RateLimitedError,
  UnauthorizedError,
  ValidationError,
} from '../src/shared/schemas.ts'
import { AppConfig, type AppConfigData } from './config.ts'

export const MAX_JSON_BODY_BYTES = 16 * 1024

export class PayloadTooLargeError extends Schema.TaggedError<PayloadTooLargeError>()(
  'PayloadTooLargeError',
  {
    message: Schema.String,
  },
) {}

export type ApiError =
  | UnauthorizedError
  | ForbiddenError
  | ValidationError
  | PayloadTooLargeError
  | RateLimitedError
  | DatabaseError

const HTML_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

export function buildSecurityHeaders(
  requestPath: string,
  contentType: string | undefined,
  config: AppConfigData,
): Record<string, string> {
  const headers: Record<string, string> = {
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'cross-origin-opener-policy': 'same-origin',
    'cross-origin-resource-policy': 'same-origin',
  }

  if (config.baseUrl.startsWith('https://')) {
    headers['strict-transport-security'] = 'max-age=31536000; includeSubDomains'
  }

  if (requestPath.startsWith('/api/')) {
    headers['cache-control'] = 'no-store, max-age=0'
    headers['pragma'] = 'no-cache'
  } else if (contentType?.toLowerCase().includes('text/html')) {
    headers['content-security-policy'] = HTML_CSP
  }

  return headers
}

/**
 * Middleware global Effect appliquant les en-têtes de sécurité HTTP sur toute
 * réponse (Better Auth, endpoints API, erreurs et pages HTML).
 */
export const SecurityHeadersMiddleware = HttpRouter.middleware(
  Effect.gen(function* () {
    const config = yield* AppConfig
    return (httpApp) =>
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        const response = yield* httpApp
        const requestPath = request.url.split('?')[0] ?? '/'
        const contentType = response.headers['content-type']
        return HttpServerResponse.setHeaders(
          response,
          buildSecurityHeaders(requestPath, contentType, config),
        )
      })
  }),
  { global: true },
)

/**
 * Derrière un proxy, toutes les connexions viennent de la même adresse TCP.
 * `X-Forwarded-For` n’est lu que si le proxy figure dans `TRUSTED_PROXIES`.
 */
export const TrustedProxyMiddleware = HttpRouter.middleware(
  Effect.gen(function* () {
    const { trustedProxies } = yield* AppConfig
    return HttpMiddleware.xForwardedHeaders({ trustedProxies })
  }),
  { global: true },
)

function parseOrigin(value: string | undefined): string | null {
  if (!value) return null
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

function allowedOriginsFor(
  request: HttpServerRequest.HttpServerRequest,
  config: AppConfigData,
): Set<string> {
  const allowed = new Set(config.trustedOrigins)
  // En production, seules les origines explicitement configurées sont fiables
  // (évite toute réflexion d’un en-tête Host forgé derrière un proxy).
  if (!config.isProduction) {
    const urlOpt = HttpServerRequest.toURL(request)
    if (Option.isSome(urlOpt)) {
      allowed.add(urlOpt.value.origin)
    }
    const host = request.headers['host']
    if (host && /^(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/.test(host)) {
      allowed.add(`http://${host}`)
    }
  }
  return allowed
}

/**
 * Vérification CSRF / Origin + Fetch Metadata (Sec-Fetch-Site) sur toutes les
 * requêtes mutantes (POST / PUT / PATCH / DELETE).
 */
export function assertSameOrigin(
  request: HttpServerRequest.HttpServerRequest,
  config: AppConfigData,
): Effect.Effect<void, ForbiddenError> {
  return Effect.gen(function* () {
    const method = request.method.toUpperCase()
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return

    const secFetchSite = request.headers['sec-fetch-site']?.toLowerCase()
    if (secFetchSite === 'cross-site') {
      return yield* new ForbiddenError({ message: 'Requête inter-site refusée.' })
    }

    const allowed = allowedOriginsFor(request, config)
    const originHeader = request.headers['origin']
    if (originHeader !== undefined) {
      const origin = parseOrigin(originHeader)
      if (!origin || !allowed.has(origin)) {
        return yield* new ForbiddenError({ message: 'Origine de la requête non autorisée.' })
      }
      return
    }

    const refererHeader = request.headers['referer']
    if (refererHeader !== undefined) {
      const refererOrigin = parseOrigin(refererHeader)
      if (!refererOrigin || !allowed.has(refererOrigin)) {
        return yield* new ForbiddenError({ message: 'Provenance de la requête non autorisée.' })
      }
    }
  })
}

export function clientKeyFor(
  request: HttpServerRequest.HttpServerRequest,
  userId?: string,
): string {
  if (userId) return `user:${userId}`
  const addr = Option.getOrElse(request.remoteAddress, () => 'local')
  return `ip:${addr}`
}

export function enforceApiRateLimit(
  limiter: RateLimiter.RateLimiter,
  request: HttpServerRequest.HttpServerRequest,
  config: AppConfigData,
  userId?: string,
  customLimit?: number,
): Effect.Effect<void, RateLimitedError> {
  return Effect.gen(function* () {
    const key = customLimit
      ? `auth:${clientKeyFor(request, userId)}`
      : clientKeyFor(request, userId)
    yield* limiter
      .consume({
        key,
        limit: customLimit ?? config.apiRateLimitMax,
        window: '1 minute',
        algorithm: 'fixed-window',
        onExceeded: 'fail',
      })
      .pipe(
        Effect.mapError((error) => {
          const retryMs =
            error.reason._tag === 'RateLimitExceeded'
              ? Duration.toMillis(error.reason.retryAfter)
              : 60_000
          return new RateLimitedError({
            message: 'Trop de requêtes. Réessaie dans quelques instants.',
            retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)),
          })
        }),
      )
  })
}

/**
 * Lit le corps en s’arrêtant dès que la limite est franchie. Un envoi fragmenté
 * n’annonce pas sa taille : `Content-Length` seul ne suffit donc pas.
 */
export function readLimitedBody(
  request: HttpServerRequest.HttpServerRequest,
): Effect.Effect<ArrayBuffer, ValidationError | PayloadTooLargeError> {
  const tooLarge = () =>
    new PayloadTooLargeError({ message: 'Le corps de la requête dépasse la taille autorisée.' })

  return Effect.gen(function* () {
    const declaredLength = Number(request.headers['content-length'] ?? '0')
    if (declaredLength > MAX_JSON_BODY_BYTES) return yield* tooLarge()

    const body = yield* request.arrayBuffer.pipe(
      Effect.provideService(HttpServerRequest.MaxBodySize, ByteSize.bytes(MAX_JSON_BODY_BYTES)),
      Effect.mapError((error) =>
        error.reason._tag === 'RequestParseError' && error.reason.reason === 'BodyTooLarge'
          ? tooLarge()
          : new ValidationError({ message: 'Corps de requête illisible.' }),
      ),
    )
    if (body.byteLength > MAX_JSON_BODY_BYTES) return yield* tooLarge()
    return body
  })
}

export function readValidatedJson<A>(
  request: HttpServerRequest.HttpServerRequest,
  schema: Schema.Top & { readonly Type: A; readonly DecodingServices: never },
): Effect.Effect<A, ValidationError | PayloadTooLargeError> {
  return Effect.gen(function* () {
    const contentType = request.headers['content-type']?.toLowerCase() ?? ''
    if (!contentType.startsWith('application/json')) {
      return yield* new ValidationError({
        message: 'En-tête Content-Type application/json requis.',
      })
    }

    const rawBytes = yield* readLimitedBody(request)

    const parsed = yield* Effect.try({
      try: () => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(rawBytes)) as unknown,
      catch: () => new ValidationError({ message: 'JSON invalide.' }),
    })

    return yield* Schema.decodeUnknownEffect(schema)(parsed).pipe(
      Effect.mapError(() => new ValidationError({ message: 'Données de requête invalides.' })),
    )
  })
}

export function requestToWebHeaders(request: HttpServerRequest.HttpServerRequest): Headers {
  const headers = new Headers()
  for (const [key, value] of Object.entries(request.headers)) {
    if (value !== undefined) headers.set(key, value)
  }
  return headers
}

/**
 * Convertit toute erreur typée en réponse JSON propre, sans jamais exposer
 * de stack trace ni de détails SQL internes.
 */
export function respondWithError(error: ApiError): HttpServerResponse.HttpServerResponse {
  switch (error._tag) {
    case 'UnauthorizedError':
      return HttpServerResponse.jsonUnsafe(
        { error: error.message, code: 'UNAUTHORIZED' },
        { status: 401 },
      )
    case 'ForbiddenError':
      return HttpServerResponse.jsonUnsafe(
        { error: error.message, code: 'FORBIDDEN' },
        { status: 403 },
      )
    case 'ValidationError':
      return HttpServerResponse.jsonUnsafe(
        { error: error.message, code: 'VALIDATION_ERROR' },
        { status: 400 },
      )
    case 'PayloadTooLargeError':
      return HttpServerResponse.jsonUnsafe(
        { error: error.message, code: 'PAYLOAD_TOO_LARGE' },
        { status: 413 },
      )
    case 'RateLimitedError':
      return HttpServerResponse.jsonUnsafe(
        { error: error.message, code: 'RATE_LIMITED' },
        {
          status: 429,
          headers: { 'retry-after': String(error.retryAfterSeconds) },
        },
      )
    case 'DatabaseError':
      return HttpServerResponse.jsonUnsafe(
        { error: 'Erreur interne du serveur.', code: 'INTERNAL_ERROR' },
        { status: 500 },
      )
  }
}

export function handleApiEffect<R>(
  effect: Effect.Effect<HttpServerResponse.HttpServerResponse, ApiError, R>,
): Effect.Effect<HttpServerResponse.HttpServerResponse, never, R> {
  return effect.pipe(
    Effect.catch((error) => Effect.succeed(respondWithError(error))),
    Effect.catchDefect(() =>
      Effect.succeed(
        HttpServerResponse.jsonUnsafe(
          { error: 'Erreur interne du serveur.', code: 'INTERNAL_ERROR' },
          { status: 500 },
        ),
      ),
    ),
  )
}
