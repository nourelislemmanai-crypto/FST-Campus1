# FSTSBZ Campus — Intégration Supabase future

Dernière mise à jour : 5 décembre 2026. **Document de planification
uniquement** : aucune des opérations décrites ici n’a été appliquée. Les
opérations Supabase restent suspendues par décision du 5 décembre 2026.
Ne rien appliquer sans autorisation explicite.

## 1. Prérequis P0 — à faire avant tout module branché sur Supabase

1. Appliquer les 2 migrations de l’étape 5, dans l’ordre, via le SQL Editor
   ou le CLI (voir `supabase/README.md`) :
   - `supabase/migrations/20261204000100_stage5_initial_schema.sql`
   - `supabase/migrations/20261204000200_stage5_rls_policies.sql`
2. Créer le premier administrateur manuellement (compte Auth, puis promotion
   par SQL et permissions explicites — procédure dans `supabase/README.md`).
3. Tester l’authentification réelle : un compte de chaque rôle, gardes de
   routes, redirection, session persistée.
4. Vérifier les politiques RLS avec les requêtes de contrôle de
   `supabase/README.md` (10 tables, `rowsecurity = true`, politiques
   présentes, helpers `SECURITY DEFINER`).

## 2. Tables déjà prévues (migrations étape 5, non appliquées)

`profiles`, `student_profiles`, `teacher_profiles`, `admin_profiles`,
`admin_permissions`, `academic_departments`, `academic_levels`,
`academic_groups`, `academic_announcements`, `notifications`.

## 3. Tables à ajouter (à créer plus tard — ne pas appliquer ici)

Nouvelles tables nécessaires pour remplacer les collections démo :

| Table | Modules concernés |
|---|---|
| `exam_archives` | Examens — archives de sujets |
| `exam_files` | Examens — fichiers joints aux sujets |
| `grade_components` | Notes — composantes (CC, examen, …) |
| `grade_publications` | Notes — publications validées par l’admin |
| `grade_audit_logs` | Notes — journal d’audit (brouillon → soumis → publié) |
| `campus_buildings` | Carte — bâtiments |
| `campus_rooms` | Carte, Emploi du temps — salles |
| `campus_map_points` | Carte — points d’intérêt |
| `study_tasks` | Planificateur — tâches |
| `study_sessions` | Planificateur — sessions Pomodoro |
| `favorites` | Favoris — clubs, ressources, … |
| `lost_found` | Objets trouvés |
| `internship_opportunities` | Stages |
| `clubs` | Clubs |
| `club_members` | Clubs — adhésions |
| `events` | Clubs — événements |
| `reports` | Modération — signalements |
| `moderation_actions` | Modération — actions des modérateurs |

Tables déjà prévues dans `docs/ROADMAP.md` §5 et toujours à créer :
`academic_subjects`, `academic_semesters`, `academic_rooms`,
`timetable_entries`, `timetable_publications`, `academic_resources`,
`resource_files`, `exam_papers`, `assessments`, `grades`,
`result_publications`, `documents`, `document_categories`,
`lost_found_items`, `internship_opportunities`, `clubs`, `club_memberships`,
`campus_events`, `campus_buildings`, `campus_locations`, `audit_logs`.
À l’implémentation, fusionner les deux listes et éviter les doublons
(par exemple `lost_found` / `lost_found_items`, `audit_logs` /
`grade_audit_logs`).

## 4. Correspondance types démo ↔ base de données

| Type démo (`features/demo/types.ts`) | Table(s) cible(s) |
|---|---|
| `Announcement` | `academic_announcements` |
| `Department` / `AcademicLevel` / `AcademicGroup` | `academic_departments` / `academic_levels` / `academic_groups` |
| `Subject` | `academic_subjects` (à créer) |
| `Room` | `academic_rooms` / `campus_rooms` (à créer) |
| `DocumentItem` | `documents` (à créer) |
| `TimetableEntry` | `timetable_entries` (à créer) |
| `ResourceItem` | `academic_resources` + `resource_files` (à créer) |
| `DemoStudent` | `student_profiles` |
| `ResultRecord` | `grades` + `grade_components` + `grade_publications` (à créer) |
| `GradeAuditEntry` | `grade_audit_logs` (à créer) |
| `ExamPaper` | `exam_papers` + `exam_archives` + `exam_files` (à créer) |
| `LostFoundItem` | `lost_found` / `lost_found_items` (à créer) |
| `Internship` | `internship_opportunities` (à créer) |
| `Club` / `CampusEvent` | `clubs` / `club_members` / `events` (à créer) |
| `MapLocation` | `campus_map_points` + `campus_buildings` (à créer) |
| `StudyTask` / `StudySession` | `study_tasks` / `study_sessions` (à créer) |
| `CommunityPost` / `CommunityComment` | tables communauté (à définir) |
| `Conversation` / `Message` | tables messagerie (à définir) |
| `NotificationItem` | `notifications` |
| `Favourite` | `favorites` (à créer) |
| `AcademicYear` / `Specialty` / `Chapter` | `academic_semesters` / spécialités / chapitres (à définir) |

