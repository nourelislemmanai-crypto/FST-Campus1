# FSTSBZ Campus

Plateforme numérique de la communauté universitaire de la **FST Sidi Bouzid** :
site web, application Android native et backend Supabase partagé.

> **État actuel : Étape 6 — modules frontend démo.**
> Les 21 modules existent en version démo
> (routes `/modules/*`, données fictives en `localStorage`, 33 collections,
> 39 routes + 404), plus les routes réelles Annonces (`/annonces`,
> `/espace/enseignant/annonces`, `/espace/administration/annonces`),
> les espaces par matière (`/matieres`, `/cours/:subjectId`) et les
> tableaux de bord par rôle en espaces de travail modulaires. L'affiche
> FST Campus est intégrée comme image Hero de l'accueil.
> **Tout est démo uniquement** : aucun module métier n’est branché sur
> Supabase, aucune migration n’est appliquée, aucune donnée officielle
> n’est inventée ou publiée. Les opérations base de données restent
> suspendues. QA post-correctifs terminée le 6 décembre 2026 :
> B1/B2/B3 confirmés corrigés, 39 routes + 404, CRUD 24/24 (collections), 0 erreur
> console ; 5 débordements 390 px corrigés et vérifiés ; 12 liens
> officiels vérifiés actifs. Mode Démo explicite (`VITE_DEMO_MODE`,
> serveur de développement uniquement, jamais en production) :
> connexion démo pour les 3 rôles, profils fictifs, page compte en
> lecture seule. Tableau de bord étudiant refondu selon la maquette de
> référence (Hero affiche, 4 statistiques, cartes matières, calendrier
> mensuel, examens à venir, clubs). QA Mode Démo (5 scénarios) et QA
> tableau de bord (15 vérifications, 2 bugs corrigés et re-vérifiés)
> terminées le 6 décembre 2026 : 0 bug restant. Voir
> [`docs/demo-mode-plan.md`](docs/demo-mode-plan.md),
> [`docs/ROADMAP.md`](docs/ROADMAP.md),
> [`docs/architecture.md`](docs/architecture.md),
> [`docs/mock-data.md`](docs/mock-data.md) et
> [`docs/testing.md`](docs/testing.md).

## Stack technique

| Partie | Technologies |
|---|---|
| Web | React, Vite, TypeScript, Tailwind CSS, React Router |
| Android | Java natif + XML (Android Studio), sans WebView ni Capacitor |
| Backend | Supabase : PostgreSQL, Auth, Storage, Realtime, RLS |
| Versionnage | Git + GitHub |

## Structure du dépôt

```text
fst-campus/
├── web/                  # Application React + Vite + TypeScript
│   └── src/
│       ├── components/   # Composants réutilisables (UI + layout)
│       ├── layouts/      # Layouts Public / Student / Teacher / Admin
│       ├── pages/        # Pages par rôle
│       ├── features/     # Modules métier + i18n
│       ├── hooks/
│       ├── services/
│       ├── integrations/
│       ├── types/
│       └── utils/
├── android/              # Application Android native (Java + XML)
├── supabase/             # Migrations, seed, fonctions, configuration
├── docs/                 # Documentation technique
├── README.md
└── DEVELOPMENT_PROGRESS.md
```

## Prérequis

- Node.js 20+ (testé avec Node.js 26)
- npm 10+ (testé avec npm 11)
- Git
- Android Studio + SDK Android (pour l’application mobile, plus tard)

## Lancer le site web

1. Copier `web/.env.example` vers `web/.env.local` et renseigner :

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

2. Installer et démarrer :

```bash
cd "/Users/macbook/Documents/Default Project/fst-campus/web"
npm install
npm run dev
```

Ouvrir ensuite : **http://localhost:5173**

Si la clé publishable est absente ou ressemble à une clé secrète, l’application
affiche un écran de configuration et ne tente aucune connexion Supabase.

### Mode Démo (sans Supabase)

Pour explorer l’application localement sans projet Supabase :

```bash
cd web
VITE_DEMO_MODE=true npm run dev
```

Ouvrir ensuite : **http://localhost:5173**, puis « Connexion démo » et
choisir un rôle (Étudiant, Enseignant, Administrateur). Le Mode Démo
n’est actif que si **les trois conditions** sont réunies : la variable
`VITE_DEMO_MODE=true`, le serveur de développement (`import.meta.env.DEV`)
et aucune configuration Supabase (`supabaseConfigError === 'missing'`).
Un build de production ne propose donc jamais la connexion démo, même
construit avec la variable activée. En Mode Démo, l’authentification
réelle est remplacée par des profils fictifs clairement identifiés
(`demo.etudiant@demo.fstsbz-campus`, `demo.enseignant@…`,
`demo.admin@…`) ; les actions démo n’écrivent que dans le magasin local
(`localStorage`, clé `fst-campus-demo-db-v2` — v1 → v2 en Phase 0,
6 décembre 2026 : le changement de clé efface les données démo locales
existantes au premier chargement). L’inscription, la
réinitialisation du mot de passe et la modification du profil affichent
une notice « indisponible en démo » au lieu d’un formulaire réel. Voir
[`docs/demo-mode-plan.md`](docs/demo-mode-plan.md).

