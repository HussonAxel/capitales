import { Effect, Option } from 'effect'
import { HttpEffect, HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import { AuthService } from '../auth.ts'
import { AppConfig } from '../config.ts'
import { readLimitedBody } from '../http/body.ts'
import { handleApiEffect } from '../http/errors.ts'
import { enforceApiRateLimit } from '../http/rateLimit.ts'
import { assertSameOrigin } from '../http/sameOrigin.ts'

const authFailure = () =>
  HttpServerResponse.jsonUnsafe(
    { error: 'Erreur d’authentification.', code: 'AUTH_ERROR' },
    { status: 500 },
  )

// Better Auth, précédé de nos gardes : origine, taille du corps, limite par adresse.
export const AuthRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const config = yield* AppConfig
    const auth = yield* AuthService
    const limiter = yield* RateLimiter.RateLimiter

    const guarded = (request: HttpServerRequest.HttpServerRequest) =>
      Effect.gen(function* () {
        yield* assertSameOrigin(request, config)
        if (request.method.toUpperCase() !== 'GET') {
          yield* enforceApiRateLimit(limiter, request, config, undefined, config.authRateLimitMax)
        }
        const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
        const body = hasBody ? yield* readLimitedBody(request) : undefined
        const peerIp = Option.getOrElse(request.remoteAddress, () => '127.0.0.1')

        return yield* HttpEffect.fromWebHandler((webRequest) => {
          const headers = new Headers(webRequest.headers)
          // Écrase toute valeur fournie par le client avec l’adresse retenue par le serveur.
          headers.set('x-meridien-peer-ip', peerIp)
          return auth.handler(
            new Request(webRequest.url, {
              method: webRequest.method,
              headers,
              body: body?.byteLength ? body : undefined,
              signal: webRequest.signal,
            }),
          )
        }).pipe(Effect.catch(() => Effect.succeed(authFailure())))
      })

    yield* router.add(
      '*',
      '/api/auth/*',
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        return yield* handleApiEffect(guarded(request))
      }),
    )
  }),
)
