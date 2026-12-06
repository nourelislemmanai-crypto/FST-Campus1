# Suivi du développement — FSTSBZ Campus

Dernière mise à jour : 6 décembre 2026

## Avancement global

| Étape | Statut | Détail |
|---|---|---|
| 1. Recherche et architecture | ✅ Terminée | Comparaison Moodle / Discourse / Frappe Education + architecture proposée |
| 2. Vérification de l’environnement | ✅ Terminée | Node, npm, Git, Java, Android Studio, SDK, VS Code vérifiés |
| 3. Initialisation du projet | ✅ Terminée | Structure, Vite + React + TS, Tailwind, React Router, Git, documentation |
| 4. Socle UI | ✅ Terminée | Design system, layouts, accueil, navigation responsive, FR/AR + RTL |
| 5. Supabase | 🟡 Préparée | Intégration, schéma, RLS et auth prêts ; opérations base suspendues, migrations non appliquées |
| 6. Modules principaux | ✅ Démo terminée | 21 modules en démo frontend (localStorage) : 12 modules de la feuille de route + 5 transverses + 4 nouveaux (Notes, Flashcards, Calendrier, Services) ; 33 collections, 39 routes (+ 404) ; aucun module branché sur Supabase, opérations base suspendues |
| 6b. Documentation | ✅ Terminée | `docs/architecture.md`, `docs/mock-data.md`, `docs/testing.md`, `docs/future-supabase-integration.md` ; registre des modules et feuille de route mis à jour |
| 7. Tests | 🟡 Partielle | QA navigateur Mode Démo (5 scénarios) et tableau de bord étudiant (15 vérifications + re-vérification 11/11) terminées le 6 décembre 2026, 0 bug restant ; auth réelle et uploads non testés |
| 8. Déploiement web | ⏳ En attente | Préparation et mise en ligne |
| 9. Android natif | ⏳ En attente | Projet Java + XML, écrans, navigation, Supabase |

## Étape 3 — Initialisation (rappel)

- [x] Dépôt unique `fst-campus/` avec `web/`, `android/`, `supabase/`, `docs/`
- [x] Projet Vite + React + TypeScript dans `web/`
- [x] Tailwind CSS v4 avec `@tailwindcss/vite`
- [x] React Router avec routes `/` et `*`
- [x] Git initialisé, `.gitignore`, README et suivi du projet
- [x] Build et serveur local vérifiés

## Étape 4 — Socle UI (terminée)

### Design system

- [x] Palette centralisée dans `web/src/index.css` via `@theme`
- [x] Typographies Inter (français) et Cairo (arabe)
- [x] Composants réutilisables :
  - `Container`
  - `Button` + `buttonStyles`
  - `Badge`
  - `Card`
  - `Eyebrow`
  - `SectionHeading`
  - jeu d’icônes SVG local
- [x] Styles cohérents pour les boutons, cartes, badges, titres et états focus

### Layout et navigation

- [x] `PublicLayout` avec lien d’évitement, header sticky et footer
- [x] Navigation desktop complète
- [x] Menu mobile accessible (`aria-expanded`, `aria-controls`, fermeture après clic)
- [x] Sélecteur de langue FR / AR dans le header et dans la section Langues
- [x] Footer bilingue avec navigation, stack technique et état du projet

### Page d’accueil

- [x] Hero avec message de projet et aperçu de l’architecture
- [x] Section « Modules prévus » (8 modules, sans données officielles)
- [x] Section « Trois espaces distincts » (étudiants, enseignants, administration)
- [x] Section bilingue avec démonstration LTR / RTL
- [x] Section « Construction progressive »
- [x] Page 404 intégrée au layout public
- [x] Aucun module métier starté à cette étape

### Internationalisation et RTL

- [x] Traductions françaises et arabes centralisées dans
  `web/src/features/i18n/translations.ts`
- [x] `LanguageProvider` avec persistance dans `localStorage`
- [x] Mise à jour automatique de :
  - `document.documentElement.lang`
  - `document.documentElement.dir`
  - du titre de la page
  - de la meta description
- [x] Police Cairo appliquée en arabe
- [x] Alignement RTL de la navigation, des formulaires, des cartes et du footer
- [x] Choix de langue mémorisé et restauré après rechargement
- [x] Langue par défaut : français

### Vérifications effectuées

| Vérification | Résultat |
|---|---|
| `npm run lint` | ✅ 0 avertissement, 0 erreur |
| `npm run build` | ✅ TypeScript + Vite OK |
| Desktop 1440 × 1000 | ✅ Navigation complète, aucun débordement |
| Mobile 390 × 844 (FR) | ✅ Menu burger, aucun débordement |
| Mobile 390 × 844 (AR) | ✅ RTL correct, aucun débordement |
| `scrollWidth` mobile | ✅ 390 px (égal au viewport) |
| `scrollWidth` desktop | ✅ 1440 px (égal au viewport) |
| Console navigateur | ✅ Aucune erreur |
| Persistance FR/AR | ✅ Vérifiée après rechargement |
| Page 404 | ✅ Header + footer + retour accueil |

### Corrections effectuées pendant l’étape

- Conflit Tailwind `hidden` + `inline-flex` sur l’action du header :
  corrigé avec des conteneurs responsive dédiés.
