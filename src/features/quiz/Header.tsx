import { CircleQuestionMark } from 'lucide-react'
import { Brand } from '../../components/Brand'
import { HeaderActions } from '../../components/HeaderActions'
import type { Settings } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'
import { SettingsBar } from './SettingsBar'

interface Props {
  settings: Settings
  change: (patch: Partial<Settings>) => void
  help: () => void
  shortcuts: () => void
  account: () => void
}

export function Header({ settings, change, help, shortcuts, account }: Props) {
  const { t } = useLanguage()
  return (
    <header className="top">
      <Brand />
      <SettingsBar settings={settings} change={change} />
      <HeaderActions
        openAccount={account}
        openShortcuts={shortcuts}
        after={
          <button
            className="icon-button help"
            type="button"
            aria-label={t.help.title}
            onClick={() => {
              help()
              sounds.tap()
            }}
          >
            <CircleQuestionMark size={21} strokeWidth={1.85} />
          </button>
        }
      />
    </header>
  )
}
