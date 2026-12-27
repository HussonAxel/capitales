import { createRootRoute, createRoute, createRouter, Navigate } from '@tanstack/react-router'
import { ResetPassword } from '../features/account/ResetPassword'
import { Quiz } from '../features/quiz/Quiz'
import { Stats } from '../features/stats/Stats'
import { Summary } from '../features/summary/Summary'
import { accountsEnabled } from './features'

const home = () => <Navigate to="/" replace />

const rootRoute = createRootRoute({ notFoundComponent: home })
const quizRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: Quiz,
})
const summaryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/bilan',
  component: Summary,
})
const statsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/stats',
  component: accountsEnabled ? Stats : home,
})
const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password',
  component: accountsEnabled ? ResetPassword : home,
})

export const router = createRouter({
  routeTree: rootRoute.addChildren([quizRoute, summaryRoute, statsRoute, resetPasswordRoute]),
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
