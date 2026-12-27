import { StrictMode, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  RouterProvider,
} from '@tanstack/react-router'
import { HotkeysProvider } from '@tanstack/react-hotkeys'
import { MotionConfig } from 'motion/react'
import { appHotkeys, restoreHotkeys, saveHotkeys } from './game/hotkeys'
import { LanguageProvider, useLanguage } from './language'
import { SessionProvider } from './session'
import { Quiz } from './components/Quiz'
import { Summary } from './components/Summary'
import { Stats } from './components/Stats'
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
const statsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/stats',
  component: Stats,
})

const router = createRouter({
  routeTree: rootRoute.addChildren([quizRoute, summaryRoute, statsRoute]),
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

function App() {
  const { t } = useLanguage()
  const [savedHotkeys] = useState(restoreHotkeys)
  const labels = useMemo(() => ({ formatForDisplay: { keyLabels: t.shortcuts.keyLabels } }), [t])

  return (
    <HotkeysProvider
      appHotkeys={appHotkeys}
      customHotkeys={savedHotkeys}
      onCustomHotkeysChange={(custom) => {
        saveHotkeys(custom)
      }}
      defaultOptions={labels}
    >
      <SessionProvider>
        <MotionConfig reducedMotion="user">
          <RouterProvider router={router} />
        </MotionConfig>
      </SessionProvider>
    </HotkeysProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
)
