import type { Language } from '../i18n/language'
import { names as english } from './en/places'
import { inZone, places as french, type Place, type Zone } from './places'

// Le répertoire dans une langue. Les codes et les zones ne changent pas, une
// partie commencée continue donc quand on change de langue.
export interface Directory {
  places: Place[]
  byId: Record<string, Place>
  inZone: (zone: Zone) => Place[]
  // Noms écrits sur la carte : les fiches, et les territoires qui n’en ont
  // pas. Les nommer évite de laisser croire à un oubli.
  mapNames: Record<string, string>
}

function directory(places: Place[], territories: Record<string, string>): Directory {
  return {
    places,
    byId: Object.fromEntries(places.map((place) => [place.id, place])),
    inZone: (zone) => places.filter((place) => inZone(place, zone)),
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
  }),
  en: directory(
    french.map(({ id, region, territory }) => {
      const [country, capital, capitalAliases = [], countryAliases = [], note] = english[id]
      return { id, region, territory, country, capital, capitalAliases, countryAliases, note }
    }),
    {
      AQ: 'Antarctica',
      EH: 'Western Sahara',
    },
  ),
}
