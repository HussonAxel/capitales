import { Effect } from 'effect'
import { api } from './api'

// Enregistre toutes les données du compte dans un fichier. Faux en cas d’échec.
export async function downloadData(filename: string) {
  const data = await Effect.runPromise(
    api.exportAccountData().pipe(Effect.catch(() => Effect.succeed(null))),
  )
  if (!data) return false
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
  return true
}
