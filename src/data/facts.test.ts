import { describe, expect, it } from 'vitest'
import { normalize } from '../game/answers.ts'
import { languages } from '../i18n/language.ts'
import { directories } from './directory.ts'
import { factsFor } from './facts.ts'
import { countryGeo } from './geo.ts'

describe.each(languages)('fiches pays et anecdotes (%s)', (language) => {
  const { places } = directories[language]

  it('couvre les 231 fiches avec des données géographiques et des anecdotes complètes', () => {
    expect(places).toHaveLength(231)
    for (const { id, territory } of places) {
      const facts = factsFor(id, language)
      // Un territoire annonce son statut, un État son nom officiel.
      expect(!!facts.status, id).toBe(territory)
      if (territory) expect(facts.official, id).toBeUndefined()
      expect(facts.population, id).toBeGreaterThan(0)
      expect(facts.area, id).toBeGreaterThan(0)
      expect(facts.languages, id).toHaveLength(countryGeo[id].languages.length)
      expect(facts.currency.length, id).toBeGreaterThan(0)
      expect(facts.demonym.length, id).toBeGreaterThan(0)
      expect(facts.stories.country.length, id).toBeGreaterThan(30)
      expect(facts.stories.capital.length, id).toBeGreaterThan(30)
    }
  })

  it('ne dévoile jamais le nom de la capitale dans les infos pays (anti-spoiler)', () => {
    for (const place of places) {
      const countryNorm = normalize(place.country)
      const capitalNorm = normalize(place.capital)
      // Les cités-États ou capitales homonymes (Monaco, Singapour, Guatemala, etc.)
      // partagent déjà leur nom avec le pays.
      if (
        capitalNorm === countryNorm ||
        countryNorm.includes(capitalNorm) ||
        capitalNorm.includes(countryNorm)
      ) {
        continue
      }

      const facts = factsFor(place.id, language)
      const visibleBeforeAnswer = normalize(
        [
          facts.official ?? facts.status ?? '',
          ...facts.languages,
          facts.currency,
          facts.demonym,
          facts.stories.country,
        ].join(' '),
      )

      const forbiddenTokens = [place.capital, ...place.capitalAliases]
        .map(normalize)
        .filter((token) => token.length >= 4 && !countryNorm.includes(token))

      for (const token of forbiddenTokens) {
        expect(
          visibleBeforeAnswer.includes(token),
          `${place.id} (${place.country}) divulgue « ${token} » avant la réponse`,
        ).toBe(false)
      }
    }
  })
})

it('donne la même forme aux fiches dans les deux langues', () => {
  for (const id of Object.keys(countryGeo)) {
    const fr = factsFor(id, 'fr')
    const en = factsFor(id, 'en')
    expect(!!en.official, id).toBe(!!fr.official)
    expect(!!en.borderNote, id).toBe(!!fr.borderNote)
    expect(!!en.landBorder, id).toBe(!!fr.landBorder)
    expect(!!directories.en.byId[id].note, id).toBe(!!directories.fr.byId[id].note)
  }
})
