import { Keycap } from '../../components/Keycap'
import { useLanguage } from '../../i18n/LanguageProvider'

// Les touches du globe sont fixes : elles ne se modifient pas.
export function GlobeShortcuts() {
  const { t } = useLanguage()
  return (
    <section className="shortcuts-group shortcuts-globe" aria-label={t.globe.label}>
      <h3>{t.shortcuts.globe}</h3>
      <div className="globe-shortcuts-grid">
        <span>
          <span className="keycap-group light">
            <Keycap label="←" />
            <Keycap label="↑" />
            <Keycap label="↓" />
            <Keycap label="→" />
          </span>
          {t.shortcuts.rotate}
        </span>
        <span>
          <span className="keycap-group light">
            <Keycap label="+" />
            <Keycap label="−" />
          </span>
          {t.shortcuts.zoom}
        </span>
        <span>
          <span className="keycap-group light">
            <Keycap label={t.shortcuts.home} />
          </span>
          {t.globe.recenter}
        </span>
      </div>
    </section>
  )
}
