import { useSyncExternalStore } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'
import { useHotkeyHint } from '../shortcuts/useHotkeyHint'
import { sounds } from './sounds'

export function SoundButton() {
  const { t } = useLanguage()
  const enabled = useSyncExternalStore(sounds.subscribe, sounds.enabled, () => true)
  const { hint, keys } = useHotkeyHint('sound.toggle')

  return (
    <button
      type="button"
      className="icon-button sound-toggle"
      aria-label={t.header.sounds}
      title={(enabled ? t.header.mute : t.header.unmute) + hint}
      aria-pressed={enabled}
      aria-keyshortcuts={keys}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => sounds.toggle()}
    >
      {enabled ? (
        <Volume2 size={20} strokeWidth={1.85} />
      ) : (
        <VolumeX size={20} strokeWidth={1.85} />
      )}
    </button>
  )
}
