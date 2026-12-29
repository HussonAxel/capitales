import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import type { Target } from '../../game/answers'
import { useLanguage } from '../../i18n/LanguageProvider'
import { Rolling } from './Rolling'

export function WrongAttempt({ attempt }: { attempt: number }) {
  const { t } = useLanguage()
  return (
    <span className="answer-meta incorrect" aria-hidden="true">
      <X size={18} /> {t.answer.attempt(attempt)} <span>· {t.answer.retry}</span>
    </span>
  )
}

interface CountProps {
  count: number
  target: Target
  reducedMotion: boolean
}

export function MatchPosition({
  current,
  count,
  target,
  blocked,
}: {
  current: number
  count: number
  target: Target
  // Pourquoi la saisie ne peut pas être validée.
  blocked?: string
}) {
  const { t } = useLanguage()
  return (
    <span className="answer-meta match-position" role="status">
      {blocked && count > 0 && <span className="placed-label">{blocked}</span>}
      <span className="sr-only">
        {t.answer.position(current, count)} {t.answer.count(target, count)}
      </span>
      <span aria-hidden="true">
        <strong>{current}</strong> / {count}
      </span>
    </span>
  )
}

export function MatchCount({ count, target, reducedMotion }: CountProps) {
  const { t } = useLanguage()
  const previous = useRef(0)
  const direction = count > previous.current ? -1 : 1
  useEffect(() => {
    previous.current = count
  }, [count])

  return (
    <span className="answer-meta" aria-live="polite">
      <span className="meta-count">
        <Rolling value={count} direction={direction} reducedMotion={reducedMotion} />
      </span>{' '}
      {t.answer.count(target, count)}
    </span>
  )
}
