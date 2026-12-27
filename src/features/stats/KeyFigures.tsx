import type { ReactNode } from 'react'
import { Flame } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { StatsSummary } from '../../shared/schemas'

interface CardProps {
  label: string
  value: ReactNode
  className?: string
  children: ReactNode
}

function Card({ label, value, className = '', children }: CardProps) {
  return (
    <article className={`kpi-card ${className}`.trim()}>
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
      <p className="kpi-meta">{children}</p>
    </article>
  )
}

export function KeyFigures({ stats }: { stats: StatsSummary | null }) {
  const { t } = useLanguage()
  const streak = stats?.streak
  const days = streak?.current ?? 0
  return (
    <section className="kpi-grid" aria-label={t.stats.keyFigures}>
      <Card
        label={t.stats.dailyStreak}
        className="kpi-streak"
        value={
          <>
            <Flame size={34} /> {days}
            <small>{t.stats.dayUnit(days)}</small>
          </>
        }
      >
        {t.stats.record(streak?.longest ?? 0)} ·{' '}
        <span className={streak?.activeToday ? 'pill-ok' : 'pill-wait'}>
          {streak?.activeToday ? t.stats.doneToday : t.stats.toPlayToday}
        </span>
      </Card>
      <Card
        label={t.stats.accuracy}
        value={
          <>
            {stats?.accuracyRate ?? 0}
            <small>%</small>
          </>
        }
      >
        {t.stats.cleanAnswers(stats?.totalFirstTry ?? 0, stats?.totalAnswers ?? 0)}
      </Card>
      <Card label={t.stats.activeDays} value={streak?.totalActiveDays ?? 0}>
        {streak?.lastActiveDate ? t.stats.lastActive(streak.lastActiveDate) : t.stats.neverPlayed}
      </Card>
      <Card label={t.stats.recurring} value={stats?.recurringMistakes.length ?? 0}>
        {t.stats.recurringSplit(
          stats?.byTarget.capital.recurringCount ?? 0,
          stats?.byTarget.country.recurringCount ?? 0,
        )}
      </Card>
    </section>
  )
}
