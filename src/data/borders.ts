// Les principaux tracés contestés, expliqués sous la fiche du pays. La carte
// suit la position de l’ONU, que tous les États ne partagent pas, et dessine à
// part le Kosovo et Taïwan. Les contours sont choisis dans scripts/atlas.mjs.
const ukraine =
  'La Crimée et les autres régions annexées par la Russie depuis 2014 sont représentées en Ukraine, selon la position de l’ONU.'
const kashmir =
  'Au Cachemire, la carte suit la ligne de contrôle, qui n’est pas une frontière reconnue.'
const abyei = 'Le statut de la région d’Abyei n’est pas tranché. La carte la rattache au Soudan.'

export const borderNotes: Record<string, string> = {
  CN: 'Taïwan, revendiquée par la Chine mais gouvernée séparément, est représentée à part.',
  CY: 'L’île est représentée entière. Le nord échappe au contrôle du gouvernement chypriote depuis 1974.',
  GE: 'L’Abkhazie et l’Ossétie du Sud, hors du contrôle de la Géorgie, y sont rattachées, selon la position de l’ONU.',
  IL: 'La carte suit les lignes antérieures à 1967. Jérusalem-Est est donc représentée en Palestine et le Golan en Syrie.',
  IN: kashmir,
  MA: 'Le Sahara occidental est représenté à part. L’ONU le classe parmi les territoires non autonomes.',
  PK: kashmir,
  PS: 'Jérusalem-Est, occupée par Israël depuis 1967, est représentée en Palestine, selon la position de l’ONU.',
  RS: 'Le Kosovo est représenté à part. La France le reconnaît, mais il n’est pas membre de l’ONU.',
  RU: ukraine,
  SD: abyei,
  SO: 'Le Somaliland, qui a proclamé son indépendance en 1991, est représenté en Somalie, selon la position de l’ONU.',
  SS: abyei,
  SY: 'Le Golan, occupé par Israël depuis 1967, est représenté en Syrie, selon la position de l’ONU.',
  TW: 'Taïwan est gouvernée séparément depuis 1949 et revendiquée par la Chine. La plupart des pays, dont la France, ne la reconnaissent pas comme un État.',
  UA: ukraine,
  XK: 'Le Kosovo a proclamé son indépendance en 2008. Une centaine d’États le reconnaissent, dont la France, mais pas la Serbie. Il n’est pas membre de l’ONU.',
}
