import type { Level } from '../../game/quiz'

export function LevelIcon({ level }: { level: Level }) {
  return (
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
      <rect x="15" y="2" width="4" height="16" rx="1" opacity={level !== 'expert' ? 0.4 : 1} />
    </svg>
  )
}
