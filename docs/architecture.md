# FSTSBZ Campus — Architecture frontend (démo)

Dernière mise à jour : 6 décembre 2026. État : **Étape 6 — modules frontend
démo**. Aucun module métier n’est branché sur Supabase ; tout fonctionne sur
des données de démonstration locales. Voir `docs/mock-data.md` et
`docs/future-supabase-integration.md`.

## 1. Stack

| Partie | Technologie |
|---|---|
| Web | React 19, Vite 8, TypeScript ~7, Tailwind CSS 4, React Router 7 |
| Lint | oxlint (`npm run lint`) |
| Backend | Supabase (`@supabase/supabase-js`), client navigateur **gardé** |
| Android | Natif Java/XML (pas encore démarré) |
| Backend serveur | Aucun — pas de Node/Express ; Supabase est le seul backend |

Le client Supabase est gardé par `supabaseConfigError`
(`web/src/integrations/supabase/env.ts`) : si la clé publishable est absente
ou ressemble à une clé secrète, le client est un Proxy qui lève une exception
à tout accès et l’application affiche un écran de configuration au lieu de
tenter une connexion. Seule une clé **publishable**
(`VITE_SUPABASE_PUBLISHABLE_KEY`, `sb_publishable_...`) est acceptée dans le
navigateur. Une clé secrète ne doit jamais être préfixée par `VITE_`.

Le **Mode Démo** explicite (`VITE_DEMO_MODE`, voir §10) permet
d’explorer l’application sans Supabase : connexion démo à 3 rôles avec
profils fictifs, sans jamais toucher le client Supabase. Il n’est actif
que sur le serveur de développement, jamais dans un build de production.

## 2. Arborescence `web/src/`

```text
web/src/
├── App.tsx                    # routes (voir §3)
├── index.css                  # tokens Tailwind v4 (@theme)
├── main.tsx
├── components/
│   ├── ui/                    # design system : Button, Card, Badge, …
│   ├── layout/                # Header, Footer, LanguageSwitcher
│   ├── auth/                  # AuthShell
│   └── data/                  # composants de listes/filtres (selon module)
├── layouts/
│   ├── PublicLayout.tsx       # header + footer publics
│   ├── RoleLayout.tsx         # coquille commune des espaces de rôle
│   ├── StudentLayout.tsx      # espace étudiant
│   ├── TeacherLayout.tsx      # espace enseignant
│   └── AdminLayout.tsx        # espace administration
├── pages/
│   ├── public/HomePage.tsx
│   ├── auth/                  # Login, Register, ForgotPassword, ResetPassword
│   ├── account/AccountPage.tsx
│   ├── dashboard/             # Student/Teacher/AdminDashboardPage
│   └── modules/               # 1 page par module démo (+ ModulesHubPage)
├── features/
│   ├── i18n/                  # traductions FR/AR, LanguageProvider
│   ├── auth/                  # AuthProvider, gardes, erreurs traduites
│   ├── announcements/         # pages réelles Annonces (public/enseignant/admin)
│   └── demo/                  # couche démo : seed, store, hooks, registres
├── services/
│   └── announcements.ts       # service Annonces gardé (lecture seule)
├── integrations/supabase/     # env.ts, client.ts
├── routes/                    # ProtectedRoute, RoleRoute, RequireSupabase
├── config/modules.ts          # registre des modules (statuts)
├── hooks/                     # usePageTitle, …
└── types/database.ts          # types du schéma Supabase (étape 5)
```

## 3. Routage (`web/src/App.tsx`)

Toutes les routes vivent sous `PublicLayout`. Les routes d’authentification
sont enveloppées par `RequireSupabase` (écran de configuration si Supabase
non configuré ; en Mode Démo, notice « indisponible en démo » pour
l’inscription et la réinitialisation du mot de passe) ; les espaces de rôle
sont enveloppés par `ProtectedRoute` (session obligatoire — réelle ou
démo) puis `RoleRoute` (rôle autorisé).

### Routes publiques

