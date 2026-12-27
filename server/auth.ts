import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { getMigrations } from 'better-auth/db/migration'
import { Context, Effect, Layer, Redacted } from 'effect'
import { DatabaseError, UnauthorizedError } from '../src/shared/schemas.ts'
import { AppConfig } from './config.ts'
import { DatabaseService } from './storage/db.ts'

export interface AuthenticatedUser {
  readonly id: string
  readonly name: string
  readonly email: string
}

export interface AuthHandle {
  readonly handler: (request: Request) => Promise<Response>
  readonly getSession: (headers: Headers) => Effect.Effect<AuthenticatedUser, UnauthorizedError>
}

export class AuthService extends Context.Service<AuthService, AuthHandle>()(
  'Meridien/AuthService',
) {}

export const AuthServiceLive = Layer.effect(
  AuthService,
  Effect.gen(function* () {
    const config = yield* AppConfig
    const db = yield* DatabaseService

    const useSecureCookies = config.baseUrl.startsWith('https://')

    const auth = betterAuth({
      appName: 'Capitule',
      database: db.raw,
      secret: Redacted.value(config.authSecret),
      baseURL: config.baseUrl,
      trustedOrigins: [...config.trustedOrigins],
      emailAndPassword: {
        enabled: true,
        minPasswordLength: 10,
        maxPasswordLength: 128,
        autoSignIn: true,
      },
      session: {
        expiresIn: 60 * 60 * 24 * 7,
        updateAge: 60 * 60 * 24,
        cookieCache: {
          enabled: false,
        },
      },
      user: {
        deleteUser: {
          enabled: true,
        },
      },
      hooks: {
        // Better Auth accepte une suppression sans mot de passe pendant les 24 h
        // qui suivent la connexion. Ici, il est toujours exigé.
        before: createAuthMiddleware(async (ctx) => {
          if (ctx.path === '/delete-user' && !ctx.body?.password) {
            throw new APIError('BAD_REQUEST', {
              code: 'INVALID_PASSWORD',
              message: 'Mot de passe requis.',
            })
          }
        }),
      },
      rateLimit: {
        enabled: true,
        window: 60,
        max: config.authRateLimitMax,
        customRules: {
          '/sign-in/email': { window: 60, max: Math.min(config.authRateLimitMax, 10) },
          '/sign-up/email': { window: 60, max: Math.min(config.authRateLimitMax, 8) },
        },
      },
      advanced: {
        useSecureCookies,
        ipAddress: {
          ipAddressHeaders: ['x-meridien-peer-ip'],
        },
        defaultCookieAttributes: {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          secure: useSecureCookies,
        },
      },
    })

    // Crée/met à jour les tables Better Auth avant de créer les tables Capitule
    // qui référencent user(id) avec ON DELETE CASCADE.
    yield* Effect.tryPromise({
      try: async () => {
        const { runMigrations } = await getMigrations(auth.options)
        await runMigrations()
      },
      catch: () => new DatabaseError({ message: 'Échec des migrations d’authentification.' }),
    })

    yield* db.initAppSchema()

    const getSession = (headers: Headers) =>
      Effect.gen(function* () {
        const session = yield* Effect.tryPromise({
          try: () => auth.api.getSession({ headers }),
          catch: () => new UnauthorizedError({ message: 'Session invalide ou expirée.' }),
        })
        if (!session?.user?.id) {
          return yield* new UnauthorizedError({ message: 'Connexion requise.' })
        }
        return {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
        } satisfies AuthenticatedUser
      })

    return AuthService.of({
      handler: auth.handler,
      getSession,
    })
  }),
)
