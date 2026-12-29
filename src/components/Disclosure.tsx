import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { sounds } from '../features/sound/sounds'

interface Props {
  title: string
  summary: string
  initiallyOpen?: boolean
  children: ReactNode
}

// Une section repliée : le résumé suffit pour savoir s’il faut l’ouvrir.
// Les autres restent comme elles sont, pour ne pas déplacer ce qu’on lit.
export function Disclosure({ title, summary, initiallyOpen = false, children }: Props) {
  const [open, setOpen] = useState(initiallyOpen)
  const id = useId()
  return (
    <div className={`disclosure${open ? ' open' : ''}`}>
      <h4>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            sounds.tap()
            setOpen(!open)
          }}
        >
          <span>
            <strong>{title}</strong>
            <small>{summary}</small>
          </span>
          <ChevronDown size={20} aria-hidden="true" />
        </button>
      </h4>
      <div id={id} className="disclosure-panel">
        <div>{children}</div>
      </div>
    </div>
  )
}
