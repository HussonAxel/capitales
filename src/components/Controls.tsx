import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleQuestionMark,
  Earth,
  Flame,
  Keyboard,
  Layers,
  RotateCcw,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import {
  HotkeysProvider,
  useAppHotkeys,
  useFormatForAria,
  useFormatForDisplay,
  type DisplayHotkey,
} from '@tanstack/react-hotkeys'
import { idsIn, regions } from '../data/places'
import { sounds } from '../game/sounds'
import type { Game, Settings } from '../game/quiz'
import { languageNames, languages } from '../i18n/language'
import { useLanguage } from '../language'
import { useSession } from '../session'

// Le fond change à chaque réponse : les pétales suivent `currentColor`, seul le cœur garde sa couleur.
export function Brand() {
  return (
    <div className="brand">
      <svg viewBox="0 0 40 40" width="38" height="38" fill="currentColor" aria-hidden="true">
        <path
          fillOpacity={0.7}
          d="M16.71 12.05C14.87 7.62 17.32 6.03 20 0C22.68 6.03 25.13 7.62 23.29 12.05C24.52 9.1 26.65 10.43 31.17 8.83C29.57 13.35 30.9 15.48 27.95 16.71C32.38 14.87 33.97 17.32 40 20C33.97 22.68 32.38 25.13 27.95 23.29C30.9 24.52 29.57 26.65 31.17 31.17C26.65 29.57 24.52 30.9 23.29 27.95C25.13 32.38 22.68 33.97 20 40C17.32 33.97 14.87 32.38 16.71 27.95C15.48 30.9 13.35 29.57 8.83 31.17C10.43 26.65 9.1 24.52 12.05 23.29C7.62 25.13 6.03 22.68 0 20C6.03 17.32 7.62 14.87 12.05 16.71C9.1 15.48 10.43 13.35 8.83 8.83C13.35 10.43 15.48 9.1 16.71 12.05Z"
        />
        <path d="M20 20L16.71 12.05C14.87 7.62 17.32 6.03 20 0ZM20 20L23.29 12.05C24.52 9.1 26.65 10.43 31.17 8.83ZM20 20L27.95 16.71C32.38 14.87 33.97 17.32 40 20ZM20 20L27.95 23.29C30.9 24.52 29.57 26.65 31.17 31.17ZM20 20L23.29 27.95C25.13 32.38 22.68 33.97 20 40ZM20 20L16.71 27.95C15.48 30.9 13.35 29.57 8.83 31.17ZM20 20L12.05 23.29C7.62 25.13 6.03 22.68 0 20ZM20 20L12.05 16.71C9.1 15.48 10.43 13.35 8.83 8.83Z" />
        <circle cx="20" cy="20" r="5.9" fill="#ffda65" />
      </svg>
      Capitule
    </div>
  )
}

export function SoundButton() {
  const { t } = useLanguage()
  const enabled = useSyncExternalStore(sounds.subscribe, sounds.enabled, () => true)
  const hotkeys = useAppHotkeys()
  const formatForDisplay = useFormatForDisplay()
  const formatForAria = useFormatForAria()
  const binding = hotkeys['sound.toggle'].hotkey
  const hint = binding ? ` (${formatForDisplay(binding as DisplayHotkey)})` : ''

  return (
    <button
      type="button"
      className="icon-button sound-toggle"
      aria-label={t.header.sounds}
      title={(enabled ? t.header.mute : t.header.unmute) + hint}
      aria-pressed={enabled}
      aria-keyshortcuts={formatForAria(binding)}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => sounds.toggle()}
    >
      {enabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
    </button>
  )
}

export function ShortcutsButton({ onClick }: { onClick: () => void }) {
  const { t } = useLanguage()
  const hotkeys = useAppHotkeys()
  const formatForDisplay = useFormatForDisplay()
  const formatForAria = useFormatForAria()
  const binding = hotkeys['shortcuts.open'].hotkey
  const hint = binding ? ` (${formatForDisplay(binding as DisplayHotkey)})` : ''

  return (
    <button
      type="button"
      className="icon-button shortcuts-button"
      aria-label={t.shortcutsTitle}
      title={t.shortcutsTitle + hint}
      aria-keyshortcuts={formatForAria(binding)}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => {
        onClick()
        sounds.tap()
      }}
    >
      <Keyboard size={23} strokeWidth={1.75} />
    </button>
  )
}

