import { describe, expect, it } from 'vitest'
import { directories } from '../data/directory'
import { languages } from '../i18n/language'
import { answerIds, indexAnswers, indexLetters, matchText, search } from './answers'
import { advance, defaults, respond, startGame } from './quiz'

const { fr, en } = directories

describe('index alphabétique', () => {
  it.each(languages)('regroupe les initiales sans accents dans les deux sens (%s)', (language) => {
    for (const target of ['country', 'capital'] as const) {
      const rows = search(indexAnswers(directories[language].places, target), '')
      const anchors = indexLetters(rows, new Set())
      const alphabet = anchors.map(({ letter }) => letter)
      expect(alphabet).toEqual([...new Set(alphabet)].sort())
      for (const [i, row] of rows.entries()) {
        const group = anchors.findLast(({ index }) => index <= i)!
        expect(group.availableIndex).toBe(group.index)
        const initial = matchText(row)[0].normalize('NFD')[0]
        expect(group.letter).toBe(initial)
      }
    }
  })

  it('conserve le rang des réponses placées et repère les lettres épuisées', () => {
    const pool = ['FR', 'PW', 'FM', 'HR', 'PA'].map((id) => fr.byId[id])
    const rows = search(indexAnswers(pool, 'capital'), '')
    expect(indexLetters(rows, new Set(['FM', 'HR']))).toEqual([
      { letter: 'N', index: 0, availableIndex: 0 },
      { letter: 'P', index: 1, availableIndex: 2 },
      { letter: 'Z', index: 4, availableIndex: -1 },
    ])
  })
})

describe('noms courants', () => {
  it.each([
    ['GB', ['Angleterre', 'England', 'Grande-Bretagne', 'Great Britain', 'gb']],
    ['NL', ['Hollande', 'Holland']],
    ['PG', ['Papouasie', 'Papua']],
    ['AG', ['Antigua']],
    ['ST', ['Sao Tomé']],
    ['KN', ['Saint-Christophe', 'St. Kitts']],
    ['TT', ['Trinité', 'Trinidad']],
  ])('admet la partie pour le tout (%s)', (id, answers) => {
    const game = { ...startGame({ ...defaults, target: 'country' }), deck: [id, 'FR'] }
    for (const answer of answers) {
      for (const directory of [fr, en]) {
        expect(respond(game, answer, directory).phase, answer).toBe('correct')
      }
    }
  })

  it('refuse les noms ambigus et distingue les nations du Royaume-Uni', () => {
    expect(answerIds('country', 'Corée')).toEqual([])
    expect(answerIds('country', 'Angleterre')).toEqual(['GB'])
    expect(answerIds('country', 'Écosse')).toEqual(['SCT'])
    expect(answerIds('country', 'Wales')).toEqual(['WLS'])
    const game = { ...startGame({ ...defaults, target: 'country' }), deck: ['SCT', 'GB'] }
    expect(respond(game, 'Royaume-Uni', fr).mistakes).toBe(1)
    const next = advance(respond(game, 'Scotland', fr))
    expect(respond(next, 'Pays de Galles', fr).mistakes).toBe(1)
  })
})

describe('réponses déjà placées', () => {
  it('ignore les variantes et traductions des réponses trouvées ou révélées', () => {
    const start = { ...startGame(defaults), deck: ['ZA', 'GB', 'FR'] }
    const solved = advance(respond(start, 'Le Cap', fr))
    // Une réponse révélée est placée une fois que la question est revenue.
    const revealed = advance(respond(solved, null, fr))
    expect(respond(revealed, 'Londres', en).mistakes).toBe(1)
    const game = { ...revealed, recalls: [] }
    for (const answer of ['LE-CAP', 'Pretoria', 'Cape Town', 'Londres', 'London']) {
      expect(respond(game, answer, en)).toBe(game)
    }
    expect(respond(game, 'Rome', en).mistakes).toBe(1)
    expect(respond(game, 'Paris', en).phase).toBe('correct')
  })

  it.each(['hard', 'expert'] as const)('compte toujours les erreurs en mode %s', (level) => {
    const start = { ...startGame({ ...defaults, level }), deck: ['FR', 'IT'] }
    const game = advance(respond(start, 'Paris', fr))
    expect(respond(game, 'Paris', fr).mistakes).toBe(1)
  })
})
