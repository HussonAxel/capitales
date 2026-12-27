import { useMemo } from 'react'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { StatsSummary } from '../../shared/schemas'
import { buildCalendarDays } from '../../shared/stats'

interface Props {
  history: StatsSummary['dailyHistory'] | undefined
  today: string
}

function intensity(total: number) {
  if (total === 0) return 0
  return total < 5 ? 1 : total < 15 ? 2 : 3
}

export function ActivityCalendar({ history, today }: Props) {
  const { t } = useLanguage()
  const days = useMemo(() => buildCalendarDays(history ?? [], today, 35), [history, today])
  return (
    <section className="stats-section" aria-label={t.stats.activityLabel}>
      <div className="stats-section-head">
        <h2>{t.stats.activity}</h2>
        <span className="calendar-legend" aria-hidden="true">
          {t.stats.less} <i className="lvl-0" />
          <i className="lvl-1" />
          <i className="lvl-2" />
          <i className="lvl-3" /> {t.stats.more}
        </span>
      </div>
      <div className="calendar-grid">
        {days.map((day) => (
          <div
            key={day.date}
            className={`calendar-cell lvl-${intensity(day.total)} ${day.isToday ? 'today' : ''}`}
            title={t.stats.dayDetail(day.date, day.total, day.firstTry)}
            aria-label={t.stats.dayLabel(day.date, day.total)}
          />
        ))}
      </div>
    </section>
  )
}
