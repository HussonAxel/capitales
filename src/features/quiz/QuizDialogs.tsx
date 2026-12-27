import type { Place } from '../../data/places'
import { AccountDialog } from '../account/AccountDialog'
import { Atlas } from '../atlas/Atlas'
import { ShortcutsDialog } from '../shortcuts/ShortcutsDialog'
import { accountsEnabled } from '../../app/features'
import { Help } from './Help'
import { ReplaceDialog } from './ReplaceDialog'
import type { QuizState } from './useQuiz'

interface Props {
  quiz: QuizState
  place?: Place
  alternative?: string
}

export function QuizDialogs({ quiz, place, alternative }: Props) {
  const { dialog, setDialog, game } = quiz
  const close = () => setDialog(null)

  if (!dialog) return null
  if (typeof dialog === 'object') {
    return (
      <ReplaceDialog
        done={game.results.length}
        total={game.deck.length}
        cancel={close}
        confirm={() => quiz.start(dialog)}
      />
    )
  }
  switch (dialog) {
    case 'help':
      return <Help close={close} openShortcuts={() => setDialog('shortcuts')} />
    case 'shortcuts':
      return <ShortcutsDialog close={close} />
    case 'account':
      return accountsEnabled ? <AccountDialog close={close} /> : null
    case 'atlas':
      return (
        <Atlas
          place={place}
          alternative={alternative}
          hidden={quiz.completed ? undefined : game.settings.target}
          close={close}
        />
      )
  }
}
