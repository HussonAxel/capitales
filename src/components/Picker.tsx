import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { sounds } from '../features/sound/sounds'

export interface Option<T> {
  value: T
  label: string
  hint?: string
  lang?: string
}

// Un réglage à part, qui se combine avec le choix du menu.
interface Toggle {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

interface PickerProps<T extends string | number> {
  title: string
  value: T
  onChange: (choice: T) => void
  options: Option<T>[]
  toggle?: Toggle
  children: ReactNode
  align?: 'left' | 'right' | 'center'
  className?: string
}

export function Picker<T extends string | number>({
  title,
  value,
  options,
  onChange,
  toggle,
  children,
  align = 'right',
  className = '',
}: PickerProps<T>) {
  const [open, setOpen] = useState(false)
  const target = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const selected = options.findIndex((opt) => opt.value === value)
  function close() {
    setOpen(false)
    target.current?.focus()
  }
  function focus(index: number) {
    popup.current?.querySelectorAll('button')[index]?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!open) return
    focus(selected)
    function closeOutside(event: PointerEvent) {
      if (!(event.target instanceof Node)) return
      if (!target.current?.parentElement?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open, selected])

  return (
    <div
      className={`picker align-${align} ${className}`}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(e) => {
        if (!open) return
        if (e.key === 'Escape') {
          close()
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault()
          const buttons = Array.from(popup.current!.querySelectorAll('button'))
          const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
          focus((i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length)
        }
      }}
    >
      <button
        ref={target}
        className="picker-trigger"
        type="button"
        aria-expanded={open}
        aria-label={[title, options[selected]?.label, toggle?.checked && toggle.label]
          .filter(Boolean)
          .join(', ')}
        aria-haspopup="menu"
        onClick={() => {
          setOpen(!open)
          sounds.tap()
        }}
      >
        {children}
        <ChevronDown className="chevron" size={16} />
      </button>
      {open && (
        <div ref={popup} className="menu" role="menu" aria-label={title}>
          <div className="menu-title">{title}</div>
          {options.map((opt) => (
            <button
              type="button"
              key={opt.value}
              role="menuitemradio"
              aria-checked={value === opt.value}
              tabIndex={value === opt.value ? 0 : -1}
              onClick={() => {
                close()
                if (opt.value !== value) onChange(opt.value)
                sounds.select()
              }}
            >
              <span lang={opt.lang}>
                {opt.label}
                {opt.hint && <small>{opt.hint}</small>}
              </span>
              {value === opt.value && <Check size={18} />}
            </button>
          ))}
          {toggle && (
            <>
              <div className="menu-separator" role="separator" />
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={toggle.checked}
                tabIndex={-1}
                onClick={() => {
                  close()
                  toggle.onChange(!toggle.checked)
                  sounds.select()
                }}
              >
                <span>
                  {toggle.label}
                  {toggle.hint && <small>{toggle.hint}</small>}
                </span>
                {toggle.checked && <Check size={18} />}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
