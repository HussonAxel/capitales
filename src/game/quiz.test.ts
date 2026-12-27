import { describe, expect, it, vi } from 'vitest'
import { inRegion, placeById, places, regions, type Region } from '../data/places'
import { indexAnswers, acceptedName, matchText, normalize, promptFor, search } from './answers'
import {
  advance,
  currentPlace,
  currentStreak,
  defaults,
  isFinished,
  needsReview,
  navigate,
  respond,
  reviewErrors,
  startGame,
  validGame,
} from './quiz'
import { restore, save } from './storage'

describe('répertoire', () => {
  it('couvre les 195 pays en six zones distinctes', () => {
    expect(Object.keys(placeById)).toHaveLength(195)
    expect((Object.keys(regions) as Region[]).map((region) => inRegion(region).length)).toEqual([
      195, 54, 23, 12, 48, 44, 14,
    ])
    for (const target of ['country', 'capital'] as const) {
      const index = indexAnswers(places, target)
      const canonical = places.map((place) => normalize(place[target]))
      expect(new Set(canonical).size).toBe(195)
      const accepted = new Map<string, string>()
      for (const place of places) {
        const { id } = place
        const aliases = target === 'capital' ? place.capitalAliases : place.countryAliases
        expect(search(index, place[target])[0]?.id).toBe(id)
        for (const text of [place[target], ...aliases]) {
          const key = normalize(text)
          expect(key.length).toBeGreaterThan(0)
          expect(accepted.get(key) ?? id, text).toBe(id)
          accepted.set(key, id)
          expect(acceptedName(target, placeById[id], text)).toBe(text)
          for (const match of search(index, text)) {
            expect(matchText(match)).toBe(placeById[match.id][target])
          }
        }
      }
    }
  })

  it('trouve une syllabe à toute position et respecte les graphies', () => {
    const index = indexAnswers(places, 'capital')
    const rows = search(index, 'pa')
    expect(rows).toContainEqual({ id: 'FR', before: '', hit: 'Pa', after: 'ris' })
    expect(rows).toContainEqual({ id: 'UG', before: 'Kam', hit: 'pa', after: 'la' })
    expect(search(index, 'DJA').find(({ id }) => id === 'TD')).toEqual({
      id: 'TD',
      before: 'N’',
      hit: 'Dja',
      after: 'ména',
    })
    expect(search(index, 'portau').map(matchText)).toContain('Port-au-Prince')
    expect(search(index, '')).toHaveLength(195)
    expect(search(index, 'zzzzzzz')).toEqual([])
    expect(search(index, 'Lisbon')).toEqual([{ id: 'PT', before: '', hit: 'Lisbon', after: 'ne' }])
    expect(search(index, 'Lisboa')).toEqual([])
    expect(search(index, 'London')).toEqual([])
    expect(search(index, 'sao tome').map(matchText)).toEqual(['São Tomé'])
  })

  it('accepte les variantes, pas les préfixes incomplets', () => {
    expect(acceptedName('country', placeById.CI, '  Cote-D ivoire')).toBe('Côte d’Ivoire')
    expect(acceptedName('capital', placeById.FR, 'Pa')).toBeUndefined()
    expect(acceptedName('capital', placeById.ZA, 'le cap')).toBe('Le Cap')
    expect(acceptedName('capital', placeById.BO, 'la paz')).toBe('La Paz')
    expect(acceptedName('capital', placeById.FR, 'paris!')).toBeUndefined()
    expect(acceptedName('country', placeById.CD, 'R.D.C.')).toBe('RDC')
  })
})

