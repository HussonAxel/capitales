import { useAppHotkeys, useHotkey } from '@tanstack/react-hotkeys'
import { sounds } from '../sound/sounds'

// Les raccourcis communs aux pages sans question en cours.
export function usePageHotkeys(enabled: boolean, openShortcuts: () => void) {
  const hotkeys = useAppHotkeys()
  useHotkey(hotkeys['sound.toggle'], () => void sounds.toggle(), { enabled })
  useHotkey(
    hotkeys['shortcuts.open'],
    () => {
      openShortcuts()
      sounds.tap()
    },
    { enabled },
  )
}
