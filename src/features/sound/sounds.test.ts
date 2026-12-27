import { afterEach, describe, expect, it, vi } from 'vitest'

class FakeAudioParam {
  value = 0
  readonly calls: Array<{ method: string; args: number[] }> = []

  setValueAtTime(value: number, time: number) {
    this.value = value
    this.calls.push({ method: 'setValueAtTime', args: [value, time] })
    return this
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.value = value
    this.calls.push({ method: 'linearRampToValueAtTime', args: [value, time] })
    return this
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    this.value = value
    this.calls.push({ method: 'exponentialRampToValueAtTime', args: [value, time] })
    return this
  }
  setTargetAtTime(target: number, time: number, constant: number) {
    this.calls.push({ method: 'setTargetAtTime', args: [target, time, constant] })
    return this
  }
  cancelScheduledValues(time: number) {
    this.calls.push({ method: 'cancelScheduledValues', args: [time] })
    return this
  }
  cancelAndHoldAtTime(time: number) {
    this.calls.push({ method: 'cancelAndHoldAtTime', args: [time] })
    return this
  }
}

class FakeNode {
  connect(target: FakeNode) {
    return target
  }
  disconnect() {}
}

class FakeGainNode extends FakeNode {
  readonly gain = new FakeAudioParam()
}

class FakeBiquadFilterNode extends FakeNode {
  type: BiquadFilterType = 'lowpass'
  readonly frequency = new FakeAudioParam()
  readonly Q = new FakeAudioParam()
}

class FakeStereoPannerNode extends FakeNode {
  readonly pan = new FakeAudioParam()
}

class FakeConvolverNode extends FakeNode {
  normalize = true
  buffer: FakeAudioBuffer | null = null
}

class FakeAudioBuffer {
  readonly channels: Float32Array[]
  readonly duration: number
  readonly length: number
  readonly sampleRate: number
  readonly numberOfChannels: number

  constructor(numberOfChannels: number, length: number, sampleRate: number) {
    this.numberOfChannels = numberOfChannels
    this.length = length
    this.sampleRate = sampleRate
    this.duration = length / sampleRate
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  }

  getChannelData(channel: number) {
    return this.channels[channel]!
  }
}

interface StartedOsc {
  type: OscillatorType
  when: number
  stopAt?: number
  freq: number
}

class FakeAudioContext {
  state: AudioContextState = 'running'
  currentTime = 0.5
  sampleRate = 48_000
  baseLatency = 0.0106667
  readonly destination = new FakeNode()
  readonly startedOscillators: StartedOsc[] = []
  readonly startedBuffers: number[] = []
  readonly createdNodes: string[] = []
  resumeCalls = 0
  suspendCalls = 0
  private pendingResume: (() => void) | null = null
  private listeners = new Map<string, Set<() => void>>()

  constructor() {
    FakeAudioContext.instances.push(this)
  }

  static instances: FakeAudioContext[] = []

  addEventListener(type: string, fn: () => void) {
    let set = this.listeners.get(type)
    if (!set) {
      set = new Set()
      this.listeners.set(type, set)
    }
    set.add(fn)
  }

  private emit(type: string) {
    for (const fn of this.listeners.get(type) ?? []) fn()
  }

  resume() {
    this.resumeCalls++
    if (this.state === 'running') return Promise.resolve()
    return new Promise<void>((resolve) => {
      this.pendingResume = () => {
        this.state = 'running'
        this.emit('statechange')
        resolve()
      }
    })
  }

  finishResume() {
    this.pendingResume?.()
    this.pendingResume = null
  }

  suspend() {
    this.suspendCalls++
    this.state = 'suspended'
    this.emit('statechange')
    return Promise.resolve()
  }

  createGain() {
    this.createdNodes.push('Gain')
    return new FakeGainNode()
  }

  createBiquadFilter() {
    this.createdNodes.push('BiquadFilter')
    return new FakeBiquadFilterNode()
  }

  createStereoPanner() {
    this.createdNodes.push('StereoPanner')
    return new FakeStereoPannerNode()
  }

  createConvolver() {
    this.createdNodes.push('Convolver')
    return new FakeConvolverNode()
  }

  createDynamicsCompressor() {
    this.createdNodes.push('DynamicsCompressor')
    throw new Error('Le moteur audio ne doit pas insérer de DynamicsCompressorNode.')
  }

  createWaveShaper() {
    this.createdNodes.push('WaveShaper')
    throw new Error('Le moteur audio ne doit pas insérer de WaveShaperNode.')
  }

  createBuffer(channels: number, length: number, sampleRate: number) {
    return new FakeAudioBuffer(channels, length, sampleRate)
  }

  createOscillator() {
    this.createdNodes.push('Oscillator')
    const osc = new FakeNode() as FakeNode & {
      type: OscillatorType
      frequency: FakeAudioParam
      detune: FakeAudioParam
      start: (when?: number) => void
      stop: (when?: number) => void
    }
    osc.type = 'sine'
    osc.frequency = new FakeAudioParam()
    osc.detune = new FakeAudioParam()
    let record: StartedOsc | undefined
    osc.start = (when = 0) => {
      const initialFreq =
        osc.frequency.calls.find((c) => c.method === 'setValueAtTime')?.args[0] ??
        osc.frequency.value
      record = { type: osc.type, when, freq: initialFreq }
      this.startedOscillators.push(record)
    }
    osc.stop = (when = 0) => {
      if (record) record.stopAt = when
    }
    return osc
  }

  createBufferSource() {
    this.createdNodes.push('BufferSource')
    const src = new FakeNode() as FakeNode & {
      buffer: FakeAudioBuffer | null
      loop: boolean
      onended: (() => void) | null
      start: (when?: number) => void
      stop: (when?: number) => void
    }
    src.buffer = null
    src.loop = false
    src.onended = null
    src.start = (when = 0) => {
      this.startedBuffers.push(when)
    }
    src.stop = () => {}
    return src
  }
}

