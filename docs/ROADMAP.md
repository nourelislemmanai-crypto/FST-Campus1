# FSTSBZ Campus — Feuille de route des modules métier

Statut : **proposition soumise à validation**. Aucun module métier n’est
implémenté à ce stade. Ce document sert à choisir l’ordre de construction et à
préparer les dépendances avant d’écrire la première page métier.

Dernière mise à jour : 5 décembre 2026.

## 1. Principes directeurs

1. **La sécurité avant l’interface.** Chaque module est livré avec ses
   politiques RLS, ses contraintes et ses tests d’accès, pas seulement avec ses
   écrans.
2. **Aucune donnée inventée.** Les écrans se construisent sur des états vides,
   des filtres et des formulaires. Les données officielles seront saisies par
   l’administration après les migrations.
3. **Un module à la fois.** Chaque module passe par : schéma → RLS → couche
   d’accès → écrans → tests FR/AR/RTL → validation, avant le suivant.
4. **FR/AR dès le premier écran.** Aucun module n’est considéré terminé s’il
   n’est pas utilisable en français et en arabe avec un RTL réel.
5. **Web et Android partagent le même backend.** Les entités et permissions
   sont pensées pour être consommées plus tard par l’application Java/XML.

## 2. État actuel et prérequis

### Déjà préparé dans le code

- Design system, layout public, navigation responsive, FR/AR + RTL.
- Pages d’authentification, gardes de routes, gestion de session côté client.
- Schéma SQL et politiques RLS rédigés mais **non appliqués**.
- Registre frontend des modules futurs :
  `web/src/config/modules.ts`.
- Tableaux de bord de rôle avec modules planifiés, sans données métier.

### Prérequis bloquants avant tout module

| Prérequis | Pourquoi | État |
|---|---|---|
| Appliquer les migrations Stage 5 | Sans tables, aucune requête métier ne peut fonctionner | À faire manuellement |
| Créer le premier administrateur | Nécessaire pour saisir la structure et publier | À faire manuellement |
| Configurer les URLs Auth | Confirmation email et réinitialisation | À faire manuellement |
| Tester un compte réel de chaque rôle | Valider les gardes et la RLS | Bloqué par les migrations |
| Définir les buckets Storage | Ressources, documents, photos d’objets trouvés | À décider |

## 3. Architecture frontend cible

```text
web/src/
├── config/
│   └── modules.ts                # registre des modules et de leurs rôles
├── features/
│   ├── auth/                     # existant
│   ├── academic/                 # structure, matières, salles
│   ├── announcements/
│   ├── resources/
│   ├── timetable/
│   ├── results/
│   ├── documents/
│   ├── lost-found/
│   ├── internships/
│   ├── clubs/
│   └── campus-map/
├── pages/
│   ├── public/                   # pages consultables sans session
│   ├── student/
│   ├── teacher/
│   ├── admin/
│   └── account/
├── components/
│   ├── data/                     # tableaux, filtres, pagination, états vides
│   ├── forms/                    # champs, upload, confirmations
│   └── modules/                  # coquilles et en-têtes de module
└── routes/                       # gardes existantes + gardes de permission
```

Chaque feature métier doit contenir :

- `api.ts` : requêtes Supabase typées, sans logique d’affichage.
- `types.ts` : types locaux dérivés du schéma.
- `hooks.ts` : chargement, filtres, pagination, mutations.
- `components/` : composants propres au module.
- `pages/` : pages routables.

Composants transverses à créer au fil des modules :

| Composant | Usage |
|---|---|
| `DataTable` | Listes administratives, résultats, utilisateurs |
| `FilterBar` | Département, niveau, groupe, semestre, statut |
| `EmptyState` | Aucune donnée publiée / aucun résultat |
| `QueryState` | Chargement, erreur, absence de données |
| `ConfirmDialog` | Publication, suppression, modération |
| `FileUpload` + `FileList` | Ressources, documents, sujets d’examen |
| `PermissionGate` | Masquage d’actions selon permission admin |
| `ScheduleGrid` | Emploi du temps desktop et mobile |
| `GradeTable` | Saisie et consultation des notes |
| `SearchInput` | Ressources, documents, objets trouvés |
| `NotificationBell` | Annonces et notifications |
| `Breadcrumbs` | Navigation dans les espaces |
| `ModuleShell` | En-tête, description, état du module |

## 4. Carte des routes proposée

### Public

| Route | Page | Accès |
|---|---|---|
| `/` | Accueil | Public |
| `/annonces` | Annonces publiées | Public / connecté |
| `/documents` | Documents publics | Public |
| `/campus` | Carte interactive | Public |
| `/objets-trouves` | Objets trouvés | Public |
| `/stages` | Opportunités de stage | Public |
| `/clubs` | Clubs et événements | Public |

