const preference = 'meridien:sound:v1'

const LN_1000 = Math.log(1000)
const LEAD_MIN = 0.012
const LEAD_MARGIN = 0.006
const LEAD_WAKE_EXTRA = 0.016
const WAKE_SETTLE_MS = 45
const RESUME_FRESHNESS_MS = 700
const HIDDEN_SUSPEND_MS = 15_000
const MAX_VOICES = 20

// Gamme majeure montante pour les séries, bornée dans un registre doux et lisible.
const STREAK_SEMITONES = [0, 2, 4, 5, 7, 9] as const

type CueKey = 'tap' | 'select' | 'toggle' | 'reveal' | 'wrong' | 'correct'
type NoiseColor = 'white' | 'pink'

interface OutputBus {
  dry: GainNode
  room: GainNode
  master: GainNode
  noise: Record<NoiseColor, AudioBuffer>
}

interface ActiveVoice {
  key: CueKey
  gain: GainNode
  sources: AudioScheduledSourceNode[]
  nodes: AudioNode[]
  ended: boolean
  fading: boolean
  timer?: ReturnType<typeof setTimeout>
}

let enabled = true
try {
  enabled = localStorage.getItem(preference) !== 'off'
} catch {
  // Les sons restent utilisables si le stockage est bloqué.
}

const listeners = new Set<() => void>()

let context: AudioContext | null = null
let bus: OutputBus | null = null
let resumeInFlight: Promise<boolean> | null = null
let wokeAt = -Infinity
let primed = false
let hiddenTimer: ReturnType<typeof setTimeout> | undefined

const activeVoices = new Set<ActiveVoice>()
const latestByKey = new Map<CueKey, ActiveVoice>()
const lastTriggeredAt = new Map<CueKey, number>()

const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const semitoneRatio = (semitones: number) => 2 ** (semitones / 12)
const vary = (amount: number, random: () => number) => 1 + (random() * 2 - 1) * amount

function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
}

function buildNoiseBuffer(ctx: BaseAudioContext, color: NoiseColor): AudioBuffer {
  const length = Math.max(1, Math.floor(0.5 * ctx.sampleRate))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  const random = seeded(color === 'white' ? 101 : 211)

  if (color === 'white') {
    for (let i = 0; i < length; i++) data[i] = random() * 2 - 1
    return buffer
  }

  // Filtre de Paul Kellet pour un bruit rose doux et homogène.
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0
  for (let i = 0; i < length; i++) {
    const white = random() * 2 - 1
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.969 * b2 + white * 0.153852
    b3 = 0.8665 * b3 + white * 0.3104856
    b4 = 0.55 * b4 + white * 0.5329522
    b5 = -0.7616 * b5 - white * 0.016898
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
    b6 = white * 0.115926
  }
  return buffer
}

function buildRoomImpulse(ctx: BaseAudioContext): AudioBuffer {
  const rate = ctx.sampleRate
  const decay = 0.38
  const predelay = 0.009
  const length = Math.max(1, Math.ceil((decay + predelay) * rate))
  const buffer = ctx.createBuffer(2, length, rate)
  const start = Math.floor(predelay * rate)
  const fall = LN_1000 / decay
  const left = buffer.getChannelData(0)
  const right = buffer.getChannelData(1)

  for (let channel = 0; channel < 2; channel++) {
    const data = channel === 0 ? left : right
    const random = seeded(73 + channel * 7919)
    let low = 0
    for (let i = start; i < length; i++) {
      const t = (i - start) / rate
      const damping = Math.exp((-4.2 * t) / decay)
      low += damping * (random() * 2 - 1 - low)
      data[i] = low * Math.exp(-fall * t)
    }

    // Premières réflexions courtes pour donner de l'air sans effet caverneux.
    const taps = 8
    for (let tap = 0; tap < taps; tap++) {
      const at = start + Math.floor(((tap + 0.3 + random() * 0.5) / taps) * 0.038 * rate)
      if (at < length) {
        data[at] += (random() * 2 - 1) * 0.55 * (1 - tap / (taps + 1))
      }
    }

    let energy = 0
    for (let i = 0; i < length; i++) energy += data[i] * data[i]
    const scale = energy > 0 ? 1 / Math.sqrt(energy) : 0
    for (let i = 0; i < length; i++) data[i] *= scale
  }

  // Largeur stéréo naturelle (85 %) sans exagération au casque.
  for (let i = 0; i < length; i++) {
    const l = left[i]
    const r = right[i]
    const mid = (l + r) * 0.5
    left[i] = mid + (l - mid) * 0.85
    right[i] = mid + (r - mid) * 0.85
  }

  return buffer
}

