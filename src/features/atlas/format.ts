import type { Point } from '../../data/coordinates'
import type { Messages } from '../../i18n/fr'
import type { Language } from '../../i18n/language'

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

export function coordinates([lon, lat]: Point, language: Language, west: string) {
  const format = (value: number) => degrees[language].format(Math.abs(value))
  return `${format(lat)}° ${lat < 0 ? 'S' : 'N'}   ${format(lon)}° ${lon < 0 ? west : 'E'}`
}

export function formatPopulation(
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

export function formatArea(area: number, language: Language): string {
  if (area < 10) return twoDecimals[language].format(area)
  return whole[language].format(Math.round(area))
}

export function formatLanguages(languages: readonly string[]): { short: string; full: string } {
  const full = languages.join(', ')
  if (languages.length <= 2) return { short: full, full }
  return {
    short: `${languages.slice(0, 2).join(', ')} (+${languages.length - 2})`,
    full,
  }
}

export function solarUtcOffset(lon: number): string {
  const offset = Math.round(lon / 15)
  if (offset === 0) return 'UTC±0'
  return offset > 0 ? `UTC+${offset}` : `UTC−${Math.abs(offset)}`
}

export function equatorDistance(lat: number, language: Language): string {
  return whole[language].format(Math.round(Math.abs(lat) * 111.195))
}

export function formatWhole(value: number, language: Language): string {
  return whole[language].format(value)
}