Les règles de calcul des notes (`features/demo/gradingRules.ts`, exemples
non officiels) devront être remplacées par les règles officielles saisies
par l’administration, stockées côté base et non dans le code.

## 5. Notes RLS

- RLS activée dès la création de chaque nouvelle table ; lecture selon rôle,
  département, niveau, groupe ou statut de publication ; écriture réservée
  aux propriétaires autorisés ou aux permissions admin.
- Aucune suppression physique pour les résultats publiés : utiliser un
  statut. Journaliser publications, validations et changements de rôle.
- **Particularité à corriger lors de l’intégration — portée niveau des
  enseignants (annonces)** : la politique
  `academic_announcements_select_authorized`
  (`20261204000200_stage5_rls_policies.sql`) filtre les annonces ciblées par
  niveau avec `level_id = public.current_user_level_id()`, or
  `current_user_level_id()` lit uniquement `student_profiles`. Un enseignant
  n’a donc pas de `level_id` et ne voit pas les annonces ciblées par niveau,
  même celles destinées à ses groupes. Avant de brancher les annonces sur
  Supabase, décider du modèle de portée enseignant (par exemple rattacher
  les niveaux enseignés au profil enseignant, ou cibler les annonces par
  groupe/matière) et ajuster la politique en conséquence.
- Les gardes frontend (`RoleRoute`, filtres d’affichage) ne remplacent pas
  la RLS : elles restent des contrôles d’ergonomie, la sécurité réelle est
  en base.

## 6. Buckets Storage — à décider

À définir avant les modules concernés : ressources et documents (fichiers de
cours, attestations), sujets d’examen, photos d’objets trouvés, logos de
clubs. Pour chaque bucket : politiques par chemin, types MIME autorisés,
taille maximale, visibilité (public vs privé par rôle).

## 7. Clés et secrets

- **Rappel — clé secrète à réinitialiser** : une ancienne clé secrète a été
  exposée dans `web/.env.local` à l’étape 5. Elle a été retirée de la
  variable `VITE_` et le client refuse désormais ce type de clé, mais elle
  doit toujours être **réinitialisée dans le tableau de bord Supabase**
  (Project Settings → API) puis supprimée de `web/.env.local`. Aucune
  valeur de clé n’est reproduite dans la documentation.
- Seule la clé **publishable** (`sb_publishable_...`) va dans le navigateur
  (`VITE_SUPABASE_PUBLISHABLE_KEY`). Jamais de clé secrète ni de JWT
  `service_role` dans une variable `VITE_`, dans le web, dans Android ou
  dans Git.
- Les clés d’IA (assistant) devront rester **côté serveur uniquement**
  (Edge Function ou service dédié), jamais dans le bundle web.

## 8. Ordre de bascule (cutover)

1. Migrations étape 5 appliquées (P0 §1).
2. Premier administrateur créé et authentification réelle testée.
3. Buckets Storage décidés et créés.
4. Remplacer les services mock **module par module**, en commençant par
   Annonces (service `services/announcements.ts` déjà gardé et prêt) :
   service Supabase → page → vérification FR/AR → `npm run lint` +
   `npm run build` → commit.
5. Saisir les données officielles (structure, matières, règles de notes)
   par l’administration ; ne jamais importer le seed démo dans Supabase.
6. Supprimer le code démo d’un module une fois sa bascule validée
   (collections, pages `/modules/*` correspondantes, entrées du registre).
7. Mettre à jour `docs/mock-data.md`, `docs/architecture.md` et
   `DEVELOPMENT_PROGRESS.md` à chaque bascule.
