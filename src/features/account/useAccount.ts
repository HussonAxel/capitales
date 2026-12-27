import { useCallback, useEffect, useState } from 'react'
import { Effect } from 'effect'
import { accountsEnabled } from '../../app/features'
import type { DailyStreak, RecordAnswerInput, StatsSummary } from '../../shared/schemas'
import { formatLocalDate } from '../../shared/stats'
import { api } from './api'
import { authClient, type AccountUser } from './authClient'

export interface Account {
  user: AccountUser | null
  authReady: boolean
  backendAvailable: boolean
  emailEnabled: boolean
  requireEmailVerification: boolean
  stats: StatsSummary | null
  streak: DailyStreak | null
  refreshStats: () => Promise<StatsSummary | null>
  refreshAccount: () => Promise<void>
  syncAnswer: (entry: RecordAnswerInput) => void
  syncBatch: (entries: ReadonlyArray<RecordAnswerInput>) => Promise<boolean>
}

const noAccount: Account = {
  user: null,
  authReady: true,
  backendAvailable: false,
  emailEnabled: false,
  requireEmailVerification: false,
  stats: null,
  streak: null,
  refreshStats: async () => null,
  refreshAccount: async () => {},
  syncAnswer: () => {},
  syncBatch: async () => false,
}

function useServerAccount(): Account {
  const [user, setUser] = useState<AccountUser | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [backendAvailable, setBackendAvailable] = useState(false)
  const [emailEnabled, setEmailEnabled] = useState(false)
  const [requireEmailVerification, setRequireEmailVerification] = useState(false)
  const [stats, setStats] = useState<StatsSummary | null>(null)
  const [streak, setStreak] = useState<DailyStreak | null>(null)

  const signedOut = useCallback(() => {
    setUser(null)
    setStats(null)
    setStreak(null)
  }, [])

  const refreshStats = useCallback(async () => {
    const result = await Effect.runPromise(
      api.fetchStats(formatLocalDate()).pipe(Effect.catch(() => Effect.succeed(null))),
    )
    if (result) {
      setStats(result)
      setStreak(result.streak)
    }
    return result
  }, [])

  const refreshAccount = useCallback(async () => {
    const health = await Effect.runPromise(api.checkHealth())
    setBackendAvailable(health.ok)
    setEmailEnabled(health.emailEnabled)
    setRequireEmailVerification(health.requireEmailVerification)
    try {
      const session = health.ok ? await authClient.getSession() : null
      const current = session?.data?.user
      if (current?.id) {
        setUser({ id: current.id, name: current.name, email: current.email })
        await refreshStats()
      } else {
        signedOut()
      }
    } catch {
      signedOut()
    } finally {
      setAuthReady(true)
    }
  }, [refreshStats, signedOut])

  useEffect(() => {
    void refreshAccount()
  }, [refreshAccount])

  const syncAnswer = useCallback(
    (entry: RecordAnswerInput) => {
      if (!user) return
      void Effect.runPromise(
        api.recordAnswer(entry).pipe(
          Effect.tap((response) => Effect.sync(() => setStreak(response.streak))),
          Effect.catch(() => Effect.void),
        ),
      )
    },
    [user],
  )

  const syncBatch = useCallback(
    async (entries: ReadonlyArray<RecordAnswerInput>) => {
      if (!entries.length) return true
      const result = await Effect.runPromise(
        api.recordBatch(entries).pipe(Effect.catch(() => Effect.succeed(null))),
      )
      if (!result) return false
      setStreak(result.streak)
      await refreshStats()
      return true
    },
    [refreshStats],
  )

  return {
    user,
    authReady,
    backendAvailable,
    emailEnabled,
    requireEmailVerification,
    stats,
    streak,
    refreshStats,
    refreshAccount,
    syncAnswer,
    syncBatch,
  }
}

// Sans les comptes, le site n’appelle jamais le serveur.
export const useAccount = accountsEnabled ? useServerAccount : () => noAccount
