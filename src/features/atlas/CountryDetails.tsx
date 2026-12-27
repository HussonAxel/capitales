import { motion, useReducedMotion } from 'motion/react'
import { cityFor } from '../../data/coordinates'
import { factsFor } from '../../data/facts'
import type { Place } from '../../data/places'
import type { Target } from '../../game/answers'
import { useLanguage } from '../../i18n/LanguageProvider'
import { CountryFacts } from './CountryFacts'
import { CountryHints } from './CountryHints'
import { coordinates } from './format'

// La capitale y est contestée ou n’a rien d’officiel, ou c’est un chef-lieu : on
// parle de « ville ».
const withoutCapital = ['NR', 'PS', 'CH', 'BL', 'MF', 'NC', 'PF', 'PM', 'WF']

interface Props {
  place: Place
  alternative?: string
  hidden?: Target
  compare: (a: Place, b: Place) => number
  explore?: (id: string) => void
}

export function CountryDetails({ place, alternative, hidden, compare, explore }: Props) {
  const { t, language, directory } = useLanguage()
  const reducedMotion = !!useReducedMotion()
  const location = cityFor(place, language, alternative)
  const facts = factsFor(place.id, language)
  const neighbours = facts.borders.map((id) => directory.byId[id]).sort(compare)
  const title = facts.status ?? facts.official
  const hidesCountry = hidden === 'country'
  const country = hidesCountry ? t.countryToFind : place.country
  const city =
    hidden !== 'capital'
      ? location.city
      : withoutCapital.includes(place.id)
        ? t.atlas.cityToFind
        : t.capitalToFind

  return (
    <motion.div
      aria-live="polite"
      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="atlas-region">
        <span>{t.regions[place.region]}</span>
        {!hidesCountry && title && (
          <>
            <span className="atlas-sep" aria-hidden="true">
              ·
            </span>
            <span className="atlas-official">{title}</span>
          </>
        )}
      </p>
      <h3>{hidesCountry ? city : country}</h3>
      <div className="atlas-city">
        <i className={hidesCountry ? 'country-swatch' : 'pin-swatch'} />
        <span>{hidesCountry ? country : city}</span>
      </div>
      <p className="coordinates" aria-label={t.atlas.coordinates}>
        {coordinates(location.point, language, t.atlas.west)}
      </p>

      {hidesCountry ? (
        <CountryHints point={location.point} />
      ) : (
        <>
          <CountryFacts facts={facts} neighbours={neighbours} />
          <div className="atlas-stories">
            <blockquote className="atlas-story country">
              <p>{facts.stories.country}</p>
            </blockquote>
            {hidden ? (
              <p className="atlas-teaser">{t.atlas.capitalTeaser}</p>
            ) : (
              <blockquote className="atlas-story capital">
                <span className="atlas-story-title">{city}</span>
                <p>{facts.stories.capital}</p>
              </blockquote>
            )}
          </div>

          {!hidden && place.note && <p className="atlas-note">{place.note}</p>}
          {!hidden && facts.borderNote && <p className="atlas-note">{facts.borderNote}</p>}

          {explore && neighbours.length > 0 && (
            <div className="atlas-neighbors" aria-label={t.atlas.borderCountries}>
              <span className="atlas-neighbors-label">{t.atlas.borders}</span>
              <div className="atlas-neighbor-chips">
                {neighbours.map((neighbour) => (
                  <button
                    key={neighbour.id}
                    type="button"
                    className="neighbor-chip"
                    onClick={() => explore(neighbour.id)}
                  >
                    {neighbour.country}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </motion.div>
  )
}
