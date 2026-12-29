import { Link } from '@tanstack/react-router'
import { ArrowLeft, BarChart3, User } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'
import { Benefits } from '../account/Benefits'
import { sounds } from '../sound/sounds'

export function SignedOut({ openAccount }: { openAccount: () => void }) {
  const { t } = useLanguage()
  return (
    <section className="stats-empty-card">
      <BarChart3 size={34} />
      <h2>{t.stats.signedOutTitle}</h2>
      <p>{t.stats.signedOutText}</p>
      <Benefits />
      <div className="actions">
        <button
          type="button"
          className="primary"
          onClick={() => {
            sounds.tap()
            openAccount()
          }}
        >
          <User size={18} /> {t.stats.signIn}
        </button>
        <Link to="/" className="secondary link-button">
          <ArrowLeft size={18} /> {t.stats.continueWithout}
        </Link>
      </div>
    </section>
  )
}
