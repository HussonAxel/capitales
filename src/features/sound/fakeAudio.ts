// Un faux moteur Web Audio, qui note ce qu’on lui demande de jouer.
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

export class FakeAudioContext {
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
