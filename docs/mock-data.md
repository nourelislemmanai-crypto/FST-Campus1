# FSTSBZ Campus — Données de démonstration

Dernière mise à jour : 6 décembre 2026. Toutes les données décrites ici sont
**fictives** : elles servent uniquement à tester l’interface. Aucune ne
représente une information officielle de la FST Sidi Bouzid (ni horaires,
salles, notes, examens, étudiants ou enseignants réels).

## 1. Où vivent les données démo

| Élément | Emplacement |
|---|---|
| Données initiales (seed) | `web/src/features/demo/seed.ts` (`seedDatabase`) |
| Types des collections | `web/src/features/demo/types.ts` (`DemoDatabase`, 33 collections) |
| Magasin local | `web/src/features/demo/store.ts` |
| Clé `localStorage` | `fst-campus-demo-db-v2` (v1 → v2 en Phase 0, 6 décembre 2026 — voir ci-dessous) |
| Latence simulée | 220 ms par opération (`LATENCY_MS` dans `store.ts`) |
| Accès | `useDemoCollection` (`useDemoCollection.ts`), `useFavourites` (`useFavourites.ts`) |
| Synchronisation | `subscribeCollection` (`store.ts`) : chaque écriture notifie toutes les instances de la collection, qui re-listent sans rechargement |
| Profils fictifs (Mode Démo) | `web/src/features/auth/demoUsers.ts` (`DEMO_USERS` : Étudiante / Enseignant / Administrateur Démo) |
| Session démo | `localStorage`, clé `fst-campus-demo-session` |

Au premier chargement, le magasin copie le seed dans `localStorage`. Le
6 décembre 2026 (Phase 0, commit `5626083`), la clé est passée de
`fst-campus-demo-db-v1` à `fst-campus-demo-db-v2` : l’ancienne clé n’étant
plus lue, les données démo locales existantes sont effacées et re-semées
à partir du seed corrigé au premier chargement après le changement.
C’est ce changement de clé qui permet aux corrections du seed de la
Phase 0 d’atteindre les navigateurs déjà semés sous v1 (une simple
correction du seed ne suffit pas : `readDatabase` fusionne les
collections stockées par-dessus le seed frais). Les
modifications faites dans l’interface (création, favori, tâche, message, …)
sont persistées dans le navigateur uniquement : rien n’est envoyé à un
serveur, et rien n’est partagé entre navigateurs ou appareils. Depuis le
6 décembre 2026, toutes les instances d’une même collection restent
synchronisées : une écriture faite par un composant (par exemple cocher
une tâche) est visible immédiatement par les autres composants qui
lisent la même collection (statistiques, widgets), sans rechargement de
page. La réinitialisation (`resetDemoData()`) notifie toutes les
collections.

## 2. Collections et volumes du seed

Comptés dans `seed.ts` (5 décembre 2026) :

| Collection | Enregistrements | Usage |
|---|---|---|
| `announcements` | 5 | Annonces démo (catégories campus, académique, examen, événement) |
| `departments` | 3 | Départements fictifs INF / MAT / PHY |
| `academicYears` | 2 | Années 2025–2026, 2026–2027 |
| `specialties` | 3 | Spécialités fictives |
| `chapters` | 6 | Chapitres de cours |
| `levels` | 3 | Niveaux académiques |
| `groups` | 4 | Groupes |
| `subjects` | 6 | Matières |
| `rooms` | 5 | Salles |
| `documents` | 7 | Documents (dont 2 liés matière / chapitre / semestre / année) |
| `timetable` | 12 | Créneaux d’emploi du temps |
| `resources` | 10 | Ressources de cours (8 liées à un chapitre) |
| `students` | 3 | Étudiants fictifs (démo uniquement) |
| `results` | 12 | Relevés de notes fictifs |
| `gradeAudit` | 3 | Journal d’audit du circuit des notes |
| `exams` | 9 | Sujets d’examen (métadonnées, aucun fichier réel ; chapitre et semestre renseignés) |
| `lostFound` | 6 | Objets trouvés / perdus |
| `internships` | 6 | Offres de stage fictives |
| `clubs` | 5 | Clubs étudiants |
| `events` | 5 | Événements de clubs |
| `mapLocations` | 8 | Points du plan du campus |
| `studyTasks` | 5 | Tâches du planificateur d’étude |
| `studySessions` | 3 | Sessions Pomodoro |
| `communityPosts` | 4 | Publications de la communauté |
| `communityComments` | 4 | Commentaires |
| `conversations` | 2 | Conversations de messagerie |
| `messages` | 4 | Messages |
| `notifications` | 5 | Notifications |
| `favourites` | 4 | Favoris (clubs, ressources, …) |
| `studyNotes` | 3 | Notes personnelles de révision (liées matière / chapitre) |
| `flashcardDecks` | 2 | Paquets de flashcards (par matière / chapitre) |
| `flashcards` | 6 | Cartes question / réponse (progression `known`) |
| `calendarEvents` | 4 | Événements démo du calendrier (sessions d’examens fictives, libellées « exemple (démo) ») |

