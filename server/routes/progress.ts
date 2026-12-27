import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { RecordAnswerInputSchema, RecordBatchInputSchema } from '../../src/shared/schemas.ts'
import { readValidatedJson } from '../http/body.ts'
import { StatsRepository } from '../storage/statsRepository.ts'
import { privateEndpoint } from './endpoint.ts'

export const ProgressRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const repo = yield* StatsRepository
    const endpoint = yield* privateEndpoint

    // Une réponse terminée
    yield* router.add(
      'POST',
      '/api/progress/answer',
      endpoint((user, request) =>
        Effect.gen(function* () {
          const entry = yield* readValidatedJson(request, RecordAnswerInputSchema)
          const result = yield* repo.recordAnswers(user.id, [entry])
          return HttpServerResponse.jsonUnsafe(result, { status: 201 })
        }),
      ),
    )

    // Les réponses de la série en cours, reprises à la connexion
    yield* router.add(
      'POST',
      '/api/progress/batch',
      endpoint((user, request) =>
        Effect.gen(function* () {
          const { entries } = yield* readValidatedJson(request, RecordBatchInputSchema)
          const result = yield* repo.recordAnswers(user.id, entries)
          return HttpServerResponse.jsonUnsafe(result, { status: 201 })
        }),
      ),
    )
  }),
)
