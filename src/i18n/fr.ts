import type { AppHotkeyId } from '@tanstack/react-hotkeys'
import type { Region } from '../data/places'
import type { Target } from '../game/answers'
import type { HotkeyGroup } from '../features/shortcuts/hotkeys'
import type { Level } from '../game/quiz'

const regions: Record<Region, string> = {
  world: 'Monde',
  africa: 'Afrique',
  north: 'Amérique du Nord',
  south: 'Amérique du Sud',
  asia: 'Asie',
  europe: 'Europe',
  oceania: 'Océanie',
}

const levels: Record<Level, string> = {
  easy: 'Facile',
  hard: 'Difficile',
  expert: 'Extra difficile',
}

// Questions dont la réponse n’est pas une capitale ordinaire.
const specialPrompts: Partial<Record<string, string>> = {
  BL: 'Trouve le chef-lieu',
  CH: 'Trouve la ville fédérale',
  MF: 'Trouve le chef-lieu',
  NC: 'Trouve le chef-lieu',
  NR: 'Trouve le siège du gouvernement',
  PF: 'Trouve le chef-lieu',
  PM: 'Trouve le chef-lieu',
  PS: 'Trouve la ville associée',
  WF: 'Trouve le chef-lieu',
  ZA: 'Trouve une des capitales',
}

const hotkeyGroups: Record<HotkeyGroup, string> = {
  navigation: 'Navigation',
  typing: 'Saisie',
  interface: 'Interface',
}

const hotkeys: Record<AppHotkeyId, { name: string; description: string }> = {
  'question.prev': {
    name: 'Question précédente',
    description: 'Revenir à la question en attente',
  },
  'question.next': {
    name: 'Question suivante',
    description: 'Passer la question ou continuer après correction',
  },
  'question.reveal': {
    name: 'Un indice ou la réponse',
    description: 'Donner un indice en mode facile, puis révéler la solution',
  },
  'answer.prev': {
    name: 'Suggestion précédente',
    description: 'Monter dans la liste des propositions',
  },
  'answer.next': {
    name: 'Suggestion suivante',
    description: 'Descendre dans la liste des propositions',
  },
  'answer.complete': {
    name: 'Compléter la saisie',
    description: 'Remplir le champ avec la suggestion choisie',
  },
  'answer.submit': {
    name: 'Valider / Continuer',
    description: 'Soumettre la réponse ou passer à la suite',
  },
  'answer.clear': {
    name: 'Effacer le champ',
    description: 'Vider la saisie en cours',
  },
  'atlas.toggle': {
    name: 'Globe interactif',
    description: 'Agrandir ou fermer la carte du monde',
  },
  'sound.toggle': {
    name: 'Son du jeu',
    description: 'Activer ou couper les effets sonores',
  },
  'shortcuts.open': {
    name: 'Raccourcis clavier',
    description: 'Afficher et personnaliser tous les raccourcis',
  },
}

