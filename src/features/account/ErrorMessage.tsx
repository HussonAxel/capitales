import { useLanguage } from '../../i18n/LanguageProvider'
import type { AccountError } from './errors'

export function ErrorMessage({ error }: { error: AccountError | null }) {
  const { t } = useLanguage()
  if (!error) return null
  return (
    <p className="account-error" role="alert">
      {t.account.errors[error]}
    </p>
  )
}
