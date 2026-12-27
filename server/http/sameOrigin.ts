import { Effect, Option } from 'effect'
import { HttpServerRequest } from 'effect/http'
import { ForbiddenError } from '../../src/shared/schemas.ts'
import type { AppConfigData } from '../config.ts'

function parseOrigin(value: string | undefined): string | null {
  if (!value) return null
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

function allowedOriginsFor(
  request: HttpServerRequest.HttpServerRequest,
  config: AppConfigData,
): Set<string> {
  const allowed = new Set(config.trustedOrigins)
  // En production, seules les origines explicitement configurées sont fiables
  // (évite toute réflexion d’un en-tête Host forgé derrière un proxy).
  if (!config.isProduction) {
    const urlOpt = HttpServerRequest.toURL(request)
    if (Option.isSome(urlOpt)) {
      allowed.add(urlOpt.value.origin)
    }
    const host = request.headers['host']
    if (host && /^(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/.test(host)) {
      allowed.add(`http://${host}`)
    }
  }
  return allowed
}

/**
 * Vérification CSRF / Origin + Fetch Metadata (Sec-Fetch-Site) sur toutes les
 * requêtes mutantes (POST / PUT / PATCH / DELETE).
 */
export function assertSameOrigin(
  request: HttpServerRequest.HttpServerRequest,
  config: AppConfigData,
): Effect.Effect<void, ForbiddenError> {
  return Effect.gen(function* () {
    const method = request.method.toUpperCase()
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return

    const secFetchSite = request.headers['sec-fetch-site']?.toLowerCase()
    if (secFetchSite === 'cross-site') {
      return yield* new ForbiddenError({ message: 'Requête inter-site refusée.' })
    }

    const allowed = allowedOriginsFor(request, config)
    const originHeader = request.headers['origin']
    if (originHeader !== undefined) {
      const origin = parseOrigin(originHeader)
      if (!origin || !allowed.has(origin)) {
        return yield* new ForbiddenError({ message: 'Origine de la requête non autorisée.' })
      }
      return
    }

    const refererHeader = request.headers['referer']
    if (refererHeader !== undefined) {
      const refererOrigin = parseOrigin(refererHeader)
      if (!refererOrigin || !allowed.has(refererOrigin)) {
        return yield* new ForbiddenError({ message: 'Provenance de la requête non autorisée.' })
      }
    }
  })
}