Les collections `studyTasks`, `studySessions`, `communityPosts`,
`communityComments`, `conversations`, `messages`, `notifications` et
`favourites` ont été ajoutées au lot B ; `academicYears`, `specialties`,
`chapters` et `gradeAudit` au lot C ; `studyNotes`, `flashcardDecks`,
`flashcards` et `calendarEvents` lors de l’extension « espaces matières,
notes, flashcards, calendrier, services » (5 décembre 2026).

### Suppressions et corrections du seed — Phase 0 (6 décembre 2026)

Les enregistrements seed suivants ont été supprimés ou vidés pendant la
Phase 0 (commits `a2f29b7`, `be62d13`, `5626083`, `4f96cf6`). Les volumes
du tableau ci-dessus sont ceux **après** ces suppressions :

- **Messagerie (D15, `be62d13`)** — conversation `conv-3` (« Atelier
  React — organisation », participants « Étudiant démo » /
  « Club Démo Tech ») supprimée, avec ses 2 messages `msg-5` et `msg-6`.
  Le seed passe de 3 à 2 conversations et de 6 à 4 messages. Il ne
  subsiste donc plus aucune conversation adressée à un nom de club ;
  seules `conv-1` et `conv-2` subsistent.
- **Ressources (D2, `a2f29b7`)** — les 2 URL mortes
  `https://example.invalid/demo/video-introduction-web` (`res-9`) et
  `https://example.invalid/demo/lien-externe-react` (`res-10`) ont été
  retirées du seed (champ `url` supprimé) ; aucune adresse
  `example.invalid` ne subsiste dans le seed.
- **Objets trouvés (D7, `5626083`)** — le contact des 6 objets seed
  (`lf-1` à `lf-6`) a été vidé (`contact: ''`, ancienne valeur
  `demo.objets@example.invalid`). Les objets s’affichent donc sans
  contact par défaut ; le formulaire de déclaration avertit que le
  contact saisi est public.
- **Communauté et messagerie (D14/D17, `5626083`)** — `authorId: null`
  ajouté aux 4 publications seed, aux 4 commentaires seed et aux
  4 messages seed restants : ces contenus n’ont plus de propriétaire et
  sont en lecture seule (la modification / suppression est réservée à
  l’auteur, donc impossible pour le contenu seed). Le nom d’auteur
  affiché (« Étudiant démo », « Étudiante démo », « Enseignant démo »)
  reste un libellé de démonstration, pas une attribution à un compte.
- **Corrigés d’examens (D9, `4f96cf6`)** — pas une suppression de seed :
  le badge / libellé « Corrigé » a été retiré de l’affichage des cartes
  d’examen et le drapeau corrigé retiré de l’éditeur. Les données
  `hasCorrection` restent dans le seed (4 sujets sur 9, libellés
  « Correction de démonstration — exemple, non officielle ») ; la
  politique de visibilité des corrigés reste une décision ouverte.

### Organisation des documents et des ressources

- `ResourceItem.chapterId` (optionnel) relie une ressource à un chapitre ;
  `DocumentItem` porte `subjectId`, `chapterId`, `semester` et `yearId`
  (tous optionnels) ; `ExamPaper` porte `chapterId` et `semester`
  (optionnels, le semestre retombe sinon sur celui de la matière).
- Les pages Ressources, Documents et Examens filtrent sur ces métadonnées.
  La page `/cours/:subjectId` (espace matière) regroupe les ressources par
  section (Cours, TD, TP, Examens, Corrigés), affiche les chapitres, les
  sujets d’examen de la matière et les favoris de la matière.
- Le calendrier (`/modules/calendrier`) fusionne les `calendarEvents`
  manuels avec les échéances des `studyTasks` et les dates des `events` de
  clubs (`features/demo/calendarUtils.ts`). Les sujets d’examen n’ont pas de
  date dans la démo (année seulement) : les sessions d’examens affichées
  viennent des `calendarEvents` manuels, explicitement libellés comme des
  exemples fictifs, jamais comme des dates réelles.
- La progression affichée sur `/matieres`, `/cours` et `/cours/:subjectId`
  vient uniquement des données démo (`features/demo/progressUtils.ts`) :
  tâches terminées + flashcards connues pour une matière, flashcards
  connues pour un chapitre. Quand la démo n’a ni tâche ni carte pour une
  matière, l’interface affiche « aucune donnée de progression » au lieu
  d’un faux 0 %.
