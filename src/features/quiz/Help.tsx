import { Keyboard } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'

export function Help({ close, openShortcuts }: { close: () => void; openShortcuts?: () => void }) {
  const { t } = useLanguage()
  return (
    <Modal title={t.help.title} close={close}>
      <p>{t.help.goal}</p>
      <p>{t.help.globe}</p>
      <div className="help-levels">
        <p>
          <strong>{t.levels.easy}</strong> {t.help.easy}
        </p>
        <p>
          <strong>{t.levels.hard}</strong> {t.help.hard}
        </p>
        <p>
          <strong>{t.levels.expert}</strong> {t.help.expert}
        </p>
        <p>
          <strong>{t.speedrun.name}</strong> {t.help.speedrun}
        </p>
      </div>
      <p>{t.help.answers}</p>
      <p>{t.help.skipping}</p>
      <div className="actions">
        {openShortcuts && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              sounds.tap()
              openShortcuts()
            }}
          >
            <Keyboard size={18} /> {t.shortcutsTitle}
          </button>
        )}
        <button type="button" className="primary" onClick={close}>
          {t.backToGame}
        </button>
      </div>
    </Modal>
  )
}
