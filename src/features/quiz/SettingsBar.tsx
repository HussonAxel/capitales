import { ArrowRight, Earth, Timer } from 'lucide-react'
import { Picker, type Option } from '../../components/Picker'
import { idsIn, regions } from '../../data/places'
import type { Settings } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'
import { LevelIcon } from './LevelIcon'

interface Props {
  settings: Settings
  change: (patch: Partial<Settings>) => void
}

export function SettingsBar({ settings, change }: Props) {
  const { t } = useLanguage()
  const { region, unOnly, target, level, speedrun } = settings
  const toCapital = target === 'capital'
  const levelChoices: Option<Settings['level']>[] = [
    { value: 'easy', label: t.levels.easy, hint: t.header.easyHint },
    { value: 'hard', label: t.levels.hard, hint: t.header.hardHint },
    { value: 'expert', label: t.levels.expert, hint: t.header.expertHint },
  ]
  return (
    <nav className="controls" aria-label={t.header.settings}>
      <Picker
        title={t.header.direction}
        align="left"
        value={target}
        onChange={(target) => change({ target })}
        options={[
          { value: 'capital', label: t.countryToCapital },
          { value: 'country', label: t.capitalToCountry },
        ]}
      >
        <span className="direction">
          {toCapital ? t.country : t.capital} <ArrowRight size={17} />{' '}
          {toCapital ? t.capital : t.country}
        </span>
      </Picker>
      <Picker
        title={t.header.region}
        align="center"
        value={region}
        options={regions.map((value) => ({ value, label: t.regions[value] }))}
        onChange={(region) => change({ region })}
        toggle={{
          label: t.header.unOnly,
          hint: t.header.unOnlyHint(idsIn({ region, unOnly: true }).length),
          checked: unOnly,
          onChange: (unOnly) => change({ unOnly }),
        }}
      >
        <Earth className="menu-icon" size={19} />
        {region === 'north' || region === 'south' ? (
          <>
            <span className="wide-label">{t.regions[region]}</span>
            <span className="narrow-label">
              {region === 'north' ? t.header.shortNorth : t.header.shortSouth}
            </span>
          </>
        ) : (
          <span>{t.regions[region]}</span>
        )}
      </Picker>
      <Picker
        title={t.header.level}
        value={level}
        options={levelChoices}
        onChange={(level) => change({ level })}
        toggle={{
          label: t.speedrun.name,
          hint: t.speedrun.hint,
          checked: speedrun,
          onChange: (speedrun) => change({ speedrun }),
        }}
      >
        {speedrun ? <Timer className="menu-icon" size={20} /> : <LevelIcon level={level} />}
        {level === 'expert' ? (
          <>
            <span className="full-level">{t.levels[level]}</span>
            <span className="short-level">{t.header.shortExpert}</span>
          </>
        ) : (
          <span>{t.levels[level]}</span>
        )}
      </Picker>
    </nav>
  )
}
