import { useMemo, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { GlobeProps } from './Globe'
import type { World } from './map/world'
import { MapTools } from './MapTools'
import { Sparkles } from './Sparkles'
import { useCamera } from './useCamera'
import { useMapGestures } from './useMapGestures'

export function MapView({
  world,
  focus,
  marks,
  view,
  celebrate,
  expanded = false,
  answered,
  open,
  explore,
  onInteract,
}: GlobeProps & { world: World }) {
  const { t } = useLanguage()
  const reduced = useReducedMotion()
  const canvas = useRef<HTMLCanvasElement>(null)
  const selection = useMemo(() => focus, [focus?.id, focus?.point])
  const controls = useCamera({
    canvas,
    world,
    selection,
    marks,
    view,
    expanded,
    answered,
    onInteract,
  })
  const gestures = useMapGestures({ canvas, controls, selection, open, explore, onInteract })

  return (
    <div className={expanded ? 'atlas-map' : 'globe'}>
      <canvas
        ref={canvas}
        role="application"
        aria-label={t.globe.label}
        aria-description={t.globe.keys}
        tabIndex={0}
        {...gestures}
      />
      <MapTools controls={controls} expanded={expanded} open={open} />
      {celebrate && !reduced && <Sparkles />}
    </div>
  )
}
