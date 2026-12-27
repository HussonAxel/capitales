// Faits géographiques et culturels embarqués pour les fiches et leurs capitales.
// Chaque anecdote « country » est rédigée sans mentionner le nom de la capitale
// afin de rester affichable avant la réponse dans le globe interactif.
export interface PlaceCuriosity {
  readonly country: string
  readonly capital: string
}

export const curiosities: Readonly<Record<string, PlaceCuriosity>> = {
  // Afrique (54)
  ZA: {
    country:
      'Seul État au monde à compter trois capitales réparties entre pouvoir exécutif, législatif et judiciaire, et l’un des pays aux plus riches réserves de biodiversité.',
    capital:
      'Surnommée la « ville des jacarandas », elle se pare de violet chaque printemps austral grâce à des dizaines de milliers d’arbres alignés dans ses avenues.',
  },
  DZ: {
    country:
      'Plus vaste pays d’Afrique, dont plus des quatre cinquièmes du territoire sont occupés par le désert du Sahara et le massif du Hoggar.',
    capital:
      'Surnommée « la Blanche », sa casbah ottomane en amphithéâtre face à la Méditerranée est inscrite au patrimoine mondial de l’UNESCO.',
  },
  AO: {
    country:
      'Son territoire inclut l’enclave côtière de Cabinda, séparée du reste du pays par un étroit couloir appartenant à la République démocratique du Congo.',
    capital:
      'Fondée en 1576 par des navigateurs portugais, elle s’étend sur une baie protégée par une longue flèche de sable, qui abrite le plus grand port du pays.',
  },
  BJ: {
    country:
      'Berceau historique du royaume du Dahomey et du culte vodoun, célébré chaque année lors d’une fête nationale officielle.',
    capital:
      'Fondée sur la lagune côtière au XVIe ou au XVIIe siècle selon les historiens, elle garde une architecture afro-brésilienne singulière, héritée d’anciens affranchis revenus d’Amérique.',
  },
  BW: {
    country:
      'Le delta de l’Okavango y forme l’un des plus vastes deltas intérieurs du monde, se perdant au cœur du désert du Kalahari sans jamais atteindre la mer.',
    capital:
      'Construite dans les années 1960 à proximité immédiate de la frontière sud-africaine, elle doit son nom à un chef batlokwa du XIXe siècle.',
  },
  BF: {
    country:
      'Son nom, adopté en 1984, associe deux langues nationales (mooré et dioula) et signifie littéralement « pays des hommes intègres ».',
    capital:
      'Elle accueille tous les deux ans le FESPACO, le plus grand festival consacré aux cinémas d’Afrique et de la diaspora.',
  },
  BI: {
    country:
      'Situé sur les rives du lac Tanganyika — le deuxième lac le plus profond de la planète —, le pays possède aussi l’une des sources les plus méridionales du Nil.',
    capital:
      'Située sur les hauts plateaux du centre, elle est voisine de Gishora, sanctuaire des tambours royaux, dont la danse rituelle est inscrite au patrimoine immatériel de l’UNESCO.',
  },
  CV: {
    country:
      'Archipel volcanique de dix îles principales au large de l’Afrique de l’Ouest, dont le sommet, le pico do Fogo, culmine à 2 829 mètres.',
    capital:
      'Établie sur l’île de Santiago, elle a pour centre historique un plateau rocheux, appelé le « Plateau », qui domine le port.',
  },
  CM: {
    country:
      'Surnommé « l’Afrique en miniature », le pays réunit forêts équatoriales, savanes, montagnes volcaniques et zones sahéliennes autour de plus de 250 langues locales.',
    capital:
      'Bâtie sur sept collines à environ 750 mètres d’altitude, elle bénéficie d’un climat nettement plus frais que la côte atlantique.',
  },
  CF: {
    country:
      'État enclavé au cœur du continent africain, il abrite le parc de Dzanga-Sangha, refuge réputé des éléphants de forêt et des gorilles des plaines.',
    capital:
      'Étendue le long de la rivière Oubangui face à la RDC, son nom proviendrait des rapides fluviaux qui en ont longtemps marqué la limite navigable.',
  },
  KM: {
    country:
      'Archipel volcanique du canal du Mozambique, l’un des tout premiers producteurs mondiaux d’ylang-ylang, essence prisée en parfumerie.',
    capital:
      'Installée sur l’île de Grande Comore au pied du volcan actif Karthala, elle doit son nom à un mot comorien qui signifie « à la rivière ».',
  },
  CG: {
    country:
      'Près des deux tiers du pays sont couverts par la forêt tropicale du bassin du Congo, deuxième plus grand poumon forestier de la planète.',
    capital:
      'Séparée de Kinshasa par le seul fleuve Congo, elle forme avec sa voisine le duo de capitales nationales les plus proches du monde, hormis Rome et le Vatican.',
  },
  CD: {
    country:
      'Plus grand pays francophone du monde par la population, il est traversé par le fleuve Congo, seul grand fleuve à franchir deux fois l’équateur, et abrite des forêts d’une rare biodiversité.',
    capital:
      'Mégapole riveraine du fleuve Congo, elle est la plus peuplée des villes francophones et l’un des grands foyers mondiaux de la rumba.',
  },
  CI: {
    country:
      'Premier producteur mondial de cacao, le pays abrite également le parc national de Taï, l’une des dernières grandes forêts primaires d’Afrique de l’Ouest.',
    capital:
      'Village natal du premier président Félix Houphouët-Boigny, elle abrite la basilique Notre-Dame-de-la-Paix, l’un des plus grands édifices chrétiens au monde.',
  },
  DJ: {
    country:
      'Le lac Assal, situé à 155 mètres sous le niveau de la mer, y constitue le point le plus bas d’Afrique et l’un des lacs les plus salés du globe.',
    capital:
      'Port stratégique à l’entrée sud de la mer Rouge, la ville relie le golfe d’Aden aux hauts plateaux d’Éthiopie par une ligne ferroviaire historique.',
  },
  EG: {
    country:
      'Près de 95 % de la population vit sur la bande fertile de la vallée et du delta du Nil, qui représente moins de 5 % de la superficie totale.',
    capital:
      'Plus grande agglomération du monde arabe, son centre historique médiéval compte plusieurs centaines de mosquées et monuments classés, à quelques kilomètres de Gizeh.',
  },
  ER: {
    country:
      'Sa façade de plus de 1 100 kilomètres sur la mer Rouge s’accompagne de l’archipel corallien des Dahlak, qui compte plus d’une centaine d’îles.',
    capital:
      'Perchée à plus de 2 300 mètres d’altitude, elle conserve un ensemble exceptionnel d’architecture moderniste des années 1930, classé à l’UNESCO.',
  },
  SZ: {
    country:
      'L’un des plus petits pays d’Afrique, presque entièrement entouré par l’Afrique du Sud, il a officiellement repris son nom swati en 2018.',
    capital:
      'Blottie dans les monts Mdzimba à environ 1 200 mètres d’altitude, elle doit son nom à un chef local, Mbabane Kunene.',
  },
  ET: {
    country:
      'Berceau botanique du café arabica, le pays utilise encore un calendrier traditionnel de treize mois comptant sept à huit ans d’écart avec le calendrier grégorien.',
    capital:
      'Située à environ 2 355 mètres d’altitude, c’est l’une des capitales les plus élevées du monde et le siège permanent de l’Union africaine.',
  },
  GA: {
    country:
      'Plus de 85 % du territoire est couvert de forêt équatoriale, dont treize parcs nationaux créés en 2002 pour protéger la faune sauvage.',
    capital:
      'Fondée en 1849 pour accueillir d’anciens captifs libérés d’un navire négrier, son nom célèbre directement cet affranchissement.',
  },
  GM: {
    country:
      'Plus petit pays d’Afrique continentale, son territoire épouse étroitement les deux rives du fleuve qui lui a donné son nom, entièrement enclavé dans le Sénégal sauf sur l’Atlantique.',
    capital:
      'Bâtie sur l’île de Sainte-Marie à l’embouchure du fleuve Gambie, elle devrait son nom à un mot mandingue désignant une fibre végétale utilisée pour faire des cordes.',
  },
  GH: {
    country:
      'Premier pays d’Afrique subsaharienne colonisé à accéder à l’indépendance en 1957, il abrite le lac Volta, l’un des plus vastes lacs artificiels au monde.',
    capital:
      'Ancienne cité côtière du peuple Ga, son quartier de Jamestown conserve un phare emblématique et une scène artistique très vivante.',
  },
  GN: {
    country:
      'Surnommé le « château d’eau de l’Afrique de l’Ouest », il voit naître les fleuves Niger, Sénégal et Gambie sur ses hauteurs, du massif du Fouta-Djalon à la dorsale guinéenne.',
    capital:
      'Développée à l’origine sur l’île de Tombo puis reliée à la presqu’île du Kaloum, la ville s’étire sur une étroite langue de terre tournée vers l’Atlantique.',
  },
  GW: {
    country:
      'L’archipel des Bijagos, au large de ses côtes, rassemble 88 îles et îlots, dont certains abritent des hippopotames qui fréquentent l’eau de mer, un cas très rare.',
    capital:
      'Fondée à la fin du XVIIe siècle sur l’estuaire du rio Geba, elle est animée chaque année par un carnaval réputé dans toute la région.',
  },
  GQ: {
    country:
      'Seul État souverain d’Afrique ayant l’espagnol parmi ses langues officielles, partagé entre une partie continentale et plusieurs îles volcaniques du golfe de Guinée.',
    capital:
      'Ville nouvelle aménagée au cœur de la forêt continentale (autrefois appelée Oyala), conçue pour mieux relier la capitale à l’intérieur du pays.',
  },
  KE: {
    country:
      'Traversé par la vallée du Grand Rift et par l’équateur, il est réputé pour la grande migration annuelle des gnous dans le Masai Mara.',
    capital:
      'Seule capitale au monde bordée par un parc national où vivent lions, girafes et rhinocéros, avec les gratte-ciel en arrière-plan.',
  },
  LS: {
    country:
      'Seul pays au monde dont l’intégralité du territoire se situe au-dessus de 1 400 mètres d’altitude, entièrement enclavé dans l’Afrique du Sud.',
    capital:
      'Établie le long de la rivière Caledon juste à la frontière sud-africaine, son nom signifie « lieu des grès rouges » en sesotho.',
  },
  LR: {
    country:
      'Proclamé république indépendante en 1847, il est le plus ancien État républicain d’Afrique et abrite la plus grande part de la forêt haute-guinéenne restante.',
    capital:
      'Elle est la seule capitale nationale au monde, en dehors des États-Unis, à porter le nom d’un président américain (James Monroe).',
  },
  LY: {
    country:
      'Plus de 90 % de sa superficie appartient au Sahara, mais son littoral méditerranéen conserve des cités antiques remarquables comme Leptis Magna et Cyrène.',
    capital:
      'Fondée par les Phéniciens au VIIe siècle avant notre ère, son nom grec « Tripolis » rappelle l’union de trois anciennes cités côtières.',
  },
  MG: {
    country:
      'Quatrième plus grande île du monde, isolée depuis des dizaines de millions d’années : plus de 80 % de sa faune et de sa flore, dont les lémuriens, sont endémiques.',
    capital:
      'Perchée sur les hautes terres centrales, son nom signifie en malgache « la ville des mille », en référence aux soldats chargés autrefois de la défendre.',
  },
  MW: {
    country:
      'Le lac qui longe le pays couvre près d’un cinquième de sa superficie et héberge plus d’espèces de poissons d’eau douce que n’importe quel autre lac au monde.',
    capital:
      'Devenue capitale en 1975 pour rééquilibrer le pays vers le centre, elle est traversée par la rivière qui lui donne son nom et conserve une réserve naturelle en plein cœur urbain.',
  },
  ML: {
    country:
      'Héritier des grands empires médiévaux ouest-africains, le pays abrite Tombouctou et la grande mosquée en terre crue de Djenné, classées à l’UNESCO.',
    capital:
      'Installée sur les deux rives du fleuve Niger, son nom signifie « marigot aux crocodiles » en bambara, symbole qui figure encore sur ses armoiries.',
  },
  MA: {
    country:
      'Seul pays d’Afrique baigné à la fois par l’océan Atlantique et la mer Méditerranée, séparé de l’Europe par les quatorze kilomètres du détroit de Gibraltar.',
    capital:
      'Située à l’embouchure du fleuve Bouregreg, elle réunit une kasbah du XIIe siècle, la tour Hassan et un urbanisme moderne classés à l’UNESCO.',
  },
  MU: {
    country:
      'Île volcanique de l’océan Indien entourée de récifs coralliens, jadis seul habitat naturel connu du dodo, disparu au XVIIe siècle.',
    capital:
      'Fondée au XVIIIe siècle par les Français dans un cirque montagneux face à l’océan, elle abrite le site d’Aapravasi Ghat, mémoire de l’engagisme.',
  },
  MR: {
    country:
      'Son désert abrite la structure de Richat, surnommée « l’Œil de l’Afrique », un immense dôme géologique circulaire de près de 40 kilomètres de diamètre visible depuis l’espace.',
    capital:
      'Simple poste de quelques centaines d’habitants dans les années 1950, elle a été bâtie ex nihilo entre les dunes sahariennes et l’océan Atlantique.',
  },
  MZ: {
    country:
      'Doté de près de 2 500 kilomètres de côtes sur l’océan Indien, il a été en 1995 le premier État sans lien colonial avec le Royaume-Uni à entrer dans le Commonwealth.',
    capital:
      'Port sur une vaste baie australe, elle est connue pour sa gare centrale de style Beaux-Arts, inaugurée en 1910, et ses avenues bordées d’acacias et de jacarandas.',
  },
  NA: {
    country:
      'Le désert du Namib, qui longe la côte atlantique, est considéré comme l’un des plus anciens déserts du monde et possède parmi les plus hautes dunes de sable.',
    capital:
      'Située à plus de 1 650 mètres d’altitude sur un plateau semi-aride au centre du pays, son nom signifierait « coin venteux » en afrikaans.',
  },
  NE: {
    country:
      'Nommé d’après le grand fleuve qui traverse son sud-ouest, le pays comprend le massif montagneux de l’Aïr et la réserve naturelle du Ténéré.',
    capital:
      'Étendue principalement sur la rive gauche du fleuve Niger, elle accueille un grand musée national en plein air mêlant patrimoine architectural et artisanal.',
  },
  NG: {
    country:
      'Pays le plus peuplé d’Afrique avec plus de 500 langues parlées et l’industrie cinématographique « Nollywood », parmi les plus prolifiques au monde.',
    capital:
      'Ville planifiée inaugurée en 1991 au centre géographique du pays, dominée par l’imposant monolithe granitique d’Aso Rock.',
  },
  UG: {
    country:
      'Surnommé la « perle de l’Afrique », il partage le lac Victoria — plus grand lac du continent — d’où s’échappe le Nil Blanc.',
    capital:
      'Bâtie à l’origine sur sept collines près du lac Victoria, son nom viendrait des collines aux impalas qui peuplaient jadis le site.',
  },
  RW: {
    country:
      'Surnommé le « pays des mille collines », il partage avec ses voisins les montagnes des Virunga, où vit plus de la moitié des derniers gorilles des montagnes.',
    capital:
      'Installée sur un réseau de crêtes verdoyantes au centre du pays, elle est régulièrement citée parmi les capitales les plus propres d’Afrique.',
  },
  ST: {
    country:
      'Deuxième plus petit État d’Afrique, formé de deux îles volcaniques luxuriantes dans le golfe de Guinée dont l’îlot voisin des Rolas est traversé par l’équateur.',
    capital:
      'Fondée par les Portugais à la fin du XVe siècle sur la baie d’Ana Chaves, elle conserve une cathédrale fondée au XVIe siècle et le fort São Sebastião, devenu musée national.',
  },
  SN: {
    country:
      'Il abrite le point le plus occidental de l’Afrique continentale (la pointe des Almadies) ainsi que le lac Retba, célèbre pour ses eaux rosées très salées.',
    capital:
      'Étendue sur la presqu’île du Cap-Vert, elle fait face à l’île de Gorée, lieu de mémoire majeur inscrit au patrimoine mondial de l’UNESCO.',
  },
  SC: {
    country:
      'Archipel de 115 îles granitiques et coralliennes dans l’océan Indien, seul habitat naturel du coco de mer, qui produit la plus grosse graine du règne végétal.',
    capital:
      'Située sur l’île de Mahé, c’est l’une des plus petites capitales du monde, reconnaissable à sa tour de l’horloge inspirée de celle de Londres.',
  },
  SL: {
    country:
      'Son nom vient de navigateurs portugais du XVe siècle qui comparèrent ses reliefs côtiers et le grondement des orages à des « montagnes du Lion ».',
    capital:
      'Fondée à la fin du XVIIIe siècle par d’anciens esclaves affranchis venus d’Amérique du Nord et des Antilles, elle possède l’une des plus grandes rades naturelles du monde.',
  },
  SO: {
    country:
      'Avec plus de 3 000 kilomètres de littoral sur le golfe d’Aden et l’océan Indien, le pays possède la plus longue côte de l’Afrique continentale.',
    capital:
      'Ancienne cité marchande de l’océan Indien, décrite dès le XIVe siècle par le voyageur Ibn Battuta pour ses tissus et son commerce maritime.',
  },
  SD: {
    country:
      'Le pays compte davantage de pyramides antiques — héritées des royaumes nubiens de Koush à Méroé — que sa voisine égyptienne.',
    capital:
      'Elle se situe exactement à la confluence du Nil Blanc et du Nil Bleu, formant la courbe en « trompe d’éléphant » qui lui aurait donné son nom.',
  },
  SS: {
    country:
      'Plus jeune État souverain du monde, indépendant depuis juillet 2011, traversé par le Sudd, l’une des plus vastes zones humides de la planète.',
    capital:
      'Établie sur les rives du Nil Blanc (Bahr el-Jabal), elle est devenue capitale nationale lors de l’indépendance en 2011.',
  },
  TZ: {
    country:
      'Le pays réunit le Kilimandjaro (5 895 m), point culminant de l’Afrique, les savanes du Serengeti et le cratère volcanique du Ngorongoro.',
    capital:
      'Choisie comme future capitale dès 1973 pour sa position centrale sur le plateau intérieur, elle est entourée d’une région viticole rare en Afrique de l’Est.',
  },
  TD: {
    country:
      'Son territoire s’étend des plateaux gréseux de l’Ennedi, au nord saharien, jusqu’aux savanes du sud, en passant par le lac qui lui donne son nom.',
    capital:
      'Située au confluent des fleuves Chari et Logone, son nom adopté en 1973 signifie « lieu de repos » en arabe tchadien.',
  },
  TG: {
    country:
      'Étroit couloir de moins de 60 km de côte sur le golfe de Guinée, il s’étire sur près de 600 km vers le nord, jusqu’à la région des Savanes.',
    capital:
      'Installée directement sur le littoral atlantique et à la frontière immédiate du Ghana, elle abrite l’un des rares ports en eau profonde de la sous-région.',
  },
  TN: {
    country:
      'Elle abrite le cap Angela, point le plus septentrional de l’Afrique continentale, ainsi que les vestiges de Carthage et l’amphithéâtre romain d’El Jem.',
    capital:
      'Sa médina historique, fondée au VIIe siècle autour de la mosquée Zitouna, rassemble près de 700 monuments et souks classés à l’UNESCO.',
  },
  ZM: {
    country:
      'Elle partage avec le Zimbabwe les chutes Victoria — appelées Mosi-oa-Tunya, « la fumée qui gronde » — sur le fleuve Zambèze.',
    capital:
      'Fondée en 1905 le long d’une ligne ferroviaire sur un plateau à 1 280 mètres d’altitude, elle a remplacé Livingstone comme capitale en 1935.',
  },
  ZW: {
    country:
      'Le pays tire son nom des ruines monumentales en pierre sèche du Grand Zimbabwe, cité médiévale qui florissait entre le XIe et le XVe siècle.',
    capital:
      'Établie sur un haut plateau à près de 1 500 mètres d’altitude, elle jouit d’un climat tempéré et d’avenues arborées réputées.',
  },

  // Amérique du Nord, centrale et Caraïbes (23)
  AG: {
    country:
      'La tradition locale attribue à l’île principale exactement 365 plages de sable blanc, une pour chaque jour de l’année.',
    capital:
      'Dominée par les tours blanches de sa cathédrale anglicane, son port coloré est l’une des grandes escales maritimes des Petites Antilles.',
  },
  BS: {
    country:
      'Archipel de plus de 700 îles et 2 000 cayes coralliennes aux eaux peu profondes, où se trouve le trou bleu de Dean, profond de plus de 200 mètres.',
    capital:
      'Située sur l’île de New Providence, elle fut au début du XVIIIe siècle l’un des principaux repaires de pirates des Caraïbes.',
  },
  BB: {
    country:
      'Île corallienne la plus orientale des Caraïbes, considérée comme le berceau historique du rhum distillé à partir de la canne à sucre au XVIIe siècle.',
    capital:
      'Son centre historique et sa garnison militaire britannique figurent au patrimoine mondial de l’UNESCO pour leur urbanisme portuaire caribéen.',
  },
  BZ: {
    country:
      'Seul pays d’Amérique centrale ayant l’anglais comme langue officielle, bordé par la deuxième plus grande barrière de corail au monde et le Grand Trou Bleu.',
    capital:
      'Construite à l’intérieur des terres en 1970 après qu’un ouragan eut dévasté l’ancienne capitale côtière en 1961, c’est l’une des plus petites capitales d’Amérique.',
  },
  CA: {
    country:
      'Il possède le plus long littoral du monde (plus de 200 000 km) et abrite plus de la moitié de tous les lacs naturels de la planète.',
    capital:
      'Son canal Rideau, classé à l’UNESCO, se transforme en hiver, quand le froid le permet, en l’une des plus longues patinoires naturelles du monde.',
  },
  CR: {
    country:
      'Ce pays a aboli son armée permanente en 1948 et concentre près de 5 % de la biodiversité mondiale sur 0,03 % des terres émergées.',
    capital:
      'Nichée dans la Vallée centrale à plus de 1 150 mètres d’altitude, elle est entourée d’une couronne de volcans et de plantations de café.',
  },
  CU: {
    country:
      'Plus grande île des Antilles, où vit le colibri d’Elena — le plus petit oiseau du monde, mesurant à peine cinq à six centimètres.',
    capital:
      'Célèbre pour son front de mer du Malecón, ses forteresses espagnoles et ses places baroques classées au patrimoine mondial.',
  },
  DM: {
    country:
      'Surnommée « l’île nature » des Caraïbes, elle abrite le lac Bouillant, deuxième plus grand lac volcanique en ébullition au monde.',
    capital:
      'Blottie entre mer des Caraïbes et montagnes volcaniques, elle doit son nom français aux roseaux qui poussaient à l’embouchure de sa rivière.',
  },
  US: {
    country:
      'Troisième pays le plus peuplé du monde et l’un des quatre plus vastes, il s’étend sur six fuseaux horaires principaux, de l’Atlantique au Pacifique et à l’Arctique.',
    capital:
      'Conçue dès 1791 par l’ingénieur français Pierre Charles L’Enfant, elle ne fait partie d’aucun des cinquante États fédérés.',
  },
  GD: {
    country:
      'Surnommée « l’île aux épices », elle a été jusqu’en 2004 le deuxième producteur mondial de noix de muscade, qui figure même sur son drapeau national.',
    capital:
      'Construite en fer à cheval autour d’un ancien cratère volcanique ouvert sur la mer, ses maisons aux toits rouges forment l’une des plus belles baies des Antilles.',
  },
  GT: {
    country:
      'Cœur de l’ancienne civilisation maya (Tikal) et terre de plus de trente volcans, dont plusieurs actifs, dominant des lacs d’altitude comme l’Atitlán.',
    capital:
      'Établie dans une haute vallée à 1 500 mètres d’altitude après un séisme en 1773, c’est aujourd’hui la plus peuplée des métropoles d’Amérique centrale.',
  },
  HT: {
    country:
      'Première république noire indépendante du monde dès 1804, elle occupe le tiers occidental d’Hispaniola et conserve la citadelle Laferrière, l’une des plus grandes forteresses des Amériques.',
    capital:
      'Fondée en 1749 sur le golfe de la Gonâve, elle est entourée d’un amphithéâtre de mornes et reconnue pour la vitalité de sa peinture et de sa musique.',
  },
  HN: {
    country:
      'Il abrite le site maya de Copán, célèbre pour ses stèles sculptées en haut-relief, ainsi que la réserve de biosphère du Río Plátano.',
    capital:
      'Blottie dans une cuvette montagneuse à près de 1 000 mètres d’altitude, elle s’est développée grâce à l’argent exploité dans ses collines dès le XVIe siècle.',
  },
  JM: {
    country:
      'Berceau du reggae et du ska, son drapeau national est le seul drapeau d’État souverain actuel ne comportant ni rouge, ni blanc, ni bleu.',
    capital:
      'Protégée par le septième plus grand port naturel au monde et adossée aux Blue Mountains, elle est classée ville créative de l’UNESCO pour la musique.',
  },
  MX: {
    country:
      'Berceau du maïs, du chocolat et de civilisations majeures (Olmèques, Mayas, Aztèques), c’est le pays hispanophone le plus peuplé du monde.',
    capital:
      'Édifiée à 2 240 mètres d’altitude sur l’ancien lac Texcoco où se dressait Tenochtitlan, elle abrite les jardins flottants de Xochimilco.',
  },
  NI: {
    country:
      'Surnommé « le pays des lacs et des volcans », il abrite le lac Cocibolca, où l’île d’Ometepe est formée de deux volcans et où remontent des requins-bouledogues venus de la mer des Caraïbes.',
    capital:
      'Étendue sur la rive sud du lac Xolotlán, elle conserve les empreintes de pas humaines d’Acahualinca figées dans la boue volcanique il y a plus de 2 000 ans.',
  },
  PA: {
    country:
      'Son canal de 82 kilomètres, inauguré en 1914, relie l’Atlantique au Pacifique ; l’isthme est si courbé qu’on peut y voir le soleil se lever sur le Pacifique et se coucher sur l’Atlantique.',
    capital:
      'Fondée en 1519 sur la côte Pacifique, elle mêle un quartier colonial (Casco Viejo), une forêt tropicale en pleine ville et une silhouette de gratte-ciel.',
  },
  DO: {
    country:
      'Elle partage l’île d’Hispaniola avec Haïti et abrite à la fois le point culminant (Pico Duarte, 3 098 m) et le point le plus bas (lac Enriquillo, −45 m) des Caraïbes.',
    capital:
      'Fondée en 1496, elle est la plus ancienne ville européenne habitée sans interruption des Amériques et possède la première cathédrale du Nouveau Monde.',
  },
  KN: {
    country:
      'Plus petit État souverain des Amériques par la superficie et la population, formé de deux îles volcaniques séparées par un détroit de trois kilomètres.',
    capital:
      'Fondée par les Français en 1627 sur la côte sud-ouest de l’île principale, elle conserve une place circulaire inspirée de Piccadilly Circus, à Londres (The Circus).',
  },
  LC: {
    country:
      'Reconnaissable aux deux pitons volcaniques jumeaux classés à l’UNESCO, elle a changé quatorze fois de souveraineté entre France et Royaume-Uni.',
    capital:
      'Logée dans une profonde baie abritée du nord-ouest de l’île, elle porte le nom d’un maréchal de France ministre de la Marine sous Louis XVI.',
  },
  VC: {
    country:
      'Archipel composé d’une grande île volcanique dominée par la Soufrière et d’une trentaine d’îles et cayes des Grenadines prisées pour la navigation.',
    capital:
      'Surnommée la « ville des arches » pour ses colonnades de pierre, elle abrite l’un des plus anciens jardins botaniques de l’hémisphère occidental (1765).',
  },
  SV: {
    country:
      'Plus petit pays d’Amérique centrale continentale et le seul sans façade caraïbe, surnommé « la terre des volcans » avec plus de vingt édifices volcaniques.',
    capital:
      'Installée dans la vallée des Hamacs au pied d’un volcan éponyme, elle a été reconstruite à plusieurs reprises après de violents séismes.',
  },
  TT: {
    country:
      'Berceau du steelpan (tambour d’acier) et du calypso, le pays abrite le Pitch Lake, le plus grand gisement naturel d’asphalte au monde.',
    capital:
      'Située sur le golfe de Paria, son carnaval annuel figure parmi les plus spectaculaires des Caraïbes.',
  },

  // Amérique du Sud (12)
  AR: {
    country:
      'Huitième plus grand pays du monde, il abrite l’Aconcagua (6 961 m), sommet des Amériques, ainsi que les chutes d’Iguazú et les glaciers de Patagonie.',
    capital:
      'Berceau du tango sur l’estuaire du Río de la Plata, son avenue 9 de Julio figure parmi les plus larges artères urbaines du monde.',
  },
  BO: {
    country:
      'Le salar d’Uyuni y forme le plus vaste désert de sel de la planète (plus de 10 000 km²), devenant un miroir géant pendant la saison des pluies.',
    capital:
      'Surnommée la « ville blanche » pour ses façades coloniales chaulées, elle a été le lieu de proclamation de l’indépendance du pays en 1825.',
  },
  BR: {
    country:
      'Cinquième pays du monde par la superficie, il renferme environ 60 % de la forêt amazonienne et partage une frontière avec tous les pays sud-américains sauf le Chili et l’Équateur.',
    capital:
      'Inaugurée en 1960 en seulement quatre ans sur les plans de Lúcio Costa et d’Oscar Niemeyer, son tracé évoque un avion ou un oiseau aux ailes déployées.',
  },
  CL: {
    country:
      'Long de plus de 4 300 kilomètres pour une largeur moyenne de 180 km, il va du désert d’Atacama — le plus aride du monde hors régions polaires — aux fjords subantarctiques de Terre de Feu.',
    capital:
      'Fondée en 1541 dans une vallée encadrée par la cordillère des Andes enneigée, elle permet de rejoindre les pistes de ski ou l’océan Pacifique en moins de deux heures.',
  },
  CO: {
    country:
      'Seul pays d’Amérique du Sud bordé par le Pacifique et la mer des Caraïbes, il détient le record mondial du plus grand nombre d’espèces d’oiseaux recensées.',
    capital:
      'Installée sur un haut plateau andin à 2 640 mètres d’altitude, elle possède l’un des réseaux de pistes cyclables les plus étendus d’Amérique latine et le célèbre musée de l’Or.',
  },
  EC: {
    country:
      'Outre l’archipel des Galápagos, le sommet de son volcan Chimborazo est le point de la surface terrestre le plus éloigné du centre de la Terre.',
    capital:
      'Située à 2 850 mètres d’altitude à une vingtaine de kilomètres de la ligne équatoriale, son centre colonial a été parmi les tout premiers sites classés par l’UNESCO en 1978.',
  },
  GY: {
    country:
      'Seul État anglophone d’Amérique du Sud, couvert à plus de 80 % de forêt tropicale où plongent les chutes de Kaieteur, plus de quatre fois plus hautes que celles du Niagara.',
    capital:
      'Construite en grande partie sous le niveau de la marée haute, derrière une digue élevée à l’époque britannique, elle est célèbre pour ses grands bâtiments coloniaux en bois.',
  },
  PY: {
    country:
      'L’un des rares pays officiellement bilingues avec une langue autochtone majoritaire (le guarani) ; son drapeau a la particularité de montrer deux emblèmes différents au recto et au verso.',
    capital:
      'Fondée en 1537 sur la rive du fleuve Paraguay, elle est surnommée « la mère des villes » car de nombreuses expéditions fondatrices sud-américaines en sont parties.',
  },
  PE: {
    country:
      'Cœur de l’ancien Empire inca (Machu Picchu) et terre des lignes de Nazca, bien plus anciennes, le pays réunit désert côtier, sommets andins à plus de 6 000 m et forêt amazonienne.',
    capital:
      'Fondée en 1535 sur une côte désertique enveloppée de brume côtière (la garúa), elle est considérée comme l’une des grandes capitales gastronomiques mondiales.',
  },
  SR: {
    country:
      'Plus petit État souverain d’Amérique du Sud et seul pays indépendant néerlandophone du continent, couvert à plus de 90 % par la forêt amazonienne.',
    capital:
      'Son centre historique en bois peint, classé à l’UNESCO, fait coexister côte à côte une grande mosquée et l’une des plus anciennes synagogues des Amériques.',
  },
  UY: {
    country:
      'Deuxième plus petit pays d’Amérique du Sud, il produit plus de 95 % de son électricité à partir de sources renouvelables (éolien, hydraulique et solaire).',
    capital:
      'Bordée par les 22 kilomètres de promenade côtière de la Rambla sur le Río de la Plata, elle a accueilli en 1930 la toute première Coupe du monde de football.',
  },
  VE: {
    country:
      'On y trouve le Salto Ángel, plus haute chute d’eau ininterrompue du monde (979 mètres), tombant d’un tepuy au cœur du parc national de Canaima.',
    capital:
      'Nichée dans une vallée verdoyante à 900 mètres d’altitude derrière le massif côtier de l’Ávila, elle a vu naître Simón Bolívar en 1783.',
  },

  // Asie (48)
  AF: {
    country:
      'Traversé par la chaîne de l’Hindou Kouch culminant à plus de 7 400 mètres, ce carrefour de l’ancienne route de la soie abrite les lacs turquoise de Band-e Amir.',
    capital:
      'Située dans une vallée encaissée à environ 1 800 mètres d’altitude, elle abrite les jardins moghols de Babour, aménagés au XVIe siècle.',
  },
  SA: {
    country:
      'Plus vaste pays du Moyen-Orient, il renferme le Rub’ al-Khali, la plus grande étendue continue de désert de sable au monde, et l’oasis antique d’Al-Ula.',
    capital:
      'Établie au cœur du plateau désertique du Nejd, son nom arabe signifie « les jardins », en référence aux oasis fertiles qui ont permis sa fondation.',
  },
  AM: {
    country:
      'Premier État à adopter le christianisme comme religion officielle au début du IVe siècle, pays montagneux au pied du mont Ararat et doté de son propre alphabet créé en 405.',
    capital:
      'Surnommée la « ville rose » en raison du tuf volcanique utilisé pour ses façades, elle compte parmi les plus anciennes villes habitées sans interruption (fondée en 782 av. J.-C.).',
  },
  AZ: {
    country:
      'Surnommé « le pays du feu » pour ses émanations naturelles de gaz enflammé (Yanar Dag), il concentre près de la moitié des volcans de boue de la planète.',
    capital:
      'Située à 28 mètres sous le niveau de la mer sur la mer Caspienne, c’est la capitale nationale la plus basse du monde.',
  },
  BH: {
    country:
      'Archipel du golfe Persique relié à l’Arabie saoudite par un pont-chaussée de 25 kilomètres, autrefois célèbre dans l’Antiquité (civilisation de Dilmun) pour ses perles naturelles.',
    capital:
      'Ancien comptoir perlier au nord de l’île principale, elle allie souks traditionnels, musée national et tours contemporaines sur le golfe.',
  },
  BD: {
    country:
      'Situé sur le plus grand delta fluvial du monde (Gange, Brahmapoutre et Meghna), le pays partage les Sundarbans, plus vaste forêt de mangroves de la planète.',
    capital:
      'Surnommée la « capitale mondiale du rickshaw », elle compte des centaines de milliers de cyclo-pousses peints à la main circulant dans ses rues.',
  },
  BT: {
    country:
      'Royaume himalayen pionnier du « Bonheur national brut », dont la Constitution impose de maintenir au moins 60 % du territoire sous couvert forestier.',
    capital:
      'Perchée à 2 334 mètres d’altitude, elle est l’une des très rares capitales nationales au monde dépourvues de feux de signalisation routiers.',
  },
  MM: {
    country:
      'Terre des milliers de temples anciens de la plaine de Bagan et du lac Inle, où les pêcheurs rament debout avec une jambe autour de la pagaie.',
    capital:
      'Capitale administrative inaugurée en 2005 dans une vallée centrale du pays, remarquable par ses avenues monumentales et sa pagode Uppatasanti.',
  },
  BN: {
    country:
      'Petit sultanat situé sur la côte nord de l’île de Bornéo, divisé en deux territoires distincts et couvert en grande partie d’une forêt pluviale ancienne.',
    capital:
      'Elle abrite Kampong Ayer, un vaste ensemble historique de quartiers sur pilotis surnommé la « Venise de l’Orient ».',
  },
  KH: {
    country:
      'Il abrite Angkor Vat, plus vaste monument religieux du monde, dont la silhouette orne son drapeau national, ainsi que le lac Tonlé Sap au courant saisonnier inversé.',
    capital:
      'Située au confluent du Mékong, du Tonlé Sap et du Bassac (les « Quatre Bras »), elle est célèbre pour son palais royal et sa pagode d’Argent.',
  },
  CN: {
    country:
      'L’un des quatre plus vastes pays du monde, berceau du papier, de la boussole et de la soie, il utilise un fuseau horaire national unique malgré ses 5 000 km de largeur.',
    capital:
      'Capitale impériale près de six siècles sous les Yuan, les Ming et les Qing, elle abrite la Cité interdite, le Temple du Ciel et, à ses portes, des tronçons majeurs de la Grande Muraille.',
  },
  CY: {
    country:
      'Troisième plus grande île de Méditerranée, réputée dans la mythologie grecque comme le lieu de naissance d’Aphrodite et habitée depuis plus de 10 000 ans.',
    capital:
      'Entourée de remparts vénitiens en étoile du XVIe siècle, elle demeure la dernière capitale nationale divisée du monde.',
  },
  KP: {
    country:
      'Occupant la moitié nord de la péninsule coréenne, son relief est majoritairement montagneux autour du volcan sacré Paektu (2 744 m) et de son lac de cratère.',
    capital:
      'Étendue le long du fleuve Taedong, elle abrite l’un des plus grands stades du monde ainsi qu’un métro creusé à plus de 100 mètres de profondeur.',
  },
  KR: {
    country:
      'Son alphabet phonétique, le hangeul, a été spécialement inventé au XVe siècle sous le roi Sejong pour permettre à toute la population d’apprendre facilement à lire.',
    capital:
      'Traversée par le fleuve Han et entourée de montagnes boisées, elle mêle cinq grands palais royaux Joseon et quartiers ultra-connectés.',
  },
  AE: {
    country:
      'Fédération de sept émirats formée en 1971 sur le golfe Persique, qui abrite la plus haute tour du monde (Burj Khalifa, 828 mètres).',
    capital:
      'Étendue sur un archipel côtier, elle accueille le musée du Louvre local conçu par Jean Nouvel et la grande mosquée Cheikh Zayed.',
  },
  GE: {
    country:
      'Située au cœur du Caucase, elle est l’un des plus anciens berceaux connus de la viticulture, avec des jarres d’argile (qvevri) attestées depuis près de 8 000 ans.',
    capital:
      'Son nom vient du géorgien « tbili » (« chaud »), en référence aux sources sulfureuses naturelles qui alimentent ses bains historiques.',
  },
  IN: {
    country:
      'Pays le plus peuplé de la planète, qui a donné naissance aux chiffres indo-arabes, au zéro mathématique, aux échecs et à quatre grandes traditions spirituelles.',
    capital:
      'Dessinée au début du XXe siècle par Edwin Lutyens, elle jouxte l’ancienne cité moghole et ses monuments historiques comme le Fort Rouge et le tombeau de Humayun.',
  },
  ID: {
    country:
      'Plus grand État archipélagique du monde avec plus de 17 000 îles, abritant le varan de Komodo, les temples de Borobudur et plus d’une centaine de volcans actifs.',
    capital:
      'Mégapole portuaire du nord-ouest de Java née de l’ancienne Batavia, elle est le cœur économique et culturel de l’archipel.',
  },
  IQ: {
    country:
      'Berceau de la Mésopotamie entre Tigre et Euphrate, où sont apparues il y a plus de 5 000 ans les premières cités-États et l’écriture cunéiforme.',
    capital:
      'Fondée en 762 selon un plan circulaire parfait par les califes abbassides, elle fut un grand foyer scientifique médiéval autour de la Maison de la Sagesse.',
  },
  IR: {
    country:
      'Héritier de la Perse antique (Persépolis), il est sans doute le berceau des qanats, des aqueducs souterrains, et reste réputé pour ses tours à vent qui rafraîchissent les villes désertiques.',
    capital:
      'Adossée à la chaîne de l’Elbourz dominée par le mont Damavand (5 610 m), elle abrite le palais du Golestan et la tour Azadi.',
  },
  IL: {
    country:
      'Il partage avec la Jordanie et la Palestine les rives de la mer Morte, qui, à plus de 430 mètres sous le niveau de la mer, forment le point émergé le plus bas de la Terre.',
    capital:
      'Sa vieille ville, située à Jérusalem-Est et ceinte de remparts ottomans, abrite des lieux saints majeurs du judaïsme, du christianisme et de l’islam.',
  },
  JP: {
    country:
      'Archipel de plus de 14 000 îles sur la ceinture de feu du Pacifique, pionnier du train à grande vitesse (Shinkansen, 1964) et célèbre pour le mont Fuji.',
    capital:
      'Ancienne Edo rebaptisée « capitale de l’Est » en 1868, elle a longtemps été l’agglomération la plus peuplée du monde, avant d’être dépassée par Jakarta et Dacca selon l’ONU (2025).',
  },
  JO: {
    country:
      'Elle abrite la cité nabatéenne de Pétra, à moitié bâtie et à moitié taillée dans la roche rose il y a plus de 2 000 ans, ainsi que le désert de grès du Wadi Rum.',
    capital:
      'Surnommée la « ville blanche » pour sa pierre calcaire claire, elle s’étage sur de nombreuses collines autour d’une citadelle et d’un théâtre romain.',
  },
  KZ: {
    country:
      'Plus grand pays enclavé du monde (neuvième par la superficie), berceau du cosmodrome de Baïkonour d’où ont décollé Spoutnik et Youri Gagarine.',
    capital:
      'Capitale depuis 1997 au cœur des steppes du nord, elle est l’une des capitales les plus froides du globe en hiver et se distingue par son architecture futuriste.',
  },
  KG: {
    country:
      'Près de 90 % du territoire se situe au-dessus de 1 500 mètres, surtout dans les monts Tian Shan, où le lac d’altitude Issyk-Koul ne gèle jamais malgré les hivers glacials.',
    capital:
      'Organisée en damier verdoyant au pied de la chaîne des monts Ala-Too, son nom viendrait de la baratte utilisée pour préparer le lait de jument fermenté.',
  },
  KW: {
    country:
      'Situé au fond du golfe Persique, ce pays désertique sans rivière permanente couvre l’essentiel de ses besoins en eau douce grâce au dessalement.',
    capital:
      'Sa silhouette côtière est marquée par trois tours inaugurées en 1979, dont deux portent des sphères bleu-vert servant de châteaux d’eau et d’observatoire.',
  },
  LA: {
    country:
      'Seul pays enclavé d’Asie du Sud-Est, traversé par le Mékong et parsemé de la mystérieuse plaine des Jarres mégalithiques.',
    capital:
      'Étendue dans un méandre du Mékong face à la Thaïlande, son nom signifie « cité du bois de santal » et son monument phare est le stupa doré Pha That Luang.',
  },
  LB: {
    country:
      'Son cèdre millénaire figure au centre du drapeau national, et la côte abrite Byblos, l’une des plus anciennes cités habitées en continu où naquit l’alphabet phénicien.',
    capital:
      'Reconstruite de multiples fois au fil de cinq millénaires d’histoire, elle s’avance sur un promontoire méditerranéen au pied du mont Liban.',
  },
  MY: {
    country:
      'Partagée entre la péninsule malaise et le nord de Bornéo, elle abrite le parc de Taman Negara, l’une des plus anciennes forêts tropicales du monde.',
    capital:
      'Née au XIXe siècle au confluent boueux de deux rivières (signification de son nom), elle possède les plus hautes tours jumelles du monde, les tours Petronas (452 m).',
  },
  MV: {
    country:
      'Pays à l’altitude moyenne la plus basse du monde (environ 1,5 mètre), composé de 26 atolls regroupant près de 1 200 îles coralliennes dans l’océan Indien.',
    capital:
      'Installée sur une île minuscule d’à peine quelques kilomètres carrés, c’est l’une des capitales les plus densément peuplées au monde.',
  },
  MN: {
    country:
      'Pays souverain ayant la plus faible densité de population du globe, marqué par les immenses steppes nomades et le désert de Gobi, riche en fossiles de dinosaures.',
    capital:
      'Située à 1 350 mètres d’altitude dans une vallée de steppe, c’est la capitale nationale la plus froide du monde en température moyenne annuelle.',
  },
  NP: {
    country:
      'Seul pays au monde dont le drapeau n’est pas rectangulaire (deux triangles superposés), abritant huit des quatorze sommets de plus de 8 000 mètres dont l’Everest.',
    capital:
      'Elle est nichée à 1 400 mètres d’altitude dans une vallée himalayenne dont sept ensembles de temples, stupas et places royales sont classés à l’UNESCO.',
  },
  OM: {
    country:
      'Ancienne puissance maritime de l’océan Indien célèbre pour son encens du Dhofar et son réseau millénaire de canaux d’irrigation appelés aflaj.',
    capital:
      'Blottie entre mer d’Oman et montagnes rocheuses sombres, elle se distingue par son architecture blanche à hauteur maîtrisée et son grand opéra royal.',
  },
  UZ: {
    country:
      'L’un des deux seuls pays au monde (avec le Liechtenstein) à être « doublement enclavé », exigeant de franchir au moins deux frontières pour atteindre un océan.',
    capital:
      'Ancienne étape de la route de la soie vieille de plus de 2 000 ans, elle possède le premier métro d’Asie centrale, célèbre pour ses stations très ornées.',
  },
  PK: {
    country:
      'Berceau de la civilisation antique de la vallée de l’Indus (Mohenjo-daro), il abrite le K2 (8 611 m), deuxième plus haut sommet de la Terre.',
    capital:
      'Ville planifiée dans les années 1960 au pied des collines verdoyantes de Margalla, dominée par la grande mosquée Faisal à l’architecture géométrique.',
  },
  PS: {
    country:
      'Terre d’oliveraies millénaires, elle abrite Bethléem et Jéricho, l’une des plus anciennes villes du monde.',
    capital:
      'Perchée sur les monts de Judée à environ 870 mètres d’altitude, elle accueille les institutions administratives et une vie culturelle active.',
  },
  PH: {
    country:
      'Archipel de plus de 7 600 îles dans le Pacifique occidental, célèbre pour les rizières en terrasses des Cordillères de Luçon, dont l’âge (de 400 à 2 000 ans) reste débattu.',
    capital:
      'Fondée en 1571 sur sa grande baie, elle conserve la citadelle espagnole d’Intramuros et constitue la ville la plus dense au monde dans ses limites communales.',
  },
  QA: {
    country:
      'Péninsule plate s’avançant dans le golfe Persique, connue pour la mer intérieure de Khor al-Adaid où les dunes de sable plongent directement dans l’eau.',
    capital:
      'Ancien village de pêcheurs de perles transformé en métropole maritime, elle abrite le musée d’Art islamique conçu par l’architecte Ieoh Ming Pei.',
  },
  SG: {
    country:
      'Cité-État insulaire à la pointe de la péninsule malaise, pionnière de l’urbanisme végétalisé et l’un des plus grands ports maritimes du globe.',
    capital:
      'Son nom provient du sanskrit « Singapura » (« la cité du lion »), symbole repris par la statue du Merlion face à la baie.',
  },
  LK: {
    country:
      'Surnommée « la perle de l’océan Indien », l’île est réputée dans le monde entier pour son thé de Ceylan, sa cannelle et la forteresse rocheuse de Sigiriya.',
    capital:
      'Ancienne capitale d’un royaume médiéval entourée de zones humides, son Parlement moderne a été bâti sur un îlot au milieu du lac Diyawanna.',
  },
  SY: {
    country:
      'Carrefour de l’Antiquité abritant l’oasis de Palmyre, la citadelle d’Alep et le site d’Ougarit, où fut découvert l’un des plus anciens alphabets connus.',
    capital:
      'Surnommée « la cité du jasmin », elle figure parmi les plus anciennes capitales habitées sans interruption et abrite la grande mosquée des Omeyyades.',
  },
  TJ: {
    country:
      'Plus de 90 % du pays est montagneux ; à l’est, le Pamir, surnommé « le toit du monde », compte des sommets de plus de 7 400 mètres.',
    capital:
      'Son nom signifie « lundi » en tadjik, en souvenir du grand marché hebdomadaire qui s’y tenait au carrefour des routes caravanières.',
  },
  TH: {
    country:
      'Seul pays d’Asie du Sud-Est à n’avoir jamais été colonisé par une puissance européenne, son nom signifie littéralement « terre des hommes libres ».',
    capital:
      'Son nom cérémoniel officiel en thaï compte plus de 160 lettres, ce qui en fait le nom de ville le plus long au monde.',
  },
  TL: {
    country:
      'Premier nouvel État souverain du XXIe siècle (indépendant en 2002), situé au cœur du Triangle de corail, la zone marine la plus riche en biodiversité du globe.',
    capital:
      'Port sur le détroit d’Ombai entouré de collines arides, elle est dominée par la statue côtière du Cristo Rei sur le cap Fatucama.',
  },
  TM: {
    country:
      'Le désert du Karakoum couvre plus des deux tiers du pays et abrite le cratère de Darvaza (« la porte de l’Enfer »), un puits de gaz enflammé depuis des décennies.',
    capital:
      'Entièrement reconstruite après un séisme en 1948, elle détient un record mondial pour sa concentration de bâtiments revêtus de marbre blanc.',
  },
  TR: {
    country:
      'Pays transcontinental à cheval sur l’Europe et l’Asie, abritant le sanctuaire néolithique de Göbekli Tepe (vieux de plus de 11 000 ans) et la Cappadoce.',
    capital:
      'Devenue capitale de la République en 1923 au cœur de l’Anatolie, son ancien nom « Angora » a donné leur appellation à la laine et au chat angora.',
  },
  VN: {
    country:
      'Il abrite la baie d’Ha Long et ses près de 2 000 îlots karstiques, ainsi que Hang Sơn Đoòng, considérée comme la plus grande grotte naturelle connue au monde.',
    capital:
      'Fondée il y a plus de mille ans dans le delta du fleuve Rouge, elle s’organise autour du lac Hoan Kiem et de ses trente-six rues corporatives historiques.',
  },
  YE: {
    country:
      'Son archipel de Socotra dans l’océan Indien possède une flore unique au monde, dont le dragonnier en forme de parasol, et Shibam est surnommée la « Manhattan du désert ».',
    capital:
      'Perchée à 2 250 mètres d’altitude, sa vieille ville est célèbre pour ses maisons-tours en terre et brique ornées de frises blanches de gypse.',
  },

  // Europe (44)
  AL: {
    country:
      'En albanais, le pays s’appelle « Shqipëria », souvent traduit par « le pays des aigles », et mêle sommets des Alpes albanaises et criques sur l’Adriatique et la mer Ionienne.',
    capital:
      'Réputée pour ses façades multicolores peintes dans les années 2000, elle s’articule autour de la vaste place Skanderbeg au pied du mont Dajt.',
  },
  DE: {
    country:
      'Avec neuf voisins directs, c’est l’un des pays d’Europe qui en comptent le plus ; il est célèbre pour ses plus de 20 000 châteaux et son réseau dense de forêts et de rivières.',
    capital:
      'Elle compte davantage de ponts que Venise (environ 960) et conserve sur son île des Musées un ensemble culturel classé à l’UNESCO.',
  },
  AD: {
    country:
      'Co-principauté pyrénéenne unique au monde depuis 1278, dont les deux coprinces sont l’évêque d’Urgell et le président de la République française.',
    capital:
      'Située à 1 023 mètres d’altitude au fond d’une vallée pyrénéenne, c’est la capitale nationale la plus haute d’Europe.',
  },
  AT: {
    country:
      'Les Alpes couvrent près des deux tiers du territoire, et le pays a vu naître ou s’épanouir Mozart, Haydn, Schubert et la grande tradition musicale classique.',
    capital:
      'Traversée par le Danube, elle est la seule capitale européenne possédant d’importants vignobles exploités à l’intérieur même de ses limites municipales.',
  },
  BE: {
    country:
      'Terre de trois langues officielles (néerlandais, français et allemand), réputée pour ses beffrois classés, sa bande dessinée, ses gaufres et ses chocolatiers.',
    capital:
      'Siège des principales institutions de l’Union européenne et de l’OTAN, sa Grand-Place du XVIIe siècle est entourée de maisons de corporations dorées.',
  },
  BY: {
    country:
      'Couvert à plus de 40 % de forêts et de marais, le pays partage avec la Pologne la forêt de Białowieża, l’un des derniers grands massifs primaires d’Europe, peuplé de bisons.',
    capital:
      'Presque entièrement reconstruite après la Seconde Guerre mondiale, elle se distingue par ses larges perspectives monumentales et ses grands parcs fluviaux.',
  },
  BA: {
    country:
      'Pays montagneux des Alpes dinariques, célèbre pour le vieux pont ottoman de Mostar (Stari Most) et la forêt primaire de Perućica.',
    capital:
      'Nichée dans une vallée étroite, elle fait coexister à quelques centaines de mètres mosquée ottomane, cathédrale, église orthodoxe et synagogue, et a accueilli les JO d’hiver 1984.',
  },
  BG: {
    country:
      'Berceau médiéval de l’alphabet cyrillique, le pays est célèbre pour sa « vallée des Roses », qui fournit une grande partie de l’huile essentielle de rose au monde.',
    capital:
      'Installée au pied du massif du Vitocha, elle est connue pour ses sources thermales chaudes, déjà exploitées dans l’Antiquité romaine.',
  },
  HR: {
    country:
      'Sa côte adriatique compte plus de 1 200 îles et îlots, et le mot français « cravate » dérive directement des foulards portés par des cavaliers croates au XVIIe siècle.',
    capital:
      'Divisée entre une ville haute médiévale reliée par l’un des funiculaires les plus courts du monde et une ville basse austro-hongroise pleine de parcs.',
  },
  DK: {
    country:
      'Composé de la péninsule du Jutland et de plus de 400 îles, son drapeau (le Dannebrog) est considéré comme le plus ancien drapeau national encore en usage.',
    capital:
      'Bâtie sur deux îles face à la Suède, elle compte davantage de vélos que d’habitants et abrite le parc d’attractions historique de Tivoli (1843).',
  },
  ES: {
    country:
      'Parmi les cinq pays comptant le plus de sites inscrits à l’UNESCO, il réunit quatre langues co-officielles régionales et s’étend jusqu’aux îles Canaries au large de l’Afrique.',
    capital:
      'Située à environ 650 mètres d’altitude au centre de la péninsule Ibérique, elle abrite le musée du Prado et le parc du Retiro.',
  },
  EE: {
    country:
      'Pays pionnier du numérique (vote en ligne, résidence électronique) comptant plus de 2 000 îles en mer Baltique et couvert à moitié de forêts.',
    capital:
      'Son centre médiéval hanséatique, entouré de tours et de remparts remarquablement préservés, domine le golfe de Finlande.',
  },
  FI: {
    country:
      'Surnommée « le pays des mille lacs » (elle en compte en réalité plus de 160 000), elle recense plus de trois millions de saunas pour 5,6 millions d’habitants.',
    capital:
      'Étendue sur une presqu’île et plus de 300 îles de la Baltique, elle abrite la forteresse maritime de Suomenlinna et un riche patrimoine design.',
  },
  FR: {
    country:
      'Grâce à ses territoires d’outre-mer répartis sur plusieurs océans, elle couvre douze fuseaux horaires — le record mondial — et possède la deuxième zone maritime du globe.',
    capital:
      'Traversée par la Seine et ses 37 ponts, elle est surnommée la « Ville Lumière » depuis l’essor de l’éclairage public et du siècle des Lumières.',
  },
  GR: {
    country:
      'Berceau de la démocratie antique, du théâtre et des Jeux olympiques, le pays possède environ 6 000 îles et îlots en mer Égée et en mer Ionienne.',
    capital:
      'Vieille de plus de trois millénaires et dominée par le Parthénon sur l’Acropole, elle a accueilli les premiers Jeux olympiques modernes en 1896.',
  },
  HU: {
    country:
      'Le hongrois appartient à la famille ouralienne, sans parenté avec les langues voisines ; le pays abrite le lac Balaton, plus grand lac d’Europe centrale.',
    capital:
      'Née en 1873 de l’union de Buda, d’Óbuda et de Pest, de part et d’autre du Danube, elle compte plus d’une centaine de sources thermales.',
  },
  IE: {
    country:
      'Surnommée « l’île d’Émeraude » pour ses prairies verdoyantes, son emblème national officiel est la harpe celtique — seul instrument de musique utilisé comme armoiries d’État.',
    capital:
      'Fondée par les Vikings à l’embouchure de la Liffey, elle a vu naître trois prix Nobel de littérature (Yeats, Shaw et Beckett) et conserve le manuscrit enluminé du Livre de Kells.',
  },
  IS: {
    country:
      'Île volcanique sur la dorsale médio-atlantique, elle tire presque toute son électricité de la géothermie et de l’hydroélectricité ; ses premiers moustiques ont été observés en octobre 2025.',
    capital:
      'Située à 64° de latitude nord, c’est la capitale d’État souverain la plus septentrionale du monde ; son nom signifie « baie des fumées » en raison des sources chaudes.',
  },
  IT: {
    country:
      'Pays comptant le plus de sites inscrits au patrimoine mondial de l’UNESCO (plus de 60), il abrite l’Etna, le Stromboli et le Vésuve, dont la dernière éruption remonte à 1944.',
    capital:
      'Surnommée la « Ville éternelle », elle s’est développée sur sept collines autour du Tibre et englobe entièrement un autre État souverain : le Vatican.',
  },
  LV: {
    country:
      'Plus de la moitié du pays est couverte de forêts et de tourbières, et ses 500 kilomètres de plages de sable blanc bordent la mer Baltique.',
    capital:
      'Ancien port majeur de la Ligue hanséatique à l’embouchure de la Daugava, elle possède l’une des plus riches collections d’architecture Art nouveau d’Europe.',
  },
  LI: {
    country:
      'Principauté alpine de 160 km² entre Suisse et Autriche, c’est l’un des deux seuls pays doublement enclavés au monde, avec l’Ouzbékistan.',
    capital:
      'Bourgade d’environ 6 000 habitants blottie dans la vallée du Rhin, dominée par le château princier perché sur un éperon rocheux.',
  },
  LT: {
    country:
      'Le lituanien est souvent considéré comme l’une des langues indo-européennes vivantes les plus archaïques ; le pays abrite la célèbre colline des Croix et la flèche sableuse de Courlande.',
    capital:
      'Son vaste centre historique baroque est classé à l’UNESCO et jouxte Užupis, un quartier bohème qui s’est autoproclamé république artistique.',
  },
  LU: {
    country:
      'Seul grand-duché souverain au monde, il a été en 2020 le premier pays à rendre gratuits les transports publics sur tout son territoire, hors première classe des trains.',
    capital:
      'Perchée sur un promontoire rocheux entaillé par les gorges de l’Alzette et de la Pétrusse, ses anciennes fortifications souterraines (casemates) sont classées à l’UNESCO.',
  },
  MK: {
    country:
      'Le lac d’Ohrid, partagé avec l’Albanie, figure parmi les plus anciens et les plus profonds lacs d’Europe, abritant plus de 200 espèces endémiques.',
    capital:
      'Traversée par le fleuve Vardar et son vieux pont ottoman du XVe siècle, elle a vu naître Mère Teresa en 1910.',
  },
  MT: {
    country:
      'Archipel méditerranéen dont les temples mégalithiques de Ġgantija (vers 3600 av. J.-C.) sont plus anciens que Stonehenge et les pyramides d’Égypte.',
    capital:
      'Fondée en 1566 par les chevaliers de l’ordre de Saint-Jean sur une presqu’île fortifiée, elle concentre plus de 300 monuments sur moins d’un kilomètre carré.',
  },
  MD: {
    country:
      'Pays de collines viticoles qui abrite à Mileștii Mici le plus grand réseau de caves à vin souterraines au monde, long de plus de 200 kilomètres.',
    capital:
      'Étendue sur sept collines verdoyantes, elle est souvent présentée comme l’une des capitales les plus vertes d’Europe grâce à ses grands parcs et lacs urbains.',
  },
  MC: {
    country:
      'Deuxième plus petit État souverain du monde (environ 2 km²), principauté méditerranéenne réputée pour son musée océanographique et son Grand Prix urbain.',
    capital:
      'Son quartier historique du Rocher domine la mer de 60 mètres et abrite le palais princier des Grimaldi depuis la fin du XIIIe siècle.',
  },
  ME: {
    country:
      'Son nom signifie « Montagne Noire » ; le canyon de la rivière Tara y est l’une des gorges les plus profondes d’Europe, non loin des bouches de Kotor.',
    capital:
      'Bâtie au confluent des rivières Morača et Ribnica dans une plaine proche de l’Adriatique, elle a porté le nom de Titograd de 1946 à 1992.',
  },
  NO: {
    country:
      'Fjords et îles compris, son littoral dépasse 100 000 kilomètres ; son archipel arctique du Svalbard abrite la réserve mondiale de semences.',
    capital:
      'Installée au fond d’un fjord et entourée de forêts, elle accueille chaque 10 décembre la remise du prix Nobel de la paix à son hôtel de ville.',
  },
  NL: {
    country:
      'Environ un quart du territoire se situe sous le niveau de la mer, protégé par un réseau ingénieux de digues, de polders et de barrages anti-tempête.',
    capital:
      'Parcourue de plus de 100 kilomètres de canaux, dont l’anneau du XVIIe siècle classé à l’UNESCO, et dotée de plus de 1 200 ponts, elle compte plus de vélos que d’habitants.',
  },
  PL: {
    country:
      'Elle abrite la mine de sel historique de Wieliczka (exploitée dès le XIIIe siècle), le château en briques de Malbork et la forêt de Białowieża.',
    capital:
      'Détruite à plus de 85 % durant la Seconde Guerre mondiale, sa vieille ville a été reconstruite grâce notamment aux tableaux de Bernardo Bellotto, neveu de Canaletto, et classée à l’UNESCO.',
  },
  PT: {
    country:
      'Point le plus occidental d’Europe continentale (Cabo da Roca), le pays est le premier producteur mondial de liège et le berceau du fado.',
    capital:
      'Bâtie sur sept collines face à l’estuaire du Tage, elle est parcourue par ses tramways jaunes historiques et reliée au sud par le pont Vasco da Gama.',
  },
  RO: {
    country:
      'Elle abrite le delta du Danube — deuxième plus grand delta fluvial d’Europe —, les Carpates et les églises fortifiées de Transylvanie.',
    capital:
      'Surnommée « le Petit Paris » à la Belle Époque pour son architecture éclectique, elle abrite le Palais du Parlement, l’un des plus grands édifices administratifs au monde.',
  },
  GB: {
    country:
      'Union de l’Angleterre, de l’Écosse, du pays de Galles et de l’Irlande du Nord, où passe le méridien de Greenwich qui sert de référence horaire mondiale (UTC).',
    capital:
      'Traversée par la Tamise, elle a ouvert en 1863 le tout premier métro souterrain du monde et recense plus de 300 langues parlées au quotidien.',
  },
  RU: {
    country:
      'Plus vaste pays de la planète (plus de 11 % des terres émergées), couvrant onze fuseaux horaires et abritant le lac Baïkal, le plus profond du monde.',
    capital:
      'Construite en cercles concentriques autour du Kremlin et de la place Rouge, son métro inauguré en 1935 est célèbre pour ses stations aux lustres et mosaïques.',
  },
  SM: {
    country:
      'Enclavée en Italie sur le mont Titano, cette micro-république fondée selon la tradition en 301 est considérée comme la plus ancienne république souveraine existante.',
    capital:
      'Bâtie sur les pentes du mont Titano, qui culmine à près de 750 mètres, elle est dominée par trois tours médiévales fortifiées qui figurent sur le drapeau et les armoiries du pays.',
  },
  RS: {
    country:
      'Carrefour des Balkans traversé par le Danube et les gorges des Portes de Fer, le pays compte parmi les tout premiers producteurs mondiaux de framboises.',
    capital:
      'Son nom signifie « ville blanche » ; la forteresse de Kalemegdan y surplombe la confluence spectaculaire de la Save et du Danube.',
  },
  SK: {
    country:
      'Avec plus de 7 000 grottes recensées et l’un des plus grands nombres de châteaux par habitant au monde, le pays est dominé au nord par les Hautes Tatras, dans les Carpates.',
    capital:
      'Seule capitale nationale au monde à partager directement sa frontière municipale avec deux pays voisins (l’Autriche et la Hongrie), à seulement 60 km de Vienne.',
  },
  SI: {
    country:
      'Couvert à près de 60 % de forêts, le pays abrite le lac alpin de Bled et les spectaculaires grottes karstiques de Postojna et de Škocjan.',
    capital:
      'Traversée par la rivière Ljubljanica et son Triple Pont signé Jože Plečnik, son emblème est le dragon et son centre historique est entièrement piéton.',
  },
  SE: {
    country:
      'Pays scandinave comptant plus de 260 000 îles (le plus grand nombre au monde) et consacrant le droit d’accès libre à la nature (Allemansrätten).',
    capital:
      'Étendue sur quatorze îles reliées par 57 ponts entre le lac Mälar et la mer Baltique, elle accueille chaque année les cérémonies des prix Nobel.',
  },
  CH: {
    country:
      'Confédération quadrilingue (allemand, français, italien, romanche) dotée de plus de 1 500 lacs et du tunnel ferroviaire du Saint-Gothard, le plus long du monde (57 km).',
    capital:
      'Sa vieille ville médiévale à arcades, blottie dans une boucle de l’Aar, est classée à l’UNESCO et fut le lieu où Albert Einstein formula la relativité restreinte en 1905.',
  },
  CZ: {
    country:
      'Surnommée le cœur de l’Europe centrale, elle possède plus de 2 000 châteaux et forteresses et la plus forte consommation de bière par habitant au monde.',
    capital:
      'Surnommée « la ville aux cent clochers », elle abrite le pont Charles du XIVe siècle, son horloge astronomique médiévale et le plus grand complexe castral ancien du monde.',
  },
  UA: {
    country:
      'Plus grand pays entièrement situé en Europe, surnommé « le grenier à blé de l’Europe » pour ses fertiles terres noires (tchernoziom).',
    capital:
      'Fondée selon la tradition il y a plus de 1 500 ans sur les collines dominant le Dniepr, elle abrite la cathédrale Sainte-Sophie et la station de métro Arsenalna, à 105 m sous terre.',
  },
  VA: {
    country:
      'Plus petit État souverain de la planète par sa superficie (0,44 km²) et sa population, seul État au monde entièrement inscrit au patrimoine mondial de l’UNESCO.',
    capital:
      'Elle rassemble la basilique Saint-Pierre, les musées pontificaux, la chapelle Sixtine peinte par Michel-Ange et des jardins occupant près de la moitié de son territoire.',
  },

  // Océanie (14)
  AU: {
    country:
      'Sixième plus grand pays du monde et île-continent abritant la Grande Barrière de corail, le monolithe d’Uluru et une faune marsupiale unique.',
    capital:
      'Créée ex nihilo en 1913 pour trancher la rivalité entre Sydney et Melbourne, cette « ville-jardin » s’organise autour du lac artificiel Burley Griffin.',
  },
  FJ: {
    country:
      'Archipel de plus de 330 îles au cœur du Pacifique Sud, traversé par le 180e méridien où la ligne de changement de date contourne le pays pour garder le même jour.',
    capital:
      'Située sur la côte humide de l’île de Viti Levu, elle accueille le campus principal de l’université du Pacifique Sud, partagée entre douze pays et territoires insulaires.',
  },
  KI: {
    country:
      'Seul pays au monde s’étendant simultanément dans les quatre hémisphères (nord, sud, est et ouest), et premier État à entrer dans chaque nouvelle année (UTC+14).',
    capital:
      'Installée sur un mince cordon corallien d’atoll bordant un vaste lagon, elle rassemble plus de la moitié de la population nationale.',
  },
  MH: {
    country:
      'Archipel de 29 atolls et cinq îles coralliennes répartis sur près de deux millions de km² d’océan, abritant l’une des plus vastes réserves de requins au monde.',
    capital:
      'Étirée sur un étroit ruban de terre corallienne, large par endroits de moins de 100 mètres, elle borde un lagon turquoise de près de 300 km².',
  },
  FM: {
    country:
      'Fédération de quatre États regroupant plus de 600 îles du Pacifique, abritant le site mégalithique sur îlots artificiels de Nan Madol (Pohnpei).',
    capital:
      'Devenue capitale fédérale en 1989 dans les collines verdoyantes de l’île de Pohnpei, c’est l’une des plus petites capitales administratives du monde.',
  },
  NR: {
    country:
      'Plus petite république insulaire du monde (21 km²), dont une route côtière unique de 19 kilomètres permet de faire entièrement le tour.',
    capital:
      'District côtier du sud de l’île réunissant le Parlement, les ministères et la petite piste de l’aéroport international juste au bord de l’océan.',
  },
  NZ: {
    country:
      'Appelée Aotearoa en maori (« le pays du long nuage blanc »), elle a été en 1893 le premier pays au monde à accorder le droit de vote aux femmes.',
    capital:
      'Située à 41° de latitude sud sur le détroit de Cook, c’est la capitale d’État souverain la plus méridionale de la planète et l’une des plus venteuses.',
  },
  PW: {
    country:
      'Premier pays à avoir créé un sanctuaire national pour les requins, en 2009, cet archipel micronésien est célèbre pour ses Rock Islands, classées à l’UNESCO, et son lac aux Méduses.',
    capital:
      'Inaugurée en 2006 sur l’île de Babeldaob, c’est la capitale nationale la moins peuplée au monde, constituée essentiellement d’un complexe institutionnel dominant la forêt.',
  },
  PG: {
    country:
      'Pays le plus diversifié linguistiquement de la planète avec plus de 800 langues recensées (environ 12 % des langues mondiales) et des forêts abritant les oiseaux de paradis.',
    capital:
      'Située sur la côte sud-est face à la mer de Corail, elle n’est reliée par aucune route à la plupart des autres grandes villes du pays, que l’on rejoint surtout en avion.',
  },
  SB: {
    country:
      'Archipel mélanésien de près de 1 000 îles volcaniques et atolls, abritant sur Rennell le lac Tegano, ancien lagon devenu le plus grand lac insulaire du Pacifique.',
    capital:
      'Édifiée sur l’île de Guadalcanal après la Seconde Guerre mondiale, son nom local signifie « lieu du vent d’est ».',
  },
  WS: {
    country:
      'Archipel polynésien de deux grandes îles volcaniques (Upolu et Savai’i), où le tatouage traditionnel (tatau) et la culture communautaire fa’a Samoa restent très vivants.',
    capital:
      'Installée sur la côte nord d’Upolu, c’est dans ses hauteurs que l’écrivain écossais Robert Louis Stevenson (L’Île au trésor) passa les dernières années de sa vie.',
  },
  TO: {
    country:
      'Seul royaume du Pacifique à avoir son propre souverain, il n’a jamais cédé sa souveraineté, même sous protection britannique, de 1900 à 1970.',
    capital:
      'Située sur l’île principale de Tongatapu, son nom signifie « demeure de l’amour » et son palais royal en bois blanc borde directement le lagon.',
  },
  TV: {
    country:
      'Quatrième plus petit pays du monde, composé de neuf atolls et îles coralliennes, connu sur Internet pour son domaine national « .tv » très prisé des médias.',
    capital:
      'Étroite bande de sable corallien sur un atoll, où la piste de l’aéroport sert aussi de terrain de sport et de lieu de promenade entre deux vols.',
  },
  VU: {
    country:
      'Archipel volcanique de 83 îles où est né le saut du Gol (ancêtre du saut à l’élastique) et où l’on parle plus d’une centaine de langues pour 330 000 habitants.',
    capital:
      'Établie sur une baie turquoise de l’île d’Éfaté, elle mêle influences mélanésiennes, francophones et anglophones dans un marché quotidien très animé.',
  },

  // Nations et territoires (36)
  SH: {
    country:
      'Île isolée de l’Atlantique Sud où Napoléon mourut en exil en 1821. Longtemps accessible par la mer seulement, elle a des vols commerciaux réguliers depuis 2017.',
    capital:
      'Serrée au fond d’une vallée étroite, elle est dominée par l’« échelle de Jacob », un escalier de 699 marches qui grimpe jusqu’à un ancien fort.',
  },
  AI: {
    country:
      'Île plate et corallienne, révoltée en 1967 pour ne plus être gouvernée depuis Saint-Christophe. Son domaine Internet « .ai » lui rapporte une part importante de ses recettes.',
    capital:
      'Simple bourg à l’intérieur des terres, elle conserve Wallblake House, une maison de planteur bâtie en 1787.',
  },
  AW: {
    country:
      'Île aride au large du Venezuela, en marge de la zone habituelle des ouragans, où les alizés couchent les arbres divi-divi.',
    capital:
      'Son nom signifie « ville d’Orange », en l’honneur de la maison royale des Pays-Bas. Ses façades pastel mêlent styles néerlandais et caribéen.',
  },
  BM: {
    country:
      'Archipel de l’Atlantique au climat adouci par le Gulf Stream, connu pour ses plages de sable rose et pour les légendes du triangle maritime qui porte son nom.',
    capital:
      'Les hommes d’affaires y portent le bermuda avec veste et cravate. Elle a remplacé Saint-George comme capitale en 1815.',
  },
  KY: {
    country:
      'Trois îles sans impôt sur le revenu, à la fois grand centre financier et haut lieu de la plongée sous-marine.',
    capital:
      'Un seul immeuble du centre, Ugland House, sert d’adresse officielle à des milliers de sociétés.',
  },
  CW: {
    country:
      'On y parle le papiamento, un créole à base portugaise et espagnole. L’île a donné son nom à une liqueur souvent bleue, parfumée à l’écorce d’une orange amère, la laraha.',
    capital:
      'Ses façades néerlandaises colorées sont inscrites au patrimoine mondial de l’UNESCO. Son pont flottant de la reine Emma pivote pour laisser passer les navires.',
  },
  GL: {
    country:
      'Plus grande île du monde, couverte à près de 80 % par une calotte glaciaire. Faute de routes entre les villes, on s’y déplace en bateau, en avion ou en hélicoptère.',
    capital:
      'Fondée en 1728 par le missionnaire Hans Egede, elle réunit environ un tiers de la population de l’île. On observe des baleines dans son fjord.',
  },
  MS: {
    country:
      'Depuis 1995, les éruptions de la Soufrière Hills ont rendu inhabitable la moitié sud de cette île surnommée « l’émeraude des Caraïbes », en partie pour ses ancêtres irlandais.',
    capital:
      'Ensevelie sous les cendres et abandonnée en 1997, cette ville fantôme reste la capitale officielle.',
  },
  PR: {
    country:
      'Ses habitants, hispanophones, sont citoyens des États-Unis mais n’y votent pas à la présidentielle. El Yunque est la seule forêt tropicale humide des forêts nationales américaines.',
    capital:
      'Fondée en 1521, elle garde des rues aux pavés bleutés et le fort El Morro, inscrit au patrimoine mondial de l’UNESCO.',
  },
  BL: {
    country:
      'Possession suédoise de 1784 à 1878, cette petite île est devenue une destination de luxe. Sa piste d’atterrissage est l’une des plus courtes du monde.',
    capital:
      'Nommée en l’honneur du roi Gustave III de Suède, elle affiche encore des noms de rues en suédois.',
  },
  MF: {
    country:
      'Partie nord d’une île partagée avec les Pays-Bas depuis 1648. Selon la légende, deux marcheurs partis dos à dos auraient tracé la frontière.',
    capital: 'Les ruines du fort Louis, bâti en 1789, dominent son port et son marché aux épices.',
  },
  PM: {
    country:
      'Dernier vestige de la Nouvelle-France, à 25 kilomètres de Terre-Neuve. L’archipel a vécu de la pêche à la morue jusqu’au moratoire de 1992.',
    capital:
      'Ses maisons de bois colorées disparaissent dans le brouillard plus de cent jours par an. Elle fut un entrepôt d’alcool pendant la Prohibition américaine.',
  },
  SX: {
    country:
      'Partage une île de 87 km² avec un territoire français, sans contrôle à la frontière. Les avions y frôlent la plage de Maho avant d’atterrir.',
    capital:
      'Fondée en 1763 par John Philips, un capitaine écossais au service des Néerlandais, elle occupe une bande de sable entre la mer et un étang salé.',
  },
  TC: {
    country:
      'Archipel corallien d’une quarantaine d’îles, dont moins de dix sont habitées. Des baleines à bosse longent ses côtes chaque hiver.',
    capital:
      'Sur l’île de Grand Turk, elle a vécu du commerce du sel. L’astronaute John Glenn y fut conduit en 1962 après le premier vol orbital américain.',
  },
  VI: {
    country:
      'Achetées au Danemark en 1917 pour 25 millions de dollars, elles sont le seul territoire américain où l’on roule à gauche.',
    capital:
      'Cet ancien port danois de l’île de Saint-Thomas porte le nom d’une reine du Danemark. Sa synagogue a un sol couvert de sable.',
  },
  VG: {
    country:
      'Une soixantaine d’îles et d’îlots, haut lieu de la voile, où sont immatriculées plusieurs centaines de milliers de sociétés.',
    capital:
      'Au creux d’une baie de l’île de Tortola, elle tire son nom de « roads », qui désigne en anglais maritime un mouillage abrité.',
  },
  FK: {
    country:
      'Plus de 700 îles où vivent des centaines de milliers de manchots et plus de cent moutons par habitant. L’Argentine, qui les revendique, les occupa 74 jours en 1982.',
    capital:
      'Elle abrite la cathédrale anglicane la plus australe du monde, à côté d’une arche faite de mâchoires de baleines.',
  },
  TW: {
    country:
      'Île montagneuse où plus de 200 sommets dépassent 3 000 mètres, et premier fabricant mondial de puces électroniques de pointe.',
    capital:
      'Sa tour 101 fut le plus haut gratte-ciel du monde de 2004 à 2010. Une boule d’acier de 660 tonnes y amortit les effets du vent et des séismes.',
  },
  AX: {
    country:
      'Archipel finlandais de plus de 6 000 îles, de langue suédoise et démilitarisé. Il a son drapeau et ses timbres.',
    capital:
      'Seule ville de l’archipel, fondée en 1861, elle porte le nom de l’épouse du tsar Alexandre II. Le quatre-mâts Pommern y est amarré comme musée.',
  },
  SCT: {
    country:
      'Nation aux quelque 790 îles, des Hébrides aux Shetland. Elle abrite le Ben Nevis, point culminant des îles Britanniques, et le Loch Ness.',
    capital:
      'Sa vieille ville médiévale et sa ville nouvelle géorgienne sont inscrites au patrimoine mondial de l’UNESCO. Elle accueille chaque été le Fringe, le plus grand festival d’arts du monde.',
  },
  FO: {
    country:
      'Dix-huit îles de l’Atlantique Nord où les moutons sont plus nombreux que les habitants. L’un des tunnels qui les relient abrite un rond-point sous la mer.',
    capital:
      'Son vieux quartier de Tinganes, aux toits d’herbe, accueille le gouvernement là où se réunissait déjà une assemblée viking.',
  },
  GI: {
    country:
      'Rocher calcaire de 426 mètres dominant le détroit entre l’Europe et l’Afrique. On y croise les seuls singes sauvages d’Europe.',
    capital:
      'La ville occupe le pied du Rocher. La route venant d’Espagne a longtemps traversé la piste de l’aéroport, fermée au passage de chaque avion.',
  },
  GG: {
    country:
      'Ce bailliage comprend aussi Aurigny, Herm et Sercq, où les voitures sont interdites. Il émet ses propres billets, à parité avec la livre sterling.',
    capital:
      'Victor Hugo y décora lui-même Hauteville House, sa maison d’exil devenue musée. Le château Cornet garde le port depuis le XIIIe siècle.',
  },
  IM: {
    country:
      'Le Tynwald y est réputé le plus ancien parlement du monde encore en activité. L’île est connue pour ses chats sans queue et sa course de motos, le Tourist Trophy.',
    capital:
      'Premier port de l’île, elle fait encore rouler sur son front de mer un tramway à chevaux inauguré en 1876.',
  },
  NIR: {
    country:
      'La Chaussée des Géants y aligne quelque 40 000 colonnes de basalte. Née en 1921 de la partition de l’île, elle compte six comtés.',
    capital:
      'Le Titanic fut construit dans ses chantiers navals Harland and Wolff. Un musée raconte son histoire sur le lieu même.',
  },
  JE: {
    country:
      'Plus grande des îles Anglo-Normandes, à une vingtaine de kilomètres de la Normandie, et berceau de la race bovine laitière qui porte son nom.',
    capital:
      'Elle porte le nom d’un ermite martyrisé au VIe siècle. À marée basse, on rejoint à pied le château Elizabeth, bâti sur un îlot.',
  },
  XK: {
    country:
      'Sa population est l’une des plus jeunes d’Europe. Il utilise l’euro sans faire partie de la zone euro.',
    capital:
      'Son monument « Newborn », dévoilé le jour de la proclamation d’indépendance en 2008, est repeint chaque année. Sa bibliothèque nationale est coiffée de 99 coupoles.',
  },
  WLS: {
    country:
      'Nation celtique au drapeau orné d’un dragon rouge, réputée pour compter plus de châteaux au kilomètre carré que tout autre pays d’Europe.',
    capital:
      'L’un des plus grands ports charbonniers du monde au début du XXe siècle, elle n’est capitale officielle que depuis 1955.',
  },
  CK: {
    country:
      'Quinze îles nommées d’après l’explorateur britannique qui les aborda en 1773. Leurs habitants ont la nationalité néo-zélandaise.',
    capital:
      'Elle s’étend sur la côte nord de Rarotonga, une île dont on fait le tour en bus par une route de 32 kilomètres.',
  },
  GU: {
    country:
      'Plus grande île de Micronésie, « là où commence la journée de l’Amérique ». Les bases militaires en occupent plus du quart.',
    capital:
      'Avec un millier d’habitants, ce village est resté la capitale. Des ruines coloniales y entourent la place d’Espagne.',
  },
  MP: {
    country:
      'Archipel de quatorze îles au bord de la fosse océanique la plus profonde du monde. De l’une d’elles, Tinian, décollèrent les avions qui bombardèrent Hiroshima et Nagasaki.',
    capital:
      'Plus grande île et centre du pouvoir de l’archipel, elle fut le théâtre d’une bataille décisive de la guerre du Pacifique en 1944.',
  },
  NU: {
    country:
      'Surnommée le « Rocher de Polynésie », cette île est un immense atoll soulevé de moins de 2 000 habitants. C’est le premier pays entièrement classé « ciel étoilé ».',
    capital:
      'Formée de deux villages, un au nord et un au sud, c’est l’une des plus petites capitales du monde. Des baleines à bosse passent devant ses falaises de juillet à octobre.',
  },
  NC: {
    country:
      'Son lagon, l’un des plus vastes du monde, est inscrit au patrimoine mondial de l’UNESCO. Son sous-sol détient une part importante des réserves mondiales de nickel.',
    capital:
      'Son centre culturel Tjibaou, dessiné par l’architecte Renzo Piano, est consacré à la culture kanak.',
  },
  PF: {
    country:
      'Quelque 120 îles dispersées sur une étendue marine aussi vaste que l’Europe, de Bora-Bora aux Marquises, où reposent Paul Gauguin et Jacques Brel.',
    capital:
      'Premier port de l’île de Tahiti, elle s’anime le soir autour des roulottes, les restaurants ambulants de la place Vai’ete.',
  },
  AS: {
    country:
      'Seul territoire habité des États-Unis dans l’hémisphère Sud. Ses habitants ont la nationalité américaine sans être citoyens de naissance.',
    capital:
      'Son port, l’un des mieux abrités du Pacifique Sud, occupe le cratère effondré d’un ancien volcan.',
  },
  WF: {
    country:
      'Seul territoire de la République française où règnent trois rois coutumiers, ceux d’Uvea, d’Alo et de Sigave.',
    capital:
      'Sur l’île d’Uvea, son palais royal voisine avec une cathédrale de pierre volcanique ornée d’une croix de Malte.',
  },
}
