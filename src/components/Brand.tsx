import { Link } from '@tanstack/react-router'
import { useSession } from '../app/session'
import { isFinished, startGame } from '../game/quiz'
import { sounds } from '../features/sound/sounds'

// Le fond change à chaque réponse : les pétales suivent `currentColor`, seul le cœur garde sa couleur.
export function Brand() {
  const { game, setGame } = useSession()
  return (
    <Link
      to="/"
      className="brand"
      onClick={() => {
        if (isFinished(game)) setGame(startGame(game.settings))
        sounds.tap()
      }}
    >
      <svg viewBox="0 0 40 40" width="38" height="38" fill="currentColor" aria-hidden="true">
        <path
          fillOpacity={0.7}
          d="M16.71 12.05C14.87 7.62 17.32 6.03 20 0C22.68 6.03 25.13 7.62 23.29 12.05C24.52 9.1 26.65 10.43 31.17 8.83C29.57 13.35 30.9 15.48 27.95 16.71C32.38 14.87 33.97 17.32 40 20C33.97 22.68 32.38 25.13 27.95 23.29C30.9 24.52 29.57 26.65 31.17 31.17C26.65 29.57 24.52 30.9 23.29 27.95C25.13 32.38 22.68 33.97 20 40C17.32 33.97 14.87 32.38 16.71 27.95C15.48 30.9 13.35 29.57 8.83 31.17C10.43 26.65 9.1 24.52 12.05 23.29C7.62 25.13 6.03 22.68 0 20C6.03 17.32 7.62 14.87 12.05 16.71C9.1 15.48 10.43 13.35 8.83 8.83C13.35 10.43 15.48 9.1 16.71 12.05Z"
        />
        <path d="M20 20L16.71 12.05C14.87 7.62 17.32 6.03 20 0ZM20 20L23.29 12.05C24.52 9.1 26.65 10.43 31.17 8.83ZM20 20L27.95 16.71C32.38 14.87 33.97 17.32 40 20ZM20 20L27.95 23.29C30.9 24.52 29.57 26.65 31.17 31.17ZM20 20L23.29 27.95C25.13 32.38 22.68 33.97 20 40ZM20 20L16.71 27.95C15.48 30.9 13.35 29.57 8.83 31.17ZM20 20L12.05 23.29C7.62 25.13 6.03 22.68 0 20ZM20 20L12.05 16.71C9.1 15.48 10.43 13.35 8.83 8.83Z" />
        <circle cx="20" cy="20" r="5.9" fill="#ffda65" />
      </svg>
      Capitule
    </Link>
  )
}