- Avertissements de lint liés au Fast Refresh et à `Date` :
  fichiers séparés (`buttonStyles.ts`, `useLanguage.ts`, `languageContext.ts`)
  et année calculée hors du rendu.

### Fichiers principaux ajoutés

```text
web/src/
├── components/
│   ├── layout/
│   │   ├── Footer.tsx
│   │   ├── Header.tsx
│   │   └── LanguageSwitcher.tsx
│   └── ui/
│       ├── Badge.tsx
│       ├── Button.tsx
│       ├── Card.tsx
│       ├── Container.tsx
│       ├── Eyebrow.tsx
│       ├── SectionHeading.tsx
│       ├── buttonStyles.ts
│       └── icons.tsx
├── features/i18n/
│   ├── LanguageProvider.tsx
│   ├── languageContext.ts
│   ├── translations.ts
│   ├── useLanguage.ts
│   └── index.ts
├── layouts/PublicLayout.tsx
└── pages/
    ├── NotFoundPage.tsx
    └── public/HomePage.tsx
```

## Étape 5 — Intégration Supabase (préparée, non déployée)

### Schéma et sécurité

- [x] Migration `20261204000100_stage5_initial_schema.sql`
  - Enums : `user_role`, `preferred_language`, `announcement_audience`,
    `notification_type`, `admin_permission`
  - Tables : `profiles`, `student_profiles`, `teacher_profiles`,
    `admin_profiles`, `admin_permissions`, `academic_departments`,
    `academic_levels`, `academic_groups`, `academic_announcements`,
    `notifications`
  - Contraintes d’intégrité, index, dates `updated_at`
  - Fonctions `SECURITY DEFINER` avec `search_path` contrôlé :
    `current_user_role()`, `is_admin()`, `has_admin_permission(...)`,
    `current_user_department_id()`, `current_user_level_id()`
  - Trigger `handle_new_user()` : création automatique du profil et de la fiche
    étudiant/enseignant à l’inscription
  - Triggers de protection : rôle, activation, email, données académiques,
    données officielles enseignantes, notifications, permissions admin
- [x] Migration `20261204000200_stage5_rls_policies.sql`
  - RLS activée sur les 10 tables
  - Lecture/écriture limitée au propriétaire ou aux administrateurs autorisés
  - Annonces filtrées par audience, département et niveau
  - Notifications privées, seul le statut de lecture est modifiable
  - Privilèges `anon` révoqués, droits accordés à `authenticated`
- [x] Aucun utilisateur factice, aucune donnée officielle et aucun seed inséré
- [x] Clé publishable ajoutée dans `web/.env.local` et point d’authentification joignable
- [ ] Migrations à exécuter dans le tableau de bord Supabase ou via le CLI
- [ ] Premier administrateur à créer manuellement et à promouvoir par SQL

### Authentification

- [x] `@supabase/supabase-js` installé
- [x] `AuthProvider` : session persistée, rafraîchissement du jeton, profil,
      connexion, inscription, déconnexion, réinitialisation du mot de passe
- [x] Inscription limitée aux rôles `student` et `teacher` ; toute autre valeur
      retombe sur `student` côté base
- [x] Emails de confirmation et de réinitialisation redirigés vers les routes
      FR/AR de l’application
- [x] Erreurs Supabase converties en clés de traduction, sans message brut
- [x] Gardes de routes : session obligatoire et rôle autorisé
- [x] Écran de configuration si la clé publishable est absente ou si une clé
      secrète est détectée

### Pages et navigation

- [x] `/auth/login`, `/auth/register`, `/auth/forgot-password`,
      `/auth/reset-password`
- [x] `/compte` : nom, téléphone, langue préférée, rôle en lecture seule,
      permissions admin, envoi d’un lien de réinitialisation
- [x] `/espace/etudiant`, `/espace/enseignant`, `/espace/administration` :
      tableaux de bord minimaux de l’étape 5
- [x] `/acces-refuse` et page 404
- [x] Header et footer : connexion, inscription, « Mon espace », compte,
      déconnexion, liens mobiles
- [x] Section d’accès sécurisé sur la page d’accueil
- [x] FR/AR, RTL réel, responsive mobile et desktop vérifiés

### Vérifications effectuées

| Vérification | Résultat |
|---|---|
| `npm run lint` | ✅ 0 avertissement, 0 erreur |
| `npm run build` | ✅ TypeScript + Vite OK |
| Accueil FR | ✅ Liens connexion/inscription, section étape 5 |
| Accueil AR | ✅ RTL, textes arabes, même structure |
| Connexion FR/AR | ✅ Validation des champs, messages traduits |
| Inscription FR/AR | ✅ Seuls `student` et `teacher` proposés ; aucun `admin` |
| Écran de configuration 390 px FR/AR | ✅ Aucun débordement, RTL correct |
| Écran de configuration 1440 px FR | ✅ Mise en page centrée, aucun débordement |
| Connexion 390 px FR/AR | ✅ `scrollWidth = 390`, aucun débordement |
| Inscription 390 px FR | ✅ `scrollWidth = 390`, deux rôles publics |
| Point d’authentification réel | ✅ Identifiants invalides correctement traduits en FR |
| Route protégée sans session | ✅ Redirection vers `/auth/login` |
| Console navigateur | ✅ Aucune erreur applicative hors 400 attendu du login invalide |
| Connexion réelle | ⛔ Bloquée : migrations non appliquées, aucun compte réel |