// Chaîne linéaire sans compresseur ni écrêteur : zéro latence lookahead, zéro pompage.
export function createOutputBus(ctx: BaseAudioContext): OutputBus {
  const dry = ctx.createGain()
  const room = ctx.createGain()
  const master = ctx.createGain()

  const dcBlock = ctx.createBiquadFilter()
  dcBlock.type = 'highpass'
  dcBlock.frequency.value = 24
  dcBlock.Q.value = 0.5

  const roomTone = ctx.createBiquadFilter()
  roomTone.type = 'lowpass'
  roomTone.frequency.value = 7800
  roomTone.Q.value = 0.5

  const convolver = ctx.createConvolver()
  convolver.normalize = false
  convolver.buffer = buildRoomImpulse(ctx)

  dry.connect(dcBlock)
  room.connect(roomTone).connect(convolver).connect(dcBlock)
  dcBlock.connect(master).connect(ctx.destination)

  return {
    dry,
    room,
    master,
    noise: {
      white: buildNoiseBuffer(ctx, 'white'),
      pink: buildNoiseBuffer(ctx, 'pink'),
    },
  }
}

function getAudioConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null
  const scope = window as Window & {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  return scope.AudioContext ?? scope.webkitAudioContext ?? null
}

function ensureContext(): { ctx: AudioContext; bus: OutputBus } | null {
  if (context && context.state !== 'closed' && bus) {
    return { ctx: context, bus }
  }
  const Ctor = getAudioConstructor()
  if (!Ctor) return null

  try {
    context = new Ctor({ latencyHint: 'interactive' })
  } catch {
    try {
      context = new Ctor()
    } catch {
      return null
    }
  }

  bus = createOutputBus(context)
  activeVoices.clear()
  latestByKey.clear()
  resumeInFlight = null
  primed = false
  wokeAt = context.state === 'running' ? nowMs() : -Infinity

  context.addEventListener?.('statechange', () => {
    if (context?.state === 'running') {
      wokeAt = nowMs()
    } else {
      primed = false
    }
  })

  return { ctx: context, bus }
}

// Amorçage silencieux par AudioBufferSourceNode (1 échantillon à 0) : réveille la sortie
// matérielle sans toucher à OscillatorNode.
function primePipeline(ctx: AudioContext) {
  if (primed || ctx.state !== 'running') return
  primed = true
  try {
    const silent = ctx.createBuffer(1, 1, ctx.sampleRate)
    const src = ctx.createBufferSource()
    src.buffer = silent
    src.connect(ctx.destination)
    src.start(0)
    src.onended = () => {
      src.disconnect()
    }
  } catch {
    // Ignore si le contexte a été suspendu entre-temps.
  }
}

function resumeContext(ctx: AudioContext): Promise<boolean> {
  if (ctx.state === 'running') {
    if (!Number.isFinite(wokeAt)) wokeAt = nowMs()
    primePipeline(ctx)
    return Promise.resolve(true)
  }
  if (resumeInFlight) return resumeInFlight

  resumeInFlight = ctx
    .resume()
    .then(() => {
      const running = ctx.state === 'running'
      if (running) {
        wokeAt = nowMs()
        primePipeline(ctx)
      }
      return running
    })
    .catch(() => false)
    .finally(() => {
      resumeInFlight = null
    })

  return resumeInFlight
}

function clearHiddenSuspend() {
  if (hiddenTimer !== undefined) {
    clearTimeout(hiddenTimer)
    hiddenTimer = undefined
  }
}

function warmUp() {
  if (!enabled) return
  clearHiddenSuspend()
  const ready = ensureContext()
  if (!ready) return
  if (ready.ctx.state !== 'running') {
    void resumeContext(ready.ctx)
  } else {
    primePipeline(ready.ctx)
  }
}

if (typeof window !== 'undefined') {
  const onGesture = () => warmUp()
  for (const type of ['pointerdown', 'keydown', 'touchstart'] as const) {
    window.addEventListener(type, onGesture, { capture: true, passive: true })
  }

  document.addEventListener('visibilitychange', () => {
    clearHiddenSuspend()
    if (document.hidden) {
      if (!context || context.state !== 'running') return
      hiddenTimer = setTimeout(() => {
        hiddenTimer = undefined
        if (document.hidden && activeVoices.size === 0 && context?.state === 'running') {
          void context.suspend().catch(() => {})
        }
      }, HIDDEN_SUSPEND_MS)
    } else if (enabled && context && context.state === 'suspended') {
      void resumeContext(context)
    }
  })
}

