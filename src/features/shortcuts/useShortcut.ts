import type { RefObject } from 'react'
import { useAppHotkeys, useHotkey, type AppHotkeyId } from '@tanstack/react-hotkeys'
import type { HotkeyPulses } from './useHotkeyPulses'

interface Options {
  enabled: boolean
  pulse: HotkeyPulses['pulse']
  target?: RefObject<HTMLElement | null>
}

// Lance une action au clavier et allume sa touche à l’écran.
export function useShortcut(id: AppHotkeyId, run: () => void, { enabled, pulse, target }: Options) {
  const hotkeys = useAppHotkeys()
  useHotkey(
    hotkeys[id],
    (event) => {
      if (event.isComposing) return
      pulse(id)
      run()
    },
    target ? { enabled, target } : { enabled },
  )
}
