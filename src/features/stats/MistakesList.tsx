import { ArrowRight, Earth } from 'lucide-react'
import { promptFor } from '../../game/answers'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { StatsSummary, TargetValue } from '../../shared/schemas'
import { sounds } from '../sound/sounds'

interface Props {
  target: TargetValue
  mistakes: StatsSummary['recurringMistakes']
  locate: (placeId: string) => void
}

export function MistakesList({ target, mistakes, locate }: Props) {
  const { t, directory } = useLanguage()
  return (
    <section className="stats-section" aria-label={t.stats.mistakesLabel}>
      <h2>
        {t.stats.recurring} — {target === 'capital' ? t.countryToCapital : t.capitalToCountry}
      </h2>
      {!mistakes.length && <p className="stats-none">{t.stats.noMistakes}</p>}
      {mistakes.length > 0 && (
        <div className="mistakes-list">
          {mistakes.map((item) => {
            const place = directory.byId[item.placeId]
            if (!place) return null
            const mastery = Math.round((item.firstTryCount / item.totalSeen) * 100)
            return (
              <div key={place.id} className="result mistake-row">
                <div className="result-pair">
                  <span>{promptFor(target, place)}</span>
                  <ArrowRight size={18} />
                  <strong>{place[target]}</strong>
                </div>
                <div className="status mistake-status">
                  <span className="mistake-pill">{t.stats.mistakes(item.mistakeCount)}</span>
                  {item.revealCount > 0 && (
                    <span className="reveal-pill">{t.stats.revealed(item.revealCount)}</span>
                  )}
                  <span className="mastery-meta">{t.stats.mastery(mastery)}</span>
                  <button
                    type="button"
                    className="show-place"
                    aria-label={t.locate(place.country)}
                    onClick={() => {
                      sounds.tap()
                      locate(place.id)
                    }}
                  >
                    <Earth size={17} /> {t.map}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
