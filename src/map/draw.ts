import { geoContains, geoGraticule, geoPath } from 'd3-geo'
import {
  globeRadius,
  project,
  visible,
  visibleShapes,
  type World,
  type Camera,
  type Locator,
} from './world'

const grid = geoGraticule().step([20, 20])()
const detailGrid = geoGraticule().step([5, 5])()

// Les noms ne sont placés que sur leur propre territoire, en commençant par
// les plus grandes surfaces. Réserver l’espace du point et du bord du globe.
function labels(
  ctx: CanvasRenderingContext2D,
  world: ReturnType<typeof visibleShapes>,
  camera: Camera,
  focus: Locator,
  size: number,
) {
  const projection = project(camera, size)
  const mid = size / 2
  const radius = size * globeRadius
  const fontSize = Math.max(10, Math.min(13, size / 40))
  const boxes: { x: number; y: number; half: number }[] = []
  const pin = visible(focus.point, camera) && projection(focus.point)
  if (pin) boxes.push({ x: pin[0], y: pin[1], half: 15 })
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `610 ${fontSize}px "DM Sans Variable",sans-serif`
  ctx.lineJoin = 'round'
  ctx.lineWidth = 2.7
  ctx.strokeStyle = '#e3eeffb0'
  ctx.fillStyle = '#102879'
  const path = geoPath(projection)
  const spaceFor = (x: number, y: number, half: number) =>
    Math.hypot(Math.abs(x - mid) + half, Math.abs(y - mid) + fontSize) <= radius * 0.94 &&
    !boxes.some((b) => Math.abs(x - b.x) < b.half + half + 10 && Math.abs(y - b.y) < fontSize + 9)
  for (const { id, name, title, label, area, geometry } of world) {
    if (!title || id === focus.id) continue
    const half = ctx.measureText(title).width / 2
    if (Math.sqrt(area) * radius * camera.zoom < half * 1.35) continue
    let pos = label && visible(label, camera) && projection(label)
    if (!pos || Math.hypot(pos[0] - mid, pos[1] - mid) > radius * 0.86) {
      // Au fort grossissement, le centre du pays peut se trouver hors cadre.
      // N’étiqueter que la partie visible si le nom tient sur les terres.
      if (camera.zoom < 4) continue
      pos = path.centroid(geometry)
      if (!Number.isFinite(pos[0]) || !geoContains(geometry, projection.invert!(pos)!)) continue
      if (path.area(geometry) < half * fontSize * 3.5) continue
    }
    const [x, y] = pos
    if (!spaceFor(x, y, half)) continue
    boxes.push({ x, y, half })
    ctx.fillStyle = name ? '#102879' : '#4562b4'
    ctx.strokeText(title, x, y)
    ctx.fillText(title, x, y)
  }
  if (camera.zoom < 1.6) return
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#19388a'
  for (const { id, name, anchor, area } of world) {
    if (!name || id === focus.id || !anchor || !visible(anchor, camera)) continue
    const half = ctx.measureText(name).width / 2
    if (Math.sqrt(area) * radius * camera.zoom >= half * 1.35) continue
    const [x, y] = projection(anchor)!
    const baseline = y + fontSize + 3
    if (!spaceFor(x, baseline, half) || !spaceFor(x, y, 3)) continue
    ctx.beginPath()
    ctx.arc(x, y, 2, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fill()
    ctx.strokeText(name, x, baseline)
    ctx.fillText(name, x, baseline)
    boxes.push({ x, y: baseline, half }, { x, y, half: 3 })
  }
}

export function draw(
  canvas: HTMLCanvasElement,
  world: World,
  camera: Camera,
  focus?: Locator,
  expanded = false,
) {
  const ctx = canvas.getContext('2d')
  const size = canvas.clientWidth
  if (!ctx || !size) return
  const pixels = Math.round(size * Math.max(1.5, Math.min(window.devicePixelRatio, 3)))
  if (canvas.width !== pixels) canvas.width = canvas.height = pixels
  const scale = pixels / size
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, size, size)
  const mid = size / 2
  const r = size * globeRadius
  const projection = project(camera, size)
  const path = geoPath(projection, ctx)
  function circle(x: number, y: number, radius: number) {
    ctx!.beginPath()
    ctx!.arc(x, y, radius, 0, Math.PI * 2)
  }

  ctx.save()
  circle(mid, mid, r)
  ctx.clip()
  const ocean = ctx.createRadialGradient(size * 0.34, size * 0.26, 0, mid, mid, r)
  ocean.addColorStop(0, '#5279fc')
  ocean.addColorStop(0.65, '#2c53da')
  ocean.addColorStop(1, '#1535ab')
  ctx.fillStyle = ocean
  ctx.fillRect(0, 0, size, size)
  ctx.beginPath()
  path(camera.zoom > 3.5 ? detailGrid : grid)
  ctx.strokeStyle = '#bfd9ff59'
  ctx.lineWidth = 0.65
  ctx.stroke()

  const land = ctx.createLinearGradient(0, size * 0.05, size * 0.45, size)
  land.addColorStop(0, '#e1efff')
  land.addColorStop(0.5, '#b4ceff')
  land.addColorStop(1, '#84aaff')
  ctx.fillStyle = land
  ctx.strokeStyle = '#294dc9'
  ctx.lineWidth = expanded ? 0.85 : Math.max(0.45, Math.min(0.8, size / 450))
  ctx.lineJoin = 'round'
  const shapes = visibleShapes(world, camera)
  const selected = shapes.find((c) => c.id === focus?.id)
  for (const c of shapes) {
    if (c.id === focus?.id) continue
    ctx.beginPath()
    path(c.geometry)
    ctx.fill()
    ctx.stroke()
  }
  if (selected) {
    ctx.beginPath()
    path(selected.geometry)
    ctx.fillStyle = '#ffda65'
    ctx.strokeStyle = '#162e91'
    ctx.lineWidth = expanded ? 1.6 : 1
    ctx.fill()
    ctx.stroke()
  }
  if (expanded && focus) labels(ctx, shapes, camera, focus, size)

  const shade = ctx.createRadialGradient(mid, mid, r * 0.57, mid, mid, r)
  shade.addColorStop(0, '#0d299100')
  shade.addColorStop(0.86, '#0d288c30')
  shade.addColorStop(1, '#06288965')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, size, size)
  if (focus && visible(focus.point, camera)) {
    const [x, y] = projection(focus.point)!
    const tiny = selected && Math.sqrt(selected.area) * r * camera.zoom < 36
    const a = expanded ? (tiny ? 4 : 6.5) : Math.max(3, Math.min(tiny ? 3.5 : 5, r * 0.031))
    circle(x, y, a * 2.35)
    ctx.fillStyle = '#ffffff40'
    ctx.fill()
    ctx.strokeStyle = tiny ? '#ffe180' : '#ffffffbc'
    ctx.lineWidth = 1.1
    ctx.stroke()
    circle(x, y, a)
    ctx.fillStyle = '#102777'
    ctx.fill()
    ctx.lineWidth = a * 0.49
    ctx.strokeStyle = '#fff'
    ctx.stroke()
  }
  ctx.restore()
  circle(mid, mid, r)
  ctx.strokeStyle = '#d2e7ffeb'
  ctx.lineWidth = 1.05
  ctx.stroke()
}
