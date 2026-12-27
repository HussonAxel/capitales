import { Effect } from 'effect'
import { defaults, startGame, validGame, type Game } from './quiz'

const key = 'meridien:game:v1'

export function restoreEffect(): Effect.Effect<Game> {
  return Effect.try({
    try: () => {
      const json = localStorage.getItem(key)
      if (!json) return startGame(defaults)
      const game = JSON.parse(json)
      // Les premières sauvegardes avançaient toujours dans l’ordre du tirage.
      if (Array.isArray(game?.results) && !('index' in game) && !('pending' in game)) {
        game.index = game.results.length - Number(game.phase !== 'typing')
        game.pending = {}
      }
      return validGame(game) ? game : startGame(defaults)
    },
    catch: () => startGame(defaults),
  }).pipe(Effect.catch(() => Effect.succeed(startGame(defaults))))
}

export function saveEffect(game: Game): Effect.Effect<boolean> {
  return Effect.try({
    try: () => {
      localStorage.setItem(key, JSON.stringify(game))
      return true
    },
    catch: () => false,
  }).pipe(Effect.catch(() => Effect.succeed(false)))
}

export function restore(): Game {
  return Effect.runSync(restoreEffect())
}

export function save(game: Game): boolean {
  return Effect.runSync(saveEffect(game))
}
