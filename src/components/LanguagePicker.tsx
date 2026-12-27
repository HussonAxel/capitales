import { languageNames, languages } from '../i18n/language'
import { useLanguage } from '../i18n/LanguageProvider'
import { Picker } from './Picker'

export function LanguagePicker() {
  const { language, setLanguage, t } = useLanguage()
  return (
    <Picker
      className="language"
      title={t.header.language}
      value={language}
      options={languages.map((lang) => ({ value: lang, label: languageNames[lang], lang }))}
      onChange={setLanguage}
    >
      <span>{language.toUpperCase()}</span>
    </Picker>
  )
}
