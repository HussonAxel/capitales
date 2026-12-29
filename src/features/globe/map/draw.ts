import { geoGraticule, geoPath } from 'd3-geo'
import type { Point } from '../../../data/coordinates'
import { drawLabels, survey } from './labels'
import {
  globeRadius,
  project,
  visible,
  visibleShapes,
  type World,
  type Camera,
  type Locator,
  type Mark,
} from './world'

const grid = geoGraticule().step([20, 20])()
const detailGrid = geoGraticule().step([5, 5])()

export function draw(
  canvas: HTMLCanvasElement,
  world: World,
  camera: Camera,
  focus?: Locator,
  // Les noms à écrire, sur la carte agrandie seulement.
  names?: Record<string, string>,
  spots = new Map<string, Point>(),
  marks: Mark[] = [],
) {
  const expanded = !!names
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
  const land = survey(ctx, size)
  const path = geoPath(projection, land.context)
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
  geoPath(projection, ctx)(camera.zoom > 3.5 ? detailGrid : grid)
  ctx.strokeStyle = '#bfd9ff59'
  ctx.lineWidth = 0.65
  ctx.stroke()

  const relief = ctx.createLinearGradient(0, size * 0.05, size * 0.45, size)
  relief.addColorStop(0, '#e1efff')
  relief.addColorStop(0.5, '#b4ceff')
  relief.addColorStop(1, '#84aaff')
  ctx.fillStyle = relief
  ctx.strokeStyle = '#294dc9'
  ctx.lineWidth = expanded ? 0.85 : Math.max(0.45, Math.min(0.8, size / 450))
  ctx.lineJoin = 'round'
  const shapes = visibleShapes(world, camera, focus?.id)
  const selected = shapes.find((c) => c.id === focus?.id)
  shapes.forEach((country, i) => {
    if (country === selected) return
    ctx.beginPath()
    path(country.geometry)
    land.claim(i + 1)
    ctx.fill()
    ctx.stroke()
  })
  if (selected) {
    ctx.beginPath()
    path(selected.geometry)
    land.claim(shapes.indexOf(selected) + 1)
    // Le liseré jaune garde visibles les îles plus fines que leur contour.
    ctx.strokeStyle = '#162e91'
    ctx.lineWidth = expanded ? 3 : 2
    ctx.stroke()
    ctx.fillStyle = ctx.strokeStyle = '#ffda65'
    ctx.lineWidth = expanded ? 1 : 0.6
    ctx.stroke()
    ctx.fill()
  }
  if (names && focus) drawLabels(ctx, shapes, camera, focus, size, land, spots, names)

  const shade = ctx.createRadialGradient(mid, mid, r * 0.57, mid, mid, r)
  shade.addColorStop(0, '#0d299100')
  shade.addColorStop(0.86, '#0d288c30')
  shade.addColorStop(1, '#06288965')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, size, size)
  // Le repère de la question, puis ceux de l’aide, sans chevauchement.
  const taken: { x: number; y: number; radius: number }[] = []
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
    taken.push({ x, y, radius: a * 1.5 })
  }
  const radius = Math.max(6.5, Math.min(10, r * 0.07))
  for (const { point, number } of marks) {
    if (!visible(point, camera)) continue
    let [x, y] = projection(point)!
    for (const other of taken) {
      const gap = other.radius + radius + 1
      const distance = Math.hypot(x - other.x, y - other.y)
      if (distance >= gap) continue
      const [dx, dy] = distance ? [(x - other.x) / distance, (y - other.y) / distance] : [1, 0]
      x = other.x + dx * gap
      y = other.y + dy * gap
    }
    taken.push({ x, y, radius })
    circle(x, y, radius)
    ctx.fillStyle = number ? '#ffda65' : '#a1203c'
    ctx.fill()
    ctx.lineWidth = 1.2
    ctx.strokeStyle = number ? '#102777' : '#fff'
    ctx.stroke()
    if (number) {
      ctx.fillStyle = '#102777'
      ctx.font = `760 ${radius * 1.45}px "DM Sans Variable",sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(number), x, y + radius * 0.08)
    } else {
      const arm = radius * 0.38
      ctx.beginPath()
      ctx.moveTo(x - arm, y - arm)
      ctx.lineTo(x + arm, y + arm)
      ctx.moveTo(x + arm, y - arm)
      ctx.lineTo(x - arm, y + arm)
      ctx.lineWidth = 1.8
      ctx.stroke()
    }
  }
  ctx.restore()
  circle(mid, mid, r)
  ctx.strokeStyle = '#d2e7ffeb'
  ctx.lineWidth = 1.05
  ctx.stroke()
}