describe('parties', () => {
  it('tire sans répétition des séries courtes et intégrales dans les deux sens', () => {
    for (const region of Object.keys(regions) as Region[]) {
      const pool = inRegion(region)
      for (const size of [10, 20, 'all'] as const) {
        for (const target of ['country', 'capital'] as const) {
          let game = startGame({ ...defaults, region, size, target })
          const n = Math.min(size === 'all' ? 195 : size, pool.length)
          expect(new Set(game.deck).size).toBe(n)
          expect(validGame(game)).toBe(true)
          for (let i = 0; i < n; i++) {
            const place = currentPlace(game)
            expect(pool.includes(place)).toBe(true)
            expect(promptFor(target, place)).toBe(
              target === 'capital' ? place.country : place.capital,
            )
            game = respond(game, place[target])
            expect(game.phase).toBe('correct')
            expect(respond(game, null)).toBe(game)
            game = advance(game)
          }
          expect(isFinished(game)).toBe(true)
          expect(game.results.filter(needsReview)).toHaveLength(0)
          expect(respond(game, 'fin')).toBe(game)
        }
      }
    }
  })

  it('revient aux questions en attente sans les compter comme des erreurs', () => {
    const start = startGame(defaults)
    expect(navigate(start, -1)).toBe(start)
    let game = navigate(navigate(start, 1), 1)
    expect(game.index).toBe(2)
    expect(game.results).toHaveLength(0)
    expect(validGame(game)).toBe(true)
    game = navigate(game, -1)
    expect(game.index).toBe(1)
    const solve = () => {
      game = advance(respond(game, currentPlace(game).capital))
      expect(validGame(game)).toBe(true)
    }
    for (let i = 1; i < game.deck.length; i++) {
      expect(game.index).toBe(i)
      solve()
    }
    expect(game.index).toBe(0)
    expect(navigate(game, 1)).toBe(game)
    expect(navigate(game, -1)).toBe(game)
    solve()
    expect(isFinished(game)).toBe(true)
    expect(currentStreak(game.results)).toBe(game.deck.length)
    expect(game.results.filter(needsReview)).toHaveLength(0)
  })

  it('conserve les erreurs sur la bonne question et ignore celles déjà résolues', () => {
    const game = { ...startGame(defaults), deck: ['FR', 'IT', 'PT'], review: true }
    const skipped = navigate(respond(game, 'Berlin'), 1)
    expect(skipped.mistakes).toBe(0)
    const correct = respond(skipped, 'Rome')
    expect(navigate(correct, -1)).toBe(correct)
    const back = navigate(advance(correct), -1)
    expect(currentPlace(back).id).toBe('FR')
    expect(back.mistakes).toBe(1)
    const solved = advance(respond(back, 'Paris'))
    expect(currentPlace(solved).id).toBe('PT')
    expect(solved.results.map((r) => r.attempts)).toEqual([1, 2])
    expect(reviewErrors(solved).deck).toEqual(['FR'])
    expect(validGame({ ...solved, index: 0 })).toBe(false)
    expect(validGame({ ...solved, pending: { IT: 0 } })).toBe(false)
    expect(validGame({ ...solved, results: [solved.results[0], solved.results[0]] })).toBe(false)
  })

  it('rejoue uniquement les erreurs, même après plusieurs essais et une révélation', () => {
    const game = startGame(defaults)
    expect(respond(game, '   ')).toBe(game)
    const wrong = respond(respond(game, 'a?'), 'b?')
    expect(wrong.mistakes).toBe(2)
    expect(currentPlace(wrong)).toEqual(currentPlace(game))
    const solved = respond(wrong, currentPlace(game).capital)
    expect(solved.results[0].attempts).toBe(3)
    const revealed = respond(advance(solved), null)
    expect(revealed.phase).toBe('revealed')
    expect(currentPlace(revealed).id).toBe(game.deck[1])
    let round = advance(revealed)
    while (!isFinished(round)) round = advance(respond(round, currentPlace(round).capital))
    const review = reviewErrors(round)
    expect(validGame(review)).toBe(true)
    expect(new Set(review.deck)).toEqual(new Set(game.deck.slice(0, 2)))
    expect(review.results).toHaveLength(0)
  })

  it('compte seulement les réussites consécutives du premier coup', () => {
    let game = startGame(defaults)
    function solve() {
      game = advance(respond(game, currentPlace(game).capital))
    }
    expect(currentStreak(game.results)).toBe(0)
    solve()
    solve()
    expect(currentStreak(game.results)).toBe(2)
    game = respond(game, 'non')
    solve()
    expect(currentStreak(game.results)).toBe(0)
    solve()
    expect(currentStreak(game.results)).toBe(1)
    game = advance(respond(game, null))
    expect(currentStreak(game.results)).toBe(0)
  })

  it('restaure la série et ignore les sauvegardes inutilisables', () => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key),
      setItem: (key: string, value: string) => data.set(key, value),
    })
    try {
      const revealed = respond(startGame(defaults), null)
      expect(save(revealed)).toBe(true)
      expect(restore()).toEqual(revealed)
      data.set(
        [...data.keys()][0],
        JSON.stringify({ ...revealed, index: undefined, pending: undefined }),
      )
      expect(restore()).toEqual(revealed)
      const skipped = navigate(respond(advance(revealed), 'incorrect'), 1)
      expect(save(skipped)).toBe(true)
      expect(restore()).toEqual(skipped)
      expect(validGame({ ...revealed, results: [] })).toBe(false)
      expect(validGame({ ...revealed, deck: ['xx', ...revealed.deck.slice(1)] })).toBe(false)
      expect(validGame({ ...revealed, deck: Array(10).fill('FR') })).toBe(false)
      expect(validGame({ ...revealed, settings: { ...defaults, level: 'new' } })).toBe(false)
      data.set([...data.keys()][0], '{')
      expect(restore().results).toEqual([])
      vi.stubGlobal('localStorage', undefined)
      expect(save(startGame(defaults))).toBe(false)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