function cancelAndFade(param: AudioParam, at: number, duration: number) {
  if (typeof param.cancelAndHoldAtTime === 'function') {
    param.cancelAndHoldAtTime(at)
  } else {
    param.cancelScheduledValues(at)
    param.setValueAtTime(param.value, at)
  }
  param.linearRampToValueAtTime(0, at + duration)
}

function cleanupVoice(voice: ActiveVoice) {
  if (voice.ended) return
  voice.ended = true
  if (voice.timer !== undefined) clearTimeout(voice.timer)
  for (const node of voice.nodes) {
    try {
      node.disconnect()
    } catch {
      // Déjà déconnecté.
    }
  }
  activeVoices.delete(voice)
  if (latestByKey.get(voice.key) === voice) latestByKey.delete(voice.key)
}

function fadeOutVoice(voice: ActiveVoice, at: number, duration: number) {
  if (voice.ended || voice.fading) return
  voice.fading = true
  cancelAndFade(voice.gain.gain, at, duration)
  const stopAt = at + duration + 0.015
  for (const src of voice.sources) {
    try {
      src.stop(stopAt)
    } catch {
      // Source déjà arrêtée.
    }
  }
  if (voice.timer !== undefined) clearTimeout(voice.timer)
  const delayMs = context
    ? Math.max(0, (stopAt - context.currentTime + 0.08) * 1000)
    : duration * 1000 + 80
  voice.timer = setTimeout(() => cleanupVoice(voice), delayMs)
}

function stopAllVoices() {
  if (!context) return
  const at = context.currentTime
  for (const voice of [...activeVoices]) {
    fadeOutVoice(voice, at, 0.018)
  }
}

interface CueBuilder {
  tone(opts: {
    freq: number
    glideTo?: number
    glideTime?: number
    detune?: number
    waveform?: OscillatorType
    attack: number
    decay: number
    peak: number
    offset?: number
    pan?: number
  }): void
  noise(opts: {
    color?: NoiseColor
    filterType: BiquadFilterType
    freq: number
    glideTo?: number
    glideTime?: number
    q?: number
    attack: number
    decay: number
    peak: number
    offset?: number
    pan?: number
  }): void
  chime(opts: {
    freq: number
    peak: number
    decay: number
    attack?: number
    offset?: number
    pan?: number
    brightness?: number
    mallet?: number
    shimmer?: boolean
  }): void
  wood(opts: {
    freq: number
    peak: number
    decay: number
    attack?: number
    offset?: number
    pan?: number
    mallet?: number
  }): void
}

export interface RenderCueParams {
  key: CueKey
  streak?: number
  last?: boolean
  direction?: number
  random?: () => number
}

interface CueSpec {
  room: number
  retrigger: 'replace' | 'stack'
  replaceFade?: number
  minIntervalMs?: number
  build: (b: CueBuilder, random: () => number) => void
}

