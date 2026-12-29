import { describe, expect, it } from 'vitest'
import { directories } from '../data/directory'
import { places } from '../data/places'
import { letterHint, nearbyIds } from './hints'
import {
  advance,
  canHint,
  currentHelp,
  currentId,
  defaults,
  hint,
  isFinished,
  isLastStep,
  navigate,
  nearbyHint,
  needsReview,
  placedIds,
  respond as respondIn,
  startGame,
  validGame,
  type Game,
  type Settings,
} from './quiz'

const { fr } = directories
const respond = (game: Game, answer: string | null) => respondIn(game, answer, fr)
const solve = (game: Game) => {
  const { target } = game.settings
  return advance(respond(game, fr.byId[currentId(game)][target]))
}
const deck = ['BA', 'FR', 'IT', 'ES', 'DE', 'PL', 'PT', 'GR', 'SE', 'NO']
const start = (settings: Partial<Settings> = {}, ids = deck): Game => ({
  ...startGame({ ...defaults, ...settings }),
  deck: ids,
})

describe('indices', () => {
  it('donne les capitales les plus proches, sans la réponse ni les villes écartées', () => {
    expect(nearbyIds('BA', { unOnly: true }, [])).toEqual(['ME', 'RS', 'HR'])
    expect(nearbyIds('BA', { unOnly: true }, ['RS'])).not.toContain('RS')
    expect(nearbyIds('GB', { unOnly: false }, [])).toContain('WLS')
    expect(nearbyIds('GB', { unOnly: true }, [])).not.toContain('WLS')
    for (const { id } of places) {
      const near = nearbyIds(id, { unOnly: false }, [])
      expect(new Set(near).size).toBe(3)
      expect(near).not.toContain(id)
    }
  })

  it('compte les lettres sans les espaces ni les tirets', () => {
    expect(letterHint('Sarajevo')).toEqual({ letter: 'S', count: 8 })
    expect(letterHint('São Tomé')).toEqual({ letter: 'S', count: 7 })
    expect(letterHint('Érevan')).toEqual({ letter: 'E', count: 6 })
    expect(letterHint('N’Djaména')).toEqual({ letter: 'N', count: 8 })
    for (const { places } of Object.values(directories))
      for (const place of places)
        for (const target of ['capital', 'country'] as const) {
          const { letter, count } = letterHint(place[target])
          expect(letter).toMatch(/^[A-Z]$/)
          expect(count).toBeGreaterThan(2)
        }
  })

  it('avance d’un indice par demande, puis laisse révéler', () => {
    let game = start()
    game = hint(game)
    expect(currentHelp(game)).toEqual({ hints: 1, asked: 1, misses: [] })
    expect(nearbyHint(game)).toHaveLength(3)
    game = hint(game)
    expect(canHint(game)).toBe(false)
    expect(hint(game)).toBe(game)
    // Chaque indice demandé compte comme un essai.
    game = respond(game, 'Sarajevo')
    expect(game.results).toEqual([{ id: 'BA', attempts: 3, revealed: false }])
    expect(needsReview(game.results[0])).toBe(true)
    expect(game.recalls).toEqual([])
    expect(validGame(game)).toBe(true)
  })

  it('écarte les erreurs et les villes proches sans compter d’essai de plus', () => {
    let game = respond(start(), 'Belgrade')
    expect(game.mistakes).toBe(1)
    expect(currentHelp(game)).toEqual({ hints: 1, asked: 0, misses: ['RS'] })
    expect(nearbyHint(game)).not.toContain('RS')
    expect(respond(game, 'Belgrade')).toBe(game)
    for (const id of nearbyHint(game)) expect(respond(game, fr.byId[id].capital)).toBe(game)
    game = respond(game, 'Vienne')
    expect(currentHelp(game)).toMatchObject({ hints: 2, misses: ['RS', 'AT'] })
    expect(game.phase).toBe('typing')
    // Une réponse inconnue compte aussi, sans rien écarter.
    game = respond(game, 'Atlantide')
    expect(game.phase).toBe('revealed')
    expect(game.results).toEqual([{ id: 'BA', attempts: 3, revealed: true }])
    expect(validGame(game)).toBe(true)
  })

  it('n’accepte jamais plus de trois erreurs, même en demandant les indices', () => {
    let game = hint(hint(start()))
    game = respond(respond(game, 'Vienne'), 'Rome')
    expect(game.phase).toBe('typing')
    expect(respond(game, 'Oslo').phase).toBe('revealed')
  })

  it('garde l’aide d’une question passée', () => {
    const helped = respond(hint(start()), 'Vienne')
    const skipped = navigate(helped, 1)
    expect(currentHelp(skipped)).toEqual({ hints: 0, asked: 0, misses: [] })
    const back = navigate(skipped, -1)
    expect(back.mistakes).toBe(1)
    expect(currentHelp(back)).toEqual(currentHelp(helped))
    expect(validGame(skipped) && validGame(back)).toBe(true)
  })

  it('laisse les autres niveaux et le speedrun sans aide', () => {
    for (const settings of [{ level: 'hard' }, { level: 'expert' }, { speedrun: true }] as const) {
      let game = start(settings)
      expect(hint(game)).toBe(game)
      for (const answer of ['Belgrade', 'Vienne', 'Rome', 'Oslo']) game = respond(game, answer)
      expect(game).toMatchObject({ mistakes: 4, phase: 'typing', help: {} })
      expect(respond(game, null).recalls).toEqual([])
    }
  })
})