### Vérifier le build de production

```bash
cd "/Users/macbook/Documents/Default Project/fst-campus/web"
npm run lint
npm run build
npm run preview
```

## Palette temporaire

| Couleur | Valeur |
|---|---|
| Navy | `#173B67` |
| Blue | `#2879C8` |
| Teal | `#20A68A` |
| Fond clair | `#F2F5F9` |
| Blanc | `#FFFFFF` |
| Accent orange | `#F59E0B` |

Les polices prévues sont **Inter** (français) et **Cairo** (arabe, RTL).

## Design system et langues

- Design system dans `web/src/components/ui/` (boutons, cartes, badges,
  titres de section, conteneurs, icônes).
- Layout public dans `web/src/layouts/PublicLayout.tsx`.
- Traductions dans `web/src/features/i18n/translations.ts`.
- Bascule FR / AR mémorisée dans `localStorage`.
- Le sens du document (`ltr` / `rtl`), la police et les métadonnées sont mis à
  jour automatiquement.
- Tests responsive effectués à 1440 px et 390 px, en français et en arabe.

## Configuration Supabase

Le projet Supabase est relié côté client via `@supabase/supabase-js` :

- `web/src/integrations/supabase/env.ts` : lecture et validation des variables.
- `web/src/integrations/supabase/client.ts` : client navigateur.
- `web/src/types/database.ts` : types du schéma.

Variables attendues dans `web/.env.local` (fichier ignoré par Git) :

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

- Seule une clé **publishable** (`sb_publishable_...`) ou **anon** peut être
  utilisée dans le navigateur.
- Une clé **secrète** (`sb_secret_...`) ou un JWT `service_role` est refusé par
  le client et ne doit jamais être préfixé par `VITE_`.
- Si une clé secrète a été exposée, la réinitialiser dans le tableau de bord.

### Migrations

Les migrations sont dans `supabase/migrations/` et doivent être exécutées dans
l’ordre :

1. `20261204000100_stage5_initial_schema.sql`
2. `20261204000200_stage5_rls_policies.sql`

Voir `supabase/README.md` pour les commandes, les vérifications RLS et
l’amorçage manuel du premier administrateur.

## Authentification et rôles

| Route | Accès |
|---|---|
| `/auth/login` | Public |
| `/auth/register` | Public — étudiant ou enseignant uniquement |
| `/auth/forgot-password` | Public |
| `/auth/reset-password` | Public (lien email) |
| `/compte` | Utilisateur connecté |
| `/espace/etudiant` | Rôle `student` |
| `/espace/enseignant` | Rôle `teacher` |
| `/espace/administration` | Rôle `admin` |
| `/acces-refuse` | Page 403 |

- La session est persistée et rafraîchie automatiquement.
- Les routes protégées redirigent vers la connexion en conservant la destination.
- Les gardes de rôle sont doublées par les politiques RLS côté PostgreSQL.
- Le rôle `admin` ne peut pas être demandé depuis l’inscription publique ; il est
  attribué manuellement par SQL après validation.
- Les erreurs Supabase sont converties en clés de traduction FR/AR ; aucun
  message brut du fournisseur n’est affiché.

En **Mode Démo** (voir ci-dessus), `/auth/login` propose une connexion
démo à 3 rôles au lieu du formulaire réel ; `/auth/register`,
`/auth/forgot-password` et `/auth/reset-password` affichent une notice
d’indisponibilité ; `/compte` est accessible en lecture seule avec le
profil fictif du rôle choisi.

## Feuille de route des modules

La proposition d’ordre de construction, les dépendances, les pages, les
composants et les entités de base de données sont documentés dans
[`docs/ROADMAP.md`](docs/ROADMAP.md).

Les 21 modules existent en version **démo frontend uniquement**
(routes `/modules/*`, données fictives en `localStorage`) ; aucun n’est
branché sur Supabase. Les 4 modules les plus récents sont Notes,
Flashcards, Calendrier et Services aux étudiants ; les tableaux de bord
par rôle affichent les modules démo avec leur statut. Voir
[`docs/architecture.md`](docs/architecture.md) et
[`docs/mock-data.md`](docs/mock-data.md).

## Règles du projet

- Ne pas inventer de données officielles (horaires, salles, notes, examens).
- Les spécialités, matières, coefficients et règles de calcul restent
  configurables.
- La sécurité des notes et des données privées repose sur les politiques RLS
  de Supabase.
- L’application Android sera native (Java + XML), connectée au même backend.
