import type { ReactNode } from 'react'
import { Earth } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { cityFor } from '../../data/coordinates'
import type { Place } from '../../data/places'
import type { Settings } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'
import { Globe } from '../globe/Globe'
import type { HintMap } from './useHintMap'

interface Props {
  place: Place
  prompt: string
  alternative?: string
  target: Settings['target']
  located: boolean
  completed: boolean
  celebrate: boolean
  direction: 1 | -1
  recalling: boolean
  hintMap: HintMap
  openMap: () => void
  study: () => void
  children: ReactNode
}

export function Question({
  place,
  prompt,
  alternative,
  target,
  located,
  completed,
  celebrate,
  direction,
  recalling,
  hintMap,
  openMap,
  study,
  children,
}: Props) {
  const { t, language } = useLanguage()
  const reducedMotion = !!useReducedMotion()
  const { point } = cityFor(place, language, alternative)

  return (
    <section className="question" aria-label={t.question.label}>
      <Globe
        focus={located ? { id: place.id, point } : undefined}
        {...hintMap}
        answered={completed}
        celebrate={celebrate}
        open={openMap}
        onInteract={completed ? study : undefined}
      />
      <div className="question-copy">
        <p className="instruction">
          {recalling && <span className="recall-tag">{t.hints.recall}</span>}
          {target === 'capital'
            ? (t.question.specialPrompts[place.id] ?? t.question.findCapital)
            : t.question.findCountry}
          <button className="compact-map" type="button" aria-label={t.enlargeMap} onClick={openMap}>
            <Earth size={16} />
          </button>
        </p>
        <motion.h1
          className="place"
          key={place.id}
          id="question"
          aria-live="polite"
          data-length={prompt.length > 21 ? 'long' : prompt.length > 11 ? 'medium' : 'short'}
          initial={
            reducedMotion
              ? { opacity: 0 }
              : { opacity: 0, x: direction * 18, y: 4, filter: 'blur(4px)' }
          }
          animate={{ opacity: 1, x: 0, y: 0, filter: 'blur(0px)' }}
          transition={
            reducedMotion
              ? { duration: 0.1 }
              : { type: 'spring', stiffness: 360, damping: 30, mass: 0.8 }
          }
        >
          {prompt}
        </motion.h1>
      </div>
      {children}
    </section>
  )
}
