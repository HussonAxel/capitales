# Capitule

Un jeu en français ou en anglais pour associer les pays à leurs capitales dans
les deux sens.
L’application React et TypeScript utilise Vite, TanStack Router, TanStack Hotkeys
et Motion. Le répertoire, le globe et la police sont embarqués. Le jeu fonctionne
entièrement dans le navigateur, sans serveur.

Des comptes facultatifs existent aussi, avec un serveur **Effect** (`effect` v4),
**Better Auth** et une base SQLite (`node:sqlite`). Ils sont **désactivés pour
l’instant** : voir [Comptes](#comptes-désactivés-pour-linstant).

## Lancer le jeu

Avec Node.js 24 ou 26 et pnpm, depuis la racine du projet :

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Ouvrir l’adresse indiquée. La partie en cours se conserve dans `localStorage`
sous la clé `meridien:game:v1`, la langue sous `meridien:language:v1` et les
raccourcis personnalisés sous `meridien:hotkeys:v1`. Ces clés et la base
`data/meridien.sqlite` gardent le premier nom du jeu : les renommer ferait
perdre les parties et les comptes enregistrés.

## Organisation du code

```
src/
  app/          point d’entrée, routes, session, fonctions activées ou non
  components/   éléments partagés (fenêtre, menu, touche, en-tête)
  features/     un dossier par fonction : quiz, answer, globe, atlas, summary,
                shortcuts, sound, account, stats
  game/         règles du jeu, sans interface
  data/         pays, capitales, fiches et contours
  i18n/         textes français et anglais
  hooks/        petits outils React
  shared/       types et calculs communs au site et au serveur
  styles/       CSS par sujet, chargé dans l’ordre de index.css
server/
  http/         gardes et réponses : origine, limites, en-têtes, fichiers
  routes/       routes de l’API
  storage/      base SQLite et requêtes
tests/          parcours dans le navigateur (jeu, comptes)
```

## Comptes (désactivés pour l’instant)

Le site construit par défaut n’affiche aucun compte, n’appelle jamais le serveur
et renvoie `/stats` vers le jeu. Pour les réactiver, construire avec
`VITE_ACCOUNTS=1`. En développement, dans deux terminaux :

```sh
VITE_ACCOUNTS=1 pnpm dev
pnpm dev:api
```

Ou pour essayer le site et l’API sur un seul serveur :

```sh
VITE_ACCOUNTS=1 pnpm build
BETTER_AUTH_URL=http://localhost:3001 BETTER_AUTH_SECRET="$(openssl rand -base64 32)" \
  NODE_ENV=production pnpm start
```

- Le compte est **entièrement facultatif** : le jeu reste jouable sans aucune
  inscription.
- Avec un compte (icône utilisateur en haut à droite), chaque question terminée
  met à jour :
  - les **streaks quotidiens** (série en cours, record et calendrier d’activité
    des 35 derniers jours sur `/stats`),
  - l’**historique des erreurs** par pays/capitale et par sens de jeu, afin de
    lancer des **séances ciblées sur les erreurs récurrentes**.
- L’utilisateur peut exporter ses données en JSON (`GET /api/account/export`),
  réinitialiser ses statistiques ou supprimer définitivement son compte (avec
  suppression en cascade SQLite `ON DELETE CASCADE`).

### Sécurité

- **Better Auth** : hachage de mots de passe `scrypt`, politique 10–128
  caractères, cookies `HttpOnly` + `SameSite=Lax` (+ `Secure` en HTTPS),
  rate-limiting sur les endpoints d’authentification, re-vérification du mot de
  passe à la suppression du compte.
- **Effect v4 (`server/`)** : validation stricte par `Schema` sur toutes les
  entrées/sorties (liste blanche des 231 codes de fiches, fenêtre anti-triche ±1 jour
  sur les dates, plafond 32 Ko sur les corps JSON), protection CSRF
  (`Origin` / `Referer` / `Sec-Fetch-Site` / `Content-Type`), rate-limiting
  `RateLimiter`, requêtes SQLite 100 % paramétrées, permissions `0600` sur la
  base et le secret dev, en-têtes HTTP de sécurité (`CSP`, `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy`, `Cache-Control: no-store` sur
  `/api/*`, `HSTS` en HTTPS).
- En production (`NODE_ENV=production`), `BETTER_AUTH_SECRET` (≥ 32 caractères)
  est obligatoire ; le serveur refuse de démarrer s’il est absent ou trop court.
  Il refuse aussi une `BETTER_AUTH_URL` absente ou en HTTP hors de `localhost`.

## Mettre en ligne

### Sans comptes

`pnpm build` puis servir `dist/` sur un hébergement statique, avec
`index.html` renvoyé pour `/bilan` et `/stats`. Le jeu est complet. Les en-têtes
de sécurité sont alors à régler chez l’hébergeur.

### Avec comptes

Il faut un seul processus Node, un disque persistant pour SQLite et un proxy
HTTPS devant le serveur. Un hébergement « serverless » ou à plusieurs instances
ne convient pas : la base et les limites de requêtes sont locales au processus.

```sh
docker build --build-arg VITE_ACCOUNTS=1 -t capitule .
docker run -d --name capitule --restart unless-stopped \
  -p 127.0.0.1:3001:3001 -v capitule-data:/data --env-file .env capitule
```

| Variable                     | Rôle                                                                                                                                                       |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_URL`            | Adresse publique exacte, en `https://`. Obligatoire.                                                                                                       |
| `BETTER_AUTH_SECRET`         | Résultat de `openssl rand -base64 32`. Obligatoire. Le changer déconnecte tout le monde.                                                                   |
| `TRUSTED_PROXIES`            | Adresses ou réseaux du proxy, séparés par des virgules (`172.17.0.1`, `10.0.0.0/8`). Sans elle, tous les visiteurs partagent la même limite de connexions. |
| `TRUSTED_ORIGINS`            | Autres adresses publiques acceptées, séparées par des virgules.                                                                                            |
| `HOST`, `PORT`               | `127.0.0.1` et `3001` par défaut. L’image Docker écoute sur `0.0.0.0`.                                                                                     |
| `MERIDIEN_DB_PATH`           | Fichier SQLite, `/data/meridien.sqlite` dans l’image. À sauvegarder.                                                                                       |
| `RESEND_API_KEY`             | Clé API Resend (facultative). Active la vérification d’e-mail à l’inscription et la réinitialisation de mot de passe.                                      |
| `EMAIL_FROM`                 | Adresse d’expédition (ex. `Capitule <noreply@send.axelhsn.fr>`). Utilisée lorsque `RESEND_API_KEY` est définie.                                            |
| `REQUIRE_EMAIL_VERIFICATION` | `1` ou `0` (facultatif). Activée automatiquement dès qu’un service d’envoi d’e-mail est configuré.                                                         |

Garder ces valeurs dans un fichier `.env` (ignoré par git et par Docker) ou dans
les secrets de l’hébergeur. Activer la compression sur le proxy : les cartes et
le script passent d’environ 2,9 Mo à 1,1 Mo.

## Jouer

- Choisir le sens du jeu, la zone et le niveau dans la barre du haut.
- « FR » ou « EN », en haut à droite, change la langue du site sans interrompre
  la partie. Le site s’ouvre en français tant qu’aucune langue n’est choisie.
- Choisir 10 questions, 20 si la zone le permet, ou la série complète en bas.
  Le tirage est aléatoire et sans doublon. Une série courte garde toutes les
  suggestions de la zone.
- **Facile** affiche la liste complète. Cliquer sur une lettre de l’index A–Z
  ou glisser le doigt sur les lettres pour sauter à une initiale. Taper une
  partie du nom pour filtrer la liste. Le compteur indique le rang du choix
  actif parmi les résultats affichés. Les réponses trouvées ou révélées restent
  visibles, barrées et cochées. Les flèches et la complétion avec Tab les sautent.
  Un clic ou Entrée valide le choix. Saisir une réponse déjà placée, même dans
  l’autre langue ou avec une variante admise, ne coûte aucun essai.
  Une erreur montre à quoi correspond la réponse donnée, l’écarte de la liste et
  débloque un indice. « Un indice » (`Ctrl+I` / `⌘I`) en donne un sur demande et
  compte comme un essai. Le premier situe les trois capitales les plus proches,
  le second donne l’initiale et le nombre de lettres. À la troisième erreur, ou
  au troisième appui, la réponse s’affiche et la question revient après trois
  autres, sans indice. Elle reste « à revoir » dans le bilan. Tout est
  [calculé](src/game/hints.ts) à partir des noms et des coordonnées, sans texte
  rédigé. Le speedrun garde ses règles, sans indice.
- **Difficile** aligne les occurrences saisies dans la bande blanche.
  Les caractères restants défilent à chaque frappe et au survol. Seule leur
  quantité est envoyée au composant de masquage. Entrée valide le nom complet.
- **Extra difficile** demande une réponse libre sans suggestion.
- **Speedrun**, en bas du menu de difficulté, ajoute un chrono à n’importe quel
  niveau. Il part à la première action et s’arrête à la dernière réponse, même
  si la page est rechargée ou fermée entre-temps. Une réponse révélée coûte
  10 secondes. Changer de niveau relance la série. Le meilleur temps est gardé
  pour chaque combinaison de sens, de zone, de niveau et de longueur, dans
  `localStorage` sous la clé `meridien:records:v1`. Les révisions ne sont pas
  chronométrées.
- Les accents, la casse, les apostrophes, les espaces et les tirets sont
  facultatifs. Échap efface le champ.
- « Passer » (`Ctrl+→` / `⌘→`) laisse la question en attente sans pénalité.
  « Retour » (`Ctrl+←` / `⌘←`) reprend la précédente encore à faire.
  « Voir la réponse » (`Ctrl+I` / `⌘I`) révèle la solution, après les indices
  en mode facile.
  Les questions en attente reviennent en fin de série. Les essais sont
  sauvegardés par question. Les brouillons restent en mémoire jusqu’au
  rechargement ou au changement de niveau ou de série.
- Tous les raccourcis clavier sont gérés avec `@tanstack/react-hotkeys`,
  consultables et personnalisables via le bouton clavier (ou `Ctrl+K` / `⌘K`).
  Les raccourcis modifiés sont sauvegardés dans `localStorage` sous la clé
  `meridien:hotkeys:v1`.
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
synthétisés localement avec l’API Web Audio, sans compresseur ni fichier audio
externe, et peuvent s’ajuster dans [le module des sons](src/features/sound/cues).

Chaque erreur fait réagir le champ et affiche le numéro de l’essai, même si
le fond est encore rouge. À partir de deux bonnes réponses consécutives du
premier coup, une flamme accompagne le compteur. Une erreur ou une réponse
révélée interrompt la série. Ce compteur ne change pas le score du bilan.

Le réglage système de réduction des animations préserve les indications
textuelles et supprime la secousse, la pulsation et les étincelles.

## Français et anglais

Les textes de l’interface sont dans [fr.ts](src/i18n/fr.ts) et
[en.ts](src/i18n/en.ts). TypeScript refuse un texte écrit dans une seule langue.
Les noms, les notes et les anecdotes en anglais sont dans
[src/data/en](src/data/en), sous les mêmes codes que les fiches françaises.
Corriger un fait dans une langue demande de le corriger dans l’autre.

## Vérifier et construire

```sh
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
pnpm preview
```

Vitest vérifie les données dans les deux langues, les cartes, la recherche, la
progression et les séries. Playwright compile le projet et teste la version de
production en Chromium, avec clavier et écrans tactiles simulés. Il construit le
site deux fois, sans et avec les comptes, pour tester les deux versions.

## Données et choix de jeu

Le répertoire de [231 fiches](src/data/places.ts) couvre les 193 membres et les
deux observateurs permanents présentés par [l’ONU](https://www.un.org/fr/simul%E2%80%99onu/chapitre-2-les-nations-unies-en-bref).
Le Saint-Siège est représenté par le Vatican. Le découpage reprend les grandes
zones [M49](https://unstats.un.org/unsd/methodology/m49/) avec deux Amériques.
L’Amérique du Nord inclut l’Amérique centrale et les Caraïbes. Un pays
transcontinental n’apparaît que dans une zone.

S’y ajoutent 36 nations et territoires : l’Écosse, le pays de Galles et l’Irlande
du Nord, le Kosovo, Taïwan, et des territoires autonomes ou d’outre-mer comme le
Groenland. Ils sont du jeu par défaut. Le réglage « États de l’ONU seulement » du
menu des zones, ou `un=1` dans l’adresse, revient aux 195 États. Les records
de temps sont séparés. La fiche d’un territoire affiche [son statut](src/data/territories.ts)
à la place du nom officiel. N’ont pas de fiche les départements français
d’outre-mer, l’Angleterre, qui reste acceptée pour le Royaume-Uni, ni les lieux
sans capitale distincte, comme Hong Kong.

Les graphies françaises s’appuient sur les [noms de pays, territoires et villes du CNIG](https://cnig.gouv.fr/IMG/pdf/liste_pays_territoires_et_villes_du_monde_fev_2025.pdf).
Les noms officiels et les gentilés sont contrôlés sur la même liste. Les graphies
anglaises s’appuient sur [l’index du gouvernement britannique](https://www.gov.uk/government/publications/geographical-names-and-information).
Un nom principal sert de question en sens inverse. Les variantes acceptées
comptent pour le même point. [Naoero](https://www.un.org/fr/about-us/member-states/naoero)
remplace Nauru, qui reste accepté. Les notes du bilan explicitent les cas particuliers,
dont [l’Afrique du Sud](https://www.gov.za/about-sa/south-africas-provinces),
[la Palestine](https://www.diplomatie.gouv.fr/fr/information-par-pays/israelpalestine/presentation-de-la-palestine)
et [la Guinée équatoriale](https://www.diplomatie.gouv.fr/fr/information-par-pays/guinee-equatoriale/presentation-de-la-guinee-equatoriale).

[Le script des fiches](scripts/facts.mjs) régénère les populations, les
superficies, les langues, les monnaies et les frontières. Les populations viennent
de la Banque mondiale, sinon de l’[ONU](https://population.un.org/wpp/), de
l’[ONS](https://www.ons.gov.uk/) ou de l’[ÅSUB](https://www.asub.ax/). Le script
corrige ses sources là où elles retardent, par exemple avec la liste
[ISO 4217](https://www.iso.org/iso-4217-currency-codes.html) pour les monnaies.

Pour modifier une association, éditer la fiche, conserver le code utilisé pour la
sauvegarde et relancer les tests. Les noms sont maintenus localement.

## Frontières et repères

Les contours viennent de [Natural Earth 5.1.2](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/),
à l’échelle 1:10 000 000 et dans le domaine public. Le jeu embarque deux
niveaux de détail. Le plus fin se charge au premier zoom rapproché. Les côtes
sont simplifiées et les plus petits îlots retirés.

Le fichier principal de Natural Earth dessine le contrôle de fait. Il place par
exemple la Crimée en Russie. [Le script de génération](scripts/atlas.mjs) prend
donc onze contours dans deux variantes publiées par le même projet, pour suivre
la position de l’ONU sur l’Ukraine, la Syrie, la Palestine, Chypre, la Somalie
et le Sahara occidental. Les nations du Royaume-Uni viennent d’un quatrième
fichier et ne sont dessinées que si elles sont le sujet de la carte. Le Kosovo et
Taïwan sont dessinés à part. Sous la fiche des pays concernés,
[une note](src/data/borders.ts) explique le choix. D’autres litiges, comme les
Kouriles ou l’Essequibo, ne sont pas signalés.

Les repères utilisent les coordonnées de [GeoNames](https://www.geonames.org/)
([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
[Le fichier](src/data/coordinates.ts) garde l’identifiant de chaque ville pour
le contrôle.

`pnpm atlas` télécharge les sources, vérifie leur empreinte et régénère les deux
cartes. Les tests contrôlent les contours, la position des capitales et une
ville témoin pour chaque tracé contesté.

## Interface

- La [bande de sélection](src/features/answer/useAlignment.ts) tient compte de la
  largeur réelle du texte et du préfixe de chaque résultat.
- [DecryptedText](src/features/answer/DecryptedText.tsx) est une implémentation
  locale inspirée de [Decrypted Text sur shadcn.io](https://www.shadcn.io/text/decrypted-text).
  Les lettres masquées ne deviennent lisibles qu’après validation ou révélation.
  Le réglage système de réduction des animations est respecté.
- Le globe est [dessiné](src/features/globe/map/draw.ts) avec [d3-geo](https://d3js.org/d3-geo).
  [Les noms](src/features/globe/map/labels.ts) évitent le repère et les pays voisins.
- Licence de [DM Sans](public/dm-sans-OFL.txt).