export function AccountButton({ onClick }: { onClick: () => void }) {
  const { t } = useLanguage()
  const { user, streak } = useSession()

  return (
    <>
      {user && (
        <Link
          to="/stats"
          className="stats-pill"
          aria-label={t.statsAndMistakes}
          title={t.header.streak(streak?.current ?? 0)}
          onClick={() => sounds.tap()}
        >
          {(streak?.current ?? 0) > 0 ? (
            <>
              <Flame size={16} />
              <span>{t.header.shortStreak(streak!.current)}</span>
            </>
          ) : (
            <BarChart3 size={18} />
          )}
        </Link>
      )}
      <button
        type="button"
        className={`icon-button account-button ${user ? 'signed-in' : ''}`}
        aria-label={user ? t.header.account(user.name) : t.header.signedOut}
        title={user ? t.header.manageAccount(user.name) : t.account.optional}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          onClick()
          sounds.tap()
        }}
      >
        <User size={22} strokeWidth={1.8} />
      </button>
    </>
  )
}

interface Option<T> {
  value: T
  label: string
  hint?: string
  lang?: string
}

interface PickerProps<T extends string | number> {
  title: string
  value: T
  onChange: (choice: T) => void
  options: Option<T>[]
  children: ReactNode
  align?: 'left' | 'right' | 'center'
  className?: string
}

function Picker<T extends string | number>({
  title,
  value,
  options,
  onChange,
  children,
  align = 'right',
  className = '',
}: PickerProps<T>) {
  const [open, setOpen] = useState(false)
  const target = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const selected = options.findIndex((opt) => opt.value === value)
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
          setOpen(false)
          target.current?.focus()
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
        aria-label={`${title}, ${options[selected]?.label}`}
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
                setOpen(false)
                target.current?.focus()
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
        </div>
      )}
    </div>
  )
}

export function LanguagePicker() {
  const { language, setLanguage, t } = useLanguage()
  return (
    <Picker
      className="language"
      title={t.header.language}
      value={language}
      options={languages.map((lang) => ({ value: lang, label: languageNames[lang], lang }))}
      onChange={setLanguage}
    >
      <span>{language.toUpperCase()}</span>
    </Picker>
  )
}

export function Header({
  settings,
  change,
  help,
  shortcuts,
  account,
}: {
  settings: Settings
  change: (patch: Partial<Settings>) => void
  help: () => void
  shortcuts: () => void
  account: () => void
}) {
  const { t } = useLanguage()
  const { region, target, level } = settings
  const toCapital = target === 'capital'
  const levelChoices: Option<Settings['level']>[] = [
    { value: 'easy', label: t.levels.easy, hint: t.header.easyHint },
    { value: 'hard', label: t.levels.hard, hint: t.header.hardHint },
    { value: 'expert', label: t.levels.expert, hint: t.header.expertHint },
  ]
  return (
    <header className="top">
      <Brand />
      <nav className="controls" aria-label={t.header.settings}>
        <Picker
          title={t.header.direction}
          align="left"
          value={target}
          onChange={(target) => change({ target })}
          options={[
            { value: 'capital', label: t.countryToCapital },
            { value: 'country', label: t.capitalToCountry },
          ]}
        >
          <span className="direction">
            {toCapital ? t.country : t.capital} <ArrowRight size={17} />{' '}
            {toCapital ? t.capital : t.country}
          </span>
        </Picker>
        <Picker
          title={t.header.region}
          align="center"
          value={region}
          options={regions.map((value) => ({ value, label: t.regions[value] }))}
          onChange={(region) => change({ region })}
        >
          <Earth className="menu-icon" size={19} />
          {region === 'north' || region === 'south' ? (
            <>
              <span className="wide-label">{t.regions[region]}</span>
              <span className="narrow-label">
                {region === 'north' ? t.header.shortNorth : t.header.shortSouth}
              </span>
            </>
          ) : (
            <span>{t.regions[region]}</span>
          )}
        </Picker>
        <Picker
          title={t.header.level}
          value={level}
          options={levelChoices}
          onChange={(level) => change({ level })}
        >
          <svg
            className="menu-icon"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="1" y="12" width="4" height="6" rx="1" />
            <rect x="8" y="7" width="4" height="11" rx="1" opacity={level === 'easy' ? 0.4 : 1} />
            <rect
              x="15"
              y="2"
              width="4"
              height="16"
              rx="1"
              opacity={level !== 'expert' ? 0.4 : 1}
            />
          </svg>
          {level === 'expert' ? (
            <>
              <span className="full-level">{t.levels[level]}</span>
              <span className="short-level">{t.header.shortExpert}</span>
            </>
          ) : (
            <span>{t.levels[level]}</span>
          )}
        </Picker>
      </nav>
      <div className="header-actions">
        <LanguagePicker />
        <AccountButton onClick={account} />
        <ShortcutsButton onClick={shortcuts} />
        <SoundButton />
        <button
          className="icon-button help"
          type="button"
          aria-label={t.help.title}
          onClick={() => {
            help()
            sounds.tap()
          }}
        >
          <CircleQuestionMark size={26} strokeWidth={1.7} />
        </button>
      </div>
    </header>
  )
}

