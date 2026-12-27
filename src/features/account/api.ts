import { Effect, Schema } from 'effect'
import {
  AccountExportSchema,
  ApiUnavailableError,
  ForbiddenError,
  PracticeDeckResponseSchema,
  RateLimitedError,
  RecordResultResponseSchema,
  StatsSummarySchema,
  UnauthorizedError,
  ValidationError,
  type AccountExport,
  type PracticeDeckResponse,
  type RecordAnswerInput,
  type RecordResultResponse,
  type StatsSummary,
  type TargetValue,
} from '../../shared/schemas.ts'
import { formatLocalDate } from '../../shared/stats.ts'

export type ClientApiError =
  UnauthorizedError | ForbiddenError | ValidationError | RateLimitedError | ApiUnavailableError

interface ErrorBody {
  error?: string
}

function mapHttpFailure(
  status: number,
  body: ErrorBody | null,
  retryAfter: string | null,
): ClientApiError {
  const message = body?.error ?? 'Le serveur n’a pas pu traiter la demande.'
  if (status === 401) return new UnauthorizedError({ message })
  if (status === 403) return new ForbiddenError({ message })
  if (status === 400 || status === 413) return new ValidationError({ message })
  if (status === 429) {
    return new RateLimitedError({
      message,
      retryAfterSeconds: Math.max(1, Number(retryAfter ?? '60') || 60),
    })
  }
  return new ApiUnavailableError({ message })
}

function requestJson<A>(
  url: string,
  schema: Schema.Top & { readonly Type: A; readonly DecodingServices: never },
  init?: RequestInit,
): Effect.Effect<A, ClientApiError> {
  return Effect.gen(function* () {
    const response = yield* Effect.tryPromise({
      try: () =>
        fetch(url, {
          credentials: 'same-origin',
          ...init,
          headers: {
            ...(init?.body ? { 'content-type': 'application/json' } : {}),
            ...(init?.headers ?? {}),
          },
        }),
      catch: () =>
        new ApiUnavailableError({
          message: 'Serveur de comptes indisponible. Le jeu reste utilisable hors ligne.',
        }),
    })

    const raw = yield* Effect.tryPromise({
      try: async () => {
        const text = await response.text()
        if (!text) return null
        return JSON.parse(text) as unknown
      },
      catch: () => new ApiUnavailableError({ message: 'Réponse serveur illisible.' }),
    })

    if (!response.ok) {
      return yield* mapHttpFailure(
        response.status,
        raw && typeof raw === 'object' ? (raw as ErrorBody) : null,
        response.headers.get('retry-after'),
      )
    }

    return yield* Schema.decodeUnknownEffect(schema)(raw).pipe(
      Effect.mapError(() => new ApiUnavailableError({ message: 'Format de réponse inattendu.' })),
    )
  })
}

const OkSchema = Schema.Struct({ ok: Schema.Boolean })

export const api = {
  checkHealth(): Effect.Effect<boolean> {
    return requestJson('/api/health', OkSchema).pipe(
      Effect.map((res) => res.ok),
      Effect.catch(() => Effect.succeed(false)),
    )
  },

  recordAnswer(entry: RecordAnswerInput): Effect.Effect<RecordResultResponse, ClientApiError> {
    return requestJson('/api/progress/answer', RecordResultResponseSchema, {
      method: 'POST',
      body: JSON.stringify(entry),
    })
  },

  recordBatch(
    entries: ReadonlyArray<RecordAnswerInput>,
  ): Effect.Effect<RecordResultResponse, ClientApiError> {
    return requestJson('/api/progress/batch', RecordResultResponseSchema, {
      method: 'POST',
      body: JSON.stringify({ entries }),
    })
  },

  fetchStats(today: string = formatLocalDate()): Effect.Effect<StatsSummary, ClientApiError> {
    return requestJson(`/api/stats?today=${encodeURIComponent(today)}`, StatsSummarySchema)
  },

  fetchPracticeDeck(
    target: TargetValue,
    size: number,
  ): Effect.Effect<PracticeDeckResponse, ClientApiError> {
    return requestJson(
      `/api/stats/practice?target=${encodeURIComponent(target)}&size=${encodeURIComponent(String(size))}`,
      PracticeDeckResponseSchema,
    )
  },

  resetStats(): Effect.Effect<{ readonly ok: boolean }, ClientApiError> {
    return requestJson('/api/stats', OkSchema, { method: 'DELETE' })
  },

  exportAccountData(): Effect.Effect<AccountExport, ClientApiError> {
    return requestJson('/api/account/export', AccountExportSchema)
  },
}
