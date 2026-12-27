import type { Game } from './quiz'

// Heure du début et de la fin de la série. Le temps continue quand la page est
// fermée ou rechargée : quitter ne met pas le chrono en pause.
export interface Clock {
  startedAt: number
  endedAt?: number
  // Le meilleur temps avant cette série, absent si c’était la première.
  previousBest?: number
}

export const revealPenalty = 10_000

// Une révision reprend des questions connues : elle n’est pas chronométrée.
export function isTimed(game: Game) {
  return game.settings.speedrun && !game.review
}

export function startClock(game: Game, now: number): Game {
  if (!isTimed(game) || game.clock || game.results.length) return game
  return { ...game, clock: { startedAt: now } }
}

export function stopClock(game: Game, now: number, previousBest?: number): Game {
  const { clock, results, deck } = game
  if (!clock || clock.endedAt !== undefined || results.length < deck.length) return game
  return { ...game, clock: { ...clock, endedAt: now, previousBest } }
}

export function penalty(game: Game) {
  return game.results.filter((result) => result.revealed).length * revealPenalty
}

export function runTime(game: Game, now: number) {
  if (!game.clock) return 0
  const { startedAt, endedAt = now } = game.clock
  return Math.max(0, endedAt - startedAt) + penalty(game)
}

export function isRecord(game: Game) {
  const best = game.clock?.previousBest
  return best === undefined || runTime(game, 0) < best
}

export function validClock(value: unknown): value is Clock | undefined {
  if (value === undefined) return true
  if (!value || typeof value !== 'object') return false
  const { startedAt, endedAt, previousBest } = value as Clock
  return (
    Number.isFinite(startedAt) &&
    [endedAt, previousBest].every((time) => time === undefined || Number.isFinite(time))
  )
}

// 83 450 ms devient « 1:23,4 » en français et « 1:23.4 » en anglais.
export function formatTime(ms: number, decimal: string) {
  const tenths = Math.floor(ms / 100)
  const seconds = Math.floor(tenths / 10)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const pad = (value: number) => String(value % 60).padStart(2, '0')
  const clock = hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`
  return `${clock}${decimal}${tenths % 10}`
}
