import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { Effect, Layer, Option } from 'effect'
import {
  HttpEffect,
  HttpRouter,
  HttpServer,
  HttpServerRequest,
  HttpServerResponse,
} from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import {
  RecordAnswerInputSchema,
  RecordBatchInputSchema,
  ValidationError,
  type TargetValue,
} from '../src/shared/schemas.ts'
import { isValidCalendarDate } from '../src/shared/stats.ts'
import { AuthService, AuthServiceLive } from './auth.ts'
import { AppConfig, makeAppConfigLayer, type AppConfigOverrides } from './config.ts'
import { DatabaseServiceLive } from './db.ts'
import {
  SecurityHeadersMiddleware,
  TrustedProxyMiddleware,
  assertSameOrigin,
  enforceApiRateLimit,
  handleApiEffect,
  readLimitedBody,
  readValidatedJson,
  requestToWebHeaders,
} from './security.ts'
import { StatsRepository, StatsRepositoryLive } from './stats-repo.ts'

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

function parseSearchParams(request: HttpServerRequest.HttpServerRequest): URLSearchParams {
  const urlOpt = HttpServerRequest.toURL(request)
  if (Option.isSome(urlOpt)) return urlOpt.value.searchParams
  const idx = request.url.indexOf('?')
  return new URLSearchParams(idx >= 0 ? request.url.slice(idx + 1) : '')
}

function serveStaticFile(serveDir: string, rawPath: string): HttpServerResponse.HttpServerResponse {
  if (rawPath.includes('\0') || rawPath.includes('\\')) {
    return HttpServerResponse.text('Chemin invalide.', { status: 400 })
  }

  let decoded: string
  try {
    decoded = decodeURIComponent(rawPath)
  } catch {
    return HttpServerResponse.text('Chemin invalide.', { status: 400 })
  }

  const root = path.resolve(serveDir)
  const clean = path.posix.normalize(decoded).replace(/^\/+/, '')
  const segments = clean.split('/').filter(Boolean)
  if (segments.some((seg) => seg === '..' || seg.startsWith('.'))) {
    return HttpServerResponse.text('Accès refusé.', { status: 403 })
  }

  const candidate = clean ? path.resolve(root, clean) : path.resolve(root, 'index.html')
  if (candidate !== root && !candidate.startsWith(root + path.sep)) {
    return HttpServerResponse.text('Accès refusé.', { status: 403 })
  }

  if (existsSync(candidate) && statSync(candidate).isFile()) {
    const ext = path.extname(candidate).toLowerCase()
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream'
    const isImmutableAsset = clean.startsWith('assets/')
    const body = readFileSync(candidate)
    return HttpServerResponse.uint8Array(new Uint8Array(body), {
      status: 200,
      contentType,
      headers: {
        'cache-control': isImmutableAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
      },
    })
  }

  // Fallback SPA uniquement pour les routes sans extension (/, /bilan, /stats).
  if (!path.extname(clean)) {
    const indexPath = path.resolve(root, 'index.html')
    if (existsSync(indexPath) && statSync(indexPath).isFile()) {
      const html = readFileSync(indexPath, 'utf8')
      return HttpServerResponse.text(html, {
        status: 200,
        contentType: 'text/html; charset=utf-8',
        headers: { 'cache-control': 'no-cache' },
      })
    }
  }

  return HttpServerResponse.text('Introuvable.', { status: 404 })
}