function specFor(params: RenderCueParams): CueSpec {
  switch (params.key) {
    case 'correct': {
      const streak = params.streak ?? 1
      const strong = Boolean(params.last || (streak > 0 && streak % 5 === 0))
      const step = Math.min(STREAK_SEMITONES.length - 1, Math.max(0, streak - 1))
      const base = 523.25 * semitoneRatio(STREAK_SEMITONES[step])
      return {
        room: strong ? 0.18 : 0.15,
        retrigger: 'stack',
        build(b) {
          if (strong) {
            // Arpège lumineux (fondamentale → tierce → quinte → octave) + assise grave douce.
            b.tone({
              freq: base * 0.5,
              waveform: 'triangle',
              attack: 0.02,
              decay: 0.58,
              peak: 0.17,
              offset: 0.008,
              pan: 0,
            })
            b.chime({
              freq: base,
              peak: 0.37,
              decay: 0.54,
              offset: 0,
              pan: -0.2,
              brightness: 1.0,
              mallet: 0.08,
            })
            b.chime({
              freq: base * 1.25,
              peak: 0.33,
              decay: 0.56,
              offset: 0.048,
              pan: -0.04,
              brightness: 1.0,
              mallet: 0.068,
            })
            b.chime({
              freq: base * 1.5,
              peak: 0.35,
              decay: 0.64,
              offset: 0.096,
              pan: 0.14,
              brightness: 1.05,
              mallet: 0.068,
            })
            b.chime({
              freq: base * 2,
              peak: 0.28,
              decay: 0.76,
              offset: 0.144,
              pan: 0.24,
              brightness: 0.9,
              mallet: 0.052,
              shimmer: true,
            })
          } else {
            // Quinte montante claire et cristalline.
            b.chime({
              freq: base,
              peak: 0.38,
              decay: 0.48,
              offset: 0,
              pan: -0.14,
              brightness: 1.0,
              mallet: 0.078,
            })
            b.chime({
              freq: base * 1.5,
              peak: 0.35,
              decay: 0.58,
              offset: 0.062,
              pan: 0.16,
              brightness: 1.05,
              mallet: 0.068,
              shimmer: true,
            })
          }
        },
      }
    }

    case 'wrong':
      return {
        room: 0.07,
        retrigger: 'replace',
        replaceFade: 0.018,
        // Chaque nouvelle tentative rejoue l'attaque immédiatement, même en rafale.
        minIntervalMs: 0,
        build(b, random) {
          const pitch = vary(0.018, random)
          const level = vary(0.03, random)
          // Double pulsation bois/marimba descendante : ferme, lisible, sans agressivité.
          b.tone({
            freq: 165 * pitch,
            glideTo: 102 * pitch,
            glideTime: 0.034,
            attack: 0.002,
            decay: 0.065,
            peak: 0.19 * level,
            offset: 0,
            pan: 0,
          })
          b.wood({
            freq: 330 * pitch,
            peak: 0.34 * level,
            decay: 0.16,
            offset: 0,
            pan: -0.08,
            mallet: 0.11 * level,
          })
          b.wood({
            freq: 247 * pitch,
            peak: 0.36 * level,
            decay: 0.22,
            offset: 0.076,
            pan: 0.08,
            mallet: 0.1 * level,
          })
        },
      }

    case 'reveal':
      return {
        room: 0.15,
        retrigger: 'replace',
        replaceFade: 0.03,
        build(b) {
          // Deux notes douces qui dévoilent la réponse + souffle d'air discret en arrière-plan.
          b.noise({
            color: 'pink',
            filterType: 'bandpass',
            freq: 1700,
            glideTo: 3400,
            glideTime: 0.16,
            q: 1.1,
            attack: 0.022,
            decay: 0.14,
            peak: 0.042,
            offset: 0,
          })
          b.chime({
            freq: 659.25,
            peak: 0.29,
            decay: 0.29,
            attack: 0.006,
            offset: 0,
            pan: -0.12,
            brightness: 0.65,
            mallet: 0.032,
          })
          b.chime({
            freq: 493.88,
            peak: 0.31,
            decay: 0.43,
            attack: 0.008,
            offset: 0.078,
            pan: 0.14,
            brightness: 0.55,
            mallet: 0.026,
          })
        },
      }

    case 'toggle':
      return {
        room: 0.1,
        retrigger: 'replace',
        replaceFade: 0.015,
        build(b) {
          // Déclic franc + micro-accord montant pour confirmer le retour du son.
          b.tone({
            freq: 480,
            glideTo: 300,
            glideTime: 0.012,
            attack: 0.0015,
            decay: 0.026,
            peak: 0.21,
            offset: 0,
          })
          b.noise({
            color: 'white',
            filterType: 'bandpass',
            freq: 3800,
            q: 1.6,
            attack: 0.001,
            decay: 0.005,
            peak: 0.14,
            offset: 0,
          })
          b.chime({
            freq: 880,
            peak: 0.24,
            decay: 0.1,
            attack: 0.002,
            offset: 0.008,
            pan: -0.08,
            brightness: 0.8,
            mallet: 0,
          })
          b.chime({
            freq: 1174.66,
            peak: 0.27,
            decay: 0.16,
            attack: 0.002,
            offset: 0.04,
            pan: 0.08,
            brightness: 0.85,
            mallet: 0,
          })
        },
      }

    case 'select': {
      const dir = params.direction ?? 0
      const dirShift = dir < 0 ? 0.6 : dir > 0 ? -0.6 : 0
      return {
        room: 0.05,
        retrigger: 'replace',
        replaceFade: 0.01,
        minIntervalMs: 26,
        build(b, random) {
          const pitch = semitoneRatio(dirShift) * vary(0.01, random)
          const level = vary(0.04, random)
          b.tone({
            freq: 960 * pitch,
            glideTo: 780 * pitch,
            glideTime: 0.01,
            attack: 0.0015,
            decay: 0.045,
            peak: 0.2 * level,
            offset: 0,
          })
          b.tone({
            freq: 2060 * pitch,
            attack: 0.0015,
            decay: 0.028,
            peak: 0.058 * level,
            offset: 0,
          })
          b.noise({
            color: 'white',
            filterType: 'bandpass',
            freq: 4400,
            q: 1.5,
            attack: 0.001,
            decay: 0.004,
            peak: 0.105 * level,
            offset: 0,
          })
        },
      }
    }

    case 'tap':
      return {
        room: 0.05,
        retrigger: 'replace',
        replaceFade: 0.01,
        minIntervalMs: 22,
        build(b, random) {
          const pitch = vary(0.015, random)
          const level = vary(0.04, random)
          // Contact sec + petite résonance verre/bois : discret mais distinct.
          b.tone({
            freq: 520 * pitch,
            glideTo: 330 * pitch,
            glideTime: 0.013,
            attack: 0.0015,
            decay: 0.04,
            peak: 0.18 * level,
            offset: 0,
          })
          b.tone({
            freq: 1240 * pitch,
            attack: 0.002,
            decay: 0.072,
            peak: 0.072 * level,
            offset: 0,
          })
          b.tone({
            freq: 3410 * pitch,
            attack: 0.0015,
            decay: 0.028,
            peak: 0.022 * level,
            offset: 0,
          })
          b.noise({
            color: 'white',
            filterType: 'bandpass',
            freq: 4600,
            q: 1.4,
            attack: 0.001,
            decay: 0.004,
            peak: 0.1 * level,
            offset: 0,
          })
        },
      }
  }
}

