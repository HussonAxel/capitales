import { Keyboard, PenLine, SkipForward, SlidersHorizontal } from 'lucide-react'
import { useSession } from '../../app/session'
import { Disclosure } from '../../components/Disclosure'
import { Modal } from '../../components/Modal'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'

const stepIcons = [SlidersHorizontal, PenLine, SkipForward]

export function Help({ close, openShortcuts }: { close: () => void; openShortcuts?: () => void }) {
  const { t } = useLanguage()
  const { level } = useSession().game.settings
  const { easy, hard, expert, speedrun, globe, names, territories } = t.help.topics

  function topic(
    title: string,
    { summary, points, keys }: { summary: string; points: string[]; keys?: string },
    initiallyOpen = false,
  ) {
    return (
      <Disclosure title={title} summary={summary} initiallyOpen={initiallyOpen}>
        <ul className="help-points">
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
          {keys && <li className="help-keys">{keys}</li>}
        </ul>
      </Disclosure>
    )
  }

  return (
    <Modal title={t.help.title} className="help-modal" close={close}>
      <p>{t.help.goal}</p>
      <ol className="help-steps">
        {t.help.steps.map(({ title, text }, i) => {
          const Icon = stepIcons[i]
          return (
            <li key={title}>
              <span className="help-icon" aria-hidden="true">
                <Icon size={19} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <section className="help-topics">
        <h3>{t.help.levels}</h3>
        {topic(t.levels.easy, easy, level === 'easy')}
        {topic(t.levels.hard, hard, level === 'hard')}
        {topic(t.levels.expert, expert, level === 'expert')}
        {topic(t.speedrun.name, speedrun)}
      </section>
      <section className="help-topics">
        <h3>{t.help.more}</h3>
        {topic(globe.title, globe)}
        {topic(names.title, names)}
        {topic(territories.title, territories)}
      </section>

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
