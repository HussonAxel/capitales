import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Effect } from 'effect'
import { RotateCcw, Target } from 'lucide-react'
import { useSession } from '../../app/session'
import { placeById } from '../../data/places'
import { startGame } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { TargetValue } from '../../shared/schemas'
import { api } from '../account/api'
import { sounds } from '../sound/sounds'

interface SegmentedProps<T> {
  label: string
  value: T
  options: { value: T; label: string }[]
  change: (value: T) => void
}

function Segmented<T extends string | number>({
  label,
  value,
  options,
  change,
}: SegmentedProps<T>) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? 'active' : ''}
          onClick={() => {
            change(option.value)
            sounds.tap()
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

interface Props {
  target: TargetValue
  setTarget: (target: TargetValue) => void
  available: number
}

const sizes = [10, 20, 50] as const

// Une série faite des erreurs qui reviennent.
export function Practice({ target, setTarget, available }: Props) {
  const { t } = useLanguage()
  const { game, setGame, stats } = useSession()
  const navigate = useNavigate()
  const [size, setSize] = useState<(typeof sizes)[number]>(10)
  const [busy, setBusy] = useState(false)
  const [empty, setEmpty] = useState(false)
  const count = (value: TargetValue) => stats?.byTarget[value].recurringCount ?? 0

  async function launch() {
    setBusy(true)
    setEmpty(false)
    const deck = await Effect.runPromise(
      api.fetchPracticeDeck(target, size).pipe(Effect.catch(() => Effect.succeed(null))),
    )
    setBusy(false)
    if (!deck?.placeIds.length) return setEmpty(true)
    // Une erreur sur un territoire se révise même si le réglage les écarte.
    const unOnly = game.settings.unOnly && !deck.placeIds.some((id) => placeById[id].territory)
    setGame(startGame({ ...game.settings, target, region: 'world', unOnly }, [...deck.placeIds]))
    sounds.select()
    void navigate({ to: '/' })
  }

  return (
    <section className="practice-card" aria-label={t.stats.practiceLabel}>
      <div className="practice-copy">
        <span className="practice-eyebrow">
          <Target size={16} /> {t.stats.practiceEyebrow}
        </span>
        <h2>{t.stats.practiceTitle}</h2>
        <p>{t.stats.practiceText}</p>
      </div>
      <div className="practice-controls">
        <Segmented
          label={t.stats.practiceDirection}
          value={target}
          change={setTarget}
          options={[
            { value: 'capital', label: `${t.countryToCapital} (${count('capital')})` },
            { value: 'country', label: `${t.capitalToCountry} (${count('country')})` },
          ]}
        />
        <Segmented
          label={t.stats.practiceSize}
          value={size}
          change={setSize}
          options={sizes.map((value) => ({
            value,
            label: value === 50 ? t.stats.practiceAll : t.progress.questions(value),
          }))}
        />
        <button
          type="button"
          className="primary practice-launch"
          disabled={busy || !available}
          onClick={launch}
        >
          <RotateCcw size={18} />
          {t.stats.practiceStart(Math.min(size, available))}
        </button>
      </div>
      {empty && (
        <p className="stats-feedback" role="status">
          {t.stats.practiceEmpty}
        </p>
      )}
    </section>
  )
}