export const fr = {
  // Balise <title> et description de la page.
  title: 'Capitule — Pays et capitales',
  description:
    'Apprends à associer les pays à leurs capitales dans les deux sens. Joue par continent, choisis tes indices et révise tes erreurs.',

  regions,
  levels,
  country: 'Pays',
  capital: 'Capitale',
  countryToCapital: 'Pays → Capitale',
  capitalToCountry: 'Capitale → Pays',
  cancel: 'Annuler',
  close: 'Fermer',
  backToGame: 'Retour au jeu',
  newRound: 'Nouvelle série',
  share: {
    button: 'Partager',
    title: 'Copier le lien vers cette configuration',
    summaryButton: 'Partager ce mode',
    copied: 'Lien de cette configuration copié.',
    failed: 'Impossible de copier le lien pour le moment.',
  },
  revealAnswer: 'Voir la réponse',
  correctAnswer: 'Bonne réponse',
  answerRevealed: 'Réponse révélée',
  countryToFind: 'Pays à trouver',
  capitalToFind: 'Capitale à trouver',
  enlargeMap: 'Agrandir la carte',
  map: 'Carte',
  locate: (country: string) => `Localiser ${country}`,
  shortcutsTitle: 'Raccourcis clavier',
  statsAndMistakes: 'Statistiques et erreurs récurrentes',
  days: (count: number) => `${count} j`,

  header: {
    language: 'Langue',
    sounds: 'Sons du jeu',
    mute: 'Couper le son',
    unmute: 'Activer le son',
    streak: (days: number) => `Statistiques · Série quotidienne : ${days} j`,
    shortStreak: (days: number) => `${days}j`,
    account: (name: string) => `Compte (${name})`,
    manageAccount: (name: string) => `${name} · Gérer le compte`,
    signedOut: 'Compte et sauvegarde',
    settings: 'Réglages de la partie',
    direction: 'Sens',
    region: 'Zone',
    unOnly: 'États de l’ONU seulement',
    unOnlyHint: (count: number) => `${count} pays, sans les territoires`,
    shortNorth: 'Am. Nord',
    shortSouth: 'Am. Sud',
    level: 'Difficulté',
    easyHint: 'Liste complète et indices',
    hardHint: 'Lettres non saisies brouillées',
    expertHint: 'Aucune suggestion',
    shortExpert: 'Extra',
  },

  speedrun: {
    name: 'Speedrun',
    hint: 'Contre la montre, au niveau choisi',
    time: 'Temps',
    waiting: 'Le chrono part à ta première lettre',
    decimal: ',',
    penalty: (seconds: number) => `dont ${seconds} s de pénalité`,
    best: (time: string) => `Ton record : ${time}`,
    firstTime: 'Premier temps enregistré',
    newRecord: 'Nouveau record !',
  },

  progress: {
    size: 'Longueur de la série',
    questions: (count: number) => `${count} questions`,
    fullRoundOf: (count: number) => `Série complète (${count})`,
    fullRound: 'Série complète',
    roundOf: (count: number) => `Série de ${count}`,
    review: 'Révision',
    label: 'Questions terminées',
    value: (done: number, total: number, waiting: number) =>
      `${done} sur ${total}, ${waiting} en attente`,
    waiting: (count: number) => `${count} en attente`,
  },

  help: {
    title: 'Comment jouer ?',
    goal: 'Associe chaque pays à sa capitale, ou inverse le sens du jeu. Choisis une zone et la longueur de ta série. Des nations et territoires comme l’Écosse ou le Groenland complètent les pays. Le menu des zones permet de jouer sans eux.',
    globe:
      'Fais tourner le globe en glissant, agrandis-le d’un clic et zoome à la molette ou avec deux doigts. Le pays est en jaune, le point indique la ville. En extra difficile, ces repères apparaissent après la correction.',
    easy: 'Clique sur un nom, utilise l’index A–Z ou les flèches ↑ ↓ puis Entrée. La touche Tab complète ta saisie. Les réponses déjà placées sont marquées et ne peuvent plus être réutilisées. « Un indice » montre les capitales proches, puis la première lettre, et compte comme un essai. Une erreur écarte la réponse donnée et débloque l’indice suivant. À la troisième, la solution s’affiche et la question revient plus loin, sans indice.',
    hard: 'Les lettres saisies restent lisibles. Avec « pa », tu peux voir « PaT#7 » ou « v4Qpa%L ». Écris le nom entier pour valider.',
    expert: 'Écris ta réponse de mémoire, sans liste.',
    speedrun:
      'S’ajoute au niveau choisi. Le chrono part à ta première action et s’arrête à la dernière réponse. Révéler une réponse coûte 10 secondes. Ton meilleur temps est gardé pour chaque réglage.',
    answers:
      'La liste suit la langue choisie en haut à droite. Les noms de l’autre langue et les variantes connues sont acceptés. Accents, espaces et traits d’union sont facultatifs.',
    skipping:
      '« Passer » garde la question pour la fin, sans pénalité. « Retour » reprend la précédente encore en attente. Tous les raccourcis clavier sont visibles et personnalisables.',
  },

  question: {
    label: 'Question en cours',
    findCapital: 'Trouve la capitale',
    findCountry: 'Trouve le pays',
    specialPrompts,
    notSaved: 'Sauvegarde locale indisponible',
    results: 'Voir le bilan',
    next: 'Suivant',
    previous: 'Question précédente',
    previousHint: 'Revenir à la question en attente',
    back: 'Retour',
    skip: 'Passer',
    skipLabel: 'Passer la question',
    skipHint: 'Passer et y revenir plus tard',
    wrong: (attempt: number) => `Essai ${attempt} incorrect. Réessaie.`,
    replace: 'Nouvelle série ?',
    replaceWarning: (done: number, total: number) =>
      `Cette série remplacera ta partie en cours. Tu as terminé ${done} question${done === 1 ? '' : 's'} sur ${total}.`,
    start: 'Commencer',
  },

  answer: {
    placeholder: 'Ta réponse',
    count: (target: Target, count: number): string =>
      target === 'country' ? 'pays' : count === 1 ? 'capitale' : 'capitales',
    position: (current: number, total: number) => `${current} sur ${total}`,
    alreadyPlaced: (target: Target): string =>
      target === 'country' ? 'Déjà placé' : 'Déjà placée',
    ruledOut: (target: Target): string => (target === 'country' ? 'Déjà écarté' : 'Déjà écartée'),
    indexLabel: 'Index alphabétique',
    jumpToLetter: (letter: string) => `Aller à la lettre ${letter}`,
    attempt: (attempt: number) => `Essai ${attempt}`,
    retry: 'Réessaie',
    continue: 'Continuer',
    submit: 'Valider',
    submitLabel: 'Valider la réponse',
    maskedHelp: 'Écris quelques lettres pour voir les correspondances brouillées.',
    suggestions: 'Suggestions',
    maskedMatches: 'Correspondances brouillées',
    maskedMatch: (before: number, hit: string, after: number) =>
      `${before} caractères masqués, ${hit}, ${after} caractères masqués`,
    noSuggestion: 'Aucune suggestion en français. Tu peux quand même valider.',
    correct: 'Bonne réponse !',
    streak: (count: number) => `${count} de suite`,
    activeShortcuts: 'Raccourcis clavier actifs',
    choose: 'Choisir',
    complete: 'Compléter',
    shortcuts: 'Raccourcis',
  },

  // L’aide du mode facile.
  hints: {
    label: 'Indices',
    ask: 'Un indice',
    misses: 'Réponses écartées',
    goesWith: 'correspond à',
    nearby: (target: Target): string =>
      target === 'country' ? 'Pays aux capitales les plus proches' : 'Capitales les plus proches',
    startsWith: 'Commence par',
    letters: (count: number) => `${count} lettres`,
    returning: 'Cette question reviendra dans la série.',
    recall: 'Rappel',
  },

  globe: {
    label: 'Globe interactif',
    keys: 'Utilise les flèches pour tourner, + ou − pour zoomer et la touche Début pour recentrer.',
    unavailable: 'Carte indisponible',
    recenter: 'Recentrer',
    recenterLabel: 'Recentrer le globe',
    zoomOut: 'Dézoomer',
    zoomIn: 'Zoomer',
    world: 'Vue du monde',
  },

  atlas: {
    cityToFind: 'Ville à trouver',
    west: 'O',
    billion: 'Md',
    million: 'M',
    island: 'État insulaire',
    islands: 'Insulaire',
    neighbours: (count: number, landlocked: boolean) =>
      `${count} voisin${count > 1 ? 's' : ''}${landlocked ? ' · enclavé' : ''}`,
    coordinates: 'Coordonnées approximatives du repère',
    landmarks: 'Repères géographiques',
    north: 'Nord',
    south: 'Sud',
    hemisphere: 'Hémisphère',
    fromEquator: 'de l’équateur',
    solarTime: 'Fuseau solaire',
    countryTeaser: 'Les données du pays et les anecdotes apparaîtront après ta réponse.',
    capitalTeaser: 'L’anecdote sur la capitale apparaîtra après ta réponse.',
    figures: 'Chiffres clés',
    inhabitants: (count: string) => `${count} habitants`,
    population: 'Habitants',
    area: 'Superficie',
    facts: 'Repères du pays',
    languages: (count: number): string => (count > 1 ? 'Langues' : 'Langue'),
    currency: 'Monnaie',
    geography: 'Géographie',
    demonym: 'Gentilé',
    borderCountries: 'Pays frontaliers',
    borders: 'Frontières',
    hidden: 'Le pays, la ville et leurs repères apparaîtront après la correction.',
    explore: 'Explorer un pays',
    backToQuestion: 'Retour à la question',
    drag: 'Fais glisser le globe pour le tourner.',
    touch: 'Touche un pays ou un voisin pour explorer sa fiche.',
    creditBorders: 'Frontières',
    creditCities: 'Repères',
    creditPopulation: 'Population',
    worldBank: 'Banque mondiale',
    un: 'ONU',
  },

  summary: {
    reviewDone: 'Révision terminée',
    roundDone: 'Série terminée',
    firstTry: (score: number) =>
      `${score === 1 ? 'bonne réponse' : 'bonnes réponses'} du premier coup`,
    review: (count: number) => `Revoir ${count === 1 ? 'mon erreur' : 'mes erreurs'} (${count})`,
    myStats: 'Mes statistiques',
    save: 'Sauvegarder (facultatif)',
    details: 'Détail des réponses',
    toReview: 'À revoir',
    perfect: 'Tout juste !',
    firstTryTitle: 'Du premier coup',
    revealed: 'Révélée',
    recalled: 'Révélée, retrouvée ensuite',
    attempts: (count: number) => `${count} essai${count > 1 ? 's' : ''}`,
  },

  stats: {
    title: 'Statistiques',
    savedFor: (name: string) => `Progression sauvegardée de ${name}`,
    loading: 'Chargement…',
    signedOutTitle: 'Suis tes streaks quotidiens et tes erreurs récurrentes',
    signedOutText:
      'Le compte est entièrement facultatif. Connecte-toi ou crée un compte pour conserver ta série jour après jour, analyser tes points faibles et lancer des séances ciblées.',
    signIn: 'Se connecter ou créer un compte',
    continueWithout: 'Continuer sans compte',
    keyFigures: 'Indicateurs clés',
    dailyStreak: 'Série quotidienne',
    dayUnit: (count: number): string => (count > 1 ? 'jours' : 'jour'),
    record: (days: number) => `Record : ${days} j`,
    doneToday: 'Validée aujourd’hui',
    toPlayToday: 'À jouer aujourd’hui',
    accuracy: 'Précision au 1er essai',
    cleanAnswers: (clean: number, total: number) => `${clean} / ${total} réponses nettes`,
    activeDays: 'Jours actifs',
    lastActive: (date: string) => `Dernière activité : ${date}`,
    neverPlayed: 'Aucune partie enregistrée',
    recurring: 'Erreurs récurrentes',
    recurringSplit: (capitals: number, countries: number) =>
      `${capitals} capitales · ${countries} pays`,
    activityLabel: 'Activité des 35 derniers jours',
    activity: 'Activité quotidienne (35 derniers jours)',
    less: 'Moins',
    more: 'Plus',
    dayDetail: (date: string, total: number, firstTry: number) =>
      `${date} : ${total} réponse${total > 1 ? 's' : ''} (${firstTry} du 1er coup)`,
    dayLabel: (date: string, total: number) => `${date}, ${total} réponses`,
    practiceLabel: 'Séance sur les erreurs récurrentes',
    practiceEyebrow: 'Entraînement ciblé',
    practiceTitle: 'Séance sur tes erreurs récurrentes',
    practiceText:
      'Priorise automatiquement les pays et capitales que tu rates ou révèles le plus souvent, jusqu’à ce que tu les enchaînes sans erreur.',
    practiceDirection: 'Sens de la séance',
    practiceSize: 'Nombre de questions',
    practiceAll: 'Toutes (max 50)',
    practiceStart: (count: number) => `Lancer la séance (${count})`,
    practiceEmpty: 'Aucune erreur récurrente dans ce sens pour le moment.',
    mistakesLabel: 'Liste des erreurs récurrentes',
    noMistakes:
      'Aucune erreur enregistrée dans ce sens pour l’instant. Joue quelques questions pour alimenter tes statistiques.',
    mistakes: (count: number) => `${count} erreur${count > 1 ? 's' : ''}`,
    revealed: (count: number) => `${count} révélée${count > 1 ? 's' : ''}`,
    mastery: (percent: number) => `${percent}% au 1er coup`,
    dataLabel: 'Gestion des données',
    export: 'Exporter mes données (JSON)',
    exportFile: (date: string) => `capitule-donnees-${date}.json`,
    reset: 'Réinitialiser mes statistiques',
    resetQuestion: 'Effacer tout ton historique ?',
    confirm: 'Confirmer',
    resetDone: 'Statistiques et historique réinitialisés.',
    resetFailed: 'Impossible de réinitialiser pour le moment.',
  },

  account: {
    title: 'Mon compte',
    optional: 'Compte (facultatif)',
    dailyRecord: 'Record quotidien',
    tracked: 'Réponses suivies',
    toReview: 'Erreurs à revoir',
    export: 'Exporter (JSON)',
    exported: 'Export JSON téléchargé.',
    signOut: 'Se déconnecter',
    delete: 'Supprimer définitivement mon compte',
    deleteWarning:
      'Cette action efface définitivement ton compte, tes streaks et ton historique d’erreurs. Saisis ton mot de passe pour confirmer.',
    currentPassword: 'Mot de passe actuel',
    confirmDelete: 'Confirmer la suppression',
    lead: 'Tu peux jouer librement sans compte. Crée-en un seulement si tu veux sauvegarder tes streaks quotidiens, consulter tes statistiques et lancer des séances sur tes erreurs récurrentes.',
    offline:
      'Le serveur de comptes n’est pas actif dans cet environnement. Tu peux continuer à jouer normalement dans ce navigateur.',
    tabs: 'Choix de connexion',
    signIn: 'Se connecter',
    signUp: 'Créer un compte',
    name: 'Nom ou pseudo',
    nameExample: 'Ex. Camille',
    email: 'Adresse e-mail',
    emailExample: 'camille@exemple.fr',
    password: 'Mot de passe',
    passwordHint: '10 caractères minimum',
    passwordLength: (length: number) => `${length} / 10 caractères minimum`,
    import: (count: number) =>
      `Enregistrer les ${count} réponse${count > 1 ? 's' : ''} de la série en cours`,
    submitSignUp: 'Créer mon compte',
    submitSignIn: 'Me connecter',
    forgotPassword: 'Mot de passe oublié ?',
    forgotTitle: 'Réinitialiser ton mot de passe',
    forgotLead:
      'Indique l’adresse e-mail de ton compte. Si elle correspond à un compte existant, tu recevras un lien valable 1 heure.',
    forgotSubmit: 'Envoyer le lien',
    forgotSent:
      'Si un compte correspond à cette adresse, un lien de réinitialisation vient d’être envoyé. Pense à vérifier tes courriers indésirables.',
    backToSignIn: 'Retour à la connexion',
    verifyTitle: 'Confirme ton adresse e-mail',
    verifyLead: (email: string) =>
      `Un lien de confirmation vient d’être envoyé à ${email}. Ouvre-le pour activer ton compte et te connecter automatiquement.`,
    verifyHint: 'Ce lien est valable 1 heure. Pense à vérifier tes courriers indésirables.',
    resendVerification: 'Renvoyer l’e-mail de vérification',
    resendSent:
      'Si ce compte attend encore une confirmation, un nouvel e-mail vient d’être envoyé.',
    verifiedBanner: 'Adresse e-mail confirmée ! Tu es maintenant connecté.',
    verifyErrorBanner: 'Ce lien de vérification a expiré ou n’est plus valide.',
    verifyOpenAccount: 'Renvoyer un lien',
    resetTitle: 'Nouveau mot de passe',
    resetLead: 'Choisis un nouveau mot de passe pour ton compte Capitule.',
    newPassword: 'Nouveau mot de passe',
    confirmPassword: 'Confirmer le mot de passe',
    resetSubmit: 'Enregistrer le mot de passe',
    resetSuccessTitle: 'Mot de passe mis à jour',
    resetSuccessText:
      'Ton nouveau mot de passe est enregistré et tes anciennes sessions ont été fermées.',
    resetInvalidTitle: 'Lien invalide ou expiré',
    resetInvalidText:
      'Ce lien de réinitialisation a expiré ou a déjà été utilisé. Demande-en un nouveau pour choisir un mot de passe.',
    requestNewLink: 'Demander un nouveau lien',
    security:
      'Mot de passe haché (scrypt), session par cookie HttpOnly, export et suppression à tout moment.',
    errors: {
      credentials: 'Adresse e-mail ou mot de passe incorrect.',
      exists: 'Un compte existe déjà avec cette adresse e-mail.',
      passwordShort: 'Le mot de passe doit contenir au moins 10 caractères.',
      passwordLong: 'Le mot de passe ne doit pas dépasser 128 caractères.',
      passwordMismatch: 'Les deux mots de passe ne correspondent pas.',
      emailInvalid: 'Adresse e-mail invalide.',
      emailNotVerified:
        'Confirme d’abord ton adresse e-mail grâce au lien reçu par courriel avant de te connecter.',
      tokenInvalid: 'Ce lien est invalide ou a déjà été utilisé.',
      tokenExpired: 'Ce lien a expiré. Demande-en un nouveau.',
      emailDisabled: 'L’envoi d’e-mails n’est pas activé sur ce serveur.',
      tooMany: 'Trop de tentatives. Patiente un instant avant de réessayer.',
      unreachable: 'Impossible de joindre le serveur de comptes.',
      unknown: 'Action impossible pour le moment. Vérifie tes informations et réessaie.',
      emailMissing: 'Indique ton adresse e-mail.',
      nameShort: 'Indique un nom ou pseudo d’au moins 2 caractères.',
      signOut: 'Déconnexion impossible pour le moment.',
      export: 'Impossible d’exporter tes données pour le moment.',
      passwordMissing: 'Confirme ton mot de passe pour supprimer ton compte.',
      delete: 'Suppression impossible pour le moment.',
    },
  },

  shortcuts: {
    intro:
      'Clique sur un raccourci pour enregistrer ta propre combinaison. Tes préférences sont sauvegardées localement dans ce navigateur.',
    groups: hotkeyGroups,
    hotkeys,
    changed: 'Modifié',
    recordingHint: 'Échap pour annuler · Retour arrière pour retirer',
    edit: (name: string) => `Modifier le raccourci « ${name} »`,
    recording: 'Appuie…',
    unassigned: 'Non assigné',
    cancelRecording: 'Annuler l’enregistrement',
    reset: (name: string) => `Réinitialiser ${name}`,
    resetHint: 'Rétablir le raccourci par défaut',
    resetAll: 'Tout réinitialiser',
    globe: 'Globe interactif (lorsqu’il a le focus)',
    rotate: 'Tourner',
    zoom: 'Zoomer',
    home: 'Début',
    then: 'puis',
    // Le nom des autres touches vient de TanStack Hotkeys.
    keyLabels: {
      Tab: 'Tab',
      Escape: 'Échap',
      Space: 'Espace',
      Backspace: 'Retour',
      Delete: 'Suppr',
    },
    needsModifier: 'Ajoute Ctrl, Alt ou ⌘ pour ne pas gêner la saisie.',
    keyNeedsModifier: 'Ajoute un modificateur (Ctrl, Alt ou ⌘) à cette touche.',
    tabReserved: 'Tab seul est réservé à la complétion ou à la navigation.',
    conflict: (name: string) => `Déjà utilisé par « ${name} ».`,
    invalid: 'Raccourci non valide pour cette action.',
  },
}

export type Messages = typeof fr