Les tests de mise en page 390 px / 1440 px ne créent aucun compte et
n’établissent aucune session réelle. Une clé de mise en page temporaire a été
utilisée puis retirée ; l’application est revenue à l’écran de configuration.

### Point de sécurité important

La valeur présente initialement dans `web/.env.local` était une **clé
secrète**, pas une clé publishable. Elle a été retirée de la variable `VITE_`
pour ne plus être embarquée dans le client web, et le client refuse désormais ce
type de clé. Une clé **publishable** valide a depuis été ajoutée. L’ancienne clé
secrète doit être **réinitialisée dans le tableau de bord Supabase** puis
supprimée de `web/.env.local`. Aucune valeur de clé n’est affichée dans la
documentation ni dans les journaux.

### Fichiers principaux ajoutés

```text
web/
├── .env.example
└── src/
    ├── components/
    │   ├── auth/AuthShell.tsx
    │   └── ui/
    │       ├── Alert.tsx
    │       ├── FormField.tsx
    │       └── PageLoader.tsx
    ├── features/
    │   ├── auth/
    │   │   ├── AuthProvider.tsx
    │   │   ├── authContext.ts
    │   │   ├── authErrors.ts
    │   │   ├── types.ts
    │   │   └── useAuth.ts
    │   └── i18n/authTranslations.ts
    ├── hooks/usePageTitle.ts
    ├── integrations/supabase/
    │   ├── client.ts
    │   ├── env.ts
    │   └── index.ts
    ├── pages/
    │   ├── account/AccountPage.tsx
    │   ├── auth/{Login,Register,ForgotPassword,ResetPassword}Page.tsx
    │   ├── dashboard/RoleDashboardPage.tsx
    │   ├── ConfigErrorPage.tsx
    │   └── ForbiddenPage.tsx
    ├── routes/{ProtectedRoute,RoleRoute}.tsx
    └── types/database.ts

supabase/
├── README.md
└── migrations/
    ├── 20261204000100_stage5_initial_schema.sql
    └── 20261204000200_stage5_rls_policies.sql
```

## Étape 5b — Consolidation frontend sans base de données

Décision du 5 décembre 2026 : **toutes les opérations Supabase sont
suspendues**. Aucune migration n’a été appliquée, aucune table n’a été créée,
aucun compte réel ou factice n’a été créé et aucun réglage de sécurité Supabase
n’a été modifié. Le code d’intégration et d’authentification reste intact.

### Audit de l’existant

- [x] Socle UI, design system, accueil et navigation responsive terminés.
- [x] Authentification frontend, gardes de routes et gestion de session prêts.
- [x] Schéma SQL et politiques RLS rédigés mais non appliqués.
- [x] Tableaux de bord de rôle présents, sans module métier.
- [x] Page de configuration si la clé Supabase est absente ou secrète.
- [ ] Migrations, comptes réels, RLS active et tests de bout en bout : bloqués
      par la décision de suspendre la base.

### Améliorations frontend livrées

- [x] Champ mot de passe avec bouton afficher/masquer accessible
  (`web/src/components/ui/PasswordField.tsx`)
  - utilisé sur la connexion, l’inscription et la réinitialisation ;
  - libellés FR/AR traduits ;
  - positionnement logique compatible RTL.
- [x] `FormField` accepte un contenu final optionnel, sans casser les champs
      existants.
- [x] Menu mobile amélioré :
  - fermeture avec la touche `Échap` ;
  - verrouillage du défilement du corps pendant l’ouverture ;
  - fermeture lors du clic sur un lien ou le logo ;
  - `aria-expanded` et `aria-controls` conservés.
- [x] Navigation : ajout du lien « Comptes / الحسابات » vers la section
      d’accès sécurisé, dans le header et le footer.
- [x] Remise à zéro du défilement lors d’un changement de page
      (`ScrollToTop`), les liens d’ancre restant intacts.
- [x] Pages d’authentification : lien « Retour à l’accueil » ajouté sous chaque
      formulaire.
- [x] Page compte : affichage de l’état de confirmation de l’email et rappel
      lorsque l’adresse n’est pas encore confirmée.
- [x] Registre frontend des modules futurs :
      `web/src/config/modules.ts`.
- [x] Traductions FR/AR des modules et des phases :
      `web/src/features/i18n/moduleTranslations.ts`.
- [x] Tableaux de bord de rôle : section « Modules prévus pour cet espace »
      avec badge « Planifié », phase et mention explicite que les modules sont
      inactifs.
- [x] Feuille de route détaillée : `docs/ROADMAP.md`.
- [x] `README.md` mis à jour avec l’état réel et le lien vers la feuille de
      route.

### Architecture préparée pour les modules

