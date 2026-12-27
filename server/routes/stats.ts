import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { ValidationError } from '../../src/shared/schemas.ts'
import { StatsRepository } from '../storage/statsRepository.ts'
import { privateEndpoint, readToday, searchParams } from './endpoint.ts'

export const StatsRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const repo = yield* StatsRepository
    const endpoint = yield* privateEndpoint

    // Statistiques complètes, séries quotidiennes et erreurs récurrentes
    yield* router.add(
      'GET',
      '/api/stats',
      endpoint((user, request) =>
        Effect.gen(function* () {
          const today = yield* readToday(request)
          return HttpServerResponse.jsonUnsafe(yield* repo.getSummary(user.id, today))
        }),
      ),
    )

    // Remise à zéro des statistiques
    yield* router.add(
      'DELETE',
      '/api/stats',
      endpoint((user) =>
        repo.resetStats(user.id).pipe(Effect.as(HttpServerResponse.jsonUnsafe({ ok: true }))),
      ),
    )

    // Tirage d’une séance sur les erreurs récurrentes
    yield* router.add(
      'GET',
      '/api/stats/practice',
      endpoint((user, request) =>
        Effect.gen(function* () {
          const params = searchParams(request)
          const target = params.get('target') ?? 'capital'
          if (target !== 'capital' && target !== 'country') {
            return yield* new ValidationError({ message: 'Sens de jeu invalide.' })
          }
          const size = Number(params.get('size') || 10)
          if (!Number.isInteger(size) || size < 1 || size > 50) {
            return yield* new ValidationError({
              message: 'La taille de séance doit être comprise entre 1 et 50.',
            })
          }
          const placeIds = yield* repo.getRecurringPracticeDeck(user.id, { target, size })
          return HttpServerResponse.jsonUnsafe({ target, placeIds })
        }),
      ),
    )
  }),
)
