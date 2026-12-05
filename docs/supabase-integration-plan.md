# FSTSBZ Campus — Plan d'intégration Supabase

Dernière mise à jour : 5 décembre 2026. **Document de planification
uniquement.**

> **Ce plan ne connecte pas Supabase et ne modifie pas la base de données.**
> Aucune migration n'est appliquée, aucun compte n'est créé, aucun réglage
> Supabase n'est changé, aucune clé n'est utilisée. Toutes les opérations
> décrites ci-dessous sont **en attente de validation par l'utilisateur**,
> après validation du rapport final post-QA. Les opérations base de données
> restent suspendues par décision du 5 décembre 2026.
>
> Ce document est le plan **opérationnel** d'intégration. Il s'appuie sur
> `docs/future-supabase-integration.md` (points d'intégration futurs et
> première liste de tables) et le précise : il tranche les doublons de
> nommage entre les deux listes de tables de ce document et celles de
> `docs/ROADMAP.md` §5, et il donne l'ordre d'exécution, les politiques RLS
> par table et la procédure de bascule module par module. En cas de
> divergence, ce plan fait foi pour l'exécution ; les points restés ouverts
> sont listés en §13.

## 1. État actuel (5 décembre 2026)

| Élément | État |
|---|---|
| Schéma Stage 5 | Rédigé, **non appliqué** : `supabase/migrations/20261204000100_stage5_initial_schema.sql` et `20261204000200_stage5_rls_policies.sql` |
| Base de données Supabase | Aucune table créée ; une requête sur les 10 tables prévues répondrait `404` / `PGRST205` |
| Comptes réels | Aucun ; aucun administrateur amorcé ; connexion réelle bloquée |
| Application web | Démo frontend uniquement, branche `feat/frontend-demo-12-modules` (HEAD `52ddd43`) |
| Données démo | `localStorage`, clé `fst-campus-demo-db-v1`, 34 collections, latence simulée 220 ms (`web/src/features/demo/store.ts`) ; réinitialisable par `resetDemoData()` depuis `/modules` |
| Service Annonces | `web/src/services/announcements.ts` : lecture seule, gardé par `supabaseConfigError` (`web/src/integrations/supabase/env.ts`) ; retourne `notConfigured: true` tant que Supabase n'est pas configuré ; créer/modifier/supprimer **non implémentés en V1** |
| Client Supabase | Gardé : seule une clé **publishable** (`VITE_SUPABASE_PUBLISHABLE_KEY`, `sb_publishable_...`) est acceptée ; une clé secrète est refusée et affiche l'écran de configuration |
| Authentification réelle | Code prêt (`web/src/features/auth/AuthProvider.tsx`, pages `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`, gardes `ProtectedRoute` / `RoleRoute`) mais jamais testée avec une session réelle |
| QA démo | Rapport `~/workspace/fst-campus-qa/QA-REPORT.md` : 300 vérifications, 0 erreur console, flux notes démo vérifié de bout en bout, 3 bugs trouvés (dont B1 : tableaux de bord de rôle inaccessibles sans session — une connexion démo a été ajoutée après la QA, en session locale uniquement, sans lien avec Supabase Auth) |
| Clé secrète ancienne | **Toujours à réinitialiser** dans le tableau de bord Supabase (Project Settings → API) puis à retirer de `web/.env.local` — préalable obligatoire, voir §11 étape 0 |

Références : `docs/architecture.md`, `docs/mock-data.md`,
`docs/ROADMAP.md`, `DEVELOPMENT_PROGRESS.md` (étape 5 : préparée, non
déployée), `supabase/README.md` (procédures manuelles détaillées).

## 2. Tables

### 2.1 Les 10 tables Stage 5 (déjà écrites, à appliquer telles quelles)

`profiles`, `student_profiles`, `teacher_profiles`, `admin_profiles`,
`admin_permissions`, `academic_departments`, `academic_levels`,
`academic_groups`, `academic_announcements`, `notifications`.

Types TypeScript correspondants : `web/src/types/database.ts` (types
`Profile`, `StudentProfile`, `TeacherProfile`, `AdminProfile`,
`AdminPermissionRecord`, `AcademicDepartment`, `AcademicLevel`,
`AcademicGroup`, `AcademicAnnouncement`, `NotificationRecord`).

Énumérations existantes : `user_role` (`student`, `teacher`, `admin`),
`preferred_language` (`fr`, `ar`), `announcement_audience` (`all`,
`student`, `teacher`, `admin`), `notification_type` (`system`,
`announcement`, `account`), `admin_permission` (`manage_users`,
`manage_academic_structure`, `manage_announcements`, `moderate_content`,
`view_audit_logs`).

### 2.2 Tables à créer (une seule liste canonique)

`docs/future-supabase-integration.md` §3 et `docs/ROADMAP.md` §5
proposaient deux listes qui se recouvrent. Les doublons sont tranchés
ici — **un seul nom par concept**, à utiliser dans les migrations
futures :