describe('rappel', () => {
  it('repose la question après trois autres, une seule fois et sans indice', () => {
    let game = respond(start(), null)
    expect(placedIds(game).has('BA')).toBe(false)
    game = advance(game)
    for (const id of ['FR', 'IT', 'ES']) {
      expect(currentId(game)).toBe(id)
      game = solve(game)
      expect(validGame(game)).toBe(true)
    }
    expect(currentId(game)).toBe('BA')
    expect(game.recalling).toBe('BA')
    expect(canHint(game)).toBe(false)
    expect(navigate(game, 1)).toBe(game)
    expect(placedIds(game).has('BA')).toBe(false)
    expect(validGame(JSON.parse(JSON.stringify(game)))).toBe(true)

    // Les erreurs du rappel écartent des réponses, sans donner d’indice.
    game = respond(game, 'Belgrade')
    expect(currentHelp(game)).toEqual({ hints: 0, asked: 0, misses: ['RS'] })
    game = respond(game, 'Sarajevo')
    expect(game.phase).toBe('correct')
    expect(game.results[0]).toEqual({ id: 'BA', attempts: 0, revealed: true, recalled: true })
    expect(needsReview(game.results[0])).toBe(true)
    expect(placedIds(game).has('BA')).toBe(true)
    expect(validGame(game)).toBe(true)
    game = advance(game)
    expect(currentId(game)).toBe('DE')
    for (let i = 0; i < 6; i++) game = solve(game)
    expect(isFinished(game)).toBe(true)
    expect(game.results).toHaveLength(10)
  })

  it('n’insiste pas quand le rappel échoue', () => {
    let game = advance(respond(start(), null))
    for (let i = 0; i < 3; i++) game = solve(game)
    for (const answer of ['Belgrade', 'Vienne', 'Rome']) game = respond(game, answer)
    // Rome est déjà placée : elle ne compte pas.
    expect(game.phase).toBe('typing')
    game = respond(game, 'Berne')
    expect(game).toMatchObject({ phase: 'revealed', recalls: [] })
    expect(game.results[0].recalled).toBe(false)
    expect(validGame(game)).toBe(true)
  })

  it('repose les dernières questions avant le bilan, sauf celle qui vient d’être montrée', () => {
    let game = start({}, deck)
    for (let i = 0; i < 8; i++) game = solve(game)
    game = advance(respond(game, null)) // SE
    game = respond(game, null) // NO
    expect(isLastStep(game)).toBe(false)
    game = advance(game)
    expect(game.recalling).toBe('SE')
    game = respond(game, 'Stockholm')
    expect(isLastStep(game)).toBe(false)
    game = advance(game)
    expect(game.recalling).toBe('NO')
    game = respond(game, 'Oslo')
    expect(isLastStep(game)).toBe(true)
    game = advance(game)
    expect(isFinished(game)).toBe(true)
    expect(validGame(game)).toBe(true)

    game = start()
    for (let i = 0; i < 9; i++) game = solve(game)
    game = respond(game, null)
    expect(isLastStep(game)).toBe(true)
    expect(advance(game)).toMatchObject({ recalls: [], index: 10 })
  })

  it('ne reprend pas trop tôt une question passée', () => {
    let game = advance(respond(start(), null))
    game = navigate(game, 1) // FR attend la fin.
    for (let i = 0; i < 3; i++) game = solve(game)
    expect(game.recalling).toBe('BA')
    game = solve(game)
    expect(currentId(game)).toBe('PL')
  })

  it('termine toute série jouée au hasard, dans les deux sens', () => {
    for (const target of ['capital', 'country'] as const) {
      for (let round = 0; round < 40; round++) {
        let game = startGame({ ...defaults, target, region: 'europe', size: 20 })
        let steps = 0
        while (!isFinished(game)) {
          expect(steps++).toBeLessThan(400)
          expect(validGame(game)).toBe(true)
          const pick = Math.random()
          if (game.phase !== 'typing') game = advance(game)
          else if (pick < 0.2) game = navigate(game, 1)
          else if (pick < 0.4) game = canHint(game) ? hint(game) : respond(game, null)
          else if (pick < 0.7) {
            const { id } = places[Math.floor(Math.random() * places.length)]
            game = respond(game, fr.byId[id][target])
          } else game = respond(game, fr.byId[currentId(game)][target])
        }
        expect(new Set(game.results.map(({ id }) => id)).size).toBe(20)
      }
    }
  })
})
