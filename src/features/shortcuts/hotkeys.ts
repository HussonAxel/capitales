import {
  defineAppHotkeys,
  type AppHotkey,
  type AppHotkeyId,
  type CustomHotkeys,
  type Hotkey,
  type HotkeyChord,
  type HotkeyChordRecorderValidationContext,
} from '@tanstack/react-hotkeys'
import type { Messages } from '../../i18n/fr'

export const hotkeysStorageKey = 'meridien:hotkeys:v1'

export const hotkeyGroups = ['navigation', 'typing', 'interface'] as const
export type HotkeyGroup = (typeof hotkeyGroups)[number]

// Les noms et descriptions sont dans les textes de l’interface.
export interface MeridienHotkeyMeta {
  group: HotkeyGroup
}

export const appHotkeys = defineAppHotkeys({
  'question.prev': {
    hotkey: 'Mod+ArrowLeft',
    meta: { group: 'navigation' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
  'question.next': {
    hotkey: 'Mod+ArrowRight',
    meta: { group: 'navigation' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
  'question.reveal': {
    hotkey: 'Mod+I',
    meta: { group: 'navigation' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
  'answer.prev': {
    hotkey: 'ArrowUp',
    meta: { group: 'typing' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
  'answer.next': {
    hotkey: 'ArrowDown',
    meta: { group: 'typing' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
  'answer.complete': {
    hotkey: 'Tab',
    meta: { group: 'typing' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
  'answer.submit': {
    hotkey: 'Enter',
    meta: { group: 'typing' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false, requireReset: true },
  },
  'answer.clear': {
    hotkey: 'Escape',
    meta: { group: 'typing' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
  'atlas.toggle': {
    hotkey: 'Mod+G',
    meta: { group: 'interface' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
  'sound.toggle': {
    hotkey: 'Mod+Shift+S',
    meta: { group: 'interface' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
  'shortcuts.open': {
    hotkey: 'Mod+K',
    meta: { group: 'interface' } satisfies MeridienHotkeyMeta,
    options: { ignoreInputs: false },
  },
})

declare module '@tanstack/react-hotkeys' {
  interface Register {
    appHotkeys: typeof appHotkeys
  }
}

export function restoreHotkeys(): CustomHotkeys {
  try {
    const raw = localStorage.getItem(hotkeysStorageKey)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const cleaned: CustomHotkeys = {}
    for (const [id, binding] of Object.entries(parsed)) {
      if (!Object.hasOwn(appHotkeys, id)) continue
      if (binding === null || typeof binding === 'string') {
        cleaned[id as AppHotkeyId] = binding as Hotkey | null
      } else if (Array.isArray(binding) && binding.every((step) => typeof step === 'string')) {
        cleaned[id as AppHotkeyId] = binding as Hotkey
      }
    }
    return cleaned
  } catch {
    return {}
  }
}

export function saveHotkeys(custom: CustomHotkeys): boolean {
  try {
    localStorage.setItem(hotkeysStorageKey, JSON.stringify(custom))
    return true
  } catch {
    return false
  }
}

const editingKeys = new Set([
  'ArrowLeft',
  'ArrowRight',
  'Backspace',
  'Delete',
  'Space',
  'Home',
  'End',
])

const safeUnmodifiedInputKeys = new Set([
  'ArrowUp',
  'ArrowDown',
  'Enter',
  'Tab',
  'Escape',
  'PageUp',
  'PageDown',
  'Insert',
  'F1',
  'F2',
  'F3',
  'F4',
  'F5',
  'F6',
  'F7',
  'F8',
  'F9',
  'F10',
  'F11',
  'F12',
])

export function hotkeyName({ id }: AppHotkey, { hotkeys }: Messages['shortcuts']) {
  return hotkeys[id as AppHotkeyId].name
}

/**
 * Empêche d’enregistrer une lettre nue ou une touche d’édition sans modificateur,
 * car le champ de réponse reste focalisé pendant toute la partie.
 */
export function validateRecordedHotkey(
  id: AppHotkeyId,
  hotkey: HotkeyChord,
  context: HotkeyChordRecorderValidationContext,
  findConflicts: (
    id: AppHotkeyId,
    hotkey: Hotkey,
    recordedWith?: HotkeyChordRecorderValidationContext,
  ) => Array<AppHotkey>,
  t: Messages['shortcuts'],
): true | string {
  const { parsedChord } = context
  const hasCommandModifier = parsedChord.ctrl || parsedChord.alt || parsedChord.meta
  const key = parsedChord.key ?? parsedChord.code ?? ''

  if (!hasCommandModifier) {
    const isFunctionKey = /^F(?:[1-9]|1[0-2])$/.test(key)
    const isSinglePrintable = key.length === 1 || /^(?:Key[A-Z]|Digit[0-9]|Numpad[0-9])$/.test(key)
    if (isSinglePrintable || editingKeys.has(key)) {
      return t.needsModifier
    }
    if (!isFunctionKey && !safeUnmodifiedInputKeys.has(key)) {
      return t.keyNeedsModifier
    }
    if (id !== 'answer.complete' && key === 'Tab') {
      return t.tabReserved
    }
  }

  const [conflict] = findConflicts(id, hotkey, context)
  if (conflict) return t.conflict(hotkeyName(conflict, t))

  return true
}
