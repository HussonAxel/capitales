import { Effect, Option } from 'effect'
import { HttpServerRequest, type HttpServerResponse } from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import { ValidationError } from '../../src/shared/schemas.ts'
import { isValidCalendarDate } from '../../src/shared/stats.ts'
import { AuthService, type AuthenticatedUser } from '../auth.ts'
import { AppConfig } from '../config.ts'
import { handleApiEffect, type ApiError } from '../http/errors.ts'
import { enforceApiRateLimit } from '../http/rateLimit.ts'
import { assertSameOrigin } from '../http/sameOrigin.ts'

type Request = HttpServerRequest.HttpServerRequest
type Response = HttpServerResponse.HttpServerResponse

function webHeaders(request: Request): Headers {
  const headers = new Headers()
  for (const [key, value] of Object.entries(request.headers)) {
    if (value !== undefined) headers.set(key, value)
  }
  return headers
}

/**
 * Toute route privée passe par ici : origine vérifiée, session exigée, puis
 * limite de requêtes. La session est lue avant le corps ou les paramètres.
 */
export const privateEndpoint = Effect.gen(function* () {
  const config = yield* AppConfig
  const auth = yield* AuthService
  const limiter = yield* RateLimiter.RateLimiter

  return (run: (user: AuthenticatedUser, request: Request) => Effect.Effect<Response, ApiError>) =>
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest
      return yield* handleApiEffect(
        Effect.gen(function* () {
          yield* assertSameOrigin(request, config)
          const user = yield* auth.getSession(webHeaders(request))
          yield* enforceApiRateLimit(limiter, request, config, user.id)
          return yield* run(user, request)
        }),
      )
    })
})

export function searchParams(request: Request): URLSearchParams {
  const url = HttpServerRequest.toURL(request)
  if (Option.isSome(url)) return url.value.searchParams
  const start = request.url.indexOf('?')
  return new URLSearchParams(start >= 0 ? request.url.slice(start + 1) : '')
}

// Le jour du joueur, dont le fuseau peut différer de celui du serveur.
export function readToday(request: Request): Effect.Effect<string | undefined, ValidationError> {
  const today = searchParams(request).get('today') ?? undefined
  return today === undefined || isValidCalendarDate(today)
    ? Effect.succeed(today)
    : Effect.fail(new ValidationError({ message: 'Paramètre de date invalide.' }))
}
