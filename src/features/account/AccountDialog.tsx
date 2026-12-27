import { Modal } from '../../components/Modal'
import { useSession } from '../../app/session'
import { useLanguage } from '../../i18n/LanguageProvider'
import { AccountForm } from './AccountForm'
import { AccountProfile } from './AccountProfile'

export function AccountDialog({ close }: { close: () => void }) {
  const { t } = useLanguage()
  const { user } = useSession()
  return (
    <Modal
      title={user ? t.account.title : t.account.optional}
      className="account-modal"
      close={close}
    >
      {user ? <AccountProfile user={user} close={close} /> : <AccountForm close={close} />}
    </Modal>
  )
}
