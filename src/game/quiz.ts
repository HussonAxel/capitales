import type { Directory } from '../data/directory'
import { idsIn, inZone, placeById, regions, type Zone } from '../data/places'
import { isTimed, validClock, type Clock } from './speedrun'
import { acceptedName, answerIds, namesFor, normalize, type Target } from './answers'
import { maxHints, maxMistakes, nearbyIds, noHelp, recallGap, type Help } from './hints'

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
  // Pour une réponse révélée puis reposée : a-t-elle été retrouvée ?
  recalled?: boolean
}

// Une question révélée revient quand `due` réponses ont été données.
interface Recall {
  id: string
  due: number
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
  // L’aide reçue par question. Elle reste acquise quand on passe puis revient.
  help: Record<string, Help>
  recalls: Recall[]
  // La question reposée en ce moment. `index` garde la place dans la série.
  recalling?: string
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
    help: {},
    recalls: [],
  }
}

export function currentId(game: Game) {
  return game.recalling ?? game.deck[game.index]
}

export function currentPlace(game: Game, { byId }: Directory) {
  return byId[currentId(game)]
}

export function isFinished(game: Game) {
  return game.results.length === game.deck.length && game.phase === 'typing' && !game.recalling
}

// Le mode facile aide à chercher. En speedrun, les règles ne changent pas pour
// que les temps restent comparables.
export function isGuided(game: Game) {
  return game.settings.level === 'easy' && !isTimed(game)
}

export function currentHelp(game: Game): Help {
  return game.help[currentId(game)] ?? noHelp
}

// Une question reposée se cherche de mémoire, sans indice.
export function canHint(game: Game) {
  return (
    isGuided(game) &&
    game.phase === 'typing' &&
    !isFinished(game) &&
    !game.recalling &&
    currentHelp(game).hints < maxHints
  )
}

export function hint(game: Game): Game {
  if (!canHint(game)) return game
  const { hints, asked, misses } = currentHelp(game)
  const help = { hints: hints + 1, asked: asked + 1, misses }
  return { ...game, help: { ...game.help, [currentId(game)]: help } }
}

export function nearbyHint(game: Game) {
  const { hints, misses } = currentHelp(game)
  return hints ? nearbyIds(currentId(game), game.settings, misses) : []
}

// Une réponse révélée n’est pas placée tant que la question doit revenir.
export function placedIds({ results, recalls, recalling, phase }: Game) {
  const waiting = new Set(recalls.map(({ id }) => id))
  if (recalling && phase === 'typing') waiting.add(recalling)
  return new Set(results.map(({ id }) => id).filter((id) => !waiting.has(id)))
}