- [x] Registre central des modules avec rôles, phase et priorité.
- [x] Copie bilingue par module, sans données officielles.
- [x] Les tableaux de bord filtrent les modules selon le rôle.
- [x] Aucun route métier, aucune requête métier et aucune donnée factice.
- [x] La feuille de route précise les pages, composants et entités à créer.
- [ ] Validation de l’ordre des modules par le porteur du projet.
- [ ] Implémentation du premier module après validation.

### Vérifications effectuées

| Vérification | Résultat |
|---|---|
| `npm run lint` | ✅ 0 avertissement, 0 erreur |
| `npm run build` | ✅ TypeScript + Vite OK (avertissement de taille de bundle uniquement) |
| Accueil FR 390 px | ✅ `scrollWidth = 390`, lien Comptes présent |
| Accueil AR 1440 px | ✅ RTL, `scrollWidth = 1440`, navigation traduite |
| Menu mobile FR 390 px | ✅ Ouverture, 7 liens, `body overflow = hidden` |
| Menu mobile 390 × 420 px | ✅ Menu défilable (`clientHeight = 339`, `scrollHeight = 387`) |
| Fermeture du menu par `Échap` | ✅ Menu fermé, défilement restauré |
| Changement de page après défilement | ✅ Position remise à `0` sur `/auth/login` |
| Connexion FR 390 px | ✅ `scrollWidth = 390`, aucun débordement |
| Connexion AR 390 px | ✅ RTL, libellés arabes, `scrollWidth = 390` |
| Bouton afficher/masquer FR | ✅ `password → text → password`, libellés mis à jour |
| Inscription FR 390 px | ✅ Deux boutons de visibilité, rôles `student`/`teacher` uniquement |
| État email du compte | ✅ Vérifié par compilation TypeScript ; nécessite une session réelle pour l’affichage |
| Console navigateur | ✅ Aucune erreur applicative pendant les vérifications |
| Connexion réelle | ⛔ Non testée : décision de ne pas utiliser la base |

Les tests ci-dessus n’ont créé aucun compte et n’ont établi aucune session.

## Étape 6a — Démo frontend : socle démo et Annonces réelles (5 décembre 2026)

Branche `feat/frontend-demo-12-modules`, commits `99d8332` → `2e9798b`
(6 commits).

- [x] Application rendue sans configuration Supabase : `AuthProvider` gardé
      par `supabaseConfigError`, écran de configuration sinon
      (`99d8332`).
- [x] Service Annonces gardé, lecture seule (`web/src/services/announcements.ts`) :
      ne touche jamais le client Supabase non configuré, retourne
      `notConfigured: true` ; les pages démo utilisent la collection locale
      (`aa824d9`).
- [x] Routes réelles Annonces : `/annonces` (public),
      `/espace/enseignant/annonces`, `/espace/administration/annonces`
      (`70b75d7`).
- [x] Règles de calcul des notes configurables en un seul endroit
      (`web/src/features/demo/gradingRules.ts`, exemples non officiels :
      CC 0,4 / examen 0,6, validé ≥ 10, compensé ≥ 9) (`915f945`).
- [x] Registres de modules unifiés : un seul identifiant `campusMap` dans
      `web/src/config/modules.ts` et `web/src/features/demo/modules.ts`
      (`8fa1a25`) ; initialisation du chargement auth et typage des lignes
      de service (`2e9798b`).
- [x] Couche démo : `web/src/features/demo/` — `seed.ts` (données fictives),
      `store.ts` (`localStorage`, clé `fst-campus-demo-db-v2` — v1 → v2 en
      Phase 0, 6 décembre 2026 : le changement de clé efface les données
      démo locales existantes au premier chargement, latence 220 ms,
      `resetDemoData()`), `useDemoCollection`, `useFavourites`, `types.ts`.
- [x] Hub des modules `/modules` avec les 17 pages démo `/modules/*` et
      bouton de réinitialisation des données démo.

| Vérification | Résultat |
|---|---|
| `npm run lint` | ✅ 0 avertissement, 0 erreur |
| `npm run build` | ✅ TypeScript + Vite OK |

## Étape 6b — Démo frontend : planificateur, communauté, messagerie, notifications, favoris (5 décembre 2026)

Commits `f397044` → `fd20979` (4 commits).

- [x] Types et seeds démo pour `studyTasks`, `studySessions`,
      `communityPosts`, `communityComments`, `conversations`, `messages`,
      `notifications`, `favourites` ; hook `useFavourites` ; traductions
      (`f397044`).
- [x] Pages démo : Planificateur (tâches + Pomodoro), Communauté (posts et
      commentaires), Messagerie (conversations et messages), Notifications,
      Favoris (`b463b2e`).
- [x] Enregistrement des 5 modules dans les registres et favoris
      activables sur les pages concernées (`6f24f89`).
- [x] Correction Pomodoro : fin de session sans `setState` dans un effet
      (`fd20979`).

| Vérification | Résultat |
|---|---|
| `npm run lint` | ✅ 0 avertissement, 0 erreur |
| `npm run build` | ✅ TypeScript + Vite OK |

## Étape 6c — Démo frontend : tableaux de bord par rôle, cours, notes, examens, assistant (5 décembre 2026)

Commits `38fd659` → `be0ab4f` (7 commits).

- [x] Types et seeds : années académiques, spécialités, chapitres, circuit
      des notes et bibliothèque d’examens (`38fd659`) ; traductions FR/AR
      correspondantes (`8e9d8a9`).
