# Suivi du développement — FST Campus

Dernière mise à jour : 4 décembre 2026

## Avancement global

| Étape | Statut | Détail |
|---|---|---|
| 1. Recherche et architecture | ✅ Terminée | Comparaison Moodle / Discourse / Frappe Education + architecture proposée |
| 2. Vérification de l’environnement | ✅ Terminée | Node, npm, Git, Java, Android Studio, SDK, VS Code vérifiés |
| 3. Initialisation du projet | ✅ Terminée | Structure, Vite + React + TS, Tailwind, React Router, Git, documentation |
| 4. Socle UI | ✅ Terminée | Design system, layouts, accueil, navigation responsive, FR/AR + RTL |
| 5. Supabase | 🟡 Préparée | Schéma, RLS, auth et clé publishable prêts ; migrations à appliquer |
| 6. Modules principaux | ⏳ En attente | Développement progressif module par module |
| 7. Tests | ⏳ En attente | Auth, rôles, permissions, uploads, responsive |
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

## Ce qui n’est pas encore fait

- Migrations non appliquées au projet Supabase : les 10 tables répondent
  encore `HTTP 404` (`PGRST205`).
- Aucun compte réel créé ; aucun administrateur amorcé.
- Aucun test d’authentification de bout en bout avec un email confirmé.
- Aucun module académique, note, examen ou communauté.
- Les tableaux de bord sont des squelettes d’authentification, pas des modules
  métier.
- Aucun projet Android.
- Aucune donnée officielle inventée.
- Aucun logo officiel, PDF ou plan de campus intégré.
- Aucun commit Git créé : l’identité Git (`user.name` / `user.email`) n’est
  toujours pas configurée sur ce Mac.

## Prochaine étape

1. Appliquer les deux migrations dans le tableau de bord Supabase.
2. Réinitialiser l’ancienne clé secrète et supprimer
   `SUPABASE_SECRET_KEY_ROTATE_ME` de `web/.env.local`.
3. Créer le premier administrateur via **Authentication → Users**, puis le
   promouvoir avec le SQL documenté dans `supabase/README.md`.
4. Configurer les URLs de redirection Auth.
5. Tester inscription, confirmation email, connexion, réinitialisation et
   gardes de rôles avec un compte réel contrôlé.
6. Seulement ensuite, démarrer l’étape 6 (modules métier).