- La citation du jour des tableaux de bord est une liste de phrases de
  motivation de démonstration (`dashboards.dailyQuotes`, FR/AR), tournante
  par jour de l’année ; elle ne cite aucun auteur réel.

### Sources du tableau de bord étudiant

Le tableau de bord étudiant (`/espace/etudiant`, layout cible de la
maquette de référence, 6 décembre 2026) n’affiche que des valeurs
calculées depuis le magasin démo, avec la logique de date courante :

- Hero : affiche FST Campus + nom du profil (démo ou réel).
- Statistiques : nombre de matières (`subjects`), prochain examen
  (événement de calendrier de type `exam`, à partir d’aujourd’hui),
  tâches en cours (`studyTasks` non terminées), progression
  (`studyTasks` terminées / total + minutes de `studySessions`).
- Cartes matières : 4 premières matières (semestre, code) ; chips
  Cours / TD / TP comptées dans `resources` par type, Examens comptés
  dans `exams`, PDF comptés dans `resources` (`fileType === 'PDF'`) ;
  progression via `subjectCompletion` (tâches + flashcards connues).
- Calendrier mensuel : mois courant, aujourd’hui surligné, pastilles
  sur les jours avec un élément fusionné (`calendarUtils`) ;
  examens à venir : mêmes éléments, type `exam` uniquement.
- Clubs : 2 premiers clubs, membres (`clubs.members`), bascule
  Rejoindre/Quitter (±1 membre, comme le module Clubs).

**Règle maquette** : la maquette de référence ne fournit que la
structure et la mise en page. Ses données illustratives (« Jane Doe »,
matières Programmation / Mathématiques / Réseaux / Génie logiciel,
72 % / 65 % / 80 % / 68 %, dates décembre 2025, +243 membres) ne sont
reprises nulle part et ne doivent jamais être présentées comme des
données de la faculté.

## 3. Règles de calcul des notes (exemples, non officielles)

`web/src/features/demo/gradingRules.ts` centralise les règles utilisées par
les pages de résultats :

- Contrôle continu : poids 0,4 ; examen : poids 0,6.
- Matière validée si moyenne ≥ 10 ; compensée si moyenne ≥ 9 ; sinon ajournée.

Ces valeurs sont des **exemples de démonstration**. Aucun coefficient ni seuil
officiel n’a été fourni, et aucun n’est inventé ici : les vraies règles seront
saisies par l’administration au moment de l’intégration Supabase. Pour les
remplacer, modifier `DEMO_GRADING_RULES` (ou charger les règles depuis le
backend) : toutes les moyennes et tous les badges de statut suivent.

## 4. Réinitialiser les données démo

- Bouton de réinitialisation dans le hub des modules (`/modules`,
  `pages/modules/ModulesHubPage.tsx`), qui appelle `resetDemoData()`
  (`features/demo/store.ts`).
- `resetDemoData()` efface la clé `fst-campus-demo-db-v2` et recharge le seed
  initial. Les modifications locales sont perdues ; c’est le comportement
  attendu. La réinitialisation notifie toutes les collections : chaque
  composant qui lit le magasin se met à jour sans rechargement.
- Autre méthode : effacer les données du site dans le navigateur (la clé
  `localStorage` ci-dessus).

## 5. Remplacer les services mock par Supabase (plus tard)

Principe : la couche d’accès est isolée, les pages ne parlent qu’à des
services ou à des hooks.

1. **Services** : chaque module aura un service dans `web/src/services/`
   (modèle : `services/announcements.ts`, déjà gardé par
   `supabaseConfigError`). Le service démo lit `localStorage` ; le service
   réel lira Supabase avec les mêmes types de retour.
2. **Correspondance des types** : les types démo (`features/demo/types.ts`)
   correspondent aux tables prévues — par exemple `Announcement` ↔
   `academic_announcements`, `Department` ↔ `academic_departments`,
   `ResultRecord` ↔ `grades` + `result_publications`. Les nouvelles tables
   nécessaires sont listées dans `docs/future-supabase-integration.md`.
3. **Garde** : tant que Supabase n’est pas configuré, `supabaseConfigError`
   est non nul et le client est un Proxy qui lève une exception ; aucun code
   ne doit toucher le client Supabase avant d’avoir vérifié cette garde
   (c’est le bug que le lot A a corrigé pour les annonces).