### Étudiant

| Route | Module |
|---|---|
| `/espace/etudiant` | Tableau de bord |
| `/espace/etudiant/ressources` | Ressources de ses matières |
| `/espace/etudiant/emploi-du-temps` | Emploi du temps de son groupe |
| `/espace/etudiant/examens` | Sujets et corrections autorisés |
| `/espace/etudiant/resultats` | Notes publiées |
| `/espace/etudiant/documents` | Documents et attestations |
| `/espace/etudiant/notifications` | Notifications |

### Enseignant

| Route | Module |
|---|---|
| `/espace/enseignant` | Tableau de bord |
| `/espace/enseignant/ressources` | Gestion de ses ressources |
| `/espace/enseignant/emploi-du-temps` | Ses créneaux |
| `/espace/enseignant/notes` | Saisie et soumission des notes |
| `/espace/enseignant/annonces` | Annonces de ses groupes |

### Administration

| Route | Module |
|---|---|
| `/espace/administration` | Tableau de bord |
| `/espace/administration/utilisateurs` | Comptes, rôles, activation |
| `/espace/administration/structure` | Départements, niveaux, groupes, matières, salles |
| `/espace/administration/annonces` | Publication et ciblage |
| `/espace/administration/resultats` | Validation et publication |
| `/espace/administration/documents` | Bibliothèque documentaire |
| `/espace/administration/objets-trouves` | Modération |
| `/espace/administration/stages` | Validation des offres |
| `/espace/administration/clubs` | Clubs et événements |
| `/espace/administration/carte` | Bâtiments, salles, points |
| `/espace/administration/audit` | Journal des actions sensibles |

## 5. Entités de base de données

### Déjà prévues par les migrations Stage 5

`profiles`, `student_profiles`, `teacher_profiles`, `admin_profiles`,
`admin_permissions`, `academic_departments`, `academic_levels`,
`academic_groups`, `academic_announcements`, `notifications`.

### À ajouter avant les modules concernés

| Entité | Champs clés | Modules |
|---|---|---|
| `academic_subjects` | code, nom FR/AR, département, semestre, crédits | Ressources, notes, examens, emploi du temps |
| `academic_semesters` | code, année universitaire, dates | Ressources, notes, examens |
| `academic_rooms` | code, bâtiment, étage, capacité | Emploi du temps, carte |
| `timetable_entries` | groupe, matière, enseignant, salle, jour, créneau | Emploi du temps |
| `timetable_publications` | département, niveau, groupe, statut, publié par | Emploi du temps |
| `academic_resources` | matière, groupe, titre, type, visibilité | Ressources |
| `resource_files` | ressource, fichier, taille, type MIME | Ressources |
| `exam_papers` | matière, session, année, type, fichier | Examens |
| `assessments` | matière, groupe, type, coefficient, date | Notes |
| `grades` | évaluation, étudiant, note, statut | Notes |
| `result_publications` | semestre, groupe, statut, publié par | Résultats |
| `documents` | catégorie, titre, fichier, audience | Documents |
| `document_categories` | nom FR/AR, ordre | Documents |
| `lost_found_items` | catégorie, description, lieu, statut, photo | Objets trouvés |
| `internship_opportunities` | entreprise, titre, description, lien, date limite | Stages |
| `clubs` | nom FR/AR, description, logo, statut | Clubs |
| `club_memberships` | club, utilisateur, rôle | Clubs |
| `campus_events` | club, titre, date, lieu, statut | Clubs |
| `campus_buildings` | nom FR/AR, coordonnées, plan | Carte |
| `campus_locations` | bâtiment, nom, type, coordonnées | Carte |
| `audit_logs` | acteur, action, entité, avant/après, date | Administration |

### Règles de sécurité à appliquer à chaque entité

- RLS activée dès la création de la table.
- Lecture selon rôle, département, niveau, groupe ou statut de publication.
- Écriture réservée aux propriétaires autorisés ou aux permissions admin.
- Aucune suppression physique pour les résultats publiés : utiliser un statut.
- Journalisation des publications, validations et changements de rôle.
- Fichiers Stockage protégés par des politiques par bucket et par chemin.

## 6. Priorités et dépendances

