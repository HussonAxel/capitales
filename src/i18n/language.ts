export const languages = ['fr', 'en'] as const
export type Language = (typeof languages)[number]

// Chaque langue s’affiche sous son propre nom, pour rester lisible par ceux
// qui ne comprennent pas la langue en cours.
export const languageNames: Record<Language, string> = { fr: 'Français', en: 'English' }

const key = 'meridien:language:v1'

export function restoreLanguage(): Language {
  try {
    const saved = localStorage.getItem(key)
    return languages.find((language) => language === saved) ?? 'fr'
  } catch {
    return 'fr'
  }
}

export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(key, language)
  } catch {
    // Dans ce cas, le choix ne vaut que pour la session en cours.
  }
}
