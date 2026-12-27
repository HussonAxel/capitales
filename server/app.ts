import { Layer } from 'effect'
import { HttpRouter, HttpServer } from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import { AuthServiceLive } from './auth.ts'
import { makeAppConfigLayer, type AppConfigOverrides } from './config.ts'
import { SecurityHeadersMiddleware, TrustedProxyMiddleware } from './http/middleware.ts'
import { AccountRoutes } from './routes/account.ts'
import { AuthRoutes } from './routes/auth.ts'
import { ProgressRoutes } from './routes/progress.ts'
import { SiteRoutes } from './routes/site.ts'
import { StatsRoutes } from './routes/stats.ts'
import { DatabaseServiceLive } from './storage/db.ts'
import { StatsRepositoryLive } from './storage/statsRepository.ts'

function makeServicesLayer(overrides: AppConfigOverrides = {}) {
  const ConfigLive = makeAppConfigLayer(overrides)
  const DbLive = DatabaseServiceLive.pipe(Layer.provide(ConfigLive))
  const AuthLive = AuthServiceLive.pipe(Layer.provide(DbLive), Layer.provide(ConfigLive))
  const RepoLive = StatsRepositoryLive.pipe(Layer.provide(DbLive))
  const LimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory))
  return Layer.mergeAll(ConfigLive, DbLive, AuthLive, RepoLive, LimiterLive)
}

export function makeRouterLayer(overrides: AppConfigOverrides = {}) {
  const Services = makeServicesLayer(overrides)
  return Layer.mergeAll(
    SecurityHeadersMiddleware,
    TrustedProxyMiddleware,
    AuthRoutes,
    StatsRoutes,
    ProgressRoutes,
    AccountRoutes,
    SiteRoutes,
  ).pipe(Layer.provideMerge(Services))
}

export function createTestWebApp(overrides: AppConfigOverrides = {}) {
  const appLayer = makeRouterLayer(overrides).pipe(Layer.provide(HttpServer.layerServices))
  return HttpRouter.toWebHandler(appLayer, { disableLogger: true })
}
