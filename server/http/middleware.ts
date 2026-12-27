import { Effect } from 'effect'
import { HttpMiddleware, HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { AppConfig, type AppConfigData } from '../config.ts'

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

function buildSecurityHeaders(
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
