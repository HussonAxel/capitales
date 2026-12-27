import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { StatsRepository } from '../storage/statsRepository.ts'
import { privateEndpoint, readToday } from './endpoint.ts'

export const AccountRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const repo = yield* StatsRepository
    const endpoint = yield* privateEndpoint

    // Export RGPD des données du compte
    yield* router.add(
      'GET',
      '/api/account/export',
      endpoint((user, request) =>
        Effect.gen(function* () {
          const today = yield* readToday(request)
          return HttpServerResponse.jsonUnsafe(yield* repo.exportUserData(user, today), {
            headers: {
              'content-disposition': 'attachment; filename="capitule-donnees.json"',
            },
          })
        }),
      ),
    )
  }),
)
