import { useEffect, useState } from 'react'
import {
  useCustomHotkeys,
  useHotkeyRecorder,
  type AppHotkeyId,
  type RegisteredAppHotkeyListItem,
} from '@tanstack/react-hotkeys'
import { RotateCcw, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { HotkeyKeycaps } from '../../components/Keycap'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'
import { hotkeyName, validateRecordedHotkey } from './hotkeys'

interface Props {
  item: RegisteredAppHotkeyListItem
  recording: boolean
  onStart: () => void
  onStop: () => void
  onCancelEscape: () => void
}

const appear = {
  initial: { opacity: 0, y: -3 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -3 },
  transition: { duration: 0.16 },
}

export function ShortcutRow({ item, recording, onStart, onStop, onCancelEscape }: Props) {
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
            <motion.p key="recording-hint" className="shortcut-hint" {...appear}>
              {t.shortcuts.recordingHint}
            </motion.p>
          )}
          {error && (
            <motion.p key="shortcut-error" className="shortcut-error" role="alert" {...appear}>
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
