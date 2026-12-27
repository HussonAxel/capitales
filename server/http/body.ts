import { ByteSize, Effect, Schema } from 'effect'
import { HttpServerRequest } from 'effect/http'
import { ValidationError } from '../../src/shared/schemas.ts'
import { PayloadTooLargeError } from './errors.ts'

// Une série complète envoyée à la création du compte pèse environ 25 Ko.
const MAX_JSON_BODY_BYTES = 32 * 1024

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
