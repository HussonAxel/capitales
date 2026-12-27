import type { ReactNode } from 'react'
import { accountsEnabled } from '../app/features'
import { AccountButton } from '../features/account/AccountButton'
import { ShortcutsButton } from '../features/shortcuts/ShortcutsButton'
import { SoundButton } from '../features/sound/SoundButton'
import { LanguagePicker } from './LanguagePicker'

interface Props {
  openAccount: () => void
  openShortcuts: () => void
  before?: ReactNode
  after?: ReactNode
}

export function HeaderActions({ openAccount, openShortcuts, before, after }: Props) {
  return (
    <div className="header-actions">
      {before}
      <div className="header-utilities">
        <LanguagePicker />
        <ShortcutsButton onClick={openShortcuts} />
        <SoundButton />
        {after}
      </div>
      {accountsEnabled && (
        <>
          <span className="header-divider" aria-hidden="true" />
          <AccountButton onClick={openAccount} />
        </>
      )}
    </div>
  )
}
