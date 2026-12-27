import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  HotkeysProvider,
  useAppHotkeyList,
  useAppHotkeys,
  useCustomHotkeys,
  useHotkey,
  useHotkeyRecorder,
  type AppHotkeyId,
  type RegisteredAppHotkeyListItem,
} from '@tanstack/react-hotkeys'
import { Keyboard, RotateCcw, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import {
  hotkeyGroups,
  hotkeyName,
  validateRecordedHotkey,
  type HotkeyGroup,
  type MeridienHotkeyMeta,
} from '../game/hotkeys'
import { sounds } from '../game/sounds'
import { useLanguage } from '../language'
import { Modal } from './Controls'
import { HotkeyKeycaps, Keycap } from './Keycap'

function ShortcutRow({
  item,
  recording,
  onStart,
  onStop,
  onCancelEscape,
}: {
  item: RegisteredAppHotkeyListItem
  recording: boolean
  onStart: () => void
  onStop: () => void
  onCancelEscape: () => void
}) {
  const { t } = useLanguage()
  const { appHotkey, isCustom } = item
  const id = appHotkey.id as AppHotkeyId
  const { name, description } = t.shortcuts.hotkeys[id]
  const { findConflicts, setCustomHotkey, resetCustomHotkey } = useCustomHotkeys()
  const [error, setError] = useState<string | null>(null)

  const recorder = useHotkeyRecorder({
    maxSteps: 1,
    recordTab: id === 'answer.complete',
    validate: (hotkey, context) =>
      validateRecordedHotkey(id, hotkey, context, findConflicts, t.shortcuts),
    onRecord: (hotkey, context) => {
      const [conflict] = setCustomHotkey(id, hotkey, context)
      if (conflict) {
        sounds.wrong()
        setError(t.shortcuts.conflict(hotkeyName(conflict, t.shortcuts)))
        return
      }
      setError(null)
      sounds.select()
      onStop()
    },
    onReject: (rejection) => {
      sounds.wrong()
      setError(rejection.message ?? t.shortcuts.invalid)
    },
    onClear: () => {
      setCustomHotkey(id, null)
      setError(null)
      sounds.tap()
      onStop()
    },
    onCancel: () => {
      setError(null)
      onCancelEscape()
      onStop()
    },
  })

  useEffect(() => {
    if (!recording && recorder.isRecording) {
      recorder.stopRecording()
      setError(null)
    }
  }, [recording, recorder])

  const active = recording && recorder.isRecording

  return (
    <div className={`shortcut-row ${active ? 'recording' : ''}`}>
      <div className="shortcut-copy">
        <div className="shortcut-name">
          <span>{name}</span>
          {isCustom && <span className="shortcut-badge">{t.shortcuts.changed}</span>}
        </div>
        <p className="shortcut-desc">{description}</p>
        <AnimatePresence initial={false}>
          {active && (
            <motion.p
              key="recording-hint"
              className="shortcut-hint"
              initial={{ opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.16 }}
            >
              {t.shortcuts.recordingHint}
            </motion.p>
          )}
          {error && (
            <motion.p
              key="shortcut-error"
              className="shortcut-error"
              role="alert"
              initial={{ opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.16 }}
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <div className="shortcut-controls">
        <button
          type="button"
          className={`shortcut-trigger ${active ? 'active' : ''} ${!appHotkey.hotkey ? 'unbound' : ''}`}
          aria-label={t.shortcuts.edit(name)}
          aria-pressed={active}
          onClick={() => {
            sounds.tap()
            if (active) {
              recorder.cancelRecording()
            } else {
              setError(null)
              onStart()
              recorder.startRecording()
            }
          }}
        >
          {active ? (
            <span className="recording-pill">
              <span className="recording-dot" aria-hidden="true" />
              {t.shortcuts.recording}
            </span>
          ) : (
            <HotkeyKeycaps
              binding={appHotkey.hotkey}
              fallback={t.shortcuts.unassigned}
              className="light"
            />
          )}
        </button>
        {active ? (
          <button
            type="button"
            className="shortcut-mini"
            aria-label={t.shortcuts.cancelRecording}
            title={t.cancel}
            onClick={() => {
              sounds.tap()
              recorder.cancelRecording()
            }}
          >
            <X size={16} />
          </button>
        ) : (
          isCustom && (
            <button
              type="button"
              className="shortcut-mini"
              aria-label={t.shortcuts.reset(name)}
              title={t.shortcuts.resetHint}
              onClick={() => {
                resetCustomHotkey(id)
                setError(null)
                sounds.tap()
              }}
            >
              <RotateCcw size={15} />
            </button>
          )
        )}
      </div>
    </div>
  )
}

function ShortcutsBody({
  close,
  recordingId,
  setRecordingId,
  onCancelEscape,
}: {
  close: () => void
  recordingId: AppHotkeyId | null
  setRecordingId: (id: AppHotkeyId | null) => void
  onCancelEscape: () => void
}) {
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
        <section className="shortcuts-group shortcuts-globe" aria-label={t.globe.label}>
          <h3>{t.shortcuts.globe}</h3>
          <div className="globe-shortcuts-grid">
            <span>
              <span className="keycap-group light">
                <Keycap label="←" />
                <Keycap label="↑" />
                <Keycap label="↓" />
                <Keycap label="→" />
              </span>
              {t.shortcuts.rotate}
            </span>
            <span>
              <span className="keycap-group light">
                <Keycap label="+" />
                <Keycap label="−" />
              </span>
              {t.shortcuts.zoom}
            </span>
            <span>
              <span className="keycap-group light">
                <Keycap label={t.shortcuts.home} />
              </span>
              {t.globe.recenter}
            </span>
          </div>
        </section>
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

export function ShortcutsDialog({ close }: { close: () => void }) {
  const { t } = useLanguage()
  const scopeId = useId()
  const [recordingId, setRecordingId] = useState<AppHotkeyId | null>(null)
  const recordingRef = useRef<AppHotkeyId | null>(null)
  const escapedAt = useRef(0)

  const updateRecording = useCallback((id: AppHotkeyId | null) => {
    recordingRef.current = id
    setRecordingId(id)
  }, [])

  const shouldPreventCancel = useCallback(
    () => recordingRef.current !== null || performance.now() - escapedAt.current < 160,
    [],
  )

  return (
    <Modal
      title={t.shortcutsTitle}
      className="shortcuts-modal"
      close={close}
      shouldPreventCancel={shouldPreventCancel}
      exclusive={false}
    >
      <HotkeysProvider scope={`shortcuts-${scopeId}`} exclusive>
        <ShortcutsBody
          close={close}
          recordingId={recordingId}
          setRecordingId={updateRecording}
          onCancelEscape={() => {
            escapedAt.current = performance.now()
          }}
        />
      </HotkeysProvider>
    </Modal>
  )
}
