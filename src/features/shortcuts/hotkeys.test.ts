import { describe, expect, it, vi } from 'vitest'
import {
  findAppHotkeyConflicts,
  parseHotkey,
  type AppHotkeyId,
  type HotkeyChord,
  type HotkeyChordRecorderValidationContext,
} from '@tanstack/react-hotkeys'
import {
  appHotkeys,
  hotkeysStorageKey,
  restoreHotkeys,
  saveHotkeys,
  validateRecordedHotkey,
} from './hotkeys'
import { en } from '../../i18n/en'
import { fr, type Messages } from '../../i18n/fr'

function makeContext(chord: HotkeyChord): HotkeyChordRecorderValidationContext {
  return {
    kind: 'chord',
    event: {} as KeyboardEvent,
    parsedChord: parseHotkey(chord, 'linux'),
    platform: 'linux',
  }
}

describe('raccourcis clavier', () => {
  it('ne déclare aucun conflit par défaut sur aucune plateforme', () => {
    expect(findAppHotkeyConflicts(appHotkeys)).toEqual([])
  })

  it('enregistre et restaure les raccourcis personnalisés en ignorant les données invalides', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    })
    try {
      expect(restoreHotkeys()).toEqual({})
      expect(
        saveHotkeys({
          'question.prev': 'Alt+ArrowLeft',
          'question.next': 'Alt+ArrowRight',
          'sound.toggle': null,
        }),
      ).toBe(true)
      expect(restoreHotkeys()).toEqual({
        'question.prev': 'Alt+ArrowLeft',
        'question.next': 'Alt+ArrowRight',
        'sound.toggle': null,
      })

      store.set(
        hotkeysStorageKey,
        JSON.stringify({
          'question.prev': 'Mod+P',
          'inconnu.action': 'Mod+X',
          'question.next': 42,
        }),
      )
      expect(restoreHotkeys()).toEqual({ 'question.prev': 'Mod+P' })

      store.set(hotkeysStorageKey, '{corrompu')
      expect(restoreHotkeys()).toEqual({})
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('protège la saisie contre les lettres nues et signale les conflits', () => {
    const validate = (id: AppHotkeyId, chord: HotkeyChord) =>
      validateRecordedHotkey(id, chord, makeContext(chord), () => [], fr.shortcuts)
    for (const chord of ['P', 'ArrowLeft', 'Space', 'Tab'] as const)
      expect(validate('question.prev', chord), chord).toBeTypeOf('string')
    expect(validate('question.prev', 'Alt+ArrowLeft')).toBe(true)
    expect(validate('answer.complete', 'Tab')).toBe(true)
    expect(validate('question.reveal', 'F2')).toBe(true)

    const conflict = (messages: Messages) =>
      validateRecordedHotkey(
        'question.next',
        'Mod+ArrowLeft',
        makeContext('Mod+ArrowLeft'),
        () => [appHotkeys['question.prev']],
        messages.shortcuts,
      )
    expect(conflict(fr)).toContain('Question précédente')
    expect(conflict(en)).toContain('Previous question')
  })
})
