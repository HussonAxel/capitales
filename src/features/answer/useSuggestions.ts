import { useMemo, useState } from 'react'
import {
  answerIds,
  indexAnswers,
  indexLetters,
  matchText,
  normalize,
  search,
} from '../../game/answers'
import { alreadyPlaced, placedIds, ruledOutIds, type Game } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'

// Les réponses proposées pour la saisie, et celle que le clavier désigne.
export function useSuggestions(game: Game, query: string) {
  const { directory } = useLanguage()
  const { settings, phase } = game
  const { level, target, region, unOnly } = settings
  const easy = level === 'easy'
  const masked = level === 'hard'
  const key = normalize(query)
  const visible = phase === 'typing' && (easy || (masked && !!key))
  const [cursor, setCursor] = useState<number | null>(null)

  const index = useMemo(
    () => indexAnswers(directory.inZone({ region, unOnly }), target),
    [directory, region, unOnly, target],
  )
  const matches = useMemo(() => (visible ? search(index, query) : []), [visible, index, query])
  const placed = useMemo(() => (easy ? placedIds(game) : new Set<string>()), [easy, game])
  const ruledOut = useMemo(() => (easy ? ruledOutIds(game) : new Set<string>()), [easy, game])
  const struck = useMemo(() => new Set([...placed, ...ruledOut]), [placed, ruledOut])
  // Le rang est celui de la ligne affichée, même si les flèches la sautent.
  const available = useMemo(
    () => (easy ? matches.flatMap(({ id }, i) => (struck.has(id) ? [] : [i])) : []),
    [easy, matches, struck],
  )
  const letters = useMemo(
    () => (easy && !key ? indexLetters(matches, struck) : []),
    [easy, key, matches, struck],
  )

  const canBrowse = available.length > 0
  const known = easy && !!key && answerIds(target, query).length > 0
  const reused = known && alreadyPlaced(settings, query, struck)
  // « UK » doit valider le Royaume-Uni même si la liste ne propose que l’Ukraine.
  // Après avoir placé le Niger, Entrée sur « Niger » ne choisit pas le Nigeria.
  const alias = index.aliases.get(key)
  const initialIndex = reused
    ? -1
    : alias
      ? (available.find((i) => matches[i].id === alias) ?? -1)
      : (available[0] ?? -1)
  // Une ligne écartée par une erreur laisse la place à la suivante : la liste
  // ne revient pas au début.
  const activeIndex =
    cursor === null ? initialIndex : (available.find((i) => i >= cursor) ?? initialIndex)
  const current = matches[activeIndex]
  const blocked = easy && !current && (reused || (!known && matches.length > 0 && !canBrowse))
  const blockedByPlaced = known
    ? alreadyPlaced(settings, query, placed)
    : matches.every(({ id }) => placed.has(id))
  const completion = current ?? matches[available[0]]
  const canComplete = Boolean(canBrowse && query && completion && query !== matchText(completion))

  return {
    matches,
    letters,
    placed,
    ruledOut,
    available,
    blocked,
    blockedByPlaced,
    setCursor,
    canBrowse,
    activeIndex,
    current,
    completion,
    canComplete,
    visible,
  }
}

export type Suggestions = ReturnType<typeof useSuggestions>