| Table canonique | Remplace / fusionne | Modules |
|---|---|---|
| `academic_years` | Années universitaires (démo `academicYears`) | Structure, cours |
| `academic_specialties` | Spécialités (démo `specialties`) | Structure, cours |
| `academic_semesters` | Semestres (ROADMAP §5) | Ressources, notes, examens |
| `academic_subjects` | Matières (ROADMAP §5) | Ressources, notes, examens, emploi du temps |
| `academic_chapters` | Chapitres de cours (démo `chapters`) | Cours |
| `academic_rooms` | Salles — tranche le doublon `academic_rooms` / `campus_rooms` | Emploi du temps, carte |
| `campus_buildings` | Bâtiments | Carte |
| `campus_map_points` | Points d'intérêt (démo `mapLocations`) | Carte |
| `teacher_subjects` | Matières enseignées par enseignant (nouveau — voir §6.4) | Annonces, notes, emploi du temps |
| `teacher_groups` | Groupes enseignés par enseignant (nouveau — voir §6.4) | Annonces, notes, emploi du temps |
| `timetable_entries` | Créneaux (démo `timetable`) | Emploi du temps |
| `timetable_publications` | Publications d'emploi du temps (ROADMAP §5) | Emploi du temps |
| `academic_resources` | Ressources de cours (démo `resources`) | Cours, ressources |
| `resource_files` | Fichiers joints aux ressources | Ressources |
| `documents` | Documents (démo `documents`) | Documents |
| `document_categories` | Catégories de documents | Documents |
| `assessments` | Évaluations : matière, groupe, type, coefficient, date | Notes |
| `grades` | Notes par étudiant et par évaluation, avec statut | Notes, résultats |
| `grade_components` | Composantes d'une note (CC, examen, …) | Notes |
| `grade_publications` | Publications validées par l'admin | Résultats |
| `grading_rules` | Règles de calcul configurables par l'admin (nouveau — voir §9) | Notes |
| `grade_audit_logs` | Journal d'audit du circuit des notes — tranche le doublon `grade_audit_logs` / `audit_logs` pour les notes | Notes, audit |
| `audit_logs` | Journal général des actions sensibles (rôles, publications, modération) | Administration |
| `exam_papers` | Sujets d'examen (démo `exams`) — tranche le doublon `exam_papers` / `exam_archives` | Examens |
| `exam_files` | Fichiers joints aux sujets (énoncé, correction) | Examens |
| `lost_found_items` | Objets trouvés/perdus — tranche le doublon `lost_found` / `lost_found_items` | Objets trouvés |
| `internship_opportunities` | Offres de stage (démo `internships`) | Stages |
| `clubs` | Clubs étudiants | Clubs |
| `club_memberships` | Adhésions — tranche le doublon `club_members` / `club_memberships` | Clubs |
| `campus_events` | Événements de clubs — tranche le doublon `events` / `campus_events` | Clubs |
| `study_tasks` | Tâches du planificateur | Planificateur |
| `study_sessions` | Sessions Pomodoro | Planificateur |
| `community_posts` | Publications de la communauté | Communauté |
| `community_comments` | Commentaires | Communauté |
| `conversations` | Conversations de messagerie | Messagerie |
| `messages` | Messages | Messagerie |
| `favourites` | Favoris (type + identifiant de l'élément) | Favoris |
| `study_notes` | Notes d'étude personnelles (démo `studyNotes`) | Notes |
| `flashcard_decks` | Paquets de flashcards (démo `flashcardDecks`) | Flashcards |
| `flashcards` | Cartes d'un paquet (démo `flashcards`) | Flashcards |
| `calendar_events` | Événements du calendrier (démo `calendarEvents`) | Calendrier |
| `service_content` | Sections d'information des services — administration, calendrier universitaire, bibliothèque, orientation — bilingues | Services |
| `service_faqs` | Questions fréquentes des services | Services |
| `service_contacts` | Contacts des services (coordonnées officielles à saisir par l'administration) | Services |
| `reports` | Signalements de contenus | Modération |
| `moderation_actions` | Actions des modérateurs | Modération |

Règles communes à toutes les nouvelles tables : `id uuid primary key
default gen_random_uuid()`, `created_at timestamptz not null default
now()`, `updated_at` + trigger `set_updated_at()` quand la table est
modifiable, RLS activée dès la création (`alter table ... enable row
level security`), privilèges `anon` révoqués, droits accordés à
`authenticated` uniquement (même modèle que la migration Stage 5).
Champs bilingues `*_fr` / `*_ar` obligatoires pour tout contenu affiché
(titres, descriptions, noms), comme `academic_announcements`.

**Modèle des espaces par matière** (démo
`web/src/pages/modules/SubjectWorkspacePage.tsx`, routes `/matieres`
et `/cours/:subjectId`) : aucune table supplémentaire. Les espaces
reprennent les tables existantes avec des colonnes de rattachement :
`academic_resources.type` couvre `course` (Cours), `td`, `tp`,
`correction` (Corrigés), plus `exam`, `video`, `external` ;
`academic_resources.chapter_id` lie une ressource à un chapitre ;
`documents.subject_id` / `chapter_id` / `semester` / `year_id` et
`exam_papers.chapter_id` / `semester` rattachent documents et sujets
à la matière, au chapitre, au semestre et à l'année. Ces colonnes
sont à ajouter lors des bascules Ressources, Documents et Examens
(voir §3).

**Non créé à ce stade :** aucune de ces tables n'existe ; les migrations
correspondantes restent à écrire, une par lot de modules (§11), et à
valider avant application.

## 3. Correspondance collections démo → tables

Collections définies dans `web/src/features/demo/types.ts`
(`DemoDatabase`, 34 collections) et seedées dans
`web/src/features/demo/seed.ts`. Le seed démo **ne doit jamais être
importé dans Supabase** ; seules les données officielles saisies par
l'administration y entreront.

| Collection démo | Table(s) cible(s) | Remarque |
|---|---|---|
| `announcements` | `academic_announcements` | Lecture seule en V1 ; écriture à construire (§11) |
| `departments` | `academic_departments` | Existe (Stage 5) |
| `levels` | `academic_levels` | Existe (Stage 5) |
| `groups` | `academic_groups` | Existe (Stage 5) |
| `academicYears` | `academic_years` | À créer |
| `specialties` | `academic_specialties` | À créer |
| `subjects` | `academic_subjects` | À créer |
| `chapters` | `academic_chapters` | À créer |
| `rooms` | `academic_rooms` | À créer |
| `documents` | `documents` (+ `document_categories`) | À créer ; métadonnées `subject_id`, `chapter_id`, `semester`, `year_id` (organisation par matière/chapitre/semestre/année) |
| `timetable` | `timetable_entries` (+ `timetable_publications`) | À créer |
| `resources` | `academic_resources` (+ `resource_files`) | À créer ; types `course` / `td` / `tp` / `correction` (+ `exam`, `video`, `external`), lien `chapter_id` |
| `students` | `student_profiles` (+ `profiles`) | Existe (Stage 5) ; les 3 étudiants démo sont fictifs |
| `results` | `grades` + `grade_components` + `grade_publications` | À créer ; voir §9 |
| `gradeAudit` | `grade_audit_logs` | À créer ; voir §9 |
| `exams` | `exam_papers` (+ `exam_files`) | À créer ; la démo ne contient que des métadonnées, aucun fichier réel ; métadonnées `chapter_id`, `semester` |
| `lostFound` | `lost_found_items` | À créer |
| `internships` | `internship_opportunities` | À créer |
| `clubs` | `clubs` | À créer |
| `events` | `campus_events` | À créer |
| `mapLocations` | `campus_map_points` (+ `campus_buildings`) | À créer ; positions démo schématiques/fictives |
| `studyTasks` | `study_tasks` | À créer ; données personnelles de l'utilisateur |
| `studySessions` | `study_sessions` | À créer ; données personnelles de l'utilisateur |
| `communityPosts` | `community_posts` | À créer |
| `communityComments` | `community_comments` | À créer |
| `conversations` | `conversations` | À créer |
| `messages` | `messages` | À créer |
| `notifications` | `notifications` | Existe (Stage 5) |
| `favourites` | `favourites` | À créer ; types démo : `exam`, `resource`, `document`, `club`, `event`, `post` |
| `studyNotes` | `study_notes` | À créer ; données personnelles de l'utilisateur |
| `flashcardDecks` | `flashcard_decks` | À créer ; données personnelles de l'utilisateur |
| `flashcards` | `flashcards` | À créer ; données personnelles de l'utilisateur |
| `calendarEvents` | `calendar_events` | À créer ; événements manuels de l'utilisateur + événements dérivés (examens, tâches, événements de clubs) — voir §4.2 |
| — (pas de collection) | `service_content`, `service_faqs`, `service_contacts` | Contenu Services statique en copie FR/AR dans la démo (`web/src/pages/modules/ServicesPage.tsx`) : aucun contact, horaire ou procédure réel n'y figure, tous les contacts sont des placeholders visibles ; tables à créer et contenus officiels à saisir par l'administration |

## 4. Relations entre tables

### 4.1 Hiérarchie académique

```text
academic_years (1) ──< academic_semesters (1) ──< academic_subjects
academic_departments (1) ──< academic_specialties (1) ──< academic_subjects
academic_departments (1) ──< academic_levels (via academic_groups)
academic_levels (1) ──< academic_groups >── academic_departments (1)
academic_subjects (1) ──< academic_chapters (1) ──< academic_resources
academic_subjects (1) ──< study_notes / flashcard_decks (1) ──< flashcards
academic_chapters (1) ──< study_notes / flashcard_decks / academic_resources
academic_subjects (1) ──< assessments (1) ──< grades
academic_subjects (1) ──< exam_papers
academic_groups (1) ──< timetable_entries >── academic_subjects (1)
academic_groups (1) ──< student_profiles (group_id)
campus_buildings (1) ──< academic_rooms (1) ──< timetable_entries
campus_buildings (1) ──< campus_map_points
```

Contraintes à reprendre du modèle Stage 5 : `academic_groups` impose
l'unicité `(department_id, level_id, code)` et la cohérence
département/niveau d'un groupe (trigger
`validate_student_academic_path()` sur `student_profiles`). Étendre le
même principe : une matière appartient à un département, une spécialité
et un semestre ; un créneau d'emploi du temps référence un groupe, une
matière, un enseignant et une salle existants ; une note référence une
évaluation et un étudiant existants. `on delete restrict` pour la
structure académique (on ne supprime pas un département qui a des
groupes), `on delete cascade` pour les contenus dépendants d'un
utilisateur supprimé (favoris, tâches, sessions, messages), `on delete
set null` pour les références d'auteur (`created_by`).

### 4.2 Autres relations clés

- `profiles.id` → `auth.users.id` (`on delete cascade`) ; `student_profiles`,
  `teacher_profiles`, `admin_profiles` référencent `profiles.id`.
- `grades.student_id` → `profiles.id` ; `grades.assessment_id` →
  `assessments.id` ; `grade_components.grade_id` → `grades.id` ;
  `grade_publications` référence le semestre, le groupe, la matière et
  l'admin qui publie ; `grade_audit_logs` référence la note, l'acteur et
  l'action (`submitted`, `under_review`, `published`, `rejected`).
- `academic_announcements.created_by` → `profiles.id` ;
  `department_id` / `level_id` facultatifs (ciblage).
- `documents` / `academic_resources` / `exam_papers` référencent leur
  fichier dans Storage via `resource_files` / `exam_files` (`storage_path`,
  jamais d'URL publique directe en base).
- `community_comments.post_id` → `community_posts.id` ;
  `messages.conversation_id` → `conversations.id` ;
  `club_memberships` : unique `(club_id, user_id)` ;
  `favourites` : unique `(user_id, item_type, item_id)`.
- `study_notes.subject_id` / `chapter_id` → `academic_subjects.id` /
  `academic_chapters.id` (facultatifs) ; `flashcard_decks.subject_id` /
  `chapter_id` facultatifs ; `flashcards.deck_id` →
  `flashcard_decks.id` (`on delete cascade`).
- `calendar_events` : `source` (`manual`, `exam`, `task`, `event`) +
  `source_id` facultatif vers `exam_papers`, `study_tasks` ou
  `campus_events`. Les événements dérivés ne sont pas saisis : ils
  sont calculés à partir de leur source (un examen publié, une tâche
  de l'utilisateur, un événement de club publié) ; seul un événement
  `manual` est une ligne créée par l'utilisateur.
- `service_content`, `service_faqs`, `service_contacts` : contenus
  administratifs sans lien académique ; `created_by` →
  `profiles.id` (`on delete set null`).

## 5. Rôles et permissions

Rôles : `student`, `teacher`, `admin` (énumération `user_role`). Le rôle
est stocké dans `profiles.role`, modifiable uniquement par un admin
(trigger `protect_profile_privileges()`), et **jamais** attribuable
`admin` depuis l'inscription publique : `handle_new_user()` ne crée que
`student` ou `teacher` ; tout autre rôle demandé retombe sur `student`.

Modèle `admin_permissions` (Stage 5) : permissions granulaires
accordées explicitement, une ligne par (utilisateur, permission),
`granted_by` tracé par trigger. Permissions existantes :

| Permission | Donne accès à |
|---|---|
| `manage_users` | Comptes, rôles, activation, fiches étudiant/enseignant/admin |
| `manage_academic_structure` | Départements, niveaux, groupes, matières, salles, semestres |
| `manage_announcements` | Création / publication / ciblage des annonces |
| `moderate_content` | Modération communauté, objets trouvés, signalements |
| `view_audit_logs` | Lecture des journaux d'audit (`audit_logs`, `grade_audit_logs`) |

**Permissions à ajouter** (nouvelle valeur de l'énumération
`admin_permission`, migration dédiée) avant les modules concernés :
`publish_grades` (publication des résultats), `manage_documents`
(bibliothèque documentaire), `manage_timetable` (publication des
emplois du temps), `manage_services` (contenus Services : sections
d'information, FAQ, contacts). Un administrateur sans la permission explicite ne
peut pas effectuer l'action, même avec le rôle `admin` — c'est le
modèle déjà appliqué dans la migration Stage 5
(`has_admin_permission(...)`).

Règles frontend : les gardes `RoleRoute` et les filtres d'affichage
restent des contrôles d'ergonomie. La sécurité réelle est la RLS ; une
page qui masque un bouton n'empêche pas l'accès aux données.

## 6. Politiques RLS par table et par rôle

Principe général (déjà appliqué en Stage 5) : RLS activée sur chaque
table, `anon` révoqué, `authenticated` seul autorisé, politiques
`select` / `insert` / `update` / `delete` séparées, helpers
`SECURITY DEFINER` (`current_user_role()`, `is_admin()`,
`has_admin_permission(...)`, `current_user_department_id()`,
`current_user_level_id()`) avec `search_path = public`.

### 6.1 Tables Stage 5 (déjà écrites — rappel du comportement)

- `profiles` : chacun lit/modifie son propre profil ; l'admin lit tout
  et modifie avec `manage_users`. Rôle, activation, email et date de
  création protégés par trigger.
- `student_profiles` / `teacher_profiles` : lecture par le propriétaire
  et l'admin ; écriture admin uniquement (`manage_users` ou
  `manage_academic_structure`) ; les données académiques de l'étudiant
  et les données officielles de l'enseignant ne sont modifiables que par
  l'administration.
- `admin_profiles` / `admin_permissions` : lecture par le propriétaire
  et l'admin ; gestion par `manage_users` uniquement.
- `academic_departments` / `academic_levels` / `academic_groups` :
  lecture des lignes actives par tout utilisateur authentifié, lignes
  inactives visibles par l'admin ; écriture par
  `manage_academic_structure`.
- `academic_announcements` : lecture selon audience + département +
  niveau (voir §6.4) ; écriture par `manage_announcements`.
- `notifications` : strictement privées (`user_id = auth.uid()`) ;
  seul le statut de lecture est modifiable par le destinataire
  (fonction `mark_notification_read()`) ; insertion par l'admin
  uniquement.

### 6.2 Nouvelles tables — règles par défaut

| Table | Lecture | Écriture |
|---|---|---|
| `academic_years`, `academic_specialties`, `academic_semesters`, `academic_subjects`, `academic_chapters`, `academic_rooms`, `campus_buildings`, `campus_map_points` | Tout authentifié (lignes actives) ; inactives : admin | Admin `manage_academic_structure` |
| `timetable_entries` | Étudiant : son groupe ; enseignant : ses créneaux ; admin : tout (publication requise, voir §6.3) | Admin `manage_timetable` ; enseignant : lecture seule de ses créneaux |
| `timetable_publications` | Même portée que les créneaux publiés | Admin `manage_timetable` |
| `academic_resources`, `resource_files` | Étudiant : matières de son groupe ; enseignant : ses matières ; admin : tout | Enseignant : ses propres ressources ; admin : tout |
| `documents`, `document_categories` | Selon `audience` (public / étudiant / enseignant / admin) et publication | Admin `manage_documents` |
| `assessments`, `grades`, `grade_components` | Voir §6.5 (confidentialité des notes) | Enseignant : ses évaluations/groupes ; admin : publication |
| `grade_publications`, `grading_rules` | Étudiant : publications de son groupe/semestre ; enseignant : ses matières ; admin : tout | Admin `publish_grades` (publications), `manage_academic_structure` (règles) |
| `grade_audit_logs`, `audit_logs` | Admin `view_audit_logs` uniquement ; jamais l'étudiant ni l'enseignant | Insertion par trigger/fonction uniquement, jamais par update direct ; **aucune suppression physique** |
| `exam_papers`, `exam_files` | Étudiant : sujets publiés de ses matières ; enseignant : ses matières ; admin : tout | Enseignant : ses sujets ; admin : tout |
| `lost_found_items` | Tout authentifié (objets publiés) | Création : tout authentifié ; modération/suppression : admin `moderate_content` ; seul le déclarant modifie sa déclaration |
| `internship_opportunities` | Tout authentifié (offres validées) | Admin : validation/publication ; création : admin ou enseignant selon décision (§13) |
| `clubs`, `campus_events` | Tout authentifié (clubs actifs, événements publiés) | Création de club : admin ; gestion d'un club : ses responsables (`club_memberships.role = 'manager'`) |
| `club_memberships` | Membres du club + admin | L'utilisateur rejoint/quitte pour lui-même ; l'admin gère |
| `study_tasks`, `study_sessions` | Propriétaire uniquement (`user_id = auth.uid()`) | Propriétaire uniquement |
| `study_notes`, `flashcard_decks`, `flashcards` | Propriétaire uniquement (`user_id = auth.uid()`) ; les cartes ne sont lisibles que via le paquet du propriétaire | Propriétaire uniquement |
| `calendar_events` | Propriétaire uniquement pour les événements manuels ; les événements dérivés sont lisibles selon la visibilité de leur source (examen publié, tâche du propriétaire, événement de club publié) | Propriétaire uniquement (événements manuels) ; les événements dérivés sont calculés, jamais saisis |
| `service_content`, `service_faqs`, `service_contacts` | Tout authentifié (contenus publiés) | Admin `manage_services` |
| `community_posts`, `community_comments` | Tout authentifié | Auteur : ses propres contenus ; modération : admin `moderate_content` |
| `conversations`, `messages` | Participants uniquement | Participants uniquement ; pas de lecture par l'admin (voir §10) |
| `favourites` | Propriétaire uniquement | Propriétaire uniquement |
| `reports`, `moderation_actions` | Admin `moderate_content` | Création de signalement : tout authentifié ; actions : admin `moderate_content` |

### 6.3 Publications (emplois du temps, documents, examens)

Même modèle que les annonces : un contenu n'est visible qu'une fois
publié (`is_published = true`, `published_at` renseigné par trigger).
Les brouillons ne sont visibles que par leur auteur et l'admin. Une
publication est une action journalisée dans `audit_logs` (qui, quoi,
quand).

### 6.4 Correction du quirk `current_user_level_id()` (enseignants et annonces)

**Problème confirmé** (`20261204000200_stage5_rls_policies.sql`,
politique `academic_announcements_select_authorized`) : la politique
filtre les annonces ciblées par niveau avec `level_id =
public.current_user_level_id()`, mais `current_user_level_id()` lit
uniquement `student_profiles`. Un enseignant n'a donc pas de `level_id`
et ne voit pas les annonces ciblées par niveau, même celles destinées
à ses groupes. `current_user_department_id()`, lui, lit déjà les deux
profils (étudiant puis enseignant).

**Correction à appliquer avant de brancher les annonces** (migration
dédiée, à écrire et à tester) :

1. Créer `teacher_subjects` (`teacher_id` → `profiles.id`,
   `subject_id` → `academic_subjects.id`, unique) et `teacher_groups`
   (`teacher_id`, `group_id` → `academic_groups.id`, unique) —
   l'administration y rattache les matières et groupes enseignés.
2. Ajouter les helpers `current_user_group_ids()` (retourne les groupes
   de l'étudiant, ou les groupes enseignés) et
   `current_user_subject_ids()` (matières enseignées), `SECURITY
   DEFINER`, `search_path = public`.
3. Réécrire la politique de lecture des annonces : un enseignant voit
   une annonce ciblée par niveau si le niveau correspond à l'un de ses
   groupes enseignés, ou si l'annonce cible l'un de ses groupes (ce qui
   suppose d'ajouter une colonne `group_id` facultative à
   `academic_announcements` — la table Stage 5 ne cible aujourd'hui que
   département et niveau).
4. Tester avec un compte enseignant réel rattaché à un groupe, et un
   compte enseignant sans rattachement (il ne doit voir que les annonces
   `audience = 'all'` / `audience = 'teacher'` sans ciblage) — voir §12.

Tant que cette correction n'est pas appliquée, les annonces ciblées par
niveau restent invisibles aux enseignants : ne pas brancher le module
Annonces sur Supabase avant.

### 6.5 Confidentialité des notes (règle centrale)

- Un étudiant ne lit que **ses propres** notes (`grades.student_id =
  auth.uid()`) et uniquement celles dont le statut est `published`.
- Un enseignant lit les notes des étudiants de **ses groupes et de ses
  matières uniquement** (`teacher_groups` / `teacher_subjects`), et
  seulement aux statuts `draft`, `submitted`, `under_review` pour ses
  propres évaluations — jamais les notes publiées d'une matière qu'il
  n'enseigne pas, jamais les notes d'un autre enseignant.
- Seul l'admin (permission `publish_grades`) fait passer une note au
  statut `published`. Aucune politique n'autorise un enseignant ou un
  étudiant à écrire le statut `published`.
- `grade_audit_logs` et `audit_logs` : lecture admin
  (`view_audit_logs`) uniquement, insertion par trigger, aucune mise à
  jour ni suppression.
- Aucune vue, fonction ou endpoint public n'expose les notes ; pas de
  `select *` sans filtre `student_id` côté client.

## 7. Authentification

- **Supabase Auth** (email + mot de passe), déjà câblé côté web
  (`AuthProvider`, `web/src/integrations/supabase/client.ts`).
  Session persistée et rafraîchie automatiquement ; déconnexion via
  `AuthProvider`.
- **Inscription publique** : rôles `student` et `teacher` uniquement
  (`/auth/register`) ; le trigger `handle_new_user()` crée `profiles`
  + la fiche étudiant/enseignant. Le rôle `admin` n'est jamais
  attribuable depuis le formulaire.
- **Premier administrateur** : procédure manuelle de
  `supabase/README.md` — créer le compte dans Authentication → Users
  (email réel contrôlé par l'établissement), puis promotion par SQL
  (`update profiles set role = 'admin'`, insertion dans
  `admin_profiles`, attribution explicite des permissions dans
  `admin_permissions`). Ne pas accorder toutes les permissions par
  défaut : adapter à la fonction réelle. Retrait des droits par la
  procédure inverse du même document.
- **Comptes créés avant les migrations** : appliquer le backfill de
  `supabase/README.md` après les migrations (le trigger
  `handle_new_user()` ne peut pas créer les profils rétroactivement).
- **URLs Auth** (Authentication → URL Configuration) : Site URL =
  l'URL de production du site ; Redirect URLs : au minimum
  `http://localhost:5173/auth/login` et
  `http://localhost:5173/auth/reset-password`, plus les mêmes chemins
  sur le domaine de production. Confirmation d'email activée ; après
  inscription, l'application affiche « vérifiez votre email » tant que
  la session n'est pas créée.
- **Mot de passe oublié** : `/auth/forgot-password` →
  `/auth/reset-password` (lien email). Les erreurs Supabase sont
  converties en clés de traduction FR/AR ; aucun message brut du
  fournisseur n'est affiché (`web/src/features/i18n/authTranslations.ts`).
- **Écrans FR/AR** : pages d'authentification déjà traduites et
  vérifiées à 390 px et 1440 px en FR et AR (étape 5). La langue
  préférée est stockée dans `profiles.preferred_language`.
- **Compte** (`/compte`) : nom, téléphone, langue préférée, rôle en
  lecture seule, permissions admin, état de confirmation de l'email,
  envoi d'un lien de réinitialisation.
- **Sécurité** : seule la clé publishable va dans le navigateur
  (`VITE_SUPABASE_PUBLISHABLE_KEY`) ; jamais de clé secrète ni de JWT
  `service_role` dans une variable `VITE_`, dans le web, dans Android
  ou dans Git. La connexion démo ajoutée après la QA est une session
  locale uniquement : elle ne crée aucun compte Supabase et ne doit pas
  être confondue avec Supabase Auth.

## 8. Stockage des documents et des examens (Supabase Storage)

Buckets à créer (un par famille de fichiers, politiques par chemin) :

| Bucket | Contenu | Visibilité |
|---|---|---|
| `course-resources` | Fichiers de cours (`resource_files`) : PDF, images, documents | Privé ; accès selon la matière et le groupe (RLS Storage par chemin `subject_id/...`) |
| `documents` | Documents administratifs et attestations (`documents`) | Privé ; selon `audience` du document |
| `exam-papers` | Sujets et corrections (`exam_files`) | Privé ; sujets publiés selon la matière ; corrections visibles selon décision admin |
| `lost-found-photos` | Photos d'objets trouvés | Privé ; lecture par tout authentifié, écriture par le déclarant |
| `club-logos` | Logos de clubs | Lecture publique authentifiée ; écriture par le responsable du club / admin |
| `avatars` | Photos de profil (`profiles.avatar_url`) | Lecture authentifiée ; écriture par le propriétaire uniquement |

Règles pour chaque bucket, à définir avant le module concerné :
types MIME autorisés (**PDF uniquement** pour les documents officiels
et les sujets d'examen ; images JPEG/PNG pour les photos et logos),
taille maximale par fichier (à fixer avec l'administration — proposer
10 Mo pour les PDF, 5 Mo pour les images), pas d'exécutables ni
d'archives, accès par **URL signée** à durée limitée (jamais d'URL
publique permanente pour un document restreint), politiques Storage par
chemin (`auth.uid()` ou appartenance au groupe/matière dans le chemin).
Les métadonnées (nom, taille, type MIME, `storage_path`) vivent dans
`resource_files` / `exam_files` / `documents` ; le fichier lui-même ne
vit que dans Storage. Aucun fichier réel n'existe aujourd'hui : la
démo ne contient que des métadonnées et génère des `.txt` de
démonstration au téléchargement.

## 9. Système de publication des notes

Le flux démo (`web/src/features/demo/gradingRules.ts`,
collections `results` et `gradeAudit`, pages `/modules/results`) est
vérifié par la QA de bout en bout ; il devient le circuit réel, avec
la RLS comme application des règles.

### 9.1 États et transitions

```text
draft → submitted → under_review → published
                          ↘ rejected → (retour draft, nouvelle soumission)
```

| État | Qui | Action |
|---|---|---|
| `draft` | Enseignant | Saisit / modifie ses notes pour ses évaluations et groupes |
| `submitted` | Enseignant | Soumet pour relecture (ne peut plus modifier) |
| `under_review` | Admin | Prend en relecture |
| `published` | Admin (`publish_grades`) | Publie : visible par l'étudiant concerné uniquement |
| `rejected` | Admin | Rejette avec motif : retour au brouillon côté enseignant |

L'état `rejected` n'existe pas dans la démo (la QA n'a vérifié que
`draft` → `submitted` → `under_review` → `published`) : il doit être
ajouté au modèle réel, avec un champ `rejection_reason`. Aucune
suppression physique d'une note publiée : on utilise un statut (par
exemple une republication corrective, tracée dans l'audit).

### 9.2 Tables et audit

- `assessments` : évaluation (matière, groupe, type — CC, examen, TP
  — coefficient, date). Le coefficient appartient à l'évaluation, pas
  à la note.
- `grades` : une ligne par (évaluation, étudiant), `status`,
  `submitted_by`, `reviewed_by`, `published_by`, `published_at`.
- `grade_components` : composantes (CC, examen, …) avec leur valeur ;
  la moyenne est calculée, jamais saisie comme valeur libre.
- `grade_publications` : une publication regroupe les notes publiées
  d'un semestre/groupe/matière, avec l'admin qui publie et la date.
- `grade_audit_logs` : **une ligne par transition** (acteur, action,
  note concernée, avant/après, date). Insertion par trigger sur
  `grades` uniquement ; lecture admin `view_audit_logs` ; aucune mise
  à jour ni suppression. Les actions démo `submitted`,
  `under_review`, `published` (vérifiées par la QA) sont reprises, plus
  `rejected` et `created`.

### 9.3 Règles de calcul (aucun coefficient officiel inventé)

Les règles démo (`DEMO_GRADING_RULES` : CC 0,4 / examen 0,6, validé
≥ 10, compensé ≥ 9) sont des **exemples, non officiels**. Dans le
modèle réel :

- Table `grading_rules` : une ligne par (matière ou département,
  type d'évaluation) avec poids, seuils de validation/compensation,
  `effective_from`, `created_by`. Modifiable uniquement par l'admin
  (`manage_academic_structure`).
- Le calcul des moyennes est fait **côté base** (fonction SQL ou vue),
  jamais dans le code frontend, à partir des composantes et des règles
  en vigueur à la date de l'évaluation.
- Aucun coefficient, seuil ou barème officiel n'est saisi dans ce plan
  : ils seront fournis par l'administration au moment de la bascule du
  module Notes, et saisis dans `grading_rules` avant toute publication.

## 10. Données privées

Doivent rester privées et ne jamais être exposées via une API publique,
une route non gardée ou le frontend :

- **Notes et résultats** : notes, moyennes, statuts de validation —
  voir §6.5. Jamais dans une page publique, jamais dans le seed, jamais
  dans les captures d'écran de documentation.
- **Dossiers personnels** : numéro étudiant (`student_number`),
  numéro d'employé, téléphone, email — visibles par le propriétaire et
  l'admin (`manage_users`) uniquement.
- **Messagerie** : conversations et messages — participants uniquement,
  pas de lecture admin, pas de modération par lecture du contenu (la
  modération passe par les signalements `reports`).
- **Données personnelles du planificateur** : tâches et sessions
  Pomodoro — propriétaire uniquement.
- **Notes, flashcards et calendrier personnels** : notes d'étude,
  paquets et cartes, événements manuels du calendrier — propriétaire
  uniquement (même règle que le planificateur) ; les événements
  dérivés suivent la visibilité de leur source.
- **Contenus Services** : aucun contact, horaire ou procédure réel
  tant que l'administration ne les a pas saisis — la démo n'affiche
  que des placeholders visibles.
- **Notifications** : destinataire uniquement.
- **Journaux d'audit** : admin `view_audit_logs` uniquement.

Mesures d'application : RLS sur chaque table (§6) ; aucune clé
`service_role` côté client ; aucune fonction publique qui contourne la
RLS pour lire ces données ; les exports éventuels (relevés PDF) sont
générés côté serveur ou via une fonction sécurisée, jamais en exposant
les lignes brutes ; les données démo (étudiants fictifs, notes
fictives) ne sont jamais importées dans Supabase.

## 11. Séquence de migration et de déploiement

**Étape 0 — Préalables (avant toute opération base).**
Réinitialiser l'ancienne clé secrète exposée (Project Settings → API),
la retirer de `web/.env.local`. Vérifier que `web/.env.local` ne
contient que `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`.
Corriger les 3 bugs QA (B1 connexion démo, B2 Planificateur 390 px,
B3 libellé Pomodoro) et re-tester — la bascule ne démarre pas sur une
démo instable.

**Étape 1 — Appliquer les 2 migrations Stage 5**, dans l'ordre, via le
SQL Editor (coller chaque fichier, exécuter) ou le CLI (`npx supabase
db push` après `link --project-ref <PROJECT_REF>`) — voir
`supabase/README.md`. Vérifier avec les requêtes de contrôle du même
document : 10 tables avec `rowsecurity = true`, politiques présentes,
helpers `SECURITY DEFINER`.

**Étape 2 — Premier administrateur** (§7) + backfill si des comptes
existent déjà. Configurer les URLs Auth (§7).

**Étape 3 — Test d'authentification réelle** : un compte de chaque
rôle, gardes de routes, redirection, session persistée, écran
`/compte`, réinitialisation de mot de passe. Vérifier la RLS avec un
compte de chaque rôle (requêtes de contrôle de `supabase/README.md` +
tests négatifs : un étudiant ne lit pas le profil d'un autre, un
enseignant ne voit pas les annonces d'un autre département).

**Étape 4 — Corriger le quirk enseignant/niveau** (§6.4) : migration
dédiée (`teacher_subjects`, `teacher_groups`, helpers, colonne
`group_id` sur `academic_announcements`, politique réécrite), testée
avec des comptes réels avant toute bascule des annonces.

**Étape 5 — Buckets Storage** (§8) : créer les 6 buckets, fixer types
MIME et tailles maximales avec l'administration, écrire les politiques
Storage par chemin, tester un upload et une URL signée par rôle.

**Étape 6 — Bascule module par module, dans l'ordre de la feuille de
route** (`docs/ROADMAP.md` §6) : Annonces → Structure académique →
Documents → Emploi du temps → Ressources → Notes et résultats →
Examens → Objets trouvés → Stages → Clubs et événements → Carte →
Planificateur, Notes, Flashcards, Calendrier, Services → Communauté,
Messagerie, Notifications, Favoris → Assistant. Pour chaque module, dans cet ordre strict :
1. écrire la migration du module (tables + RLS + triggers + audit) ;
2. l'appliquer et vérifier la RLS par rôle (§12) ;
3. saisir les données officielles par l'administration (jamais le
   seed démo) ;
4. remplacer le service démo par un service Supabase dans
   `web/src/services/` (modèle : `services/announcements.ts`, gardé
   par `supabaseConfigError`), une page à la fois ;
5. vérifier FR/AR à 390 px et 1440 px, puis `npm run lint` et
   `npm run build` ;
6. commiter ; mettre à jour `docs/mock-data.md`,
   `docs/architecture.md`, `DEVELOPMENT_PROGRESS.md` ;
7. supprimer le code démo du module seulement une fois la bascule
   validée (collection, pages `/modules/*` correspondantes, entrées
   du registre).

**Étape 7 — Garder le repli démo** tant que tous les modules ne sont
pas basculés : la clé `fst-campus-demo-db-v1` et le bouton
« Réinitialiser » de `/modules` restent disponibles pour les modules
non basculés. Ne pas supprimer la couche démo en bloc.

**Étape 8 — Données officielles** : structure académique réelle
(départements, niveaux, groupes, matières, salles), règles de notes
(`grading_rules`), documents — saisis par l'administration après les
migrations. Aucune donnée officielle n'est inventée dans ce plan.

## 12. Checklist de vérification

Avant de déclarer un module basculé, et avant la validation finale :

- [ ] `npm run lint` : 0 avertissement, 0 erreur.
- [ ] `npm run build` : OK (TypeScript + Vite).
- [ ] Migrations Stage 5 appliquées : 10 tables, `rowsecurity = true`,
      politiques présentes, helpers `SECURITY DEFINER`.
- [ ] Premier administrateur créé, permissions explicites accordées,
      URLs Auth configurées, confirmation d'email testée.
- [ ] Test RLS par rôle et par table basculée, cas positifs **et**
      négatifs : étudiant A ne lit pas les données de l'étudiant B ;
      enseignant limité à ses groupes/matières ; étudiant ne voit que
      les notes publiées ; seul l'admin publie (cas négatif enseignant
      vérifié, comme en QA démo) ; enseignant voit les annonces
      ciblées sur ses groupes après la correction §6.4.
- [ ] Circuit des notes rejoué avec des comptes réels : brouillon →
      soumis → relecture → publié → visible par l'étudiant concerné
      uniquement ; rejet testé ; audit complet dans
      `grade_audit_logs`.
- [ ] Buckets Storage testés : upload autorisé/refusé par rôle, URL
      signée, type MIME refusé (ex. exécutable), taille maximale.
- [ ] FR/AR vérifiés à 390 px et 1440 px sur chaque page basculée
      (RTL réel, `dir=rtl`, police Cairo en arabe, aucun débordement).
- [ ] Aucune donnée démo importée dans Supabase ; aucune donnée
      officielle inventée.
- [ ] Ancienne clé secrète réinitialisée ; aucune clé secrète dans
      `web/.env.local`, dans Git ou dans une variable `VITE_`.
- [ ] `docs/mock-data.md`, `docs/architecture.md`,
      `DEVELOPMENT_PROGRESS.md` mis à jour à chaque bascule.
- [ ] Aucun commit de bascule ne touche `main` sans autorisation ;
      pas de `push --force`.

## 13. Points à trancher avant ou pendant l'exécution

1. **Doublons de nommage** : tranchés en §2.2 (un seul nom par
   concept). `docs/future-supabase-integration.md` §3 et
   `docs/ROADMAP.md` §5 devront être alignés sur cette liste lors de
   la première bascule.
2. **Ciblage des annonces par groupe** : la table Stage 5 ne prévoit
   que département et niveau. Ajouter `group_id` à
   `academic_announcements` (§6.4) ou cibler uniquement par niveau ?
   Décision à prendre avec l'administration avant la bascule Annonces.
3. **Catégories d'annonces** : la démo a des catégories (campus,
   académique, examen, événement) que la table Stage 5 n'a pas. Ajouter
   une colonne `category` (ou une table de catégories) lors de la
   bascule Annonces.
4. **Création des offres de stage** : admin uniquement, ou enseignants
   autorisés à proposer (validation admin ensuite) ? À décider avant le
   module Stages.
5. **Corrections d'examens** : visibles par les étudiants dès
   publication du sujet, ou seulement après décision admin par sujet ?
   À décider avant le module Examens (la démo affiche des badges
   « Correction (démo) »).
6. **Assistant FST** : l'assistant démo est un routeur par mots-clés
   (FR/AR/darija), pas un LLM. Une version réelle exige une Edge
   Function (clés IA côté serveur uniquement, jamais dans le bundle) et
   des données publiées vérifiées. `supabase/functions/` est
   aujourd'hui vide : à concevoir séparément, en dernier (P5).
7. **Messagerie et modération** : pas de lecture admin du contenu
   (§10). Si l'établissement exige une modération a posteriori, définir
   le mécanisme (signalement + suppression par l'admin) avant le module
   Messagerie.
8. **Tailles maximales et types MIME Storage** (§8) : à fixer avec
   l'administration avant la création des buckets.
9. **Coefficients et seuils officiels** (§9.3) : à fournir par
   l'administration avant la bascule du module Notes — rien n'est
   inventé ici.
10. **Contenus Services** : qui fournit les contacts, horaires,
    procédures et le calendrier universitaire officiels ? Aucun
    contenu réel n'existe dans la démo (placeholders visibles) : à
    saisir par l'administration avant la bascule Services, avec la
    permission `manage_services` (§5).
