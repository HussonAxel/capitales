import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import land from '../data/land.bin?url&inline'

const radians = Math.PI / 180
const bytes = atob(land.split(',')[1])
const rows = bytes.charCodeAt(0)
const points = []
for (let k = 1; k < bytes.length; k += 2) {
  const latitude = Math.PI * (0.5 - (bytes.charCodeAt(k) + 0.5) / rows)
  const radius = Math.cos(latitude)
  const columns = Math.round(rows * 2 * radius)
  const longitude = (2 * Math.PI * bytes.charCodeAt(k + 1)) / columns - Math.PI
  points.push([radius * Math.sin(longitude), Math.sin(latitude), radius * Math.cos(longitude)])
}
const terrain: number[][] = points

// Projection orthographique. L'angle dépend uniquement du numéro de question,
// pour ne donner aucun indice sur le lieu recherché.
function draw(ctx: CanvasRenderingContext2D, angle: number) {
  const { width } = ctx.canvas
  const scale = width / 400
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const tilt = 18 * radians
  const ct = Math.cos(tilt)
  const st = Math.sin(tilt)
  ctx.setTransform(scale, 0, 0, scale, width / 2, width / 2)
  ctx.clearRect(-200, -200, 400, 400)
  ctx.rotate(-11 * radians)
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  for (const [x, y, z] of terrain) {
    const depth = z * cos + x * sin
    const front = depth * ct + y * st
    if (front < 0.025) continue
    const px = (x * cos - z * sin) * 157
    const py = (depth * st - y * ct) * 157
    const radius = 0.32 + Math.sqrt(front) * 1.08
    ctx.moveTo(px + radius, py)
    ctx.arc(px, py, radius, 0, Math.PI * 2)
  }
  ctx.fill()
}

export function Globe({ step, celebrate }: { step: number; celebrate: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const angle = useRef((13 + step * 44) * radians)
  const reduced = useReducedMotion()
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const from = angle.current
    const to = (13 + step * 44) * radians
    const start = performance.now()
    let animation = 0
    function paint(time: number) {
      const t = reduced || from === to ? 1 : Math.min((time - start) / 1150, 1)
      angle.current = from + (to - from) * (1 - (1 - t) ** 4)
      draw(ctx!, angle.current)
      if (t < 1) animation = requestAnimationFrame(paint)
    }
    paint(start)
    return () => cancelAnimationFrame(animation)
  }, [step, reduced])

  return (
    <div className="globe" aria-hidden="true">
      <svg viewBox="0 0 400 400" fill="none" stroke="currentColor">
        <defs>
          <radialGradient id="ocean" cx=".3" cy=".22" r=".8">
            <stop stopColor="white" stopOpacity=".09" />
            <stop offset=".76" stopColor="white" stopOpacity=".015" />
            <stop offset="1" stopColor="white" stopOpacity=".07" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="158" fill="url(#ocean)" strokeOpacity=".53" />
        <g transform="rotate(-11 200 200)" strokeOpacity=".21" strokeWidth=".85">
          <path d="M75 104Q207 192 329 109M42 195Q199 291 358 195M73 293Q193 362 328 292M134 56Q192 92 268 57" />
          <ellipse cx="200" cy="200" rx="72" ry="158" />
          <ellipse cx="200" cy="200" rx="127" ry="158" />
          <path d="M200 42V358" />
        </g>
        <g transform="rotate(-27 200 200)">
          <path
            d="M49 159A209 59 0 0 0 49 241M351 159A209 59 0 0 1 351 241"
            strokeOpacity=".55"
            strokeWidth="1.4"
          />
          <circle cx="12" cy="174" r="4.3" fill="currentColor" />
        </g>
      </svg>
      <canvas ref={canvas} width="900" height="900" />
      <svg viewBox="0 0 400 400" fill="none" stroke="currentColor">
        <g transform="rotate(-27 200 200)">
          <path d="M49 241A209 59 0 0 0 351 241" strokeWidth="1.5" />
          <circle cx="325" cy="247" r="6" fill="currentColor" />
        </g>
      </svg>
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
