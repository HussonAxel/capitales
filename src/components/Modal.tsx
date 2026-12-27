import { useEffect, useId, useRef, type ReactNode } from 'react'
import { HotkeysProvider } from '@tanstack/react-hotkeys'
import { X } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageProvider'

export function Modal({
  className,
  title,
  children,
  close,
  shouldPreventCancel,
  exclusive = true,
}: {
  className?: string
  title: string
  children: ReactNode
  close: () => void
  shouldPreventCancel?: () => boolean
  exclusive?: boolean
}) {
  const { t } = useLanguage()
  const element = useRef<HTMLDialogElement>(null)
  const scopeId = useId()
  useEffect(() => {
    const dialog = element.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  const body = (
    <div className="modal-body">
      <div className="modal-header">
        <h2 id="modal-title">{title}</h2>
        <button type="button" className="icon-button" aria-label={t.close} onClick={close}>
          <X size={23} />
        </button>
      </div>
      {children}
    </div>
  )

  return (
    <dialog
      className={className}
      ref={element}
      onCancel={(event) => {
        if (shouldPreventCancel?.()) {
          event.preventDefault()
          return
        }
        close()
      }}
      aria-labelledby="modal-title"
      onClick={(event) => {
        if (event.target === element.current) close()
      }}
    >
      {exclusive ? (
        <HotkeysProvider scope={`modal-${scopeId}`} exclusive>
          {body}
        </HotkeysProvider>
      ) : (
        body
      )}
    </dialog>
  )
}
