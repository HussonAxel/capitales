import {
  useAppHotkeys,
  useFormatForAria,
  useFormatForDisplay,
  type AppHotkeyId,
  type DisplayHotkey,
} from '@tanstack/react-hotkeys'

// Le raccourci d’une action, prêt pour une infobulle et pour les lecteurs d’écran.
export function useHotkeyHint(id: AppHotkeyId) {
  const binding = useAppHotkeys()[id].hotkey
  const formatForDisplay = useFormatForDisplay()
  const formatForAria = useFormatForAria()
  return {
    hint: binding ? ` (${formatForDisplay(binding as DisplayHotkey)})` : '',
    keys: formatForAria(binding),
  }
}
