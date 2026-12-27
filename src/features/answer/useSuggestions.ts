import { useMemo, useState } from 'react'
import { indexAnswers, matchText, normalize, search } from '../../game/answers'
import type { Settings } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'

// Les réponses proposées pour la saisie, et celle que le clavier désigne.
export function useSuggestions(settings: Settings, query: string, completed: boolean) {
  const { directory } = useLanguage()
  const { level, target, region } = settings
  const easy = level === 'easy'
  const masked = level === 'hard'
  const [cursor, setCursor] = useState<number | null>(null)

  const index = useMemo(
    () => indexAnswers(directory.inRegion(region), target),
    [directory, region, target],
  )
  const matches = useMemo(
    () =>
      completed || level === 'expert' || (masked && !normalize(query)) ? [] : search(index, query),
    [completed, index, level, masked, query],
  )

  const canBrowse = easy && matches.length > 0
  // « UK » doit valider le Royaume-Uni même si la liste ne propose que l’Ukraine.
  const alias = easy ? index.aliases.get(normalize(query)) : undefined
  const activeIndex = cursor ?? (alias ? matches.findIndex((item) => item.id === alias) : 0)
  const current = canBrowse ? matches[activeIndex] : undefined
  const completion = current ?? matches[0]
  const canComplete = Boolean(canBrowse && query && completion && query !== matchText(completion))
  const visible = !completed && (easy || (masked && !!normalize(query)))

  return {
    matches,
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
