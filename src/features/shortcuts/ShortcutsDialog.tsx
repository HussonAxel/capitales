import { useCallback, useId, useRef, useState } from 'react'
import { HotkeysProvider, type AppHotkeyId } from '@tanstack/react-hotkeys'
import { Modal } from '../../components/Modal'
import { useLanguage } from '../../i18n/LanguageProvider'
import { ShortcutsBody } from './ShortcutsBody'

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
