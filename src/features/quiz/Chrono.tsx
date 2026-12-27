import { useEffect, useState } from 'react'
import { Timer } from 'lucide-react'
import type { Game } from '../../game/quiz'
import { formatTime, runTime } from '../../game/speedrun'
import { useLanguage } from '../../i18n/LanguageProvider'

export function Chrono({ game }: { game: Game }) {
  const { t } = useLanguage()
  const [now, setNow] = useState(Date.now)
  const running = game.clock !== undefined && game.clock.endedAt === undefined

  useEffect(() => {
    if (!running) return
    const tick = () => setNow(Date.now())
    tick()
    const id = setInterval(tick, 100)
    return () => clearInterval(id)
  }, [running])

  return (
    <span
      className="chrono"
      role="timer"
      aria-label={t.speedrun.time}
      title={game.clock ? undefined : t.speedrun.waiting}
    >
      <Timer size={18} aria-hidden="true" />
      {formatTime(runTime(game, now), t.speedrun.decimal)}
    </span>
  )
}
