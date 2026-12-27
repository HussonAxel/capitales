import { useId, useMemo, useState } from 'react'
import { HotkeysProvider, useAppHotkeys, useHotkey } from '@tanstack/react-hotkeys'
import { ChevronDown, Undo2 } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { cityFor, type Point } from '../data/coordinates'
import { factsFor } from '../data/facts'
import type { Place } from '../data/places'
import type { Target } from '../game/answers'
import type { Messages } from '../i18n/fr'
import type { Language } from '../i18n/language'
import { useLanguage } from '../language'
import { Globe } from './Globe'
import { Modal } from './Controls'

function numberFormat(language: Language, digits: number, fixed = false) {
  return new Intl.NumberFormat(language, {
    minimumFractionDigits: fixed ? digits : 0,
    maximumFractionDigits: digits,
  })
}

const degrees = { fr: numberFormat('fr', 2, true), en: numberFormat('en', 2, true) }
const whole = { fr: numberFormat('fr', 0), en: numberFormat('en', 0) }
const oneDecimal = { fr: numberFormat('fr', 1), en: numberFormat('en', 1) }
const twoDecimals = { fr: numberFormat('fr', 2), en: numberFormat('en', 2) }

function coordinates([lon, lat]: Point, language: Language, west: string) {
  const format = (value: number) => degrees[language].format(Math.abs(value))
  return `${format(lat)}° ${lat < 0 ? 'S' : 'N'}   ${format(lon)}° ${lon < 0 ? west : 'E'}`
}

function formatPopulation(
  population: number,
  language: Language,
  { billion, million }: Messages['atlas'],
): { value: string; unit: string } {
  if (population >= 1_000_000_000) {
    return { value: twoDecimals[language].format(population / 1_000_000_000), unit: billion }
  }
  if (population >= 10_000_000) {
    return { value: oneDecimal[language].format(population / 1_000_000), unit: million }
  }
  if (population >= 1_000_000) {
    return { value: twoDecimals[language].format(population / 1_000_000), unit: million }
  }
  return { value: whole[language].format(population), unit: '' }
}

function formatArea(area: number, language: Language): string {
  if (area < 10) return twoDecimals[language].format(area)
  return whole[language].format(Math.round(area))
}

function formatLanguages(languages: readonly string[]): { short: string; full: string } {
  const full = languages.join(', ')
  if (languages.length <= 2) return { short: full, full }
  return {
    short: `${languages.slice(0, 2).join(', ')} (+${languages.length - 2})`,
    full,
  }
}

function solarUtcOffset(lon: number): string {
  const offset = Math.round(lon / 15)
  if (offset === 0) return 'UTC±0'
  return offset > 0 ? `UTC+${offset}` : `UTC−${Math.abs(offset)}`
}

function equatorDistanceKm(lat: number): number {
  return Math.round(Math.abs(lat) * 111.195)
}

type Props = {
  place?: Place
  hidden?: Target
  alternative?: string
  close: () => void
}

function AtlasToggleShortcut({ close }: { close: () => void }) {
  const hotkeys = useAppHotkeys()
  useHotkey(hotkeys['atlas.toggle'], close)
  return null
}

