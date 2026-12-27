import type { ReactNode } from 'react'
import { useLanguage } from '../../i18n/LanguageProvider'

function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

export function Credits() {
  const { t } = useLanguage()
  return (
    <footer className="credits">
      <span>
        {t.atlas.creditBorders} ·{' '}
        <Source href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/">
          Natural Earth
        </Source>
      </span>
      <span>
        {t.atlas.creditCities} · <Source href="https://www.geonames.org/">GeoNames</Source> (
        <Source href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Source>) ·{' '}
        {t.atlas.creditPopulation} ·{' '}
        <Source href="https://data.worldbank.org/">{t.atlas.worldBank}</Source>,{' '}
        <Source href="https://population.un.org/wpp/">{t.atlas.un}</Source>,{' '}
        <Source href="https://www.ons.gov.uk/">ONS</Source>
      </span>
    </footer>
  )
}
