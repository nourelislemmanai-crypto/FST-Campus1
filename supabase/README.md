# Supabase — FST Campus

Ce dossier contient le schéma versionné de l’étape 5. Les migrations sont
prêtes, mais **elles ne sont pas encore appliquées** au projet Supabase tant
qu’aucune migration n’a été exécutée dans le tableau de bord ou avec le CLI.

## Fichiers

| Fichier | Rôle |
|---|---|
| `migrations/20261204000100_stage5_initial_schema.sql` | Types, tables, index, fonctions et triggers |
| `migrations/20261204000200_stage5_rls_policies.sql` | RLS, politiques, privilèges et permissions de fonctions |

Les migrations doivent être exécutées **dans cet ordre**, chacune en une seule
transaction (elles contiennent déjà `begin;` / `commit;`).

## Clés et secrets

- La clé **publishable** (`sb_publishable_...`) ou une ancienne clé **anon**
  peut être utilisée dans `web/.env.local` sous
  `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Une clé **secrète** (`sb_secret_...`) ou un JWT `service_role` ne doit
  **jamais** être placé dans une variable `VITE_`, dans le web, dans Android ou
  dans Git.
- Si une clé secrète a déjà été chargée par un navigateur, réinitialisez-la
  depuis **Project Settings → API**.
- Le client web refuse de démarrer si la valeur fournie ressemble à une clé
  secrète et affiche un écran de configuration à la place.

## Appliquer les migrations

### Option A — SQL Editor du tableau de bord

1. Ouvrir le projet Supabase.
2. Aller dans **SQL Editor**.
3. Coller le contenu de
   `20261204000100_stage5_initial_schema.sql`, puis exécuter.
4. Coller le contenu de
   `20261204000200_stage5_rls_policies.sql`, puis exécuter.
5. Vérifier avec les requêtes de contrôle ci-dessous.

### Option B — CLI Supabase

```bash
npx supabase init          # seulement si supabase/config.toml n’existe pas
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
npx supabase db push
```

Le CLI n’est pas installé globalement sur cette machine ; `npx` suffit.

## Vérifications après migration

```sql
-- Les 10 tables doivent exister et avoir rowsecurity = true.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- Les politiques RLS doivent être présentes.
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- Les helpers doivent être SECURITY DEFINER.
select proname, prosecdef
from pg_proc
join pg_namespace on pg_namespace.oid = pg_proc.pronamespace
where nspname = 'public'
  and proname in (
    'current_user_role',
    'is_admin',
    'has_admin_permission',
    'current_user_department_id',
    'current_user_level_id'
  );
```

## Comptes créés avant les migrations

Le trigger `handle_new_user()` ne peut créer les profils que s’il existe déjà.
Il est donc recommandé d’appliquer les migrations **avant** toute inscription
réelle. Si des comptes ont déjà été créés dans **Authentication → Users**,
exécuter ce backfill après les migrations :

```sql
with candidates as (
  select u.id,
         case u.raw_user_meta_data ->> 'role'
           when 'teacher' then 'teacher'::public.user_role
           else 'student'::public.user_role
         end as role,
         coalesce(
           nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''),
           split_part(coalesce(u.email, ''), '@', 1)
         ) as raw_name,
         coalesce(u.email, u.id::text || '@placeholder.invalid') as email,
         case u.raw_user_meta_data ->> 'preferred_language'
           when 'ar' then 'ar'::public.preferred_language
           else 'fr'::public.preferred_language
         end as preferred_language
  from auth.users u
  left join public.profiles p on p.id = u.id
  where p.id is null
)
insert into public.profiles (id, role, full_name, email, preferred_language)
select id,
       role,
       case
         when char_length(raw_name) between 2 and 120 then raw_name
         else 'Membre FST'
       end,
       email,
       preferred_language
from candidates;

insert into public.student_profiles (user_id)
select id from public.profiles where role = 'student'
on conflict (user_id) do nothing;

