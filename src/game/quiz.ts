import type { Directory } from '../data/directory'
import { idsIn, inZone, placeById, regions, type Zone } from '../data/places'
import { validClock, type Clock } from './speedrun'
import { acceptedName, answerIds, namesFor, normalize, type Target } from './answers'

export const levels = ['easy', 'hard', 'expert'] as const
export type Level = (typeof levels)[number]

export interface Settings extends Zone {
  target: Target
  level: Level
  size: 10 | 20 | 'all'
  // Un chrono par-dessus le niveau choisi.
  speedrun: boolean
}

export const defaults: Settings = {
  region: 'world',
  // Les nations et territoires hors ONU sont du jeu, sauf demande contraire.
  unOnly: false,
  target: 'capital',
  level: 'easy',
  size: 10,
  speedrun: false,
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
  index: number
  // Nombre d’erreurs sur les questions laissées de côté, même s’il est nul.
  pending: Record<string, number>
  results: Result[]
  mistakes: number
  review: boolean
  phase: 'typing' | 'correct' | 'revealed'
  clock?: Clock
}

export function startGame(settings: Settings, reviewIds?: string[]): Game {
  const ids = reviewIds ? [...reviewIds] : idsIn(settings)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }

  return {
    settings,
    deck: reviewIds || settings.size === 'all' ? ids : ids.slice(0, settings.size),
    index: 0,
    pending: {},
    results: [],
    mistakes: 0,
    review: !!reviewIds,
    phase: 'typing',
  }
}

export function currentPlace(game: Game, { byId }: Directory) {
  return byId[game.deck[game.index]]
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

// « George Town » et « Georgetown » se saisissent de la même façon : un nom est
// épuisé quand toutes ses fiches en jeu sont placées.
export function alreadyPlaced(settings: Settings, answer: string, placed: ReadonlySet<string>) {
  const ids = answerIds(settings.target, answer).filter((id) => inZone(placeById[id], settings))
  return ids.length > 0 && ids.every((id) => placed.has(id))
}

// Une seule transition valide la réponse. Les doubles clics et les touches
// répétées pendant le retour visuel ne modifient pas le score.
export function respond(game: Game, answer: string | null, directory: Directory): Game {
  if (game.phase !== 'typing' || isFinished(game)) return game
  const place = currentPlace(game, directory)
  const { target } = game.settings
  const label = answer === null ? undefined : acceptedName(target, place, answer)
  if (answer !== null) {
    if (!normalize(answer)) return game
    if (!label) {
      if (game.settings.level === 'easy') {
        const placed = new Set(game.results.map((result) => result.id))
        if (alreadyPlaced(game.settings, answer, placed)) return game
      }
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

// Le tirage garde son ordre. On saute les questions terminées et on reprend
// les questions en attente au début de la série après la dernière carte.
function move(game: Game, direction: 1 | -1): Game {
  const { deck, index, results } = game
  const answered = new Set(results.map((result) => result.id))
  for (let distance = 1; distance < deck.length; distance++) {
    const next = (index + direction * distance + deck.length) % deck.length
    const id = deck[next]
    if (answered.has(id)) continue
    if (direction === -1 && !Object.hasOwn(game.pending, id)) return game
    const pending = { ...game.pending }
    if (game.phase === 'typing') pending[deck[index]] = game.mistakes
    const mistakes = pending[id] ?? 0
    delete pending[id]
    return { ...game, index: next, phase: 'typing', pending, mistakes }
  }
  return game
}

export function navigate(game: Game, direction: 1 | -1) {
  return game.phase === 'typing' && !isFinished(game) ? move(game, direction) : game
}

export function advance(game: Game): Game {
  if (game.phase === 'typing') return game
  if (game.results.length === game.deck.length)
    return { ...game, phase: 'typing', index: game.deck.length }
  return move(game, 1)
}

export function validGame(value: unknown): value is Game {
  if (!value || typeof value !== 'object') return false
  const { settings, deck, results, review, phase, mistakes, index, pending, clock } = value as Game
  if (
    !settings ||
    !regions.includes(settings.region) ||
    !levels.includes(settings.level) ||
    !['country', 'capital'].includes(settings.target) ||
    ![10, 20, 'all'].includes(settings.size) ||
    typeof settings.speedrun !== 'boolean' ||
    typeof settings.unOnly !== 'boolean' ||
    !validClock(clock) ||
    typeof review !== 'boolean' ||
    !Number.isSafeInteger(mistakes) ||
    mistakes < 0 ||
    !['typing', 'correct', 'revealed'].includes(phase) ||
    !Number.isSafeInteger(index) ||
    index < 0 ||
    !pending ||
    typeof pending !== 'object' ||
    Array.isArray(pending) ||
    !Array.isArray(deck) ||
    !deck.length ||
    !Array.isArray(results) ||
    results.length > deck.length
  )
    return false

  const allowed = new Set(idsIn(settings))
  const size = settings.size === 'all' ? allowed.size : Math.min(settings.size, allowed.size)
  if ((!review && deck.length !== size) || deck.length > size) return false
  if (new Set(deck).size !== deck.length || !deck.every((id) => allowed.has(id))) return false
  const answered = new Set(results.map((r) => r?.id))
  if (answered.size !== results.length) return false
  if (phase === 'typing') {
    if (
      results.length === deck.length
        ? index !== deck.length
        : index >= deck.length || answered.has(deck[index])
    )
      return false
  } else if (
    mistakes ||
    results.at(-1)?.id !== deck[index] ||
    results.at(-1)?.revealed !== (phase === 'revealed')
  )
    return false
  for (const [id, count] of Object.entries(pending)) {
    if (
      !deck.includes(id) ||
      id === deck[index] ||
      answered.has(id) ||
      !Number.isSafeInteger(count) ||
      count < 0
    )
      return false
  }
  return results.every(
    (r) =>
      deck.includes(r?.id) &&
      typeof r.revealed === 'boolean' &&
      (r.alternative === undefined ||
        namesFor(settings.target, placeById[r.id]).includes(r.alternative)) &&
      Number.isSafeInteger(r.attempts) &&
      r.attempts >= (r.revealed ? 0 : 1),
  )
}
