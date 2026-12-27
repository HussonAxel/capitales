import type { Facts } from '../../data/facts'
import type { Place } from '../../data/places'
import { useLanguage } from '../../i18n/LanguageProvider'
import { formatArea, formatLanguages, formatPopulation, formatWhole } from './format'

interface Props {
  facts: Facts
  neighbours: Place[]
}

export function CountryFacts({ facts, neighbours }: Props) {
  const { t, language } = useLanguage()
  const population = formatPopulation(facts.population, language, t.atlas)
  const languages = formatLanguages(facts.languages)

  return (
    <>
      <div className="atlas-metrics" aria-label={t.atlas.figures}>
        <div title={t.atlas.inhabitants(formatWhole(facts.population, language))}>
          <strong>
            {population.value}
            {population.unit && <small>{population.unit}</small>}
          </strong>
          <span>{t.atlas.population}</span>
        </div>
        <div>
          <strong>
            {formatArea(facts.area, language)}
            <small>km²</small>
          </strong>
          <span>{t.atlas.area}</span>
        </div>
      </div>

      <dl className="atlas-ledger" aria-label={t.atlas.facts}>
        <div title={languages.full}>
          <dt>{t.atlas.languages(facts.languages.length)}</dt>
          <dd>{languages.short}</dd>
        </div>
        <div>
          <dt>{t.atlas.currency}</dt>
          <dd>{facts.currency}</dd>
        </div>
        <div title={neighbours.map((neighbour) => neighbour.country).join(', ')}>
          <dt>{t.atlas.geography}</dt>
          <dd>
            {neighbours.length
              ? t.atlas.neighbours(neighbours.length, !!facts.landlocked)
              : (facts.landBorder ?? (facts.status ? t.atlas.islands : t.atlas.island))}
          </dd>
        </div>
        <div>
          <dt>{t.atlas.demonym}</dt>
          <dd>{facts.demonym}</dd>
        </div>
      </dl>
    </>
  )
}