| Route | Page |
|---|---|
| `/` | `pages/public/HomePage.tsx` |
| `/annonces` | `features/announcements/pages/PublicAnnouncementsPage.tsx` |
| `/modules` | `pages/modules/ModulesHubPage.tsx` (hub démo + réinitialisation) |
| `/cours` | `pages/modules/ResourcesPage.tsx` (vue cours : années / spécialités / chapitres, cartes matières vers les espaces matières) |
| `/matieres` | `pages/modules/SubjectOverviewPage.tsx` (toutes les matières, progression, liens vers les espaces matières) |
| `/cours/:subjectId` | `pages/modules/SubjectWorkspacePage.tsx` (espace matière : Cours / TD / TP / Examens / Corrigés, chapitres, sujets d’examen, favoris) |
| `/modules/announcements` … `/modules/favoris` | 21 pages démo, une par module (voir `features/demo/modules.ts`), dont `/modules/notes`, `/modules/flashcards`, `/modules/calendrier` et `/modules/services` |
| `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password` | pages d’authentification |
| `/acces-refuse`, `*` | `ForbiddenPage`, `NotFoundPage` |

### Routes par rôle (session + rôle requis)

| Route | Page |
|---|---|
| `/espace/etudiant` | `StudentDashboardPage` |
| `/espace/etudiant/notifications` | `NotificationsPage` (démo) |
| `/espace/enseignant` | `TeacherDashboardPage` |
| `/espace/enseignant/annonces` | `TeacherAnnouncementsPage` |
| `/espace/administration` | `AdminDashboardPage` |
| `/espace/administration/annonces` | `AdminAnnouncementsPage` |
| `/compte` | `AccountPage` |

Les pages démo `/modules/*` sont publiques et ne passent par aucune garde :
elles ne montrent que des données fictives locales.

## 4. Couche démo (`features/demo/`)

La démo est un magasin local, sans appel réseau :

| Fichier | Rôle |
|---|---|
| `seed.ts` | Données fictives initiales (34 collections, voir `docs/mock-data.md`) |
| `store.ts` | Magasin `localStorage` (clé `fst-campus-demo-db-v1`), latence simulée 220 ms, `resetDemoData()` ; publie chaque écriture (`subscribeCollection`) pour synchroniser toutes les instances d’une collection |
| `types.ts` | Types démo + `DemoDatabase` (34 collections) |
| `useDemoCollection.ts` | Hook de lecture/écriture d’une collection ; re-liste à chaque notification du magasin, sans toucher l’état de chargement |
| `demoMode.ts` | Interrupteur du Mode Démo (`VITE_DEMO_MODE` + dev + Supabase absent) |
| `demoUsers.ts` | Profils fictifs des 3 rôles démo (`DEMO_USERS`, permissions admin) — dans `features/auth/` |
| `useFavourites.ts` | Hook des favoris (collection `favourites`) |
| `usePomodoro.ts` | Minuteur Pomodoro partagé (page Planificateur + widget des tableaux de bord) |
| `calendarUtils.ts` | Fusion des événements du calendrier (événements manuels, échéances des tâches, événements de clubs) |
| `progressUtils.ts` | Indicateurs de progression (matière : tâches terminées + flashcards connues ; chapitre : flashcards connues) ; `null` quand la démo n’a aucune donnée |
| `modules.ts` | Registre des 21 modules démo et leurs routes `/modules/*` |
| `gradingRules.ts` | Règles de calcul des notes — **exemples, non officielles** |
| `index.ts`, `utils.ts`, `useDemoCopy.ts` | Exports et utilitaires |

Le seul service « réel » est `services/announcements.ts` : lecture seule des
annonces publiées, gardée par `supabaseConfigError`. Tant que Supabase n’est
pas configuré, il retourne `notConfigured: true` et les pages démo utilisent
la collection locale.

## 5. Layouts et tableaux de bord

- `PublicLayout` : header sticky, navigation desktop/mobile, sélecteur FR/AR,
  footer bilingue.
- `RoleLayout` : coquille commune des trois espaces ; `StudentLayout`,
  `TeacherLayout` et `AdminLayout` l’étendent avec leur navigation propre.
  L’espace étudiant utilise la sidebar navy du layout cible (élément
  actif bleu, badge « Mode Démo — Données simulées » en bas quand une
  session démo est active) ; les espaces enseignant et administration
  gardent la sidebar claire.