- [x] Layouts par rôle (`StudentLayout`, `TeacherLayout`, `AdminLayout`
      sur `RoleLayout`) et tableaux de bord dédiés
      (`StudentDashboardPage`, `TeacherDashboardPage`,
      `AdminDashboardPage`) ; route `/cours` (`537c5ca`).
- [x] Hiérarchie des cours : onglets années / spécialités, chapitres,
      filtres de ressources (`d315ba4`).
- [x] Bibliothèque d’examens avec filtres et badges de correction ;
      circuit des notes enseignant (brouillon → soumis) → admin (publication)
      → étudiant (publiées uniquement), avec journal d’audit `gradeAudit`
      (`8374d63`).
- [x] Assistant : mots-clés darija et nouveaux sujets ; favoris des clubs
      (`e871ed3`) ; resserrement du type `ModuleCopyKey` aux 17 sections de
      modules (`be0ab4f`).
- [x] `pages/dashboard/RoleDashboardPage.tsx` est **déprécié** : remplacé
      par les trois tableaux de bord par rôle, il n’est plus routé.

| Vérification | Résultat |
|---|---|
| `npm run lint` | ✅ 0 avertissement, 0 erreur |
| `npm run build` | ✅ TypeScript + Vite OK |
| Test navigateur en direct | ⛔ Non effectué pour les lots A/B/C : QA manuelle en attente, voir `docs/testing.md` §3 |

## Étape 6d — Documentation de la démo (5 décembre 2026)

- [x] `docs/architecture.md` : stack, arborescence, routage, couche démo,
      layouts, i18n/RTL, tokens, rôles (démo uniquement), décisions V3.
- [x] `docs/mock-data.md` : 30 collections démo et leurs volumes, clé
      `localStorage`, réinitialisation, règles de notes (exemples),
      remplacement futur par Supabase.
- [x] `docs/testing.md` : commandes exactes, résultats réels (lint 0,
      build OK, aucun test automatisé), checklist de QA manuelle en attente.
- [x] `docs/future-supabase-integration.md` : prérequis P0, tables à
      ajouter, correspondance types démo ↔ base, notes RLS (dont la
      particularité de portée niveau des enseignants pour les annonces),
      buckets Storage à décider, rappel de réinitialisation de l’ancienne
      clé secrète, ordre de bascule.
- [x] Registre `web/src/config/modules.ts` : les 17 modules avec une route
      démo sont marqués `frontend-only` (démo/`localStorage`, pas
      Supabase) avec leur chemin ; commentaire clarifié.
- [x] `docs/ROADMAP.md` §8 : décisions V3 enregistrées, modules
      Communauté / Messagerie / Notifications / Planificateur désormais
      existants en démo, fusion démo `46671a04` documentée.
- [x] `README.md` : état « Étape 6 — modules frontend démo ».
- [x] `web/README.md` : ligne obsolète « Supabase n’est pas encore
      connecté » corrigée (client gardé, clé publishable
      `VITE_SUPABASE_PUBLISHABLE_KEY`).

## Étape 6e — Correctifs post-QA, finalisation et nouveaux modules (5 décembre 2026)

Commits `4d7ee44` → `52ddd43` (7 commits), branche
`feat/frontend-demo-12-modules`, HEAD `52ddd43`.

### Correctifs QA (B1, B2, B3)

- [x] **B1 — connexion démo** (`4d7ee44`) : sélecteur de rôle en session
      locale uniquement, pour rendre les tableaux de bord
      `/espace/etudiant`, `/espace/enseignant` et
      `/espace/administration` utilisables et testables en démo. Ne crée
      aucun compte Supabase et ne doit pas être confondue avec Supabase
      Auth ; les gardes de rôle restent en place.
- [x] **B2 — Planificateur responsive 390 px** (`7c77932`) : cartes du
      planificateur ramenées à la largeur du viewport, plus de
      débordement horizontal à 390 px.
- [x] **B3 — libellé Pomodoro** (`7c77932`) : le bouton affiche
      « Démarrer » à l'arrêt au lieu de « Reprendre » ; le minuteur lui-même
      était déjà fonctionnel.

### Affiche intégrée comme Hero

- [x] Affiche FST Campus fournie par l'utilisateur intégrée comme image
      Hero/Banner de la page d'accueil (`73f2231`) : WebP optimisé
      (1058 px / 89 Ko et 800 px / 63 Ko, contre 1,25 Mo pour le PNG
      source), `srcset`/`sizes`, ratio intrinsèque, textes alternatifs FR
      et AR. Le logo officiel n'est pas remplacé, le design navy/blanc et
      les autres sections sont inchangés.

### Finalisation et nettoyage

- [x] Fonctionnalités partielles finalisées, code mort supprimé, nom du
      projet aligné sur **FSTSBZ Campus** dans l'application et la
      documentation (`bec95e0`).
- [x] Plans préparés : `docs/supabase-integration-plan.md` et
      `docs/android-app-plan.md` (`991f12a`).

### Espaces par matière

