import type { Language } from '../i18n/language'
import { borderNotes } from './borders'
import { curiosities } from './curiosities'
import { borderNotes as englishNotes } from './en/borders'
import { curiosities as englishStories } from './en/curiosities'
import { geoTexts } from './en/geo'
import { countryGeo } from './geo'

const texts = {
  fr: { geo: countryGeo, stories: curiosities, notes: borderNotes },
  en: { geo: geoTexts, stories: englishStories, notes: englishNotes },
}

// La fiche d’un pays. Les chiffres et les voisins sont communs aux langues.
export function factsFor(id: string, language: Language) {
  const { population, area, landlocked, borders } = countryGeo[id]
  const { geo, stories, notes } = texts[language]
  const { official, languages, currency, demonym } = geo[id]
  return {
    population,
    area,
    landlocked,
    borders,
    official,
    languages,
    currency,
    demonym,
    stories: stories[id],
    borderNote: notes[id],
  }
}

export type Facts = ReturnType<typeof factsFor>
