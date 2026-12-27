// Textes anglais de ../borders.ts.
const ukraine =
  'Crimea and the other regions annexed by Russia since 2014 are shown in Ukraine, in line with the UN position.'
const kashmir = 'In Kashmir, the map follows the Line of Control, which is not a recognized border.'
const abyei = 'The status of the Abyei area has not been settled. The map attaches it to Sudan.'

export const borderNotes: Record<string, string> = {
  CN: 'Taiwan, claimed by China but governed separately, is shown on its own.',
  CY: 'The island is shown whole. The north has been outside the control of the Cypriot government since 1974.',
  GE: 'Abkhazia and South Ossetia, outside Georgia’s control, are shown as part of it, in line with the UN position.',
  IL: 'The map follows the pre-1967 lines. East Jerusalem is therefore shown in Palestine and the Golan Heights in Syria.',
  IN: kashmir,
  MA: 'Western Sahara is shown on its own. The UN lists it as a non-self-governing territory.',
  PK: kashmir,
  PS: 'East Jerusalem, occupied by Israel since 1967, is shown in Palestine, in line with the UN position.',
  RS: 'Kosovo is shown on its own. France recognizes it, but it is not a member of the UN.',
  RU: ukraine,
  SD: abyei,
  SO: 'Somaliland, which declared independence in 1991, is shown in Somalia, in line with the UN position.',
  SS: abyei,
  SY: 'The Golan Heights, occupied by Israel since 1967, are shown in Syria, in line with the UN position.',
  TW: 'Taiwan has been governed separately since 1949 and is claimed by China. Most countries, including France, do not recognize it as a state.',
  UA: ukraine,
  XK: 'Kosovo declared independence in 2008. Around a hundred countries recognize it, including France, but not Serbia. It is not a member of the UN.',
}