- [x] Vue d'ensemble des matières `/matieres` et espace par matière
      `/cours/:subjectId` (`df57639`) : bannière Hero, onglets
      Cours / Examens / Enregistrements, sections repliables
      Cours / TD / TP / Corrigés, chapitres avec progression, sujets
      d'examen liés à la matière et au chapitre, panneau
      « Autres matières ».
- [x] Ressources : catégories TD/TP et lien chapitre ; Documents et
      Examens : métadonnées matière / chapitre / semestre / année et
      filtres correspondants.

### Nouveaux modules et tableaux de bord

- [x] **Notes** (`/modules/notes`) : notes d'étude personnelles, CRUD,
      lien facultatif matière/chapitre (`52ddd43`).
- [x] **Flashcards** (`/modules/flashcards`) : paquets et cartes, mode
      révision avec suivi connu / non connu (`52ddd43`).
- [x] **Calendrier** (`/modules/calendrier`) : vues mois / semaine /
      jour, CRUD des événements manuels, événements dérivés
      (examens, tâches, événements de clubs) (`52ddd43`).
- [x] **Services** (`/modules/services`) : informations administratives,
      exemple de calendrier universitaire, bibliothèque, orientation,
      contacts en placeholders démo visibles, FAQ (`52ddd43`).
- [x] Tableaux de bord par rôle retravaillés en espaces de travail
      quotidiens modulaires (`DashboardWorkspaceWidgets.tsx`) : citation
      du jour, Pomodoro circulaire, tâches, notes, flashcards,
      calendrier, progression, événements à venir.
- [x] Nouvelles collections démo : `studyNotes`, `flashcardDecks`,
      `flashcards`, `calendarEvents` — 29 → **33 collections**,
      17 → **21 modules**, 33 → **39 routes** (+ 404).

| Vérification | Résultat |
|---|---|
| `npm run lint` | ✅ 0 avertissement, 0 erreur (vérifié sur HEAD `737639c`) |
| `npm run build` | ✅ TypeScript + Vite OK (vérifié sur HEAD `737639c`) |
| Vérification navigateur | ✅ QA post-correctifs terminée (voir §6f) : 212 vérifications, B1/B2/B3 confirmés corrigés, 39/39 routes + 404, CRUD 24/24 (collections), 0 erreur console ; 5 débordements 390 px trouvés puis corrigés et vérifiés ; vérification finale ciblée 56 vérifications, 0 régression |

## Étape 6f — QA post-correctifs, débordements 390 px, informations officielles (5–6 décembre 2026)

Commits `74729b1` → `737639c` (4 commits), branche
`feat/frontend-demo-12-modules`, HEAD `737639c`.

### QA post-correctifs

Rapport `~/workspace/fst-campus-qa/QA-REPORT-POST-FIX.md` (212 vérifications,
captures `~/workspace/fst-campus-qa/post-fix/`) :

- [x] **B1, B2, B3 confirmés corrigés** en navigateur réel (connexion démo
      3 rôles avec bannière et gardes, planificateur 390/390, Pomodoro
      « Démarrer » / « Pause » / « Reprendre »).
- [x] **39/39 routes + 404**, CRUD 24/24 (collections)
      (Notes, Flashcards, Calendrier, Services), flux notes de bout en
      bout (enseignant → admin → étudiant, confidentialité vérifiée,
      enseignant sans contrôle de publication), assistant FR/AR/darija,
      favoris, notifications, persistance + réinitialisation, 0 erreur
      console applicative, 0 requête applicative en échec.
- [x] **5 nouveaux bugs de débordement horizontal à 390 px** trouvés
      (1 majeur, 4 moyens), dont 3 pré-existants masqués par la méthode de
      mesure initiale (`window.innerWidth` s'agrandit avec le contenu ;
      référence correcte : `document.documentElement.clientWidth`, confirmée
      en émulation bureau).

### Correctifs débordement (`68b071d`)

- [x] OVF-DASH (majeur, tableaux de bord 605–608 → 375), OVF-COURS
      (417 → 375, dont 7 px résiduels à 768 px), OVF-EXAMS (417 → 375),
      OVF-MSG (443 → 375), OVF-CAL (460 → 375) — tous vérifiés en Chrome
      réel (émulation bureau, `clientWidth`), FR + AR à 390/768/1440, sans
      régression (planificateur B2, accueil, résultats, matières).

### Informations officielles vérifiées (`cf0d149`, `737639c`)

- [x] Bloc contact officiel + liens officiels (Services, Annonces,
      Calendrier, Clubs), valeurs vérifiées par lecture directe le
      6 décembre 2026 (`docs/mock-data.md` §6 : adresse, téléphone
      +216 76 636 260, fax avec étiquette de source, Doyen Krouma
      Abdelmajid, Secrétaire générale Riadh lifi, décret 1645-2012) ;
      email non vérifié omis ; annonces de l'application toujours
      étiquetées démo, aucune ancienne actualité importée.
- [x] LINK-404 : le site univ-k a été restructuré — `/fr/news`,
      `/fr/news/archive` et `/fr/events` renvoient 404 ; actualités
      remplacées par `/fr/categories/1/nouveautes`, événements par le
      calendrier des événements ; archive supprimée (aucun équivalent
      trouvé). Liens officiels : 12/12 actifs, vérifiés par lectures
      directes le 6 décembre 2026.
