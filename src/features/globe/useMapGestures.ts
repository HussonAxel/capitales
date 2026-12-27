import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import { countryAt, globeRadius, rotate, type Locator } from './map/world'
import type { CameraControls } from './useCamera'

interface Touch {
  x: number
  y: number
}

interface Params {
  canvas: RefObject<HTMLCanvasElement | null>
  controls: CameraControls
  selection?: Locator
  open?: () => void
  explore?: (id: string) => void
  onInteract?: () => void
}

// Souris, doigts, molette et clavier : tous finissent en mouvements de caméra.
export function useMapGestures({ canvas, controls, selection, open, explore, onInteract }: Params) {
  const { camera, home, currentMap, adjust, magnify } = controls
  const touches = useRef(new Map<number, Touch>())
  const tap = useRef<Touch | null>(null)

  useEffect(() => {
    const active = touches.current
    return () => {
      active.clear()
      tap.current = null
    }
  }, [home])

  useEffect(() => {
    const node = canvas.current!
    function wheel(event: WheelEvent) {
      if (!event.deltaY) return
      event.preventDefault()
      magnify(Math.exp(-Math.sign(event.deltaY) * Math.min(0.38, Math.abs(event.deltaY) * 0.003)))
    }
    node.addEventListener('wheel', wheel, { passive: false })
    return () => node.removeEventListener('wheel', wheel)
  }, [canvas, magnify])

  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return
    if (event.pointerType === 'mouse') event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    onInteract?.()
    const position = { x: event.clientX, y: event.clientY }
    touches.current.set(event.pointerId, position)
    tap.current = touches.current.size === 1 ? position : null
  }

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const points = touches.current
    const previous = points.get(event.pointerId)
    if (!previous) return
    const { clientX: x, clientY: y } = event
    if (tap.current && Math.hypot(x - tap.current.x, y - tap.current.y) < 4) return
    tap.current = null
    points.set(event.pointerId, { x, y })
    if (points.size > 1) {
      const other = [...points.entries()].find(([id]) => id !== event.pointerId)![1]
      const before = Math.hypot(previous.x - other.x, previous.y - other.y)
      if (before > 8) magnify(Math.hypot(x - other.x, y - other.y) / before)
      return
    }
    const radius = event.currentTarget.clientWidth * globeRadius
    adjust(rotate(camera.current, (x - previous.x) / radius, (y - previous.y) / radius))
  }

  function onPointerUp(event: PointerEvent<HTMLCanvasElement>) {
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

  function onLostPointerCapture(event: PointerEvent<HTMLCanvasElement>) {
    touches.current.delete(event.pointerId)
  }

  function onKeyDown(event: KeyboardEvent<HTMLCanvasElement>) {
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
  }

  return { onPointerDown, onPointerMove, onPointerUp, onLostPointerCapture, onKeyDown }
}
