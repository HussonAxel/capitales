import { readWorld, type World } from './map/world'

const files = new Map<string, Promise<World>>()

// Chaque fond de carte n’est téléchargé qu’une fois, sauf après un échec.
export function loadWorld(file: string) {
  let loading = files.get(file)
  if (!loading) {
    loading = fetch(file)
      .then((response) => response.json())
      .then(readWorld)
      .catch((error) => {
        files.delete(file)
        throw error
      })
    files.set(file, loading)
  }
  return loading
}
