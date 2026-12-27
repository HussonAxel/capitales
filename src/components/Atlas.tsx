import { useState } from 'react'
import { ChevronDown, Undo2 } from 'lucide-react'
import { borderNotes } from '../data/borders'
import { cityFor, type Point } from '../data/coordinates'
import { places, placeById, regions, type Place } from '../data/places'
import type { Target } from '../game/answers'
import { Globe } from './Globe'
import { Modal } from './Controls'

const choices = [...places].sort((a, b) => a.country.localeCompare(b.country, 'fr'))
const degrees = new Intl.NumberFormat('fr', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function coordinates([lon, lat]: Point) {
  return `${degrees.format(Math.abs(lat))}° ${lat < 0 ? 'S' : 'N'}   ${degrees.format(Math.abs(lon))}° ${lon < 0 ? 'O' : 'E'}`
}

type Props = {
  place?: Place
  hidden?: Target
  alternative?: string
  close: () => void
}

export function Atlas({ place, hidden, alternative, close }: Props) {
  const [selected, setSelected] = useState(place?.id)
  const current = selected ? placeById[selected] : undefined
  const original = current === place
  const location = current && cityFor(current, original ? alternative : undefined)
  const explore = hidden || !place ? undefined : setSelected
  const city =
    hidden === 'capital'
      ? current && ['NR', 'PS', 'CH'].includes(current.id)
        ? 'Ville à trouver'
        : 'Capitale à trouver'
      : location?.city
  const country = hidden === 'country' ? 'Pays à trouver' : current?.country
  return (
    <Modal title="Globe interactif" close={close} className="atlas">
      <div className="atlas-body">
        <Globe
          expanded
          focus={current && location ? { id: current.id, point: location.point } : undefined}
          explore={explore}
        />
        <div className="atlas-info">
          {current && location ? (
            <div aria-live="polite">
              <p className="atlas-region">{regions[current.region]}</p>
              <h3>{hidden === 'country' ? city : country}</h3>
              <div className="atlas-city">
                <i className={hidden === 'country' ? 'country-swatch' : 'pin-swatch'} />
                {hidden === 'country' ? country : city}
              </div>
              <p className="coordinates" aria-label="Coordonnées approximatives du repère">
                {coordinates(location.point)}
              </p>
              {!hidden && current.note && <p className="atlas-note">{current.note}</p>}
              {!hidden && borderNotes[current.id] && (
                <p className="atlas-note">{borderNotes[current.id]}</p>
              )}
            </div>
          ) : (
            <>
              <h3>Extra difficile</h3>
              <p>Le pays et la ville apparaîtront après la correction.</p>
            </>
          )}
          {explore && current && (
            <div className="atlas-selection">
              <label>
                Explorer un pays <ChevronDown size={16} />
                <select
                  value={current.id}
                  aria-label="Explorer un pays"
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
                  <Undo2 size={16} /> Retour à la question
                </button>
              )}
            </div>
          )}
          <p className="atlas-help">
            Fais glisser le globe pour le tourner.{' '}
            {explore && 'Touche un pays pour découvrir sa capitale.'}
          </p>
        </div>
      </div>
      <footer className="credits">
        <span>
          Frontières simplifiées ·{' '}
          <a
            href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/"
            target="_blank"
            rel="noreferrer"
          >
            Natural Earth
          </a>
        </span>
        <span>
          Repères ·{' '}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>{' '}
          (
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>
          )
        </span>
      </footer>
    </Modal>
  )
}
