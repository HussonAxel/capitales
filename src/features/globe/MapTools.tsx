import type { ReactNode } from 'react'
import { Earth, LocateFixed, Maximize2, Minus, Plus } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'
import { maxZoom } from './map/world'
import type { CameraControls } from './useCamera'

interface ButtonProps {
  label: string
  title?: string
  className?: string
  disabled?: boolean
  onClick?: () => void
  children: ReactNode
}

function MapButton({ label, title = label, className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`map-button ${className}`.trim()}
      aria-label={label}
      title={title}
      {...props}
    />
  )
}

interface Props {
  controls: CameraControls
  expanded: boolean
  open?: () => void
}

export function MapTools({ controls, expanded, open }: Props) {
  const { t } = useLanguage()
  const { home, zoom, moved, adjust, magnify } = controls
  const recenter = (
    <MapButton
      className="center-map"
      label={t.globe.recenterLabel}
      title={t.globe.recenter}
      onClick={() => adjust(home, true)}
    >
      <LocateFixed size={19} />
    </MapButton>
  )

  if (!expanded) {
    return (
      <>
        {moved && recenter}
        <MapButton className="expand-map" label={t.enlargeMap} onClick={open}>
          <Maximize2 size={17} />
        </MapButton>
      </>
    )
  }
  return (
    <div className="map-tools">
      <MapButton label={t.globe.zoomOut} disabled={zoom <= 1} onClick={() => magnify(1 / 1.5)}>
        <Minus size={20} />
      </MapButton>
      <MapButton label={t.globe.zoomIn} disabled={zoom >= maxZoom} onClick={() => magnify(1.5)}>
        <Plus size={20} />
      </MapButton>
      <MapButton label={t.globe.world} onClick={() => adjust({ ...home, zoom: 1 }, true)}>
        <Earth size={19} />
      </MapButton>
      {recenter}
    </div>
  )
}