function scheduleVoice(
  ctx: BaseAudioContext,
  output: OutputBus,
  params: RenderCueParams,
  startAt: number,
  spec: CueSpec,
): { voice: ActiveVoice; endAt: number } {
  const random = params.random ?? Math.random
  const maxFreq = ctx.sampleRate * 0.44

  const cueGain = ctx.createGain()
  cueGain.gain.value = 1
  cueGain.connect(output.dry)

  const nodes: AudioNode[] = [cueGain]
  if (spec.room > 0) {
    const send = ctx.createGain()
    send.gain.value = spec.room
    cueGain.connect(send).connect(output.room)
    nodes.push(send)
  }

  const sources: AudioScheduledSourceNode[] = []
  let endAt = startAt

  const connectWithPan = (node: AudioNode, pan?: number) => {
    if (pan && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner()
      panner.pan.value = clamp(pan, -1, 1)
      node.connect(panner).connect(cueGain)
      nodes.push(panner)
    } else {
      node.connect(cueGain)
    }
  }

  const scheduleEnvelope = (
    gain: GainNode,
    peak: number,
    t0: number,
    attack: number,
    decay: number,
    source: AudioScheduledSourceNode,
  ) => {
    const safeAttack = Math.max(0.001, attack)
    const safeDecay = Math.max(0.003, decay)
    const tau = safeDecay / LN_1000
    const tailAt = t0 + safeAttack + safeDecay
    const zeroAt = tailAt + 0.012
    const stopAt = zeroAt + 0.012

    gain.gain.setValueAtTime(0, t0)
    gain.gain.linearRampToValueAtTime(peak, t0 + safeAttack)
    gain.gain.setTargetAtTime(0, t0 + safeAttack, tau)
    gain.gain.setValueAtTime(peak * 0.001, tailAt)
    gain.gain.linearRampToValueAtTime(0, zeroAt)

    source.stop(stopAt)
    sources.push(source)
    if (stopAt > endAt) endAt = stopAt
  }

  const builder: CueBuilder = {
    tone({
      freq,
      glideTo,
      glideTime,
      detune,
      waveform = 'sine',
      attack,
      decay,
      peak,
      offset = 0,
      pan,
    }) {
      if (peak <= 0 || freq > maxFreq) return
      const t0 = startAt + offset
      const osc = ctx.createOscillator()
      osc.type = waveform
      const startFreq = clamp(freq, 20, maxFreq)
      osc.frequency.setValueAtTime(startFreq, t0)
      if (glideTo !== undefined) {
        const targetFreq = clamp(glideTo, 20, maxFreq)
        const dur = Math.max(0.002, glideTime ?? attack + decay)
        osc.frequency.exponentialRampToValueAtTime(targetFreq, t0 + dur)
      }
      if (detune) osc.detune.value = detune

      const amp = ctx.createGain()
      osc.connect(amp)
      connectWithPan(amp, pan)
      nodes.push(osc, amp)

      osc.start(t0)
      scheduleEnvelope(amp, peak, t0, attack, decay, osc)
    },

    noise({
      color = 'white',
      filterType,
      freq,
      glideTo,
      glideTime,
      q = 1,
      attack,
      decay,
      peak,
      offset = 0,
      pan,
    }) {
      if (peak <= 0) return
      const t0 = startAt + offset
      const buffer = output.noise[color]
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = filterType
      filter.Q.value = q
      const startFreq = clamp(freq, 30, maxFreq)
      filter.frequency.setValueAtTime(startFreq, t0)
      if (glideTo !== undefined) {
        const targetFreq = clamp(glideTo, 30, maxFreq)
        const dur = Math.max(0.002, glideTime ?? attack + decay)
        filter.frequency.exponentialRampToValueAtTime(targetFreq, t0 + dur)
      }

      const amp = ctx.createGain()
      src.connect(filter).connect(amp)
      connectWithPan(amp, pan)
      nodes.push(src, filter, amp)

      src.start(t0, random() * buffer.duration)
      scheduleEnvelope(amp, peak, t0, attack, decay, src)
    },

    chime({
      freq,
      peak,
      decay,
      attack = 0.003,
      offset = 0,
      pan = 0,
      brightness = 1,
      mallet = 0.04,
      shimmer = false,
    }) {
      // Fondamentale chaleureuse + harmoniques acoustiques ouvertes jusqu'à ~12 kHz.
      builder.tone({ freq, attack, decay, peak, offset, pan })
      builder.tone({
        freq: freq * 2,
        attack,
        decay: decay * 0.56,
        peak: peak * 0.28 * brightness,
        offset,
        pan: clamp(pan * 0.85, -1, 1),
      })
      builder.tone({
        freq: freq * 3,
        attack: Math.max(0.002, attack * 0.85),
        decay: decay * 0.3,
        peak: peak * 0.11 * brightness,
        offset,
        pan: clamp(pan + 0.06, -1, 1),
      })
      builder.tone({
        freq: freq * 4,
        attack: 0.002,
        decay: decay * 0.18,
        peak: peak * 0.055 * brightness,
        offset,
        pan: clamp(pan - 0.06, -1, 1),
      })
      if (shimmer) {
        builder.tone({
          freq: freq * 2,
          detune: 4.5,
          attack: attack + 0.008,
          decay: decay * 0.65,
          peak: peak * 0.09,
          offset,
          pan: clamp(pan + 0.18, -1, 1),
        })
        builder.tone({
          freq: freq * 2,
          detune: -4.5,
          attack: attack + 0.008,
          decay: decay * 0.65,
          peak: peak * 0.09,
          offset,
          pan: clamp(pan - 0.18, -1, 1),
        })
      }
      if (mallet > 0) {
        builder.noise({
          color: 'pink',
          filterType: 'bandpass',
          freq: clamp(freq * 4.5, 3200, 7200),
          q: 1.1,
          attack: 0.001,
          decay: 0.0055,
          peak: mallet,
          offset,
          pan,
        })
      }
    },

    wood({ freq, peak, decay, attack = 0.0025, offset = 0, pan = 0, mallet = 0.06 }) {
      // Lame de bois / marimba accordée : fondamentale souple + partiel caractéristique 3.98x.
      builder.tone({
        freq: freq * 1.045,
        glideTo: freq,
        glideTime: 0.015,
        attack,
        decay,
        peak,
        offset,
        pan,
      })
      builder.tone({
        freq: freq * 2,
        attack,
        decay: decay * 0.42,
        peak: peak * 0.14,
        offset,
        pan,
      })
      builder.tone({
        freq: freq * 3.98,
        attack: 0.0018,
        decay: decay * 0.24,
        peak: peak * 0.17,
        offset,
        pan: clamp(pan * 0.7, -1, 1),
      })
      if (mallet > 0) {
        builder.noise({
          color: 'pink',
          filterType: 'bandpass',
          freq: 2900,
          q: 1.0,
          attack: 0.001,
          decay: 0.007,
          peak: mallet,
          offset,
          pan,
        })
      }
    },
  }

  spec.build(builder, random)

  return {
    voice: {
      key: params.key,
      gain: cueGain,
      sources,
      nodes,
      ended: false,
      fading: false,
    },
    endAt,
  }
}

