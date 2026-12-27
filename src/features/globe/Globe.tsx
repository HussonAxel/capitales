import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react'
import { Earth, LocateFixed, Maximize2, Minus, Plus } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { geoDistance, geoInterpolate } from 'd3-geo'
import atlas from '../data/countries.topo.json?url'
import overview from '../data/globe.topo.json?url'
import {
  countryAt,
  globeRadius,
  initialCamera,
  maxZoom,
  readWorld,
  rotate,
  type Camera,
  type Locator,
  type World,
} from '../map/world'
import { draw } from '../map/draw'
import type { Point } from '../data/coordinates'
import { useLanguage } from '../language'

const files = new Map<string, Promise<World>>()
function loadWorld(file: string) {
  let loading = files.get(file)
  if (!loading) {
    loading = fetch(file)
      .then((response) => response.json())
      .then(readWorld)
      .catch((error) => {
        files.delete(file)
        throw error
      })
    files.set(file, loading)
  }
  return loading
}

type Props = {
  focus?: Locator
  celebrate?: boolean
  expanded?: boolean
  answered?: boolean
  open?: () => void
  explore?: (id: string) => void
  onInteract?: () => void
}

export function Globe(props: Props) {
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

type Touch = { x: number; y: number }

function MapView({
  world,
  focus,
  celebrate,
  expanded = false,
  answered,
  open,
  explore,
  onInteract,
}: Props & { world: World }) {
  const { t, directory } = useLanguage()
  const canvas = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const selection = useMemo(() => focus, [focus?.id, focus?.point])
  const home = useMemo(
    () => initialCamera(world, selection, expanded),
    [world, selection, expanded, answered],
  )
  const camera = useRef(home)
  const frame = useRef(0)
  const [moved, setMoved] = useState(false)
  const [zoom, setZoom] = useState(home.zoom)
  const touches = useRef(new Map<number, Touch>())
  const tap = useRef<Touch | null>(null)

  const detail = useRef<World | null>(null)
  const currentMap = useCallback(
    () => (camera.current.zoom >= 2.6 && detail.current ? detail.current : world),
    [world],
  )
  // Les noms restent en place quand on fait tourner le globe à la main.
  const spots = useRef(new Map<string, Point>())
  const names = expanded ? directory.mapNames : undefined
  const paint = useCallback(() => {
    if (canvas.current)
      draw(canvas.current, currentMap(), camera.current, selection, names, spots.current)
  }, [currentMap, selection, names])

  // Le tracé général reste disponible pendant le chargement du détail.
  const closeUp = zoom >= 2.6
  useEffect(() => {
    if (!closeUp || detail.current) return
    let cancelled = false
    loadWorld(atlas).then(
      (next) => {
        if (cancelled) return
        detail.current = next
        paint()
      },
      () => {
        /* Garder le tracé général en cas d’échec. */
      },
    )
    return () => {
      cancelled = true
    }
  }, [closeUp, paint])

  const move = useCallback(
    (to: Camera, animate = false) => {
      cancelAnimationFrame(frame.current)
      const from = camera.current
      if (animate) spots.current.clear()
      if (!animate || reduced || from === to) {
        camera.current = to
        frame.current = requestAnimationFrame(paint)
        return
      }
      const route = geoInterpolate(from.center, to.center)
      const start = performance.now()
      const distance = geoDistance(from.center, to.center)
      const duration = Math.min(880, 380 + distance * 195)
      function spin(time: number) {
        const t = Math.min(1, Math.max(0, (time - start) / duration))
        const eased = t * t * (3 - 2 * t)
        const travel = Math.min(1, distance * 2) * 4 * eased * (1 - eased)
        const scale = from.zoom * (to.zoom / from.zoom) ** eased
        camera.current = t === 1 ? to : { center: route(eased), zoom: scale ** (1 - travel) }
        spots.current.clear()
        paint()
        if (t < 1) frame.current = requestAnimationFrame(spin)
      }
      frame.current = requestAnimationFrame(spin)
    },
    [paint, reduced],
  )

  useLayoutEffect(() => {
    setMoved(false)
    setZoom(home.zoom)
    move(home, true)
    const resize = new ResizeObserver(paint)
    resize.observe(canvas.current!)
    return () => {
      resize.disconnect()
      cancelAnimationFrame(frame.current)
      touches.current.clear()
      tap.current = null
    }
  }, [move, paint, home])

  const adjust = useCallback(
    (next: Camera, animated = false) => {
      onInteract?.()
      setMoved(next !== home)
      setZoom(next.zoom)
      move(next, animated)
    },
    [home, move, onInteract],
  )

  const magnify = useCallback(
    (factor: number) => {
      const current = camera.current
      adjust({ ...current, zoom: Math.min(maxZoom, Math.max(1, current.zoom * factor)) })
    },
    [adjust],
  )

  useEffect(() => {
    const node = canvas.current!
    function wheel(event: WheelEvent) {
      if (!event.deltaY) return
      event.preventDefault()
      magnify(Math.exp(-Math.sign(event.deltaY) * Math.min(0.38, Math.abs(event.deltaY) * 0.003)))
    }
    node.addEventListener('wheel', wheel, { passive: false })
    return () => node.removeEventListener('wheel', wheel)
  }, [magnify])

  function press(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return
    if (event.pointerType === 'mouse') event.preventDefault()
    const node = event.currentTarget
    node.setPointerCapture(event.pointerId)
    onInteract?.()
    const pos = { x: event.clientX, y: event.clientY }
    touches.current.set(event.pointerId, pos)
    tap.current = touches.current.size === 1 ? pos : null
  }

  function drag(event: PointerEvent<HTMLCanvasElement>) {
    const points = touches.current
    const prev = points.get(event.pointerId)
    if (!prev) return
    const x = event.clientX,
      y = event.clientY
    if (tap.current && Math.hypot(x - tap.current.x, y - tap.current.y) < 4) return
    tap.current = null
    points.set(event.pointerId, { x, y })
    if (points.size > 1) {
      const other = [...points.entries()].find(([id]) => id !== event.pointerId)![1]
      const before = Math.hypot(prev.x - other.x, prev.y - other.y)
      if (before > 8) magnify(Math.hypot(x - other.x, y - other.y) / before)
      return
    }
    const r = event.currentTarget.clientWidth * globeRadius
    adjust(rotate(camera.current, (x - prev.x) / r, (y - prev.y) / r))
  }

  function release(event: PointerEvent<HTMLCanvasElement>) {
    if (!touches.current.delete(event.pointerId) || !tap.current) return
    tap.current = null
    if (open) return open()
    if (!explore) return
    const box = event.currentTarget.getBoundingClientRect()
    const id = countryAt(
      currentMap(),
      camera.current,
      box.width,
      event.clientX - box.left,
      event.clientY - box.top,
      selection,
    )
    if (id) explore(id)
  }

  const center = (
    <button
      type="button"
      className="map-button center-map"
      aria-label={t.globe.recenterLabel}
      title={t.globe.recenter}
      onClick={() => adjust(home, true)}
    >
      <LocateFixed size={19} />
    </button>
  )
  return (
    <div className={expanded ? 'atlas-map' : 'globe'}>
      <canvas
        ref={canvas}
        role="application"
        aria-label={t.globe.label}
        aria-description={t.globe.keys}
        tabIndex={0}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={release}
        onLostPointerCapture={(event) => touches.current.delete(event.pointerId)}
        onKeyDown={(event) => {
          const { key } = event
          const step = 0.22
          const current = camera.current
          if (key === 'ArrowLeft') adjust(rotate(current, step, 0))
          else if (key === 'ArrowRight') adjust(rotate(current, -step, 0))
          else if (key === 'ArrowUp') adjust(rotate(current, 0, step))
          else if (key === 'ArrowDown') adjust(rotate(current, 0, -step))
          else if (key === '+' || key === '=') magnify(1.5)
          else if (key === '-') magnify(1 / 1.5)
          else if (key === 'Home') adjust(home, true)
          else if (open && (key === 'Enter' || key === ' ')) open()
          else return
          event.preventDefault()
        }}
      />
      {expanded ? (
        <div className="map-tools">
          <button
            type="button"
            className="map-button"
            aria-label={t.globe.zoomOut}
            title={t.globe.zoomOut}
            disabled={zoom <= 1}
            onClick={() => magnify(1 / 1.5)}
          >
            <Minus size={20} />
          </button>
          <button
            type="button"
            className="map-button"
            aria-label={t.globe.zoomIn}
            title={t.globe.zoomIn}
            disabled={zoom >= maxZoom}
            onClick={() => magnify(1.5)}
          >
            <Plus size={20} />
          </button>
          <button
            type="button"
            className="map-button"
            aria-label={t.globe.world}
            title={t.globe.world}
            onClick={() => adjust({ ...home, zoom: 1 }, true)}
          >
            <Earth size={19} />
          </button>
          {center}
        </div>
      ) : (
        <>
          {moved && center}
          <button
            className="map-button expand-map"
            type="button"
            title={t.enlargeMap}
            aria-label={t.enlargeMap}
            onClick={open}
          >
            <Maximize2 size={17} />
          </button>
        </>
      )}
      {celebrate && !reduced && (
        <svg className="sparkles" viewBox="0 0 400 400" fill="currentColor">
          {Array.from({ length: 16 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 22.5 + 6} 200 200)`}>
              <g className="spark" style={{ animationDelay: `${(i % 3) * 55}ms` }}>
                {i % 2 ? (
                  <circle cx="200" cy="39" r="3" />
                ) : (
                  <path d="M200 25 Q201 37 211 38 Q201 39 200 51 Q199 39 189 38 Q199 37 200 25Z" />
                )}
              </g>
            </g>
          ))}
        </svg>
      )}
    </div>
  )
}
