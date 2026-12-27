import { useId, useMemo, useState } from 'react'
import { HotkeysProvider, useAppHotkeys, useHotkey } from '@tanstack/react-hotkeys'
import { ChevronDown, Undo2 } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { cityFor } from '../../data/coordinates'
import type { Place } from '../../data/places'
import type { Target } from '../../game/answers'
import { useLanguage } from '../../i18n/LanguageProvider'
import { Globe } from '../globe/Globe'
import { CountryDetails } from './CountryDetails'
import { Credits } from './Credits'

interface Props {
  place?: Place
  hidden?: Target
  alternative?: string
  close: () => void
}

function AtlasToggleShortcut({ close }: { close: () => void }) {
  const hotkeys = useAppHotkeys()
  useHotkey(hotkeys['atlas.toggle'], close)
  return null
}

export function Atlas({ place, hidden, alternative, close }: Props) {
  const { t, language, directory } = useLanguage()
  const scopeId = useId()
  const [selected, setSelected] = useState(place?.id)
  const current = selected ? directory.byId[selected] : undefined
  const original = selected === place?.id
  const variant = original ? alternative : undefined
  // Tant que la réponse est cachée, explorer la donnerait.
  const explore = hidden || !place ? undefined : setSelected
  const compare = useMemo(() => {
    const { compare } = new Intl.Collator(language)
    return (a: Place, b: Place) => compare(a.country, b.country)
  }, [language])
  const choices = useMemo(() => [...directory.places].sort(compare), [directory, compare])

  return (
    <Modal title={t.globe.label} close={close} className="atlas" exclusive={false}>
      <HotkeysProvider scope={`atlas-${scopeId}`} exclusive>
        <AtlasToggleShortcut close={close} />
        <div className="atlas-body">
          <Globe
            expanded
            focus={current && { id: current.id, point: cityFor(current, language, variant).point }}
            explore={explore}
          />
          <div className="atlas-info">
            {current ? (
              <CountryDetails
                key={current.id}
                place={current}
                alternative={variant}
                hidden={hidden}
                compare={compare}
                explore={explore}
              />
            ) : (
              <>
                <h3>{t.levels.expert}</h3>
                <p>{t.atlas.hidden}</p>
              </>
            )}
            {explore && current && (
              <div className="atlas-selection">
                <label>
                  {t.atlas.explore} <ChevronDown size={16} />
                  <select
                    value={current.id}
                    aria-label={t.atlas.explore}
                    onChange={(e) => explore(e.target.value)}
                  >
                    {choices.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.country}
                      </option>
                    ))}
                  </select>
                </label>
                {!original && place && (
                  <button type="button" onClick={() => explore(place.id)}>
                    <Undo2 size={16} /> {t.atlas.backToQuestion}
                  </button>
                )}
              </div>
            )}
            <p className="atlas-help">
              {t.atlas.drag} {explore && t.atlas.touch}
            </p>
          </div>
        </div>
        <Credits />
      </HotkeysProvider>
    </Modal>
  )
}