insert into public.teacher_profiles (user_id)
select id from public.profiles where role = 'teacher'
on conflict (user_id) do nothing;
```

## Amorcer le premier administrateur

L’inscription publique ne peut créer que des comptes `student` ou `teacher`.
Le rôle `admin` n’est jamais attribuable depuis le formulaire public.

1. Créer le compte dans **Authentication → Users → Add user** (avec un email
   réel contrôlé par l’établissement).
2. Exécuter dans le SQL Editor, en remplaçant les valeurs entre chevrons :

```sql
-- Promouvoir le compte existant.
update public.profiles
set role = 'admin',
    is_active = true
where lower(email) = lower('<ADMIN_EMAIL>');

-- Fiche administrateur.
insert into public.admin_profiles (user_id, function_title)
select id, '<FONCTION_ADMIN>'
from public.profiles
where lower(email) = lower('<ADMIN_EMAIL>')
on conflict (user_id) do update
set function_title = excluded.function_title;

-- Accorder explicitement les permissions nécessaires.
insert into public.admin_permissions (user_id, permission)
select p.id, perm.permission
from public.profiles p
cross join unnest(enum_range(null::public.admin_permission)) as perm(permission)
where lower(p.email) = lower('<ADMIN_EMAIL>')
on conflict (user_id, permission) do nothing;
```

Ne pas accorder toutes les permissions par défaut sans validation : adapter la
liste des `permission` aux responsabilités réelles de la personne.

### Retirer les droits d’un administrateur

```sql
update public.profiles
set role = 'student'
where lower(email) = lower('<ADMIN_EMAIL>');

delete from public.admin_permissions
where user_id = (
  select id from public.profiles where lower(email) = lower('<ADMIN_EMAIL>')
);

delete from public.admin_profiles
where user_id = (
  select id from public.profiles where lower(email) = lower('<ADMIN_EMAIL>')
);
```

## Authentification

Dans **Authentication → URL Configuration** :

- **Site URL** : l’URL de production du site.
- **Redirect URLs** : ajouter au minimum
  - `http://localhost:5173/auth/login`
  - `http://localhost:5173/auth/reset-password`
  - les mêmes chemins sur le domaine de production.

La confirmation d’email est activée sur le projet. Après inscription, l’app
affiche un message « vérifiez votre email » tant que la session n’est pas créée.

## Modèle de données

| Table | Clé primaire | Relations principales |
|---|---|---|
| `profiles` | `id` → `auth.users.id` | Table centrale des comptes |
| `student_profiles` | `user_id` → `profiles.id` | `department_id`, `level_id`, `group_id` |
| `teacher_profiles` | `user_id` → `profiles.id` | `department_id` |
| `admin_profiles` | `user_id` → `profiles.id` | Fiche et intitulé de fonction |
| `admin_permissions` | `id` | `user_id` → `profiles.id`, `granted_by` |
| `academic_departments` | `id` | Départements bilingues |
| `academic_levels` | `id` | Niveaux ordonnés par `rank` |
| `academic_groups` | `id` | `department_id` + `level_id` |
| `academic_announcements` | `id` | `created_by`, département et niveau facultatifs |
| `notifications` | `id` | `user_id` → `profiles.id` |

Aucune donnée académique officielle, aucun utilisateur factice et aucun seed ne
sont fournis.

## RLS en résumé

- Chaque utilisateur lit et modifie son propre profil ; les champs sensibles
  (`role`, `is_active`, email, date de création) sont protégés par trigger.
- Les administrateurs ne peuvent pas modifier leur propre rôle.
- Les données académiques d’un étudiant et les données officielles d’un
  enseignant sont modifiables uniquement par les administrateurs autorisés.
- Les annonces publiées sont visibles selon l’audience, le département et le
  niveau ; les brouillons restent réservés aux administrateurs.
- Les notifications sont privées ; seul le statut de lecture est modifiable par
  leur destinataire.
- Les droits sont vérifiés dans PostgreSQL via des helpers `SECURITY DEFINER`,
  pas uniquement dans React.
