import { Duration, Effect, Option } from 'effect'
import type { HttpServerRequest } from 'effect/http'
import type { RateLimiter } from 'effect/persistence'
import { RateLimitedError } from '../../src/shared/schemas.ts'
import type { AppConfigData } from '../config.ts'

function clientKeyFor(request: HttpServerRequest.HttpServerRequest, userId?: string): string {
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
