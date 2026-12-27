import { useEffect, useState } from 'react'
import overview from '../../data/globe.topo.json?url'
import { useLanguage } from '../../i18n/LanguageProvider'
import { loadWorld } from './loadWorld'
import type { Locator, World } from './map/world'
import { MapView } from './MapView'

export interface GlobeProps {
  focus?: Locator
  celebrate?: boolean
  expanded?: boolean
  answered?: boolean
  open?: () => void
  explore?: (id: string) => void
  onInteract?: () => void
}

export function Globe(props: GlobeProps) {
  const { t } = useLanguage()
  const [world, setWorld] = useState<World>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    loadWorld(overview).then(setWorld, () => setFailed(true))
  }, [])
  if (!world)
    return (
      <div className={props.expanded ? 'atlas-map' : 'globe'} role="status">
        {failed && t.globe.unavailable}
      </div>
    )
  return <MapView world={world} {...props} />
}
