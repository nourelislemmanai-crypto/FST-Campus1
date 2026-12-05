# FSTSBZ Campus — application web

Application web React + Vite + TypeScript + Tailwind CSS + React Router.

## Développement

```bash
npm install
npm run dev
```

Le site est disponible sur **http://localhost:5173**.

## Vérifications

```bash
npm run build      # TypeScript + build Vite
npm run preview    # prévisualisation du build
```

## Configuration

La configuration Tailwind se trouve dans `src/index.css` (Tailwind CSS v4).
La configuration Vite est dans `vite.config.ts`.

Le client Supabase est gardé par `supabaseConfigError`
(`src/integrations/supabase/env.ts`) : si la clé publishable est absente ou
ressemble à une clé secrète, l’application affiche un écran de configuration
et ne tente aucune connexion. Les variables d’environnement sont placées
dans `.env.local` (ignoré par Git) :

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Voir le `README.md` à la racine du dépôt pour la documentation complète.
