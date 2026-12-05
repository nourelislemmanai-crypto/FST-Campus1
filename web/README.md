# FST Campus — application web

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

Supabase n’est pas encore connecté. Les futures variables d’environnement
seront placées dans `.env.local` (ignoré par Git) :

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Voir le `README.md` à la racine du dépôt pour la documentation complète.
