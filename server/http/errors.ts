import { Effect, Schema } from 'effect'
import { HttpServerResponse } from 'effect/http'
import type {
  DatabaseError,
  ForbiddenError,
  RateLimitedError,
  UnauthorizedError,
  ValidationError,
} from '../../src/shared/schemas.ts'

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

function failure(status: number, code: string, error: string, headers?: Record<string, string>) {
  return HttpServerResponse.jsonUnsafe({ error, code }, { status, headers })
}

const internalError = () => failure(500, 'INTERNAL_ERROR', 'Erreur interne du serveur.')

/**
 * Convertit toute erreur typée en réponse JSON propre, sans jamais exposer
 * de stack trace ni de détails SQL internes.
 */
function respondWithError(error: ApiError): HttpServerResponse.HttpServerResponse {
  switch (error._tag) {
    case 'UnauthorizedError':
      return failure(401, 'UNAUTHORIZED', error.message)
    case 'ForbiddenError':
      return failure(403, 'FORBIDDEN', error.message)
    case 'ValidationError':
      return failure(400, 'VALIDATION_ERROR', error.message)
    case 'PayloadTooLargeError':
      return failure(413, 'PAYLOAD_TOO_LARGE', error.message)
    case 'RateLimitedError':
      return failure(429, 'RATE_LIMITED', error.message, {
        'retry-after': String(error.retryAfterSeconds),
      })
    case 'DatabaseError':
      return internalError()
  }
}

export function handleApiEffect<R>(
  effect: Effect.Effect<HttpServerResponse.HttpServerResponse, ApiError, R>,
): Effect.Effect<HttpServerResponse.HttpServerResponse, never, R> {
  return effect.pipe(
    Effect.catch((error) => Effect.succeed(respondWithError(error))),
    Effect.catchDefect(() => Effect.succeed(internalError())),
  )
}
