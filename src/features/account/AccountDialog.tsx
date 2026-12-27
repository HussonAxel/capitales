import { Modal } from '../../components/Modal'
import { useSession } from '../../app/session'
import { useLanguage } from '../../i18n/LanguageProvider'
import { AccountForm, type AccountFormInitialMode } from './AccountForm'
import { AccountProfile } from './AccountProfile'

export function AccountDialog({
  close,
  initialMode = 'login',
}: {
  close: () => void
  initialMode?: AccountFormInitialMode
}) {
  const { t } = useLanguage()
  const { user } = useSession()
  return (
    <Modal
      title={user ? t.account.title : t.account.optional}
      className="account-modal"
      close={close}
    >
      {user ? (
        <AccountProfile user={user} close={close} />
      ) : (
        <AccountForm close={close} initialMode={initialMode} />
      )}
    </Modal>
  )
}
