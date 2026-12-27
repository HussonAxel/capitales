import { inRegion, placeById, regions, type Region } from '../data/places'
import { acceptedName, normalize, type Target } from './answers'

export const levels = {
  easy: 'Facile',
  hard: 'Difficile',
  expert: 'Extra difficile',
} as const

export interface Settings {
  region: Region
  target: Target
  level: keyof typeof levels
  size: 10 | 20 | 'all'
}

export const defaults: Settings = {
  region: 'world',
  target: 'capital',
  level: 'easy',
  size: 10,
}

export interface Result {
  id: string
  attempts: number
  revealed: boolean
  alternative?: string
}

export interface Game {
  settings: Settings
  deck: string[]
  results: Result[]
  mistakes: number
  review: boolean
  phase: 'typing' | 'correct' | 'revealed'
}

export function startGame(settings: Settings, reviewIds?: string[]): Game {
  const pool = inRegion(settings.region)
  const ids = reviewIds ? [...reviewIds] : pool.map((p) => p.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }

  return {
    settings,
    deck: reviewIds || settings.size === 'all' ? ids : ids.slice(0, settings.size),
    results: [],
    mistakes: 0,
    review: !!reviewIds,
    phase: 'typing',
  }
}

export function currentPlace(game: Game) {
  const offset = game.phase === 'typing' ? 0 : 1
  return placeById[game.deck[game.results.length - offset]]
}

export function isFinished(game: Game) {
  return game.results.length === game.deck.length && game.phase === 'typing'
}

export function needsReview(result: Result) {
  return result.revealed || result.attempts > 1
}

export function currentStreak(results: Result[]) {
  return results.length - 1 - results.findLastIndex(needsReview)
}

export function reviewErrors(game: Game) {
  const ids = game.results.filter(needsReview).map((result) => result.id)
  return ids.length ? startGame(game.settings, ids) : game
}

// Une seule transition valide la réponse. Les doubles clics et les touches
// répétées pendant le retour visuel ne modifient pas le score.
export function respond(game: Game, answer: string | null): Game {
  if (game.phase !== 'typing' || isFinished(game)) return game
  const place = currentPlace(game)
  const { target } = game.settings
  const label = answer === null ? undefined : acceptedName(target, place, answer)
  if (answer !== null) {
    if (!normalize(answer)) return game
    if (!label) {
      return { ...game, mistakes: game.mistakes + 1 }
    }
  }
  const revealed = answer === null
  const result = {
    id: place.id,
    attempts: game.mistakes + (revealed ? 0 : 1),
    revealed,
    ...(label && label !== place[target] ? { alternative: label } : {}),
  }

  return {
    ...game,
    results: [...game.results, result],
    mistakes: 0,
    phase: revealed ? 'revealed' : 'correct',
  }
}

export function advance(game: Game): Game {
  return game.phase === 'typing' ? game : { ...game, phase: 'typing' }
}

export function validGame(value: unknown): value is Game {
  if (!value || typeof value !== 'object') return false
  const { settings, deck, results, review, phase, mistakes } = value as Game
  if (
    !settings ||
    !Object.hasOwn(regions, settings.region) ||
    !Object.hasOwn(levels, settings.level) ||
    !['country', 'capital'].includes(settings.target) ||
    ![10, 20, 'all'].includes(settings.size) ||
    typeof review !== 'boolean' ||
    !Number.isSafeInteger(mistakes) ||
    mistakes < 0 ||
    !['typing', 'correct', 'revealed'].includes(phase) ||
    !Array.isArray(deck) ||
    !deck.length ||
    !Array.isArray(results) ||
    results.length > deck.length
  )
    return false

  const allowed = new Set(inRegion(settings.region).map((p) => p.id))
  const size = settings.size === 'all' ? allowed.size : Math.min(settings.size, allowed.size)
  if ((!review && deck.length !== size) || deck.length > size) return false
  if (new Set(deck).size !== deck.length || !deck.every((id) => allowed.has(id))) return false
  if (phase !== 'typing' && results.at(-1)?.revealed !== (phase === 'revealed')) return false
  return results.every(
    (r, i) =>
      r?.id === deck[i] &&
      typeof r.revealed === 'boolean' &&
      (r.alternative === undefined ||
        (typeof r.alternative === 'string' &&
          acceptedName(settings.target, placeById[r.id], r.alternative) === r.alternative)) &&
      Number.isSafeInteger(r.attempts) &&
      r.attempts >= (r.revealed ? 0 : 1),
  )
}
