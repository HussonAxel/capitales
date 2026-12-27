import { useMemo } from 'react'
import {
  useAppHotkeyList,
  useAppHotkeys,
  useCustomHotkeys,
  useHotkey,
  type AppHotkeyId,
  type RegisteredAppHotkeyListItem,
} from '@tanstack/react-hotkeys'
import { Keyboard, RotateCcw } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'
import { GlobeShortcuts } from './GlobeShortcuts'
import { hotkeyGroups, type HotkeyGroup, type MeridienHotkeyMeta } from './hotkeys'
import { ShortcutRow } from './ShortcutRow'

interface Props {
  close: () => void
  recordingId: AppHotkeyId | null
  setRecordingId: (id: AppHotkeyId | null) => void
  onCancelEscape: () => void
}

export function ShortcutsBody({ close, recordingId, setRecordingId, onCancelEscape }: Props) {
  const { t } = useLanguage()
  const items = useAppHotkeyList()
  const hotkeys = useAppHotkeys()
  const { customHotkeys, resetCustomHotkeys } = useCustomHotkeys()
  const hasCustom = Object.keys(customHotkeys).length > 0

  useHotkey(hotkeys['shortcuts.open'], close, {
    enabled: recordingId === null,
  })

  const grouped = useMemo(() => {
    const groups = new Map<HotkeyGroup, RegisteredAppHotkeyListItem[]>()
    for (const group of hotkeyGroups) groups.set(group, [])
    for (const item of items) {
      const group = (item.appHotkey.meta as MeridienHotkeyMeta | undefined)?.group ?? 'interface'
      groups.get(group)?.push(item)
    }
    return hotkeyGroups
      .map((group) => ({ group, items: groups.get(group) ?? [] }))
      .filter((section) => section.items.length > 0)
  }, [items])

  return (
    <>
      <p className="shortcuts-intro">{t.shortcuts.intro}</p>
      <div className="shortcuts-list">
        {grouped.map(({ group, items: sectionItems }) => (
          <section key={group} className="shortcuts-group" aria-label={t.shortcuts.groups[group]}>
            <h3>{t.shortcuts.groups[group]}</h3>
            {sectionItems.map((item) => {
              const id = item.appHotkey.id as AppHotkeyId
              return (
                <ShortcutRow
                  key={id}
                  item={item}
                  recording={recordingId === id}
                  onStart={() => setRecordingId(id)}
                  onStop={() => setRecordingId(null)}
                  onCancelEscape={onCancelEscape}
                />
              )
            })}
          </section>
        ))}
        <GlobeShortcuts />
      </div>
      <div className="actions shortcuts-footer">
        {hasCustom && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setRecordingId(null)
              resetCustomHotkeys()
              sounds.tap()
            }}
          >
            <RotateCcw size={17} /> {t.shortcuts.resetAll}
          </button>
        )}
        <button type="button" className="primary" onClick={close}>
          <Keyboard size={18} /> {t.backToGame}
        </button>
      </div>
    </>
  )
}
