import { useLayoutEffect, useRef, type RefObject } from 'react'
import { CornerDownLeft } from 'lucide-react'
import { motion } from 'motion/react'
import type { Target } from '../../game/answers'
import { useLanguage } from '../../i18n/LanguageProvider'
import { AlphabetIndex } from './AlphabetIndex'
import { ChoiceRow } from './ChoiceRow'
import type { Alignment } from './useAlignment'
import type { Answer } from './useAnswer'
import type { Browsing } from './useBrowsing'

// Le même ressort pour la ligne choisie et sa lettre dans l’index.
const glide = { type: 'spring', stiffness: 520, damping: 34, mass: 0.62 } as const

interface Props {
  answer: Answer
  browsing: Browsing
  layout: Alignment
  masked: boolean
  target: Target
  inputRef: RefObject<HTMLInputElement | null>
  reducedMotion: boolean
}

export function Choices({
  answer,
  browsing,
  layout,
  masked,
  target,
  inputRef,
  reducedMotion,
}: Props) {
  const { t } = useLanguage()
  const { matches, activeIndex, letters, placed, blocked, setCursor } = answer.suggestions
  const { line, sizes } = layout
  const { list, fade, stretched, onScroll } = browsing
  const placedLabel = t.answer.alreadyPlaced(target)
  // Ne pas faire traverser des dizaines de lignes à l’indicateur quand on saute
  // d’une lettre à l’autre ou que la recherche réduit la liste.
  const previous = useRef(activeIndex)
  const far = Math.abs(activeIndex - previous.current) * line > layout.height - layout.header
  useLayoutEffect(() => {
    previous.current = activeIndex
  }, [activeIndex])

  return (
    <div className="choice-list">
      <div
        className={`choices ${fade}`}
        ref={list}
        id="answers"
        role={masked ? 'list' : 'listbox'}
        aria-label={masked ? t.answer.maskedMatches : t.answer.suggestions}
        onScroll={onScroll}
      >
        {activeIndex >= 0 && (
          <motion.div
            key={answer.query}
            className="choice-indicator"
            aria-hidden="true"
            initial={false}
            animate={{
              y: activeIndex * line,
              height: line,
              scaleY: stretched && !reducedMotion ? 1.07 : 1,
            }}
            transition={reducedMotion || far ? { duration: 0 } : glide}
          >
            <CornerDownLeft className="active-icon" size={23} />
          </motion.div>
        )}
        {matches.map((item, i) => (
          <ChoiceRow
            key={item.id}
            item={item}
            index={i}
            size={sizes[i]}
            masked={masked}
            query={answer.query}
            placedLabel={placed.has(item.id) ? placedLabel : undefined}
            distance={activeIndex < 0 ? undefined : Math.min(2, Math.abs(i - activeIndex))}
            point={setCursor}
            choose={answer.choose}
          />
        ))}
        {!matches.length && (
          <p className="empty">{blocked ? placedLabel : t.answer.noSuggestion}</p>
        )}
      </div>
      {letters.length > 0 && (
        <AlphabetIndex
          letters={letters}
          activeIndex={activeIndex}
          columns={layout.columns}
          width={layout.indexWidth}
          jump={browsing.jump}
          inputRef={inputRef}
          glide={reducedMotion ? { duration: 0 } : glide}
          reducedMotion={reducedMotion}
        />
      )}
    </div>
  )
}
