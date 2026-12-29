import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { geoDistance, geoInterpolate } from 'd3-geo'
import { useReducedMotion } from 'motion/react'
import type { Point } from '../../data/coordinates'
import atlas from '../../data/countries.topo.json?url'
import { useLanguage } from '../../i18n/LanguageProvider'
import { loadWorld } from './loadWorld'
import { draw } from './map/draw'
import {
  initialCamera,
  maxZoom,
  type Camera,
  type Locator,
  type Mark,
  type World,
} from './map/world'

// À partir de ce zoom, le tracé détaillé remplace le tracé général.
const closeUpZoom = 2.6

interface Params {
  canvas: RefObject<HTMLCanvasElement | null>
  world: World
  selection?: Locator
  marks?: Mark[]
  view?: Camera
  expanded: boolean
  answered?: boolean
  onInteract?: () => void
}

function flight(from: Camera, to: Camera) {
  const route = geoInterpolate(from.center, to.center)
  const distance = geoDistance(from.center, to.center)
  // La caméra recule un peu à mi-chemin des longs trajets.
  const lift = Math.min(1, distance * 2) * 4
  return {
    duration: Math.min(880, 380 + distance * 195),
    at(t: number): Camera {
      if (t === 1) return to
      const eased = t * t * (3 - 2 * t)
      const travel = lift * eased * (1 - eased)
      const scale = from.zoom * (to.zoom / from.zoom) ** eased
      return { center: route(eased), zoom: scale ** (1 - travel) }
    },
  }
}

// Le dessin du globe et les déplacements de sa caméra.
export function useCamera({
  canvas,
  world,
  selection,
  marks,
  view,
  expanded,
  answered,
  onInteract,
}: Params) {
  const { directory } = useLanguage()
  const reduced = useReducedMotion()
  const home = useMemo(
    () => view ?? initialCamera(world, selection, expanded),
    [world, selection, view, expanded, answered],
  )
  const camera = useRef(home)
  const frame = useRef(0)
  const detail = useRef<World | null>(null)
  const [moved, setMoved] = useState(false)
  const [zoom, setZoom] = useState(home.zoom)

  const currentMap = useCallback(
    () => (camera.current.zoom >= closeUpZoom && detail.current ? detail.current : world),
    [world],
  )

  // Les noms restent en place quand on fait tourner le globe à la main.
  const spots = useRef(new Map<string, Point>())
  const names = expanded ? directory.mapNames : undefined
  const paint = useCallback(() => {
    if (canvas.current)
      draw(canvas.current, currentMap(), camera.current, selection, names, spots.current, marks)
  }, [canvas, currentMap, selection, names, marks])

  // Le tracé général reste affiché pendant le chargement du détail, ou s’il échoue.
  // Le petit globe zoome seul pour les indices : il attend un geste du joueur pour
  // charger le détail, dont la lecture fige la page un instant.
  const closeUp = zoom >= closeUpZoom && (expanded || moved)
  useEffect(() => {
    if (!closeUp || detail.current) return
    let cancelled = false
    loadWorld(atlas).then(
      (next) => {
        if (cancelled) return
        detail.current = next
        paint()
      },
      () => {},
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
      const { duration, at } = flight(from, to)
      const start = performance.now()
      function spin(time: number) {
        const t = Math.min(1, Math.max(0, (time - start) / duration))
        camera.current = at(t)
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
    }
  }, [canvas, move, paint, home])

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

  return { camera, home, zoom, moved, currentMap, adjust, magnify }
}

export type CameraControls = ReturnType<typeof useCamera>
