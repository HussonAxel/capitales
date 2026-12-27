import { useSyncExternalStore } from 'react'

const media = window.matchMedia('(pointer: fine)')

function subscribe(notify: () => void) {
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

// Vrai avec une souris ou un pavé tactile, faux sur un écran tactile.
export function useFinePointer() {
  return useSyncExternalStore(subscribe, () => media.matches)
}
