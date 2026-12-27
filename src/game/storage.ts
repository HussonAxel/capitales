import { defaults, startGame, validGame, type Game } from './quiz'

const key = 'meridien:game:v1'

function read(): unknown {
  const json = localStorage.getItem(key)
  if (!json) return null
  const game = JSON.parse(json)
  // Les premières sauvegardes avançaient toujours dans l’ordre du tirage.
  if (Array.isArray(game?.results) && !('index' in game) && !('pending' in game)) {
    game.index = game.results.length - Number(game.phase !== 'typing')
    game.pending = {}
  }
  // Et n’avaient pas de mode speedrun.
  if (game?.settings) game.settings.speedrun ??= false
  return game
}

// Une sauvegarde absente, abîmée ou inaccessible lance une nouvelle série.
export function restore(): Game {
  try {
    const game = read()
    if (validGame(game)) return game
  } catch {
    // Même suite que pour une sauvegarde absente.
  }
  return startGame(defaults)
}

export function save(game: Game): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(game))
    return true
  } catch {
    return false
  }
}