async function loadSounds(initialState: AudioContextState = 'running') {
  vi.resetModules()
  FakeAudioContext.instances = []
  const store = new Map<string, string>()
  const windowListeners = new Map<string, Set<() => void>>()
  const docListeners = new Map<string, Set<() => void>>()

  class ConfiguredContext extends FakeAudioContext {
    constructor() {
      super()
      this.state = initialState
    }
  }

  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  })
  vi.stubGlobal('window', {
    AudioContext: ConfiguredContext,
    addEventListener: (type: string, fn: () => void) => {
      let set = windowListeners.get(type)
      if (!set) {
        set = new Set()
        windowListeners.set(type, set)
      }
      set.add(fn)
    },
  })
  vi.stubGlobal('document', {
    hidden: false,
    addEventListener: (type: string, fn: () => void) => {
      let set = docListeners.get(type)
      if (!set) {
        set = new Set()
        docListeners.set(type, set)
      }
      set.add(fn)
    },
  })

  const mod = await import('./sounds')
  return {
    sounds: mod.sounds,
    store,
    triggerGesture: (type = 'keydown') => {
      for (const fn of windowListeners.get(type) ?? []) fn()
    },
    getContext: () => FakeAudioContext.instances.at(-1),
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('moteur audio Web Audio', () => {
  it('construit une chaîne linéaire sans compresseur ni écrêteur et planifie devant baseLatency', async () => {
    const { sounds, getContext } = await loadSounds('running')

    sounds.correct(1, false)
    const ctx = getContext()!
    expect(ctx.createdNodes).not.toContain('DynamicsCompressor')
    expect(ctx.createdNodes).not.toContain('WaveShaper')
    expect(ctx.startedOscillators.length).toBeGreaterThan(0)

    const earliest = Math.min(...ctx.startedOscillators.map((osc) => osc.when))
    expect(earliest).toBeGreaterThanOrEqual(ctx.currentTime + ctx.baseLatency + 0.005)
  })

  it('ne suspend pas le contexte entre deux questions tant que l’onglet reste visible', async () => {
    vi.useFakeTimers()
    const { sounds, getContext } = await loadSounds('running')

    sounds.wrong()
    const ctx = getContext()!
    await vi.advanceTimersByTimeAsync(10_000)

    expect(ctx.suspendCalls).toBe(0)
    expect(ctx.state).toBe('running')
  })

  it('réveille un contexte suspendu avant de lancer les oscillateurs avec une marge de réveil', async () => {
    const { sounds, getContext } = await loadSounds('suspended')

    sounds.reveal()
    const ctx = getContext()!
    expect(ctx.resumeCalls).toBe(1)
    expect(ctx.startedOscillators).toHaveLength(0)

    ctx.finishResume()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(ctx.startedOscillators.length).toBeGreaterThan(0)
    const earliest = Math.min(...ctx.startedOscillators.map((osc) => osc.when))
    expect(earliest).toBeGreaterThanOrEqual(ctx.currentTime + ctx.baseLatency + 0.02)
  })

  it('préchauffe le pipeline sur un geste utilisateur sans déclencher d’oscillateur', async () => {
    const { triggerGesture, getContext } = await loadSounds('suspended')

    triggerGesture('keydown')
    const ctx = getContext()!
    expect(ctx.resumeCalls).toBe(1)
    expect(ctx.startedOscillators).toHaveLength(0)

    ctx.finishResume()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(ctx.startedOscillators).toHaveLength(0)
    expect(ctx.startedBuffers.length).toBeGreaterThanOrEqual(1)
  })

  it('rejoue immédiatement les erreurs en rafale et coupe proprement lors du silence', async () => {
    const { sounds, store, getContext } = await loadSounds('running')

    sounds.wrong()
    const ctx = getContext()!
    const afterFirst = ctx.startedOscillators.length
    sounds.wrong()
    expect(ctx.startedOscillators.length).toBeGreaterThan(afterFirst)

    const listener = vi.fn()
    const unsubscribe = sounds.subscribe(listener)

    expect(sounds.toggle()).toBe(false)
    expect(sounds.enabled()).toBe(false)
    expect(store.get('meridien:sound:v1')).toBe('off')
    expect(listener).toHaveBeenCalledTimes(1)

    const beforeMuted = ctx.startedOscillators.length
    sounds.correct(3, false)
    sounds.tap()
    expect(ctx.startedOscillators.length).toBe(beforeMuted)

    expect(sounds.toggle()).toBe(true)
    expect(ctx.startedOscillators.length).toBeGreaterThan(beforeMuted)
    unsubscribe()
  })

  it('n’envoie rien si le son est coupé avant la fin du réveil asynchrone', async () => {
    const { sounds, getContext } = await loadSounds('suspended')

    sounds.correct(2, false)
    const ctx = getContext()!
    sounds.toggle()
    ctx.finishResume()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(ctx.startedOscillators).toHaveLength(0)
  })

  it('module légèrement la hauteur de select selon la direction de navigation', async () => {
    vi.useFakeTimers()
    const { sounds, getContext } = await loadSounds('running')

    sounds.select(-1)
    const ctx = getContext()!
    const upFreq = ctx.startedOscillators[0]!.freq

    await vi.advanceTimersByTimeAsync(40)
    const beforeDown = ctx.startedOscillators.length
    sounds.select(1)
    const downFreq = ctx.startedOscillators[beforeDown]!.freq

    expect(upFreq).toBeGreaterThan(downFreq)
  })
})
