import type { HotkeyPulses } from '../shortcuts/useHotkeyPulses'
import { useShortcut } from '../shortcuts/useShortcut'
import { sounds } from '../sound/sounds'
import type { QuizState } from './useQuiz'

export function useQuizHotkeys(quiz: QuizState, { pulse }: HotkeyPulses) {
  const { completed, done, canGoPrev, canSkip } = quiz
  const playing = !quiz.dialog && !done

  useShortcut('question.prev', () => quiz.go(-1), { enabled: playing && canGoPrev, pulse })
  useShortcut('question.next', () => (completed ? quiz.next() : quiz.go(1)), {
    enabled: playing && (completed || canSkip),
    pulse,
  })
  useShortcut('question.reveal', () => quiz.submit(null), {
    enabled: playing && !completed,
    pulse,
  })
  useShortcut('atlas.toggle', quiz.openMap, { enabled: playing, pulse })
  useShortcut('sound.toggle', () => void sounds.toggle(), { enabled: playing, pulse })
  useShortcut('shortcuts.open', quiz.openShortcuts, { enabled: playing, pulse })
}
