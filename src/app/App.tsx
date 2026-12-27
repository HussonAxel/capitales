import { useMemo, useState } from 'react'
import { RouterProvider } from '@tanstack/react-router'
import { HotkeysProvider } from '@tanstack/react-hotkeys'
import { MotionConfig } from 'motion/react'
import { appHotkeys, restoreHotkeys, saveHotkeys } from '../features/shortcuts/hotkeys'
import { useLanguage } from '../i18n/LanguageProvider'
import { router } from './router'
import { SessionProvider } from './session'

export function App() {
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
