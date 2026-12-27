import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  RouterProvider,
} from '@tanstack/react-router'
import { MotionConfig } from 'motion/react'
import { SessionProvider } from './session'
import { Quiz } from './components/Quiz'
import { Summary } from './components/Summary'
import '@fontsource-variable/dm-sans/wght.css'
import './style.css'

const rootRoute = createRootRoute({ notFoundComponent: () => <Navigate to="/" replace /> })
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

const router = createRouter({ routeTree: rootRoute.addChildren([quizRoute, summaryRoute]) })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <MotionConfig reducedMotion="user">
        <RouterProvider router={router} />
      </MotionConfig>
    </SessionProvider>
  </StrictMode>,
)
