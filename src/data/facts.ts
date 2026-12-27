import type { Language } from '../i18n/language'
import { borderNotes } from './borders'
import { curiosities } from './curiosities'
import { borderNotes as englishNotes } from './en/borders'
import { curiosities as englishStories } from './en/curiosities'
import { geoTexts } from './en/geo'
import * as englishTerritories from './en/territories'
import { countryGeo } from './geo'
import * as territories from './territories'

const texts = {
  fr: { geo: countryGeo, stories: curiosities, notes: borderNotes, ...territories },
  en: { geo: geoTexts, stories: englishStories, notes: englishNotes, ...englishTerritories },
}

// La fiche d’un pays. Les chiffres et les voisins sont communs aux langues.
export function factsFor(id: string, language: Language) {
  const { population, area, landlocked, borders } = countryGeo[id]
  const { geo, stories, notes, statuses, landBorders } = texts[language]
  const { official, languages, currency, demonym } = geo[id]
  return {
    population,
    area,
    landlocked,
    borders,
    official,
    // Seulement pour les nations et territoires hors ONU.
    status: statuses[id] as string | undefined,
    landBorder: landBorders[id] as string | undefined,
    languages,
    currency,
    demonym,
    stories: stories[id],
    borderNote: notes[id],
  }
}

export type Facts = ReturnType<typeof factsFor>