4. **Basculer module par module** : remplacer le hook démo par le service
   Supabase dans une page à la fois, vérifier FR/AR et le build, puis passer
   au module suivant. Ne pas basculer tant que les migrations de l’étape 5 ne
   sont pas appliquées et que le premier administrateur n’est pas créé.
5. **Données** : le seed démo ne doit jamais être importé dans Supabase. Les
   données officielles seront saisies par l’administration après les
   migrations.

## 6. Informations officielles vérifiées (hors données démo)

Tout le reste de ce document décrit des données **fictives**. Les seuls
éléments réels affichés par la démo sont ceux de cette section, vérifiés
par lecture directe le 6 décembre 2026. Ils vivent dans
`web/src/features/demo/officialLinks.ts` (valeurs et URL) et dans les
traductions FR/AR (`web/src/features/i18n/demoTranslations.ts`, section
`official`) pour les libellés uniquement. Règle : une information
officielle ne s’ajoute ici que si une lecture directe la confirme ; tout
le reste reste une donnée démo étiquetée comme telle.

| Fait vérifié | Valeur | Source |
|---|---|---|
| Présentation de la faculté | « La faculté des Sciences et Techniques à Sidi Bouzid est un établissement relevant de l'Université de Kairouan. Il est créé par le décret n° 1645-2012 du 04 septembre 2012. » | Site officiel https://fstsbz.rnu.tn/ |
| Adresse | Campus Universitaire cité agricole - Sidi Bouzid - TUNISIE | Site officiel fstsbz.rnu.tn |
| Téléphone | +216 76 636 260 | Confirmé sur les deux sources (fstsbz.rnu.tn et page univ-k) |
| Fax | +216 76 634 383 | Site officiel fstsbz.rnu.tn — affiché avec cette étiquette de source, car la page univ-k indique un autre numéro (76636438) |
| Directeur / Doyen | Krouma Abdelmajid | Page de la faculté sur univ-k.rnu.tn (lecture fraîche) |
| Secrétaire générale | Riadh lifi | Page de la faculté sur univ-k.rnu.tn (lecture fraîche) |

Liens officiels intégrés (chaque lien ouvre sa vraie URL dans un nouvel
onglet et affiche sa source ; liens revérifiés le 6 décembre 2026 après
la restructuration du site univ-k — les anciennes adresses
`univ-k.rnu.tn/fr/news`, `/fr/news/archive` et `/fr/events` renvoient
404 et ont été remplacées ou supprimées, sans équivalent d’archive
trouvé) : actualités univ-k
(`univ-k.rnu.tn/fr/categories/1/nouveautes`), événements
(`univ-k.rnu.tn/fr/events-calendar?event_types_ids%5B0%5D=1`), licences et masters
(`univ-k.rnu.tn/fr/services/formations/licences`,
`univ-k.rnu.tn/fr/services/formations/masters`), clubs et associations
(`univ-k.rnu.tn/fr/services/associations-et-club/presentation`), aide
psychologique
(`univ-k.rnu.tn/fr/services/aide-psychologique/presentation`), centre 4C
(`univ-k.rnu.tn/fr/services/ouverture-sur-lenvironnement/4c`), centre
d’expertise et d’innovation
(`univ-k.rnu.tn/fr/services/ouverture-sur-lenvironnement/centre-d-expertise-et-d-innovation`),
plateforme ELM (`elm.tn`), Microsoft Office 365 (`office.com`), site
officiel de la faculté (`fstsbz.rnu.tn`) et page de la faculté sur univ-k
(`univ-k.rnu.tn/fr/university-establishments/2?name=faculte-des-sciences-et-techniques-de-sidi-bouzid`).
Les liens qui concernent l’Université de Kairouan dans son ensemble (et
non la FSTSBZ exclusivement) sont étiquetés « Université de Kairouan ».

Limites explicites, affichées dans l’interface :

- Le site officiel fstsbz.rnu.tn charge, mais la copie lue était datée
  du 29 mars 2025 : ses actualités doivent être traitées comme NON
  à jour, et les dernières actualités officielles doivent être
  consultées sur les sites de l’université et de la faculté.
- L’email `fstsidibouzid@yahoo.fr` est NON VÉRIFIÉ (cité dans un rapport
  ChatGPT, jamais confirmé par lecture directe) : il n’est affiché
  nulle part.
- Aucune ancienne actualité (2018–2025) n’est importée dans la démo :
  les annonces de l’application restent des exemples fictifs.
- La présence d’un lien vers la page des clubs ne prouve pas qu’un club
  est actuellement actif.
- Les sections du portail (Actualités, Événements, Vie étudiante,
  Formation, Clubs, Orientation, Services carrière, Soutien) sont
  rapportées depuis le menu du portail univ-k et n’ont pas été
  vérifiées une par une.
