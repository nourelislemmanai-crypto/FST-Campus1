# FSTSBZ Campus — Données de démonstration

Dernière mise à jour : 5 décembre 2026. Toutes les données décrites ici sont
**fictives** : elles servent uniquement à tester l’interface. Aucune ne
représente une information officielle de la FST Sidi Bouzid (ni horaires,
salles, notes, examens, étudiants ou enseignants réels).

## 1. Où vivent les données démo

| Élément | Emplacement |
|---|---|
| Données initiales (seed) | `web/src/features/demo/seed.ts` (`seedDatabase`) |
| Types des collections | `web/src/features/demo/types.ts` (`DemoDatabase`, 34 collections) |
| Magasin local | `web/src/features/demo/store.ts` |
| Clé `localStorage` | `fst-campus-demo-db-v1` |
| Latence simulée | 220 ms par opération (`LATENCY_MS` dans `store.ts`) |
| Accès | `useDemoCollection` (`useDemoCollection.ts`), `useFavourites` (`useFavourites.ts`) |

Au premier chargement, le magasin copie le seed dans `localStorage`. Les
modifications faites dans l’interface (création, favori, tâche, message, …)
sont persistées dans le navigateur uniquement : rien n’est envoyé à un
serveur, et rien n’est partagé entre navigateurs ou appareils.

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
| `conversations` | 3 | Conversations de messagerie |
| `messages` | 6 | Messages |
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
- `resetDemoData()` efface la clé `fst-campus-demo-db-v1` et recharge le seed
  initial. Les modifications locales sont perdues ; c’est le comportement
  attendu.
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