export function Progress({
  game,
  resize,
  restart,
}: {
  game: Game
  resize: (size: Settings['size']) => void
  restart: () => void
}) {
  const { t } = useLanguage()
  const { deck, settings, results, review } = game
  const total = deck.length
  const answered = new Set(results.map((r) => r.id))
  const waiting = Object.keys(game.pending).length
  const count = idsIn(settings.region).length
  const sizes: Option<Settings['size']>[] = [
    { value: 10, label: t.progress.questions(10) },
    ...(count > 20 ? [{ value: 20 as const, label: t.progress.questions(20) }] : []),
    { value: 'all', label: t.progress.fullRoundOf(count) },
  ]
  return (
    <footer className="progress-area">
      {review ? (
        <span className="review-label">{t.progress.review}</span>
      ) : (
        <Picker
          title={t.progress.size}
          align="left"
          value={settings.size}
          options={sizes}
          onChange={resize}
        >
          <Layers className="menu-icon" size={19} />
          <span>
            {settings.size === 'all' ? t.progress.fullRound : t.progress.roundOf(settings.size)}
          </span>
        </Picker>
      )}
      <div
        className="progress"
        role="progressbar"
        aria-label={t.progress.label}
        aria-valuenow={results.length}
        aria-valuetext={t.progress.value(results.length, total, waiting)}
        aria-valuemin={0}
        aria-valuemax={total}
      >
        {total <= 25 ? (
          deck.map((id, i) => (
            <span
              key={id}
              className={
                answered.has(id)
                  ? 'filled'
                  : i === game.index
                    ? 'current'
                    : Object.hasOwn(game.pending, id)
                      ? 'pending'
                      : ''
              }
            />
          ))
        ) : (
          <span>
            <span className="filled" style={{ width: `${(100 * results.length) / total}%` }} />
          </span>
        )}
      </div>
      <span className="counter" aria-live="polite">
        {results.length} <span>/ {total}</span>
        {waiting > 0 && (
          <span className="waiting" title={t.progress.waiting(waiting)}>
            {t.progress.waiting(waiting)}
          </span>
        )}
      </span>
      <button
        className="restart"
        type="button"
        aria-label={t.newRound}
        onClick={() => {
          restart()
          sounds.tap()
        }}
      >
        <RotateCcw size={19} /> <span>{t.newRound}</span>
      </button>
    </footer>
  )
}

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

export function Help({ close, openShortcuts }: { close: () => void; openShortcuts?: () => void }) {
  const { t } = useLanguage()
  return (
    <Modal title={t.help.title} close={close}>
      <p>{t.help.goal}</p>
      <p>{t.help.globe}</p>
      <div className="help-levels">
        <p>
          <strong>{t.levels.easy}</strong> {t.help.easy}
        </p>
        <p>
          <strong>{t.levels.hard}</strong> {t.help.hard}
        </p>
        <p>
          <strong>{t.levels.expert}</strong> {t.help.expert}
        </p>
      </div>
      <p>{t.help.answers}</p>
      <p>{t.help.skipping}</p>
      <div className="actions">
        {openShortcuts && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              sounds.tap()
              openShortcuts()
            }}
          >
            <Keyboard size={18} /> {t.shortcutsTitle}
          </button>
        )}
        <button type="button" className="primary" onClick={close}>
          {t.backToGame}
        </button>
      </div>
    </Modal>
  )
}
