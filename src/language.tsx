import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { directories, type Directory } from './data/directory'
import { en } from './i18n/en'
import { fr, type Messages } from './i18n/fr'
import { restoreLanguage, saveLanguage, type Language } from './i18n/language'

const messages: Record<Language, Messages> = { fr, en }

interface LanguageValue {
  language: Language
  setLanguage: (language: Language) => void
  // Les textes de l’interface.
  t: Messages
  // Les pays et les capitales.
  directory: Directory
}

const LanguageContext = createContext<LanguageValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(restoreLanguage)
  const value = useMemo(
    () => ({
      language,
      setLanguage(next: Language) {
        setLanguage(next)
        saveLanguage(next)
      },
      t: messages[language],
      directory: directories[language],
    }),
    [language],
  )

  useLayoutEffect(() => {
    const { title, description } = messages[language]
    document.documentElement.lang = language
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [language])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('Langue introuvable')
  return value
}
