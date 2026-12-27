# Méridien

Un jeu en français pour associer les pays à leurs capitales dans les deux sens.
L’application React et TypeScript utilise Vite, TanStack Router et Motion. Le
répertoire, le globe et la police sont embarqués. Le jeu fonctionne dans le
navigateur sans compte, sans clé et sans service de données.

## Lancer le jeu

Avec Node.js 24 ou 26 et pnpm, depuis la racine du projet, exécuter

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Ouvrir l’adresse indiquée par Vite. La partie en cours se conserve dans
`localStorage` sous la clé `meridien:game:v1`. Revenir à la même adresse dans le
même navigateur pour la reprendre. Une nouvelle série remplace la précédente.
La sauvegarde inclut les questions et les essais, sans enregistrer le texte
libre saisi.

## Jouer

- Choisir le sens du jeu, la zone et le niveau dans la barre du haut.
- Choisir 10 questions, 20 si la zone le permet, ou la série complète en bas.
  Le tirage est aléatoire et sans doublon. Une série courte garde toutes les
  suggestions de la zone.
- **Facile** affiche la liste complète. Taper une partie du nom pour la filtrer.
  Cliquer sur un choix ou le sélectionner avec les flèches haut et bas.
  La touche Tab complète la saisie et Entrée valide le choix. Les suggestions
  restent en français. Entrée accepte aussi les variantes connues du jeu.
- **Difficile** aligne les occurrences saisies dans la bande blanche.
  Les caractères restants défilent à chaque frappe et au survol. Seule leur
  quantité est envoyée au composant de masquage. Entrée valide le nom complet.
- **Extra difficile** demande une réponse libre sans suggestion.
- Les accents, la casse, les apostrophes, les espaces et les tirets sont
  facultatifs. Échap efface le champ.
- « Passer » laisse la question en attente sans pénalité. « Retour » reprend
  la précédente encore à faire. Les questions en attente reviennent en fin
  de série. Les essais sont sauvegardés par question. Les brouillons restent
  en mémoire jusqu’au rechargement ou au changement de niveau ou de série.
- Réessayer après une erreur ou utiliser « Voir la réponse ». Le bilan compte
  les bonnes réponses au premier essai et permet de rejouer toutes les
  associations manquées ou révélées.

## Globe et cartes

- Le petit globe situe la question en cours. Le pays est surligné et un repère
  marque sa capitale. Faire glisser pour le tourner, utiliser la molette ou
  deux doigts pour zoomer. Un clic ouvre la carte agrandie.
- La carte agrandie cadre le pays et nomme ses voisins. Le nom à trouver reste
  masqué jusqu’à la correction. Ensuite, toucher un autre pays ou le choisir
  dans la liste montre sa capitale.
- En extra difficile, le globe reste neutre jusqu’à la correction.
- Au clavier, les flèches tournent le globe, `+` et `-` règlent le zoom et la
  touche Début recentre la vue.

## Sons et animations

