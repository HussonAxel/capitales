import { Check, X } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'

interface Props {
  done: number
  total: number
  cancel: () => void
  confirm: () => void
}

export function ReplaceDialog({ done, total, cancel, confirm }: Props) {
  const { t } = useLanguage()
  return (
    <Modal title={t.question.replace} close={cancel}>
      <p>{t.question.replaceWarning(done, total)}</p>
      <div className="actions">
        <button
          type="button"
          className="secondary"
          onClick={() => {
            sounds.tap()
            cancel()
          }}
        >
          <X size={18} /> {t.cancel}
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => {
            sounds.tap()
            confirm()
          }}
        >
          <Check size={18} /> {t.question.start}
        </button>
      </div>
    </Modal>
  )
}