- Chaque rôle a son tableau de bord dédié :
  `StudentDashboardPage`, `TeacherDashboardPage`, `AdminDashboardPage`
  (Batch C). L’ancienne page générique `pages/dashboard/RoleDashboardPage.tsx`
  (dépréciée, non routée) a été supprimée lors du nettoyage de finalisation
  du 5 décembre 2026, avec les tables de copie `moduleTranslations` /
  `modulePhaseTranslations` qu’elle seule utilisait.
- Le tableau de bord étudiant suit le layout cible de la maquette de
  référence (6 décembre 2026) : Hero avec l’affiche FST Campus, 4 cartes
  statistiques calculées depuis le magasin démo, cartes matières avec
  progression et chips Cours / TD / TP / Examens / PDF, calendrier
  mensuel compact, examens à venir, Pomodoro, tâches, ressources rapides,
  progression, clubs, annonces récentes, citation, notes, flashcards et
  accès rapides. Les données de la maquette (noms, pourcentages, dates)
  ne sont **pas** reprises : chaque valeur vient du magasin démo.
- Chaque tableau de bord contient un « espace de travail du jour »
  (`pages/dashboard/DashboardWorkspaceWidgets.tsx`) : minuteur Pomodoro
  (même hook que le Planificateur), tâches du jour, calendrier à venir,
  notes récentes, flashcards et progression. Les widgets sont composés par
  rôle : l’étudiant a les six, l’enseignant cinq (sans la progression),
  l’administrateur quatre (calendrier, tâches, Pomodoro, notes) ; les
  statistiques et les contenus métier (file de révision, journal d’audit,
  annonces) restent propres à chaque rôle.

## 6. i18n FR/AR et RTL

- Traductions centralisées dans `features/i18n/translations.ts` (et
  `authTranslations.ts`, traductions démo). `moduleTranslations.ts` ne
  contient plus que les types partagés (`CampusModuleId`, `ModulePhase`) :
  les titres et descriptions des modules vivent dans les traductions
  démo, atteints via le `copyKey` de chaque module.
- `LanguageProvider` : langue mémorisée dans `localStorage`, langue par
  défaut français.
- À chaque changement : `document.documentElement.lang`, `dir` (`ltr`/`rtl`),
  titre de page et meta description sont mis à jour ; la police Cairo est
  appliquée en arabe.
- L’assistant démo (`/modules/assistant`) comprend des mots-clés en darija
  en plus du français et de l’arabe.

## 7. Design tokens (`web/src/index.css`, `@theme` Tailwind v4)

| Token | Valeur |
|---|---|
| `--color-campus-navy` | `#173B67` |
| `--color-campus-blue` | `#2879C8` |
| `--color-campus-teal` | `#20A68A` |
| `--color-campus-surface` | `#F2F5F9` (fond clair) |
| `--color-campus-white` | `#FFFFFF` |
| `--color-campus-accent` | `#F59E0B` (orange) |
| `--font-sans` | Inter |
| `--font-arabic` | Cairo |

Palette temporaire : elle sera remplacée par l’identité officielle de la
FST Sidi Bouzid quand elle sera disponible.

## 8. Rôles et permissions (démo uniquement)

| Rôle | Accès démo |
|---|---|
| `student` | `/espace/etudiant`, modules démo, favoris, planificateur |
| `teacher` | `/espace/enseignant`, `/espace/enseignant/annonces`, modules démo |
| `admin` | `/espace/administration`, `/espace/administration/annonces`, modules démo |

Les contrôles de rôle frontend (`RoleRoute`, filtres d’affichage) sont des
**contrôles de démo** : ils ne protègent rien côté données. La vraie
application des permissions devra être faite par les politiques RLS Supabase
(voir `docs/future-supabase-integration.md`). Aucune donnée sensible réelle
ne transite par la démo.

## 9. Décisions enregistrées (V3, 5 décembre 2026)