| Priorité | Lot | Dépendances | Valeur |
|---|---|---|---|
| P0 | Finaliser Stage 5 (migrations, admin, tests) | Accès Supabase | Débloque tout |
| P1 | Structure académique | P0 | Matières, salles, groupes |
| P1 | Annonces | P0 ; structure optionnelle | Communication immédiate |
| P1 | Documents | P0 ; Storage | Services administratifs |
| P2 | Emploi du temps | Structure, salles | Organisation étudiante |
| P2 | Ressources | Structure, Storage | Supports de cours |
| P2 | Notes et résultats | Structure, enseignants, validation | Résultats fiables |
| P2 | Examens | Structure, Storage | Archives d’examens |
| P3 | Objets trouvés | P0 | Vie de campus |
| P3 | Stages | P0 | Insertion professionnelle |
| P3 | Clubs et événements | P0 | Vie étudiante |
| P4 | Carte interactive | Bâtiments et salles | Orientation |
| P5 | Assistant FST | Données publiées et vérifiées | Aide conversationnelle |

### Ordre recommandé

1. **Annonces** — table déjà prévue, faible dépendance, première valeur visible.
2. **Structure académique** — nécessaire à tous les modules suivants.
3. **Documents** — utile aux étudiants et à l’administration.
4. **Emploi du temps** — fort impact, dépend de la structure et des salles.
5. **Ressources** — dépend de la structure et du Stockage.
6. **Notes et résultats** — le plus sensible : validation et publication.
7. **Examens** — réutilise les matières et le Stockage.
8. **Objets trouvés**, **Stages**, **Clubs** — modules de vie de campus.
9. **Carte interactive** — après stabilisation des bâtiments et salles.
10. **Assistant FST** — uniquement sur des données publiées et vérifiées.

## 7. Définition de « module terminé »

Un module n’est terminé que si :

- [ ] Le schéma et les contraintes sont appliqués.
- [ ] La RLS est testée pour chaque rôle concerné.
- [ ] Les pages sont utilisables en FR et AR avec RTL.
- [ ] Les états chargement / vide / erreur / succès existent.
- [ ] Le mobile 390 px et le desktop 1440 px sont vérifiés.
- [ ] Les actions sensibles sont confirmées et journalisées.
- [ ] `npm run lint` et `npm run build` passent.
- [ ] `DEVELOPMENT_PROGRESS.md` est mis à jour.
- [ ] Aucune donnée officielle inventée n’est présente.

## 8. Décisions enregistrées (5 décembre 2026)

### Décisions V3 — validées

- **Android natif uniquement** : Java + XML, sans Capacitor, sans WebView,
  sans emballage d’APK web. L’application Android partagera le même backend
  Supabase que le web.
- **Notes** : l’enseignant saisit et **soumet** ses notes ; seul
  l’administrateur **publie**. L’étudiant ne voit que les notes publiées.
- **Carte du campus simple** : plan statique avec points d’intérêt, sans
  navigation intérieure ni GPS.
- **Modules de vie de campus inclus** : Objets trouvés, Stages et Clubs font
  partie du périmètre, au même titre que les modules académiques.
- **Utilisateurs** : Étudiant, Enseignant, Administrateur. **Langues** :
  français et arabe.
- **Projet propre** : inspiré de projets open source existants, pas un fork.

### Démo frontend — état au 5 décembre 2026

La proposition initiale (premier module : Annonces, en attente de validation)
a été remplacée par une **démo frontend complète, sans Supabase** (décision
du 5 décembre 2026 : opérations base de données suspendues). Les 12 modules
de la feuille de route existent en version démo sur les routes `/modules/*`
(données fictives en `localStorage`, voir `docs/mock-data.md`), plus les
routes réelles Annonces (`/annonces`, `/espace/enseignant/annonces`,
`/espace/administration/annonces`) — et, depuis le 5 décembre 2026, 9 modules
supplémentaires : Planificateur, Communauté, Messagerie, Notifications,
Favoris, Notes, Flashcards, Calendrier et Services aux étudiants, soit
**21 modules** et 39 routes (+ 404), avec les espaces par matière
(`/matieres`, `/cours/:subjectId`) et les tableaux de bord par rôle
retravaillés en espaces de travail modulaires.

Les modules **Communauté, Messagerie, Notifications et Planificateur
d’étude**, absents de la carte initiale des modules, existent désormais en
version démo (routes `/modules/community`, `/modules/messages`,
`/modules/notifications`, `/modules/planner`) : les lacunes relevées dans la
feuille de route sont comblées côté démo. Il reste à définir leurs tables
Supabase avant toute bascule (voir
`docs/future-supabase-integration.md` §3).

La fusion de démonstration (`46671a04`, « Complete FST Campus frontend
modules and demo », 5 décembre 2026) est désormais documentée : architecture
dans `docs/architecture.md`, données démo dans `docs/mock-data.md`, tests
dans `docs/testing.md`, intégration Supabase future dans
`docs/future-supabase-integration.md`, suivi dans
`DEVELOPMENT_PROGRESS.md` (étape 6).

Aucun module métier n’est encore branché sur Supabase : la bascule se fera
module par module après application des migrations de l’étape 5 et création
du premier administrateur, sur autorisation explicite.
