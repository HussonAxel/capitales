import { defaults, startGame, validGame, type Game } from './quiz'

const key = 'meridien:game:v1'

export function restore(): Game {
  try {
    const json = localStorage.getItem(key)
    if (json) {
      const game: unknown = JSON.parse(json)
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