Le haut-parleur en haut à droite coupe ou réactive les sons. Le navigateur
mémorise ce choix indépendamment de la partie. Les effets sonores sont
synthétisés localement par [Ruido](https://ruido.ana.sh/playground)
([licence MIT](public/ruido-LICENSE.txt)). On peut les ajuster dans
[le module des sons](src/game/sounds.ts).

Chaque erreur fait réagir le champ et affiche le numéro de l’essai, même si
le fond est encore rouge. À partir de deux bonnes réponses consécutives du
premier coup, une flamme accompagne le compteur. Une erreur ou une réponse
révélée interrompt la série. Ce compteur ne change pas le score du bilan.

Le réglage système de réduction des animations préserve les indications
textuelles et supprime la secousse, la pulsation et les étincelles.

## Vérifier et construire

```sh
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
pnpm preview
```

Vitest vérifie les données, les cartes, la recherche, la progression et les séries. Playwright
compile le projet et teste la version de production en Chromium, avec clavier
et écrans tactiles simulés. Pour un hébergement statique, servir `dist/` et
renvoyer `index.html` pour les accès directs à la route `/bilan`.

## Données et choix de jeu

Le répertoire de [195 fiches](src/data/places.ts) couvre les 193 membres et les
deux observateurs permanents présentés par [l’ONU](https://www.un.org/fr/simul%E2%80%99onu/chapitre-2-les-nations-unies-en-bref).
Le Saint-Siège est représenté par le Vatican. Le découpage reprend les grandes
zones [M49](https://unstats.un.org/unsd/methodology/m49/) avec deux Amériques.
L’Amérique du Nord inclut l’Amérique centrale et les Caraïbes. Un pays
transcontinental n’apparaît que dans une zone.

Les graphies françaises s’appuient sur les [noms de pays, territoires et villes du CNIG](https://cnig.gouv.fr/IMG/pdf/liste_pays_territoires_et_villes_du_monde_fev_2025.pdf).
Un nom principal sert de question en sens inverse. Les variantes acceptées
comptent pour le même point. [Naoero](https://www.un.org/fr/about-us/member-states/naoero)
remplace Nauru, qui reste accepté. Les notes du bilan explicitent les cas particuliers,
dont [l’Afrique du Sud](https://www.gov.za/about-sa/south-africas-provinces),
[la Palestine](https://www.diplomatie.gouv.fr/fr/information-par-pays/israelpalestine/presentation-de-la-palestine)
et [la Guinée équatoriale](https://www.diplomatie.gouv.fr/fr/information-par-pays/guinee-equatoriale/presentation-de-la-guinee-equatoriale).

Pour modifier une association, éditer la fiche, conserver le code à deux
lettres utilisé pour la sauvegarde et relancer les tests. Les noms sont
maintenus localement.

## Frontières et repères

Les contours viennent de [Natural Earth 5.1.2](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/),
à l’échelle 1:10 000 000 et dans le domaine public. Le jeu embarque deux
niveaux de détail. Le plus fin se charge au premier zoom rapproché. Les côtes
sont simplifiées et les plus petits îlots retirés.

Le fichier principal de Natural Earth dessine le contrôle de fait. Il place par
exemple la Crimée en Russie. [Le script de génération](scripts/atlas.mjs) prend
donc onze contours dans deux variantes publiées par le même projet, pour suivre
la position de l’ONU sur l’Ukraine, la Syrie, la Palestine, Chypre, la Somalie
et le Sahara occidental. Le Kosovo et Taïwan sont dessinés à part. Sous la fiche
des pays concernés, [une note](src/data/borders.ts) explique le choix. D’autres
litiges, comme les Kouriles ou l’Essequibo, ne sont pas signalés.

Les repères utilisent les coordonnées de [GeoNames](https://www.geonames.org/)
([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
[Le fichier](src/data/coordinates.ts) garde l’identifiant de chaque ville pour
le contrôle.

`pnpm atlas` télécharge les sources, vérifie leur empreinte et régénère les deux
cartes. Les tests contrôlent les contours, la position des capitales et une
ville témoin pour chaque tracé contesté.

## Interface

- La [bande de sélection](src/components/useAlignment.ts) tient compte de la
  largeur réelle du texte et du préfixe de chaque résultat.
- [DecryptedText](src/components/DecryptedText.tsx) est une implémentation
  locale inspirée de [Decrypted Text sur shadcn.io](https://www.shadcn.io/text/decrypted-text).
  Les lettres masquées ne deviennent lisibles qu’après validation ou révélation.
  Le réglage système de réduction des animations est respecté.
- Le globe est [dessiné](src/map/draw.ts) avec [d3-geo](https://d3js.org/d3-geo).
  [Les noms](src/map/labels.ts) évitent le repère et les pays voisins.
- Licence de [DM Sans](public/dm-sans-OFL.txt).
