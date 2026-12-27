import { CornerDownLeft } from 'lucide-react'
import { motion } from 'motion/react'
import { useLanguage } from '../../i18n/LanguageProvider'
import { ChoiceRow } from './ChoiceRow'
import type { Alignment } from './useAlignment'
import type { Answer } from './useAnswer'
import type { Browsing } from './useBrowsing'

interface Props {
  answer: Answer
  browsing: Browsing
  layout: Alignment
  masked: boolean
  reducedMotion: boolean
}

export function Choices({ answer, browsing, layout, masked, reducedMotion }: Props) {
  const { t } = useLanguage()
  const { matches, activeIndex, canBrowse, setCursor } = answer.suggestions
  const { line, sizes } = layout
  const { list, fade, stretched, updateFade } = browsing

  return (
    <div
      className={`choices ${fade}`}
      ref={list}
      id="answers"
      role={masked ? 'list' : 'listbox'}
      aria-label={masked ? t.answer.maskedMatches : t.answer.suggestions}
      onScroll={updateFade}
    >
      {canBrowse && activeIndex >= 0 && (
        <motion.div
          className="choice-indicator"
          aria-hidden="true"
          initial={false}
          animate={{
            y: activeIndex * line,
            height: line,
            scaleY: stretched && !reducedMotion ? 1.07 : 1,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 520, damping: 34, mass: 0.62 }
          }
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
          distance={masked || activeIndex < 0 ? undefined : Math.abs(i - activeIndex)}
          point={setCursor}
          choose={answer.confirm}
        />
      ))}
      {!matches.length && <p className="empty">{t.answer.noSuggestion}</p>}
    </div>
  )
}
