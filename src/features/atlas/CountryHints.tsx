import type { Point } from '../../data/coordinates'
import { useLanguage } from '../../i18n/LanguageProvider'
import { equatorDistance, solarUtcOffset } from './format'

// Quand le pays est à trouver, seuls des repères de position sont donnés.
export function CountryHints({ point: [lon, lat] }: { point: Point }) {
  const { t, language } = useLanguage()
  return (
    <>
      <div className="atlas-metrics atlas-metrics-compact" aria-label={t.atlas.landmarks}>
        <div>
          <strong>{lat >= 0 ? t.atlas.north : t.atlas.south}</strong>
          <span>{t.atlas.hemisphere}</span>
        </div>
        <div>
          <strong>
            {equatorDistance(lat, language)}
            <small>km</small>
          </strong>
          <span>{t.atlas.fromEquator}</span>
        </div>
        <div>
          <strong>{solarUtcOffset(lon)}</strong>
          <span>{t.atlas.solarTime}</span>
        </div>
      </div>
      <p className="atlas-teaser">{t.atlas.countryTeaser}</p>
    </>
  )
}