- **Android natif uniquement** : Java + XML, sans Capacitor, sans WebView,
  sans emballage d’APK web. L’application Android partagera le même backend
  Supabase que le web.
- **Notes** : l’enseignant saisit et **soumet** ses notes ; seul
  l’administrateur **publie**. L’étudiant ne voit que les notes publiées.
  Le flux démo (brouillon → soumis → publié, avec journal d’audit
  `gradeAudit`) reproduit ce circuit.
- **Carte du campus simple** : plan statique avec points d’intérêt, sans
  navigation intérieure ni GPS.
- **Modules de vie de campus inclus** : Objets trouvés, Stages et Clubs font
  partie du périmètre, au même titre que les modules académiques.
- **Espaces matières et modules d’étude (5 décembre 2026)** : page
  « Matières » (`/matieres`) listant les matières avec recherche, icône
  circulaire et indicateurs de progression, chaque matière ayant un espace
  (`/cours/:subjectId`) avec bannière, fil d’Ariane, onglets Cours /
  Examens / Enregistrements, sections repliables, chapitres avec
  progression et panneau latéral « Autres matières » ; nouveaux modules
  démo Notes, Flashcards, Calendrier (événements manuels + échéances des
  tâches + événements de clubs ; les dates d’examens affichées sont des
  exemples fictifs) et Services étudiants (contenu de démonstration
  uniquement, sans coordonnée réelle). Les tableaux de bord sont des
  espaces de travail modulaires (citation du jour, Pomodoro circulaire
  partagé avec le Planificateur, tâches, calendrier, événements à venir,
  notes, flashcards, progression) composés par rôle ; les widgets vides
  affichent un message et un bouton d’action vers le module.
- **Utilisateurs** : Étudiant, Enseignant, Administrateur. **Langues** :
  français et arabe.
- **Projet propre** : inspiré de projets open source existants, pas un fork.

## 10. Mode Démo (explicite, 6 décembre 2026)

Plan : `docs/demo-mode-plan.md`. Commande locale :
`VITE_DEMO_MODE=true npm run dev` → http://localhost:5173.

| Règle | Comportement |
|---|---|
| Activation | `VITE_DEMO_MODE === 'true'` **et** `import.meta.env.DEV` **et** `supabaseConfigError === 'missing'` |
| Production | Jamais actif : `vite build` fige `DEV === false`, donc un build de production ne propose jamais la connexion démo, même construit avec la variable activée |
| Supabase configuré | L’authentification réelle prime ; la démo n’est pas proposée |
| Erreur `secret_key` | La démo n’est pas proposée ; l’avertissement de clé secrète n’est jamais masqué |

- **Interrupteur** : `features/auth/demoMode.ts` (`demoModeEnabled`).
- **Profils fictifs** : `features/auth/demoUsers.ts` (`DEMO_USERS`) —
  Étudiante Démo, Enseignant Démo, Administrateur Démo (5 permissions
  admin), emails `demo.<role>@demo.fstsbz-campus`, noms en français
  uniquement. Aucun faux utilisateur Supabase : `user` reste `null`.
- **Session démo** : `features/auth/demoSession.ts`, clé
  `fst-campus-demo-session` ; `AuthProvider` ne touche jamais le client
  Supabase en Mode Démo et efface une session démo enregistrée quand le
  Mode Démo est désactivé.
- **Gardes** : `RequireSupabase` → `DemoAuthNoticePage` (inscription /
  mot de passe oublié / réinitialisation) en Mode Démo, `ConfigErrorPage`
  sinon ; `ProtectedRoute` accepte la session démo ; `RoleRoute` limite
  chaque session démo à son propre espace (`/acces-refuse` sinon).
- **Page compte** : profil fictif en lecture seule, permissions admin
  affichées, réinitialisation du mot de passe désactivée, email de
  vérification masqué.
- **Limites** : Mode Démo = serveur de développement uniquement ;
  données en `localStorage` uniquement ; inscription, réinitialisation
  du mot de passe et modification du profil sans équivalent démo ;
  vérification complète de l’authentification réelle exige un vrai
  projet Supabase (hors périmètre).