- [x] Correctif connexion 390 px FR (406 → 375) inclus dans `cf0d149`.

### Vérification finale ciblée (HEAD `cf0d149`, 56 vérifications)

Rapport `~/workspace/fst-campus-qa/post-fix/verify-final/REPORT.md` :

- [x] Correctif connexion confirmé (375/375 FR + AR à 390 px) ;
      blocs officiels OK ; hrefs exacts ; aucune régression OVF ;
      0 erreur console ; lint 0 ; build OK. Le bug LINK-404 trouvé
      pendant cette vérification a été corrigé par `737639c` (voir
      ci-dessus).

## Étape 6g — Mode Démo explicite et refonte du tableau de bord étudiant (6 décembre 2026)

Commits `822c5e7` → `7ccb9ee` (4 commits), branche
`feat/frontend-demo-12-modules`, HEAD `7ccb9ee`.

### Mode Démo explicite (`822c5e7`, `359007e`)

- [x] Plan d’implémentation écrit et commité avant toute modification
      (`docs/demo-mode-plan.md`, `822c5e7`).
- [x] Interrupteur explicite `VITE_DEMO_MODE`
      (`web/src/features/auth/demoMode.ts`) : le Mode Démo n’est actif
      que si `VITE_DEMO_MODE=true` **et** serveur de développement
      (`import.meta.env.DEV`) **et** aucune configuration Supabase
      (`supabaseConfigError === 'missing'`). Un build de production ne
      propose jamais la connexion démo, même construit avec la variable
      activée ; si Supabase est configuré, l’authentification réelle
      prime ; si l’erreur est `secret_key`, la démo n’est pas proposée
      (l’avertissement de clé secrète n’est jamais masqué).
- [x] Utilisateurs fictifs (`web/src/features/auth/demoUsers.ts`) :
      Étudiante Démo (`demo.etudiant@demo.fstsbz-campus`), Enseignant
      Démo (`demo.enseignant@demo.fstsbz-campus`), Administrateur Démo
      (`demo.admin@demo.fstsbz-campus`), avec les 5 permissions admin
      pour le rôle admin ; aucun faux utilisateur Supabase fabriqué
      (`user` reste `null` en Mode Démo). Les noms sont en français
      uniquement (limitation documentée dans le code).
- [x] Chemin d’authentification démo dans `AuthProvider` : la session
      démo ne touche jamais le client Supabase ; une session démo
      enregistrée est effacée quand le Mode Démo est désactivé.
- [x] Gardes : `RequireSupabase` affiche la notice démo
      (`DemoAuthNoticePage`) pour inscription / mot de passe oublié /
      réinitialisation en Mode Démo, `ConfigErrorPage` sinon ;
      `ProtectedRoute` accepte la session démo ; `RoleRoute` limite
      chaque session démo à son propre espace.
- [x] Page compte sécurisée en démo (`AccountPage`) : profil fictif en
      lecture seule (champs désactivés), permissions admin affichées,
      réinitialisation du mot de passe désactivée avec notice démo,
      ligne de vérification d’email masquée.
- [x] Intégration Supabase et authentification réelle **intouchées**
      (`integrations/supabase/*`, `services/announcements.ts`,
      `main.tsx` inchangés) ; aucune migration, aucun contenu, aucune
      règle de sécurité modifiés (diff `supabase/` vide).
- [x] `web/.env.example` documente `VITE_DEMO_MODE` et la règle exacte
      (commenté par défaut).

### Tableau de bord étudiant — layout cible de la maquette (`01eacda`)

Maquette de référence fournie par l’utilisateur (tableau de bord
étudiant, thème clair, sidebar navy) : structure reprise, données de la
maquette **non reprises** (pas de « Jane Doe », pas de
Programmation / Mathématiques / Réseaux / Génie logiciel à 72 % / 65 % /
80 % / 68 %, pas de dates décembre 2025) — toutes les valeurs affichées
viennent du magasin démo existant, avec la logique de date courante.

- [x] Hero avec l’affiche FST Campus (dégradé navy, salutation avec le
      nom du profil démo, bouton « Voir mon profil », badge
      « FSTSBZ Sidi Bouzid »).
- [x] 4 cartes statistiques calculées : 6 matières, prochain examen
      (date du calendrier démo), tâches en cours, progression (% tâches
      terminées + minutes d’étude).
- [x] « Mes matières » : 4 cartes (ordre semestre/code) avec chips
      Cours / TD / TP / Examens / PDF comptées depuis les données démo
      et barre de progression (`subjectCompletion`, « aucune donnée »
      sinon) ; clic → `/cours/:subjectId`.
- [x] Nouveaux widgets (`DashboardWorkspaceWidgets.tsx`) : calendrier
      mensuel compact (mois courant, aujourd’hui surligné, pastilles
      sur les jours avec événements, mois précédent/suivant),
      examens à venir (événements de calendrier de type `exam`, à
      partir d’aujourd’hui), ressources rapides (Notes, Flashcards,
      Ressources PDF, Vidéos tutoriels — liens réels), clubs
      (2 premiers clubs, bascule Rejoindre/Quitter avec compteurs
      de membres ±1, même logique que le module Clubs).
