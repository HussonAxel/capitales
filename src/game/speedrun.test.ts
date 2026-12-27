import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { directories } from '../data/directory'
import { advance, currentPlace, defaults, respond, startGame, validGame, type Game } from './quiz'
import { bestTime, recordTime } from './records'
import { formatTime, isRecord, isTimed, runTime, startClock, stopClock } from './speedrun'
import { restore, save } from './storage'

const { fr } = directories
const settings = { ...defaults, speedrun: true }

// Joue toute la série en révélant les `revealed` premières réponses.
function play(game: Game, revealed = 0) {
  while (game.results.length < game.deck.length) {
    const known = game.results.length >= revealed
    game = respond(game, known ? currentPlace(game, fr).capital : null, fr)
    if (game.results.length < game.deck.length) game = advance(game)
  }
  return game
}

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('speedrun', () => {
  it('ne chronomètre ni une série normale ni une révision', () => {
    expect(startClock(startGame(defaults), 1000).clock).toBeUndefined()
    const review = startGame(settings, ['FR'])
    expect(isTimed(review)).toBe(false)
    expect(startClock(review, 1000).clock).toBeUndefined()
  })

  it('part une seule fois et s’arrête à la dernière réponse', () => {
    const started = startClock(startGame(settings), 1000)
    expect(startClock(started, 5000)).toBe(started)
    expect(stopClock(started, 5000)).toBe(started)
    expect(runTime(started, 5000)).toBe(4000)

    const finished = stopClock(play(started), 31_000)
    expect(runTime(finished, 99_000)).toBe(30_000)
    expect(stopClock(finished, 99_000)).toBe(finished)
    expect(validGame(finished)).toBe(true)
  })

  it('ajoute dix secondes par réponse révélée', () => {
    const finished = stopClock(play(startClock(startGame(settings), 1000), 2), 31_000)
    expect(runTime(finished, 0)).toBe(50_000)
  })

  it('garde un record par réglage et n’accepte que les temps meilleurs', () => {
    recordTime(settings, 30_000)
    recordTime(settings, 40_000)
    recordTime(settings, 0)
    expect(bestTime(settings)).toBe(30_000)
    expect(bestTime({ ...settings, level: 'expert' })).toBeUndefined()
    expect(bestTime({ ...settings, unOnly: true })).toBeUndefined()
    recordTime(settings, 20_000)
    expect(bestTime(settings)).toBe(20_000)

    const finished = play(startClock(startGame(settings), 0))
    expect(isRecord(stopClock(finished, 25_000))).toBe(true)
    expect(isRecord(stopClock(finished, 25_000, 30_000))).toBe(true)
    expect(isRecord(stopClock(finished, 25_000, 20_000))).toBe(false)
  })

  it('rattache les records d’avant les territoires aux États de l’ONU', () => {
    localStorage.setItem('meridien:records:v1', '{"capital:world:easy:10":25000}')
    expect(bestTime({ ...settings, unOnly: true })).toBe(25_000)
    expect(bestTime(settings)).toBeUndefined()
  })

  it('survit à des records illisibles ou à un stockage bloqué', () => {
    localStorage.setItem('meridien:records:v1', '[')
    expect(bestTime(settings)).toBeUndefined()
    recordTime(settings, 30_000)
    expect(bestTime(settings)).toBe(30_000)
    vi.stubGlobal('localStorage', undefined)
    expect(() => recordTime(settings, 10_000)).not.toThrow()
    expect(bestTime(settings)).toBeUndefined()
  })

  it('reprend le chrono après rechargement et lit les sauvegardes d’avant le mode', () => {
    const started = startClock(startGame(settings), 1000)
    save(started)
    expect(restore()).toEqual(started)

    // Une série complète d’alors n’a que les 195 États, les autres suivent le
    // nouveau réglage par défaut.
    for (const old of [
      startGame(defaults),
      startGame({ ...defaults, size: 'all', unOnly: true }),
    ]) {
      const { speedrun: _, unOnly: __, ...oldSettings } = old.settings
      save({ ...old, settings: oldSettings } as Game)
      expect(restore()).toEqual(old)
    }
    expect(validGame({ ...started, clock: { startedAt: 'hier' } })).toBe(false)
  })

  it('affiche le temps au dixième, avec les heures si besoin', () => {
    expect(formatTime(0, ',')).toBe('0:00,0')
    expect(formatTime(83_450, ',')).toBe('1:23,4')
    expect(formatTime(3_723_900, '.')).toBe('1:02:03.9')
  })
})
