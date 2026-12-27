import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { useAccount, type Account } from '../features/account/useAccount'
import type { Game } from '../game/quiz'
import { restore, save } from '../game/storage'

interface Session extends Account {
  game: Game
  setGame: Dispatch<SetStateAction<Game>>
  // Faux quand le navigateur refuse d’enregistrer la partie.
  persistent: boolean
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [game, setGame] = useState(restore)
  const [persistent, setPersistent] = useState(true)
  const account = useAccount()

  useEffect(() => {
    setPersistent(save(game))
  }, [game])

  return (
    <SessionContext.Provider value={{ ...account, game, setGame, persistent }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('Session introuvable')
  return session
}
