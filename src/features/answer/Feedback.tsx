import { Check, Eye, Flame } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'

interface Props {
  correct: boolean
  streak: number
  note?: string
  // La question sera reposée plus loin dans la série.
  returning: boolean
}

export function Feedback({ correct, streak, note, returning }: Props) {
  const { t } = useLanguage()
  return (
    <div className="feedback">
      <div>
        {correct ? (
          <>
            <Check className="success-check" /> {t.answer.correct}
            {streak > 1 && (
              <span className="streak">
                <Flame size={18} />
                {t.answer.streak(streak)}
              </span>
            )}
          </>
        ) : (
          <>
            <Eye /> {t.answerRevealed}
          </>
        )}
      </div>
      {note && <p>{note}</p>}
      {returning && <p>{t.hints.returning}</p>}
    </div>
  )
}