- [x] Sidebar étudiant navy (`RoleLayout`, rôle étudiant uniquement) :
      élément actif bleu, badge « Mode Démo — Données simulées » en bas
      quand une session démo est active ; sidebars enseignant/admin
      inchangées (claires).
- [x] Widgets existants réutilisés (Pomodoro, Tâches, Progression,
      Citation, Notes, Flashcards, Événements à venir, Annonces,
      Accès rapides) ; FR/AR + RTL conservés ; 18 nouvelles clés de
      traduction FR/AR (`dashboards.*`).

### Correctifs B1/B2 du tableau de bord (`7ccb9ee`)

- [x] **B1 — synchronisation inter-instances du magasin démo** :
      chaque `useDemoCollection` gardait son propre état local ;
      `update()` ne rafraîchissait que l’instance appelante, donc la
      carte « Tâches en cours » et le widget « Progression » ne
      voyaient pas une tâche cochée dans « Tâches du jour » sans
      rechargement. `store.ts` publie désormais chaque écriture
      (`subscribeCollection` / notification sur create/update/delete/
      replace/reset) et `useDemoCollection` re-liste à la notification,
      sans toucher l’état de chargement. Le correctif vaut pour toute
      l’application, pas seulement pour le tableau de bord.
- [x] **B2 — titres de tâches invisibles à 1440 px** : la ligne
      mono-ligne (`truncate` + bloc matière·date `shrink-0`) écrasait
      le titre à 0 px dans la colonne étroite. La ligne est désormais
      sur deux lignes (case + titre enveloppé, matière·date dessous).

| Vérification | Résultat |
|---|---|
| `npm run lint` (HEAD `7ccb9ee`) | ✅ 0 avertissement, 0 erreur |
| `npm run build` (HEAD `7ccb9ee`) | ✅ TypeScript + Vite OK |
| QA Mode Démo (5 scénarios) | ✅ Tous PASS, 0 bug (voir `docs/testing.md` §6) |
| QA tableau de bord étudiant | ✅ 14/15 PASS ; B1/B2 trouvés puis corrigés (voir `docs/testing.md` §7) |
| Re-vérification B1/B2 | ✅ 11/11 PASS, 0 bug restant (voir `docs/testing.md` §7) |

## Ce qui n’est pas encore fait

- Opérations Supabase suspendues par décision : aucune migration, aucune table,
  aucun compte et aucun réglage de sécurité n’a été modifié.
- Les 10 tables prévues ne sont donc pas disponibles (elles répondraient
  `HTTP 404` / `PGRST205`).
- Aucun compte réel créé ; aucun administrateur amorcé.
- Aucun test d’authentification de bout en bout avec un email confirmé.
- Aucun module métier branché sur Supabase : les 21 modules existent
  uniquement en version démo frontend (`localStorage`,
  données fictives). Aucune table métier, aucune RLS active, aucun compte
  réel.
- Les tableaux de bord par rôle sont des tableaux de bord démo avec modules
  `frontend-only`, pas des modules branchés sur Supabase.
- Vérification navigateur terminée : QA post-correctifs
  (`~/workspace/fst-campus-qa/QA-REPORT-POST-FIX.md`, 212 vérifications),
  correctifs des 5 débordements 390 px vérifiés en Chrome réel, et
  vérification finale ciblée des informations officielles et du correctif
  connexion (`~/workspace/fst-campus-qa/post-fix/verify-final/REPORT.md`,
  56 vérifications). Rapports et captures conservés sous
  `~/workspace/fst-campus-qa/` (originaux, post-correctifs, vérification
  finale).
- Aucun test automatisé n’existe dans le projet.
- Aucun projet Android.
- Aucune donnée officielle inventée.
- Affiche FST Campus intégrée comme image Hero de l'accueil (WebP
  optimisé) ; aucun logo officiel intégré (le logo existant n'a pas été
  remplacé), aucun PDF ni plan de campus intégré.
- 36 commits sur la branche locale `feat/frontend-demo-12-modules`
  (base `6046ac97`, HEAD `7ccb9ee`) ; rien n’a été poussé vers GitHub,
  rien n’a été fusionné dans `main`.
- QA navigateur Mode Démo et tableau de bord étudiant terminées le
  6 décembre 2026 (voir `docs/testing.md` §6–§7) : 0 bug restant dans
  ces périmètres.
- L’ancienne clé secrète doit toujours être réinitialisée manuellement dans le
  tableau de bord Supabase, puis retirée de `web/.env.local`.

## Prochaine étape

1. Faire valider le rapport final par l’utilisateur (lots post-QA,
   Mode Démo et tableau de bord étudiant terminés : correctifs, nouveaux
   modules, informations officielles vérifiées, QA navigateur complète —
   voir §6f–§6g).
2. Ne reprendre les opérations Supabase (migrations, comptes, RLS active)
   que sur autorisation explicite.
3. Après autorisation seulement : appliquer les migrations, créer le premier
   administrateur et tester l’authentification réelle (voir
   `docs/future-supabase-integration.md`).
4. Basculer ensuite les modules un par un de la démo vers Supabase, en
   commençant par Annonces, avec la définition de « terminé » de la feuille
   de route.