function dispatchLive(
  ctx: AudioContext,
  output: OutputBus,
  params: RenderCueParams,
  spec: CueSpec,
  justWoke: boolean,
) {
  if (!enabled || ctx.state !== 'running') return
  clearHiddenSuspend()
  primePipeline(ctx)

  const warming = justWoke || ctx.currentTime < 0.04 || nowMs() - wokeAt < WAKE_SETTLE_MS
  const baseLead = Math.max(LEAD_MIN, (ctx.baseLatency || 0.01) + LEAD_MARGIN)
  const lead = warming ? baseLead + LEAD_WAKE_EXTRA : baseLead
  const startAt = ctx.currentTime + lead

  if (spec.retrigger === 'replace') {
    const previous = latestByKey.get(params.key)
    if (previous) fadeOutVoice(previous, startAt, spec.replaceFade ?? 0.015)
  }

  // Protège le headroom sans compresseur si plusieurs sons se chevauchent.
  let oldest: ActiveVoice | undefined
  let liveCount = 0
  for (const voice of activeVoices) {
    if (voice.fading) continue
    oldest ??= voice
    liveCount++
  }
  if (oldest && liveCount >= MAX_VOICES) {
    fadeOutVoice(oldest, startAt, 0.018)
  }

  const { voice, endAt } = scheduleVoice(ctx, output, params, startAt, spec)
  activeVoices.add(voice)
  latestByKey.set(params.key, voice)

  const cleanupDelayMs = Math.max(40, (endAt - ctx.currentTime + 0.12) * 1000)
  voice.timer = setTimeout(() => cleanupVoice(voice), cleanupDelayMs)
}