export function Atlas({ place, hidden, alternative, close }: Props) {
  const { t, language, directory } = useLanguage()
  const scopeId = useId()
  const reducedMotion = !!useReducedMotion()
  const [selected, setSelected] = useState(place?.id)
  const current = selected ? directory.byId[selected] : undefined
  const original = selected === place?.id
  const location = current && cityFor(current, language, original ? alternative : undefined)
  const explore = hidden || !place ? undefined : setSelected
  const facts = current ? factsFor(current.id, language) : undefined
  const byName = useMemo(() => {
    const { compare } = new Intl.Collator(language)
    return (a: Place, b: Place) => compare(a.country, b.country)
  }, [language])
  const choices = useMemo(() => [...directory.places].sort(byName), [directory, byName])
  const neighbours = (facts?.borders ?? []).map((id) => directory.byId[id]).sort(byName)
  const city =
    hidden === 'capital'
      ? current && ['NR', 'PS', 'CH'].includes(current.id)
        ? t.atlas.cityToFind
        : t.capitalToFind
      : location?.city
  const country = hidden === 'country' ? t.countryToFind : current?.country

  const langs = facts ? formatLanguages(facts.languages) : undefined
  const pop = facts ? formatPopulation(facts.population, language, t.atlas) : undefined
  const borderSummary = neighbours.length
    ? t.atlas.neighbours(neighbours.length, !!facts?.landlocked)
    : t.atlas.island

  return (
    <Modal title={t.globe.label} close={close} className="atlas" exclusive={false}>
      <HotkeysProvider scope={`atlas-${scopeId}`} exclusive>
        <AtlasToggleShortcut close={close} />
        <div className="atlas-body">
          <Globe
            expanded
            focus={current && location ? { id: current.id, point: location.point } : undefined}
            explore={explore}
          />
          <div className="atlas-info">
            {current && location && facts && pop ? (
              <motion.div
                key={current.id}
                aria-live="polite"
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="atlas-region">
                  <span>{t.regions[current.region]}</span>
                  {hidden !== 'country' && facts.official && (
                    <>
                      <span className="atlas-sep" aria-hidden="true">
                        ·
                      </span>
                      <span className="atlas-official">{facts.official}</span>
                    </>
                  )}
                </p>
                <h3>{hidden === 'country' ? city : country}</h3>
                <div className="atlas-city">
                  <i className={hidden === 'country' ? 'country-swatch' : 'pin-swatch'} />
                  <span>{hidden === 'country' ? country : city}</span>
                </div>
                <p className="coordinates" aria-label={t.atlas.coordinates}>
                  {coordinates(location.point, language, t.atlas.west)}
                </p>

                {hidden === 'country' ? (
                  <>
                    <div
                      className="atlas-metrics atlas-metrics-compact"
                      aria-label={t.atlas.landmarks}
                    >
                      <div>
                        <strong>{location.point[1] >= 0 ? t.atlas.north : t.atlas.south}</strong>
                        <span>{t.atlas.hemisphere}</span>
                      </div>
                      <div>
                        <strong>
                          {whole[language].format(equatorDistanceKm(location.point[1]))}
                          <small>km</small>
                        </strong>
                        <span>{t.atlas.fromEquator}</span>
                      </div>
                      <div>
                        <strong>{solarUtcOffset(location.point[0])}</strong>
                        <span>{t.atlas.solarTime}</span>
                      </div>
                    </div>
                    <p className="atlas-teaser">{t.atlas.countryTeaser}</p>
                  </>
                ) : (
                  <>
                    <div className="atlas-metrics" aria-label={t.atlas.figures}>
                      <div title={t.atlas.inhabitants(whole[language].format(facts.population))}>
                        <strong>
                          {pop.value}
                          {pop.unit && <small>{pop.unit}</small>}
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
                      <div title={langs?.full}>
                        <dt>{t.atlas.languages(facts.languages.length)}</dt>
                        <dd>{langs?.short}</dd>
                      </div>
                      <div>
                        <dt>{t.atlas.currency}</dt>
                        <dd>{facts.currency}</dd>
                      </div>
                      <div title={neighbours.map((neighbour) => neighbour.country).join(', ')}>
                        <dt>{t.atlas.geography}</dt>
                        <dd>{borderSummary}</dd>
                      </div>
                      <div>
                        <dt>{t.atlas.demonym}</dt>
                        <dd>{facts.demonym}</dd>
                      </div>
                    </dl>

                    <div className="atlas-stories">
                      <blockquote className="atlas-story country">
                        <p>{facts.stories.country}</p>
                      </blockquote>
                      {!hidden ? (
                        <blockquote className="atlas-story capital">
                          <span className="atlas-story-title">{city}</span>
                          <p>{facts.stories.capital}</p>
                        </blockquote>
                      ) : (
                        <p className="atlas-teaser">{t.atlas.capitalTeaser}</p>
                      )}
                    </div>

                    {!hidden && current.note && <p className="atlas-note">{current.note}</p>}
                    {!hidden && facts.borderNote && (
                      <p className="atlas-note">{facts.borderNote}</p>
                    )}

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
            ) : (
              <>
                <h3>{t.levels.expert}</h3>
                <p>{t.atlas.hidden}</p>
              </>
            )}
            {explore && current && (
              <div className="atlas-selection">
                <label>
                  {t.atlas.explore} <ChevronDown size={16} />
                  <select
                    value={current.id}
                    aria-label={t.atlas.explore}
                    onChange={(e) => explore(e.target.value)}
                  >
                    {choices.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.country}
                      </option>
                    ))}
                  </select>
                </label>
                {!original && place && (
                  <button type="button" onClick={() => explore(place.id)}>
                    <Undo2 size={16} /> {t.atlas.backToQuestion}
                  </button>
                )}
              </div>
            )}
            <p className="atlas-help">
              {t.atlas.drag} {explore && t.atlas.touch}
            </p>
          </div>
        </div>
        <footer className="credits">
          <span>
            {t.atlas.creditBorders} ·{' '}
            <a
              href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/"
              target="_blank"
              rel="noreferrer"
            >
              Natural Earth
            </a>
          </span>
          <span>
            {t.atlas.creditCities} ·{' '}
            <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
              GeoNames
            </a>{' '}
            (
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              CC BY 4.0
            </a>
            ) · {t.atlas.creditPopulation} ·{' '}
            <a href="https://data.worldbank.org/" target="_blank" rel="noreferrer">
              {t.atlas.worldBank}
            </a>
          </span>
        </footer>
      </HotkeysProvider>
    </Modal>
  )
}
