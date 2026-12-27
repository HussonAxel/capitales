import type { Language } from '../i18n/language'
import { names as english } from './en/places'
import { places as french, type Place, type Region } from './places'

// Le répertoire dans une langue. Les codes et les zones ne changent pas, une
// partie commencée continue donc quand on change de langue.
export interface Directory {
  places: Place[]
  byId: Record<string, Place>
  inRegion: (region: Region) => Place[]
  // Noms écrits sur la carte : les pays, et les territoires sans fiche dans le
  // jeu. Les nommer évite de laisser croire à un oubli.
  mapNames: Record<string, string>
}

function directory(places: Place[], territories: Record<string, string>): Directory {
  return {
    places,
    byId: Object.fromEntries(places.map((place) => [place.id, place])),
    inRegion: (region) =>
      region === 'world' ? places : places.filter((place) => place.region === region),
    mapNames: {
      ...territories,
      ...Object.fromEntries(places.map((place) => [place.id, place.country])),
    },
  }
}

export const directories: Record<Language, Directory> = {
  fr: directory(french, {
    AQ: 'Antarctique',
    EH: 'Sahara occidental',
    FK: 'Îles Malouines',
    GL: 'Groenland',
    NC: 'Nouvelle-Calédonie',
    PR: 'Porto Rico',
    TW: 'Taïwan',
    XK: 'Kosovo',
  }),
  en: directory(
    french.map(({ id, region }) => {
      const [country, capital, capitalAliases = [], countryAliases = [], note] = english[id]
      return { id, region, country, capital, capitalAliases, countryAliases, note }
    }),
    {
      AQ: 'Antarctica',
      EH: 'Western Sahara',
      FK: 'Falkland Islands',
      GL: 'Greenland',
      NC: 'New Caledonia',
      PR: 'Puerto Rico',
      TW: 'Taiwan',
      XK: 'Kosovo',
    },
  ),
}