// Ce que les erreurs et les indices ont éliminé pour la question en cours.
export function ruledOutIds(game: Game) {
  return new Set([...currentHelp(game).misses, ...nearbyHint(game)])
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

// Une erreur compte un essai. En mode guidé, elle écarte aussi la réponse donnée
// et débloque l’indice suivant.
function miss(game: Game, answer: string): Game {
  const missed = { ...game, mistakes: game.mistakes + 1 }
  if (!isGuided(game)) return missed
  const { hints, asked, misses } = currentHelp(game)
  const help = {
    hints: game.recalling ? hints : Math.min(maxHints, hints + 1),
    asked,
    misses: [...new Set([...misses, ...answerIds(game.settings.target, answer)])],
  }
  return { ...missed, help: { ...game.help, [currentId(game)]: help } }
}

// Une seule transition valide la réponse. Les doubles clics et les touches
// répétées pendant le retour visuel ne modifient pas le score.
export function respond(game: Game, answer: string | null, directory: Directory): Game {
  if (game.phase !== 'typing' || isFinished(game)) return game
  const place = currentPlace(game, directory)
  const { target, level } = game.settings
  const label = answer === null ? undefined : acceptedName(target, place, answer)
  if (answer !== null && !label) {
    if (!normalize(answer)) return game
    if (level === 'easy') {
      const struck = new Set([...placedIds(game), ...ruledOutIds(game)])
      if (alreadyPlaced(game.settings, answer, struck)) return game
    }
    game = miss(game, answer)
    if (!isGuided(game) || game.mistakes < maxMistakes) return game
  }
  const revealed = !label
  const phase = revealed ? 'revealed' : 'correct'
  const alternative = label && label !== place[target] ? { alternative: label } : {}
  const { results, recalls, recalling } = game

  // Le premier résultat reste celui du bilan : retrouver la réponse après
  // l’avoir vue ne l’efface pas.
  if (recalling) {
    const update = { recalled: !revealed, ...alternative }
    return {
      ...game,
      results: results.map((r) => (r.id === recalling ? { ...r, ...update } : r)),
      mistakes: 0,
      phase,
    }
  }

  const result = {
    id: place.id,
    // Demander un indice compte comme un essai.
    attempts: game.mistakes + currentHelp(game).asked + (revealed ? 0 : 1),
    revealed,
    ...alternative,
  }
  const due = results.length + 1 + recallGap
  return {
    ...game,
    results: [...results, result],
    recalls: revealed && isGuided(game) ? [...recalls, { id: place.id, due }] : recalls,
    mistakes: 0,
    phase,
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
  const playing = game.phase === 'typing' && !isFinished(game) && !game.recalling
  return playing ? move(game, direction) : game
}

export function advance(game: Game): Game {
  if (game.phase === 'typing') return game
  const { recalling, ...rest } = game
  const { results, deck, recalls } = game
  const last = results.length === deck.length
  // Une réponse qui vient d’être montrée ne se repose pas aussitôt.
  const next = recalls.find(
    ({ id, due }) => id !== currentId(game) && (last || due <= results.length),
  )
  if (next) {
    const { [next.id]: _, ...help } = game.help
    return {
      ...rest,
      phase: 'typing',
      recalling: next.id,
      recalls: recalls.filter((recall) => recall !== next),
      help,
    }
  }
  if (last) return { ...rest, phase: 'typing', index: deck.length, recalls: [] }
  return move(rest, 1)
}

// La réponse affichée est-elle la dernière étape avant le bilan ?
export function isLastStep(game: Game) {
  return isFinished(advance(game))
}

function validHelp(help: unknown): boolean {
  if (!help || typeof help !== 'object' || Array.isArray(help)) return false
  return Object.values(help as Record<string, Help | null>).every(
    (entry) =>
      !!entry &&
      Number.isSafeInteger(entry.hints) &&
      Number.isSafeInteger(entry.asked) &&
      entry.asked >= 0 &&
      entry.asked <= entry.hints &&
      entry.hints <= maxHints &&
      Array.isArray(entry.misses) &&
      entry.misses.every((id) => Object.hasOwn(placeById, id)),
  )
}

export function validGame(value: unknown): value is Game {
  if (!value || typeof value !== 'object') return false
  const { settings, deck, results, review, phase, mistakes, index, pending, clock } = value as Game
  const { help, recalls, recalling } = value as Game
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
    !validHelp(help) ||
    !Array.isArray(recalls) ||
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
  if (!Object.keys(help).every((id) => deck.includes(id))) return false
  const returning = [...recalls.map((recall) => recall?.id), ...(recalling ? [recalling] : [])]
  if (
    new Set(returning).size !== returning.length ||
    !returning.every((id) => answered.has(id)) ||
    !recalls.every(({ due }) => Number.isSafeInteger(due))
  )
    return false
  if (recalling) {
    if (index >= deck.length || !answered.has(deck[index]) || (phase !== 'typing' && mistakes))
      return false
  } else if (phase === 'typing') {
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
      (r.recalled === undefined || typeof r.recalled === 'boolean') &&
      (r.alternative === undefined ||
        namesFor(settings.target, placeById[r.id]).includes(r.alternative)) &&
      Number.isSafeInteger(r.attempts) &&
      r.attempts >= (r.revealed ? 0 : 1),
  )
}
