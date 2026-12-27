import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleQuestionMark,
  Earth,
  Layers,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { inRegion, regions, type Region } from '../data/places'
import { sounds } from '../game/sounds'
import { levels, type Game, type Settings } from '../game/quiz'

export function Brand() {
  return (
    <div className="brand">
      <svg
        viewBox="0 0 40 40"
        width="38"
        height="38"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.15"
        aria-hidden="true"
      >
        <g transform="rotate(32 20 20)">
          <circle cx="20" cy="20" r="18" />
          <ellipse cx="20" cy="20" rx="8.6" ry="18" />
          <path d="M2 20h36M5 10q15 5 30 0M5 30q15-5 30 0" />
        </g>
      </svg>
      Méridien
    </div>
  )
}

export function SoundButton() {
  const [enabled, setEnabled] = useState(sounds.enabled)

  return (
    <button
      type="button"
      className="icon-button sound-toggle"
      aria-label="Sons du jeu"
      title={enabled ? 'Couper le son' : 'Activer le son'}
      aria-pressed={enabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => setEnabled(sounds.toggle())}
    >
      {enabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
    </button>
  )
}

interface Option<T> {
  value: T
  label: string
  hint?: string
}

interface PickerProps<T extends string | number> {
  title: string
  value: T
  onChange: (choice: T) => void
  options: Option<T>[]
  children: ReactNode
  align?: 'left' | 'right' | 'center'
}

function Picker<T extends string | number>({
  title,
  value,
  options,
  onChange,
  children,
  align = 'right',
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
      className={`picker align-${align}`}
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
              <span>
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

const regionChoices = (Object.keys(regions) as Region[]).map((region) => ({
  value: region,
  label: regions[region],
}))
const levelChoices: Option<Settings['level']>[] = [
  { value: 'easy', label: levels.easy, hint: 'Liste complète et saisie assistée' },
  { value: 'hard', label: levels.hard, hint: 'Lettres non saisies brouillées' },
  { value: 'expert', label: levels.expert, hint: 'Aucune suggestion' },
]

export function Header({
  settings,
  change,
  help,
}: {
  settings: Settings
  change: (patch: Partial<Settings>) => void
  help: () => void
}) {
  const { region, target, level } = settings
  const toCapital = target === 'capital'
  return (
    <header className="top">
      <Brand />
      <nav className="controls" aria-label="Réglages de la partie">
        <Picker
          title="Sens"
          align="left"
          value={target}
          onChange={(target) => change({ target })}
          options={[
            { value: 'capital', label: 'Pays → Capitale' },
            { value: 'country', label: 'Capitale → Pays' },
          ]}
        >
          <span className="direction">
            {toCapital ? 'Pays' : 'Capitale'} <ArrowRight size={17} />{' '}
            {toCapital ? 'Capitale' : 'Pays'}
          </span>
        </Picker>
        <Picker
          title="Zone"
          align="center"
          value={region}
          options={regionChoices}
          onChange={(region) => change({ region })}
        >
          <Earth className="menu-icon" size={19} />
          {region === 'north' || region === 'south' ? (
            <>
              <span className="wide-label">{regions[region]}</span>
              <span className="narrow-label">{region === 'north' ? 'Am. Nord' : 'Am. Sud'}</span>
            </>
          ) : (
            <span>{regions[region]}</span>
          )}
        </Picker>
        <Picker
          title="Difficulté"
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
              <span className="full-level">{levels[level]}</span>
              <span className="short-level">Extra</span>
            </>
          ) : (
            <span>{levels[level]}</span>
          )}
        </Picker>
      </nav>
      <div className="header-actions">
        <SoundButton />
        <button
          className="icon-button help"
          type="button"
          aria-label="Comment jouer ?"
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
  const { deck, settings, results, review } = game
  const total = deck.length
  const answered = new Set(results.map((r) => r.id))
  const waiting = Object.keys(game.pending).length
  const count = inRegion(settings.region).length
  const sizes: Option<Settings['size']>[] = [
    { value: 10, label: '10 questions' },
    ...(count > 20 ? [{ value: 20 as const, label: '20 questions' }] : []),
    { value: 'all', label: `Série complète (${count})` },
  ]
  return (
    <footer className="progress-area">
      {review ? (
        <span className="review-label">Révision</span>
      ) : (
        <Picker
          title="Longueur de la série"
          align="left"
          value={settings.size}
          options={sizes}
          onChange={resize}
        >
          <Layers className="menu-icon" size={19} />
          <span>{settings.size === 'all' ? 'Série complète' : `Série de ${settings.size}`}</span>
        </Picker>
      )}
      <div
        className="progress"
        role="progressbar"
        aria-label="Questions terminées"
        aria-valuenow={results.length}
        aria-valuetext={`${results.length} sur ${total}, ${waiting} en attente`}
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
          <span className="waiting" title={`${waiting} en attente`}>
            {waiting} en attente
          </span>
        )}
      </span>
      <button
        className="restart"
        type="button"
        aria-label="Nouvelle série"
        onClick={() => {
          restart()
          sounds.tap()
        }}
      >
        <RotateCcw size={19} /> <span>Nouvelle série</span>
      </button>
    </footer>
  )
}

export function Modal({
  className,
  title,
  children,
  close,
}: {
  className?: string
  title: string
  children: ReactNode
  close: () => void
}) {
  const element = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = element.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className={className}
      ref={element}
      onCancel={close}
      aria-labelledby="modal-title"
      onClick={(event) => {
        if (event.target === element.current) close()
      }}
    >
      <div className="modal-body">
        <div className="modal-header">
          <h2 id="modal-title">{title}</h2>
          <button type="button" className="icon-button" aria-label="Fermer" onClick={close}>
            <X size={23} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Help({ close }: { close: () => void }) {
  return (
    <Modal title="Comment jouer ?" close={close}>
      <p>
        Associe chaque pays à sa capitale, ou inverse le sens du jeu. Choisis une zone et la
        longueur de ta série.
      </p>
      <p>
        Fais tourner le globe en glissant, agrandis-le d’un clic et zoome à la molette ou avec deux
        doigts. Le pays est en jaune, le point indique la ville. En extra difficile, ces repères
        apparaissent après la correction.
      </p>
      <div className="help-levels">
        <p>
          <strong>Facile</strong> Clique sur un nom ou utilise les flèches ↑ ↓ puis Entrée. La
          touche Tab complète ta saisie.
        </p>
        <p>
          <strong>Difficile</strong> Les lettres saisies restent lisibles. Avec « pa », tu peux voir
          « PaT#7 » ou « v4Qpa%L ». Écris le nom entier pour valider.
        </p>
        <p>
          <strong>Extra difficile</strong> Écris ta réponse de mémoire, sans liste.
        </p>
      </div>
      <p>
        La liste affiche les noms français. Tu peux aussi valider une variante connue avec Entrée,
        même sans suggestion. Les accents, espaces et traits d’union sont facultatifs.
      </p>
      <p>
        « Passer » garde la question pour la fin, sans pénalité. « Retour » reprend la précédente
        encore en attente. Ta série est enregistrée dans ce navigateur.
      </p>
      <button type="button" className="primary" onClick={close}>
        Retour au jeu
      </button>
    </Modal>
  )
}
