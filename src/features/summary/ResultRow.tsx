import { ArrowRight, Check, Earth, Eye } from 'lucide-react'
import { cityFor } from '../../data/coordinates'
import { normalize, promptFor, type Target } from '../../game/answers'
import type { Result } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'

interface Props {
  result: Result
  target: Target
  locate: () => void
}

export function ResultRow({ result, target, locate }: Props) {
  const { t, language, directory } = useLanguage()
  const place = directory.byId[result.id]
  const answer = place[target]
  // Un autre siège du pouvoir (Le Cap) se traduit. Une variante donnée dans
  // l’autre langue peut y être le nom affiché : inutile de la répéter.
  const seat = cityFor(place, language, result.alternative).city
  const given = seat === place.capital ? result.alternative : seat
  const variant = given && normalize(given) !== normalize(answer) && given

  return (
    <div className="result">
      <div className="result-pair">
        <span>{promptFor(target, place)}</span>
        <ArrowRight size={18} />
        <strong>{answer}</strong>
        {variant && <span className="variant">({variant})</span>}
      </div>
      <div className="status">
        {result.revealed ? (
          <>
            <Eye size={18} /> {result.recalled ? t.summary.recalled : t.summary.revealed}
          </>
        ) : (
          <>
            <Check size={18} /> {t.summary.attempts(result.attempts)}
          </>
        )}
        <button
          type="button"
          className="show-place"
          aria-label={t.locate(place.country)}
          onClick={() => {
            sounds.tap()
            locate()
          }}
        >
          <Earth size={17} /> {t.map}
        </button>
      </div>
      {place.note && <small>{place.note}</small>}
    </div>
  )
}
