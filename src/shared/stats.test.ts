import { describe, expect, it } from 'vitest'
import {
  buildCalendarDays,
  computeDailyStreak,
  computeMistakePriority,
  isValidCalendarDate,
  isWithinAllowedDateWindow,
  selectRecurringPracticeDeck,
} from './stats.ts'

describe('streaks quotidiens et statistiques', () => {
  it('valide les dates calendaires réelles et la fenêtre anti-triche ±1 jour', () => {
    expect(isValidCalendarDate('2026-12-27')).toBe(true)
    expect(isValidCalendarDate('2024-02-29')).toBe(true)
    expect(isValidCalendarDate('2025-02-29')).toBe(false)
    expect(isValidCalendarDate('2026-02-30')).toBe(false)
    expect(isValidCalendarDate('2026-13-01')).toBe(false)
    expect(isValidCalendarDate('not-a-date')).toBe(false)

    const now = new Date('2026-12-27T14:00:00Z')
    expect(isWithinAllowedDateWindow('2026-12-26', now)).toBe(true)
    expect(isWithinAllowedDateWindow('2026-12-27', now)).toBe(true)
    expect(isWithinAllowedDateWindow('2026-12-28', now)).toBe(true)
    expect(isWithinAllowedDateWindow('2026-12-25', now)).toBe(false)
    expect(isWithinAllowedDateWindow('2026-12-29', now)).toBe(false)
    expect(isWithinAllowedDateWindow('2099-01-01', now)).toBe(false)
  })

  it('calcule correctement les streaks quotidiens, records et ruptures', () => {
    expect(computeDailyStreak([], '2026-12-27')).toEqual({
      current: 0,
      longest: 0,
      activeToday: false,
      lastActiveDate: null,
      totalActiveDays: 0,
    })

    // Série en cours incluant aujourd’hui + record passé plus long
    const streak = computeDailyStreak(
      [
        '2026-12-01',
        '2026-12-02',
        '2026-12-03',
        '2026-12-04',
        '2026-12-25',
        '2026-12-26',
        '2026-12-27',
        '2026-12-27', // doublon ignoré
      ],
      '2026-12-27',
    )
    expect(streak).toEqual({
      current: 3,
      longest: 4,
      activeToday: true,
      lastActiveDate: '2026-12-27',
      totalActiveDays: 7,
    })

    // Actif hier mais pas encore aujourd’hui : le streak reste vivant
    const pendingToday = computeDailyStreak(['2026-12-25', '2026-12-26'], '2026-12-27')
    expect(pendingToday.current).toBe(2)
    expect(pendingToday.activeToday).toBe(false)

    // 2 jours sans jouer : le streak courant retombe à 0 mais le record reste
    const broken = computeDailyStreak(['2026-12-23', '2026-12-24', '2026-12-25'], '2026-12-27')
    expect(broken.current).toBe(0)
    expect(broken.longest).toBe(3)

    // Changement d’année et année bissextile
    expect(
      computeDailyStreak(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01').current,
    ).toBe(3)
    expect(
      computeDailyStreak(['2024-02-28', '2024-02-29', '2024-03-01'], '2024-03-01').current,
    ).toBe(3)
  })

  it('classe les erreurs récurrentes et décroît leur priorité après maîtrise', () => {
    const now = Date.UTC(2026, 11, 27, 12, 0, 0)
    const hardFresh = computeMistakePriority(
      {
        totalSeen: 4,
        mistakeCount: 3,
        revealCount: 2,
        wrongAttempts: 5,
        consecutiveClean: 0,
        lastMissedAt: now - 3_600_000,
      },
      now,
    )
    const mastered = computeMistakePriority(
      {
        totalSeen: 6,
        mistakeCount: 3,
        revealCount: 2,
        wrongAttempts: 5,
        consecutiveClean: 3,
        lastMissedAt: now - 3_600_000,
      },
      now,
    )
    expect(hardFresh).toBeGreaterThan(mastered)

    const deck = selectRecurringPracticeDeck(
      [
        { placeId: 'FR', target: 'capital', mistakeCount: 1, priorityScore: 4, lastMissedAt: now },
        { placeId: 'JP', target: 'capital', mistakeCount: 3, priorityScore: 14, lastMissedAt: now },
        { placeId: 'BR', target: 'country', mistakeCount: 5, priorityScore: 22, lastMissedAt: now },
        { placeId: 'IT', target: 'capital', mistakeCount: 2, priorityScore: 9, lastMissedAt: now },
      ],
      { target: 'capital', size: 2 },
    )
    expect(deck).toEqual(['JP', 'IT'])

    const cells = buildCalendarDays(
      [{ date: '2026-12-27', total: 5, firstTry: 4, mistakes: 1 }],
      '2026-12-27',
      7,
    )
    expect(cells).toHaveLength(7)
    expect(cells.at(-1)?.isToday).toBe(true)
    expect(cells.at(-1)?.total).toBe(5)
  })
})
