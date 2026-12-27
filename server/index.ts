import { createServer } from 'node:http'
import { NodeHttpServer, NodeRuntime } from '@effect/platform-node'
import { Effect, Layer } from 'effect'
import { HttpRouter } from 'effect/http'
import { resolveAppConfig } from './config.ts'
import { makeRouterLayer } from './app.ts'

const program = Effect.gen(function* () {
  const config = yield* resolveAppConfig()
  if (config.baseUrl.startsWith('https://') && config.trustedProxies.length === 0) {
    yield* Effect.logWarning(
      'TRUSTED_PROXIES est vide : derrière un proxy HTTPS, tous les visiteurs partagent la même limite de connexions.',
    )
  }
  const ServerLive = HttpRouter.serve(makeRouterLayer(), {
    disableListenLog: false,
  }).pipe(
    Layer.provide(
      NodeHttpServer.layer(
        () =>
          createServer({
            requestTimeout: 30_000,
            headersTimeout: 15_000,
            keepAliveTimeout: 5_000,
          }),
        {
          host: config.host,
          port: config.port,
        },
      ),
    ),
  )

  yield* Layer.launch(ServerLive)
})

NodeRuntime.runMain(program)