export const ApiRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const config = yield* AppConfig
    const auth = yield* AuthService
    const repo = yield* StatsRepository
    const limiter = yield* RateLimiter.RateLimiter

    // Santé du serveur
    yield* router.add('GET', '/api/health', HttpServerResponse.jsonUnsafe({ ok: true }))

    // Better Auth (/api/auth/*) avec garde CSRF, taille max et rate-limit IP
    yield* router.add(
      '*',
      '/api/auth/*',
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        return yield* handleApiEffect(
          Effect.gen(function* () {
            yield* assertSameOrigin(request, config)
            if (request.method.toUpperCase() !== 'GET') {
              yield* enforceApiRateLimit(
                limiter,
                request,
                config,
                undefined,
                config.authRateLimitMax,
              )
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
            }).pipe(
              Effect.catch(() =>
                Effect.succeed(
                  HttpServerResponse.jsonUnsafe(
                    { error: 'Erreur d’authentification.', code: 'AUTH_ERROR' },
                    { status: 500 },
                  ),
                ),
              ),
            )
          }),
        )
      }),
    )

    // Statistiques complètes + streaks quotidiens + erreurs récurrentes
    yield* router.add(
      'GET',
      '/api/stats',
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        return yield* handleApiEffect(
          Effect.gen(function* () {
            const user = yield* auth.getSession(requestToWebHeaders(request))
            yield* enforceApiRateLimit(limiter, request, config, user.id)
            const params = parseSearchParams(request)
            const todayParam = params.get('today') ?? undefined
            if (todayParam !== undefined && !isValidCalendarDate(todayParam)) {
              return yield* new ValidationError({ message: 'Paramètre de date invalide.' })
            }
            const summary = yield* repo.getSummary(user.id, todayParam)
            return HttpServerResponse.jsonUnsafe(summary, { status: 200 })
          }),
        )
      }),
    )

    // Sélection d’une séance sur les erreurs récurrentes
    yield* router.add(
      'GET',
      '/api/stats/practice',
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        return yield* handleApiEffect(
          Effect.gen(function* () {
            const user = yield* auth.getSession(requestToWebHeaders(request))
            yield* enforceApiRateLimit(limiter, request, config, user.id)
            const params = parseSearchParams(request)
            const targetParam = params.get('target') ?? 'capital'
            if (targetParam !== 'capital' && targetParam !== 'country') {
              return yield* new ValidationError({ message: 'Sens de jeu invalide.' })
            }
            const sizeParam = params.get('size')
            const size = sizeParam ? Number(sizeParam) : 10
            if (!Number.isInteger(size) || size < 1 || size > 50) {
              return yield* new ValidationError({
                message: 'La taille de séance doit être comprise entre 1 et 50.',
              })
            }
            const placeIds = yield* repo.getRecurringPracticeDeck(user.id, {
              target: targetParam as TargetValue,
              size,
            })
            return HttpServerResponse.jsonUnsafe({ target: targetParam, placeIds }, { status: 200 })
          }),
        )
      }),
    )

    // Enregistrement d’une réponse terminée (mise à jour streak + erreurs)
    yield* router.add(
      'POST',
      '/api/progress/answer',
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        return yield* handleApiEffect(
          Effect.gen(function* () {
            yield* assertSameOrigin(request, config)
            const user = yield* auth.getSession(requestToWebHeaders(request))
            yield* enforceApiRateLimit(limiter, request, config, user.id)
            const payload = yield* readValidatedJson(request, RecordAnswerInputSchema)
            const result = yield* repo.recordAnswers(user.id, [payload])
            return HttpServerResponse.jsonUnsafe(result, { status: 201 })
          }),
        )
      }),
    )

    // Import ponctuel d’une série locale terminée après connexion
    yield* router.add(
      'POST',
      '/api/progress/batch',
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        return yield* handleApiEffect(
          Effect.gen(function* () {
            yield* assertSameOrigin(request, config)
            const user = yield* auth.getSession(requestToWebHeaders(request))
            yield* enforceApiRateLimit(limiter, request, config, user.id)
            const payload = yield* readValidatedJson(request, RecordBatchInputSchema)
            const result = yield* repo.recordAnswers(user.id, payload.entries)
            return HttpServerResponse.jsonUnsafe(result, { status: 201 })
          }),
        )
      }),
    )

    // Réinitialisation des statistiques de l’utilisateur connecté
    yield* router.add(
      'DELETE',
      '/api/stats',
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        return yield* handleApiEffect(
          Effect.gen(function* () {
            yield* assertSameOrigin(request, config)
            const user = yield* auth.getSession(requestToWebHeaders(request))
            yield* enforceApiRateLimit(limiter, request, config, user.id)
            yield* repo.resetStats(user.id)
            return HttpServerResponse.jsonUnsafe({ ok: true }, { status: 200 })
          }),
        )
      }),
    )

    // Export RGPD des données du compte
    yield* router.add(
      'GET',
      '/api/account/export',
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        return yield* handleApiEffect(
          Effect.gen(function* () {
            const user = yield* auth.getSession(requestToWebHeaders(request))
            yield* enforceApiRateLimit(limiter, request, config, user.id)
            const params = parseSearchParams(request)
            const todayParam = params.get('today') ?? undefined
            if (todayParam !== undefined && !isValidCalendarDate(todayParam)) {
              return yield* new ValidationError({ message: 'Paramètre de date invalide.' })
            }
            const exported = yield* repo.exportUserData(user, todayParam)
            return HttpServerResponse.jsonUnsafe(exported, {
              status: 200,
              headers: {
                'content-disposition': 'attachment; filename="capitule-donnees.json"',
              },
            })
          }),
        )
      }),
    )

    // 404 JSON propre sur tout autre chemin /api/*
    yield* router.add(
      '*',
      '/api/*',
      HttpServerResponse.jsonUnsafe(
        { error: 'Ressource introuvable.', code: 'NOT_FOUND' },
        { status: 404 },
      ),
    )

    // Service optionnel du bundle statique dist/ (production / preview unifié)
    if (config.serveStaticDir) {
      const staticDir = config.serveStaticDir
      yield* router.add(
        'GET',
        '/*',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const rawPath = request.url.split('?')[0] ?? '/'
          return serveStaticFile(staticDir, rawPath)
        }),
      )
    }
  }),
)

export function makeServerServicesLayer(overrides: AppConfigOverrides = {}) {
  const ConfigLive = makeAppConfigLayer(overrides)
  const DbLive = DatabaseServiceLive.pipe(Layer.provide(ConfigLive))
  const AuthLive = AuthServiceLive.pipe(Layer.provide(DbLive), Layer.provide(ConfigLive))
  const RepoLive = StatsRepositoryLive.pipe(Layer.provide(DbLive))
  const LimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory))
  return Layer.mergeAll(ConfigLive, DbLive, AuthLive, RepoLive, LimiterLive)
}

export function makeRouterLayer(overrides: AppConfigOverrides = {}) {
  const Services = makeServerServicesLayer(overrides)
  return Layer.mergeAll(SecurityHeadersMiddleware, TrustedProxyMiddleware, ApiRoutes).pipe(
    Layer.provideMerge(Services),
  )
}

export function createTestWebApp(overrides: AppConfigOverrides = {}) {
  const appLayer = makeRouterLayer(overrides).pipe(Layer.provide(HttpServer.layerServices))
  return HttpRouter.toWebHandler(appLayer, { disableLogger: true })
}
