import { Keyboard } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'
import { useHotkeyHint } from './useHotkeyHint'

export function ShortcutsButton({ onClick }: { onClick: () => void }) {
  const { t } = useLanguage()
  const { hint, keys } = useHotkeyHint('shortcuts.open')

  return (
    <button
      type="button"
      className="icon-button shortcuts-button"
      aria-label={t.shortcutsTitle}
      title={t.shortcutsTitle + hint}
      aria-keyshortcuts={keys}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        onClick()
        sounds.tap()
      }}
    >
      <Keyboard size={20} strokeWidth={1.85} />
    </button>
  )
}
