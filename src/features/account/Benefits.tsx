import { BarChart3, Flame, Target } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'

// Ce que le compte apporte, une idée par ligne.
export function Benefits() {
  const { t } = useLanguage()
  const { streak, stats, practice } = t.account.benefits
  return (
    <ul className="account-benefits">
      <li>
        <Flame size={18} aria-hidden="true" /> {streak}
      </li>
      <li>
        <BarChart3 size={18} aria-hidden="true" /> {stats}
      </li>
      <li>
        <Target size={18} aria-hidden="true" /> {practice}
      </li>
    </ul>
  )
}
