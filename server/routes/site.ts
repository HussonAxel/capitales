import { Effect } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { AppConfig } from '../config.ts'
import { serveStaticFile } from '../http/staticFiles.ts'

export const SiteRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const { serveStaticDir, emailEnabled, requireEmailVerification } = yield* AppConfig

    yield* router.add(
      'GET',
      '/api/health',
      HttpServerResponse.jsonUnsafe({
        ok: true,
        emailEnabled,
        requireEmailVerification,
      }),
    )
    yield* router.add(
      '*',
      '/api/*',
      HttpServerResponse.jsonUnsafe(
        { error: 'Ressource introuvable.', code: 'NOT_FOUND' },
        { status: 404 },
      ),
    )

    // Le site construit (dist/), quand le même serveur le distribue
    if (serveStaticDir) {
      yield* router.add(
        'GET',
        '/*',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          return serveStaticFile(serveStaticDir, request.url.split('?')[0] ?? '/')
        }),
      )
    }
  }),
)
