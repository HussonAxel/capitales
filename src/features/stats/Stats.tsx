import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useAppHotkeys, useHotkey } from '@tanstack/react-hotkeys'
import { Effect } from 'effect'
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Download,
  Earth,
  Flame,
  RotateCcw,
  Target,
  Trash2,
  User,
} from 'lucide-react'
import { promptFor } from '../game/answers'
import { api } from '../game/api'
import { startGame } from '../game/quiz'
import { sounds } from '../game/sounds'
import { useLanguage } from '../language'
import { useSession } from '../session'
import type { TargetValue } from '../shared/schemas'
import { buildCalendarDays, formatLocalDate } from '../shared/stats'
import { AccountDialog } from './AccountDialog'
import { Atlas } from './Atlas'
import { AccountButton, Brand, LanguagePicker, ShortcutsButton, SoundButton } from './Controls'
import { ShortcutsDialog } from './ShortcutsDialog'

export function Stats() {
  const { t, directory } = useLanguage()
  const { game, setGame, user, authReady, stats, refreshStats } = useSession()
  const navigate = useNavigate()
  const [practiceTarget, setPracticeTarget] = useState<TargetValue>(game.settings.target)
  const [practiceSize, setPracticeSize] = useState<10 | 20 | 50>(10)
  const [showAccount, setShowAccount] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [atlasPlaceId, setAtlasPlaceId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [feedback, setFeedback] = useState<'practiceEmpty' | 'resetDone' | 'resetFailed' | null>(
    null,
  )
  const hotkeys = useAppHotkeys()
  const modalOpen = showAccount || showShortcuts || atlasPlaceId !== null

  useHotkey(
    hotkeys['sound.toggle'],
    () => {
      sounds.toggle()
    },
    { enabled: !modalOpen },
  )

  useHotkey(
    hotkeys['shortcuts.open'],
    () => {
      setShowShortcuts(true)
      sounds.tap()
    },
    { enabled: !modalOpen },
  )

  useEffect(() => {
    window.scrollTo(0, 0)
    if (user) void refreshStats()
  }, [user, refreshStats])

  const today = formatLocalDate()
  const calendar = useMemo(
    () => buildCalendarDays(stats?.dailyHistory ?? [], today, 35),
    [stats?.dailyHistory, today],
  )

  const filteredMistakes = useMemo(
    () => (stats?.recurringMistakes ?? []).filter((item) => item.target === practiceTarget),
    [stats?.recurringMistakes, practiceTarget],
  )

  async function launchRecurringPractice() {
    setBusy(true)
    setFeedback(null)
    const result = await Effect.runPromise(
      api
        .fetchPracticeDeck(practiceTarget, practiceSize)
        .pipe(Effect.catch(() => Effect.succeed(null))),
    )
    setBusy(false)
    if (!result || result.placeIds.length === 0) {
      setFeedback('practiceEmpty')
      return
    }
    setGame(
      startGame(
        {
          ...game.settings,
          target: practiceTarget,
          region: 'world',
        },
        [...result.placeIds],
      ),
    )
    sounds.select()
    void navigate({ to: '/' })
  }

  async function handleResetStats() {
    setBusy(true)
    setFeedback(null)
    const ok = await Effect.runPromise(
      api.resetStats().pipe(
        Effect.map((res) => res.ok),
        Effect.catch(() => Effect.succeed(false)),
      ),
    )
    setBusy(false)
    setConfirmReset(false)
    if (ok) {
      await refreshStats()
      sounds.tap()
      setFeedback('resetDone')
    } else {
      setFeedback('resetFailed')
    }
  }

  async function handleExport() {
    setBusy(true)
    const exported = await Effect.runPromise(
      api.exportAccountData().pipe(Effect.catch(() => Effect.succeed(null))),
    )
    setBusy(false)
    if (!exported) return
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = t.stats.exportFile(today)
    link.click()
    URL.revokeObjectURL(url)
    sounds.select()
  }

  const streakDays = stats?.streak.current ?? 0
  return (
    <div className="summary stats-page">
      <div className="summary-inner">
        <header className="top">
          <Link to="/" className="brand-link">
            <Brand />
          </Link>
          <div className="header-actions">
            <Link to="/" className="back-to-game">
              <ArrowLeft size={17} /> {t.backToGame}
            </Link>
            <LanguagePicker />
            <AccountButton onClick={() => setShowAccount(true)} />
            <ShortcutsButton onClick={() => setShowShortcuts(true)} />
            <SoundButton />
          </div>
        </header>

        <main>
          <div className="stats-hero">
            <div>
              <h1 id="stats-title" tabIndex={-1}>
                {t.stats.title}
              </h1>
              {user && <p className="stats-subtitle">{t.stats.savedFor(user.name)}</p>}
            </div>
          </div>

          {!authReady ? (
            <p className="stats-loading" role="status">
              {t.stats.loading}
            </p>
          ) : !user ? (
            <section className="stats-empty-card">
              <BarChart3 size={34} />
              <h2>{t.stats.signedOutTitle}</h2>
              <p>{t.stats.signedOutText}</p>
              <div className="actions">
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    sounds.tap()
                    setShowAccount(true)
                  }}
                >
                  <User size={18} /> {t.stats.signIn}
                </button>
                <Link to="/" className="secondary link-button">
                  <ArrowLeft size={18} /> {t.stats.continueWithout}
                </Link>
              </div>
            </section>
          ) : (
            <>
              <section className="kpi-grid" aria-label={t.stats.keyFigures}>
                <article className="kpi-card kpi-streak">
                  <span className="kpi-label">{t.stats.dailyStreak}</span>
                  <strong className="kpi-value">
                    <Flame size={34} /> {streakDays}
                    <small>{t.stats.dayUnit(streakDays)}</small>
                  </strong>
                  <p className="kpi-meta">
                    {t.stats.record(stats?.streak.longest ?? 0)} ·{' '}
                    <span className={stats?.streak.activeToday ? 'pill-ok' : 'pill-wait'}>
                      {stats?.streak.activeToday ? t.stats.doneToday : t.stats.toPlayToday}
                    </span>
                  </p>
                </article>

                <article className="kpi-card">
                  <span className="kpi-label">{t.stats.accuracy}</span>
                  <strong className="kpi-value">
                    {stats?.accuracyRate ?? 0}
                    <small>%</small>
                  </strong>
                  <p className="kpi-meta">
                    {t.stats.cleanAnswers(stats?.totalFirstTry ?? 0, stats?.totalAnswers ?? 0)}
                  </p>
                </article>

                <article className="kpi-card">
                  <span className="kpi-label">{t.stats.activeDays}</span>
                  <strong className="kpi-value">{stats?.streak.totalActiveDays ?? 0}</strong>
                  <p className="kpi-meta">
                    {stats?.streak.lastActiveDate
                      ? t.stats.lastActive(stats.streak.lastActiveDate)
                      : t.stats.neverPlayed}
                  </p>
                </article>

                <article className="kpi-card">
                  <span className="kpi-label">{t.stats.recurring}</span>
                  <strong className="kpi-value">{stats?.recurringMistakes.length ?? 0}</strong>
                  <p className="kpi-meta">
                    {t.stats.recurringSplit(
                      stats?.byTarget.capital.recurringCount ?? 0,
                      stats?.byTarget.country.recurringCount ?? 0,
                    )}
                  </p>
                </article>
              </section>

              <section className="stats-section" aria-label={t.stats.activityLabel}>
                <div className="stats-section-head">
                  <h2>{t.stats.activity}</h2>
                  <span className="calendar-legend" aria-hidden="true">
                    {t.stats.less} <i className="lvl-0" />
                    <i className="lvl-1" />
                    <i className="lvl-2" />
                    <i className="lvl-3" /> {t.stats.more}
                  </span>
                </div>
                <div className="calendar-grid">
                  {calendar.map((cell) => {
                    const level =
                      cell.total === 0 ? 0 : cell.total < 5 ? 1 : cell.total < 15 ? 2 : 3
                    return (
                      <div
                        key={cell.date}
                        className={`calendar-cell lvl-${level} ${cell.isToday ? 'today' : ''}`}
                        title={t.stats.dayDetail(cell.date, cell.total, cell.firstTry)}
                        aria-label={t.stats.dayLabel(cell.date, cell.total)}
                      />
                    )
                  })}
                </div>
              </section>

              <section className="practice-card" aria-label={t.stats.practiceLabel}>
                <div className="practice-copy">
                  <span className="practice-eyebrow">
                    <Target size={16} /> {t.stats.practiceEyebrow}
                  </span>
                  <h2>{t.stats.practiceTitle}</h2>
                  <p>{t.stats.practiceText}</p>
                </div>

                <div className="practice-controls">
                  <div className="segmented" role="group" aria-label={t.stats.practiceDirection}>
                    <button
                      type="button"
                      className={practiceTarget === 'capital' ? 'active' : ''}
                      onClick={() => {
                        setPracticeTarget('capital')
                        sounds.tap()
                      }}
                    >
                      {t.countryToCapital} ({stats?.byTarget.capital.recurringCount ?? 0})
                    </button>
                    <button
                      type="button"
                      className={practiceTarget === 'country' ? 'active' : ''}
                      onClick={() => {
                        setPracticeTarget('country')
                        sounds.tap()
                      }}
                    >
                      {t.capitalToCountry} ({stats?.byTarget.country.recurringCount ?? 0})
                    </button>
                  </div>

                  <div className="segmented" role="group" aria-label={t.stats.practiceSize}>
                    {([10, 20, 50] as const).map((size) => (
                      <button
                        key={size}
                        type="button"
                        className={practiceSize === size ? 'active' : ''}
                        onClick={() => {
                          setPracticeSize(size)
                          sounds.tap()
                        }}
                      >
                        {size === 50 ? t.stats.practiceAll : t.progress.questions(size)}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="primary practice-launch"
                    disabled={busy || filteredMistakes.length === 0}
                    onClick={launchRecurringPractice}
                  >
                    <RotateCcw size={18} />
                    {t.stats.practiceStart(Math.min(practiceSize, filteredMistakes.length))}
                  </button>
                </div>
                {feedback && (
                  <p className="stats-feedback" role="status">
                    {t.stats[feedback]}
                  </p>
                )}
              </section>

              <section className="stats-section" aria-label={t.stats.mistakesLabel}>
                <h2>
                  {t.stats.recurring} —{' '}
                  {practiceTarget === 'capital' ? t.countryToCapital : t.capitalToCountry}
                </h2>
                {filteredMistakes.length === 0 ? (
                  <p className="stats-none">{t.stats.noMistakes}</p>
                ) : (
                  <div className="mistakes-list">
                    {filteredMistakes.map((item) => {
                      const place = directory.byId[item.placeId]
                      if (!place) return null
                      const mastery = Math.round((item.firstTryCount / item.totalSeen) * 100)
                      return (
                        <div key={`${item.target}-${item.placeId}`} className="result mistake-row">
                          <div className="result-pair">
                            <span>{promptFor(item.target, place)}</span>
                            <ArrowRight size={18} />
                            <strong>{place[item.target]}</strong>
                          </div>
                          <div className="status mistake-status">
                            <span className="mistake-pill">
                              {t.stats.mistakes(item.mistakeCount)}
                            </span>
                            {item.revealCount > 0 && (
                              <span className="reveal-pill">
                                {t.stats.revealed(item.revealCount)}
                              </span>
                            )}
                            <span className="mastery-meta">{t.stats.mastery(mastery)}</span>
                            <button
                              type="button"
                              className="show-place"
                              aria-label={t.locate(place.country)}
                              onClick={() => {
                                sounds.tap()
                                setAtlasPlaceId(place.id)
                              }}
                            >
                              <Earth size={17} /> {t.map}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              <section className="stats-data-actions" aria-label={t.stats.dataLabel}>
                <button type="button" className="secondary" disabled={busy} onClick={handleExport}>
                  <Download size={17} /> {t.stats.export}
                </button>
                {!confirmReset ? (
                  <button
                    type="button"
                    className="secondary"
                    disabled={busy || (stats?.totalAnswers ?? 0) === 0}
                    onClick={() => setConfirmReset(true)}
                  >
                    <Trash2 size={17} /> {t.stats.reset}
                  </button>
                ) : (
                  <div className="inline-confirm">
                    <span>{t.stats.resetQuestion}</span>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setConfirmReset(false)}
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      className="danger-button"
                      disabled={busy}
                      onClick={handleResetStats}
                    >
                      {t.stats.confirm}
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
        </main>

        {atlasPlaceId && directory.byId[atlasPlaceId] && (
          <Atlas place={directory.byId[atlasPlaceId]} close={() => setAtlasPlaceId(null)} />
        )}
        {showAccount && <AccountDialog close={() => setShowAccount(false)} />}
        {showShortcuts && <ShortcutsDialog close={() => setShowShortcuts(false)} />}
      </div>
    </div>
  )
}
