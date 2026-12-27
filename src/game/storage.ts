import { defaults, startGame, validGame, type Game } from './quiz'

const key = 'meridien:game:v1'

export function restore(): Game {
  try {
    const json = localStorage.getItem(key)
    if (json) {
      const game = JSON.parse(json)
      // Les premières sauvegardes avançaient toujours dans l’ordre du tirage.
      if (Array.isArray(game?.results) && !('index' in game) && !('pending' in game)) {
        game.index = game.results.length - Number(game.phase !== 'typing')
        game.pending = {}
      }
      if (validGame(game)) return game
    }
  } catch {
    // La navigation privée ou des données corrompues ne doivent pas bloquer le jeu.
  }
  return startGame(defaults)
}

export function save(game: Game) {
  try {
    localStorage.setItem(key, JSON.stringify(game))
    return true
  } catch {
    return false
  }
}