function trigger(params: RenderCueParams) {
  if (!enabled) return
  const spec = specFor(params)
  const minInterval = spec.minIntervalMs ?? 0
  if (minInterval > 0) {
    const now = nowMs()
    const prev = lastTriggeredAt.get(params.key)
    if (prev !== undefined && now - prev < minInterval) return
    lastTriggeredAt.set(params.key, now)
  }

  const ready = ensureContext()
  if (!ready) return

  if (ready.ctx.state === 'running') {
    dispatchLive(ready.ctx, ready.bus, params, spec, false)
    return
  }

  const requestedAt = nowMs()
  void resumeContext(ready.ctx).then((running) => {
    if (!running || !enabled || ready.ctx !== context) return
    if (nowMs() - requestedAt > RESUME_FRESHNESS_MS) return
    dispatchLive(ready.ctx, ready.bus, params, spec, true)
  })
}

// Utilisé pour l'audit acoustique hors-ligne (niveaux, dynamique, absence d'écrêtage).
export async function renderCueOffline(
  params: RenderCueParams,
  options: { sampleRate?: number; startOffset?: number; duration?: number } = {},
): Promise<AudioBuffer> {
  const sampleRate = options.sampleRate ?? 48_000
  const startOffset = options.startOffset ?? 0
  const duration = options.duration ?? 1.5
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(duration * sampleRate)), sampleRate)
  const output = createOutputBus(ctx)
  const spec = specFor(params)
  scheduleVoice(ctx, output, { random: seeded(42), ...params }, startOffset, spec)
  return ctx.startRendering()
}

export const sounds = {
  enabled: () => enabled,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  toggle() {
    enabled = !enabled
    if (enabled) {
      trigger({ key: 'toggle' })
    } else {
      stopAllVoices()
    }
    try {
      localStorage.setItem(preference, enabled ? 'on' : 'off')
    } catch {
      // Dans ce cas, le réglage ne vaut que pour la session en cours.
    }
    for (const listener of listeners) listener()
    return enabled
  },
  wrong() {
    trigger({ key: 'wrong' })
  },
  correct(streak: number, last: boolean) {
    trigger({ key: 'correct', streak, last })
  },
  reveal() {
    trigger({ key: 'reveal' })
  },
  select(direction?: number) {
    trigger({ key: 'select', direction })
  },
  tap() {
    trigger({ key: 'tap' })
  },
}
