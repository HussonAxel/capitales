import { defaults, isFinished, startGame, validGame, type Game } from './quiz'
import { parseSettingsFromSearch, sameSettings } from './share'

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
  // Et n’avaient ni mode speedrun, ni nations et territoires. Une série complète
  // d’avant ces ajouts se termine sans eux.
  if (game?.settings) {
    game.settings.speedrun ??= false
    game.settings.unOnly ??= game.settings.size === 'all'
  }
  // Ni indices, ni questions reposées.
  if (game && typeof game === 'object') {
    game.help ??= {}
    game.recalls ??= []
  }
  return game
}

function readSaved(): Game | null {
  try {
    const game = read()
    if (validGame(game)) return game
  } catch {
    // Même suite que pour une sauvegarde absente.
  }
  return null
}

// Si l’URL porte une configuration partagée, on l’applique directement (tout en
// gardant la partie en cours lors d’un simple rechargement avec les mêmes réglages).
export function restore(
  search: string = typeof window !== 'undefined' ? window.location.search : '',
): Game {
  const saved = readSaved()
  const fromUrl = parseSettingsFromSearch(search)
  if (fromUrl) {
    if (saved && !saved.review && !isFinished(saved) && sameSettings(saved.settings, fromUrl)) {
      return saved
    }
    return startGame(fromUrl)
  }
  return saved ?? startGame(defaults)
}

export function save(game: Game): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(game))
    return true
  } catch {
    return false
  }
}
