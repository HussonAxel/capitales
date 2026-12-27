import { afterEach, describe, expect, it, vi } from 'vitest'
import { FakeAudioContext } from './fakeAudio'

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
