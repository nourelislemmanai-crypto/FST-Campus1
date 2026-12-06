# FSTSBZ Campus — Demo Mode implementation plan

Last update: 6 December 2026. Branch `feat/frontend-demo-12-modules`.
Status: **plan only** — no code changed yet. This document is committed
before implementation so the approach is reviewed first.

## 1. Problem

Demo login exists today, but its availability is **implicit**: whenever
Supabase is not configured (`supabaseConfigError !== null`), `/auth/login`
offers the demo login — including in a production build deployed without
environment variables. There is no explicit switch, so "no Supabase
configured" and "demo mode" are the same thing. The task is to make Demo
Mode explicit, isolated, and impossible to activate accidentally in
production.

What is **already fixed** (do not re-fix, build on it):

- `web/src/main.tsx` always renders `<App/>`; it never renders
  `ConfigErrorPage` at startup.
- `web/src/routes/RequireSupabase.tsx` gates only the auth flows
  (register, forgot-password, reset-password) with `ConfigErrorPage`.
- `web/src/features/auth/AuthProvider.tsx` never touches the throwing
  Supabase Proxy when unconfigured (`authUnavailable`), and
  `web/src/features/auth/demoSession.ts` stores a demo role in
  `localStorage` (`fst-campus-demo-session`).
- `web/src/pages/auth/LoginPage.tsx` already offers the demo login, and
  `web/src/routes/RoleRoute.tsx` already unlocks exactly one role space
  per demo session, refusing a wrong role.
- `web/src/layouts/RoleLayout.tsx` already shows a "Démo" banner, and
  every demo module page already shows a demo disclaimer.

## 2. The switch (production safety rule)

New module `web/src/features/auth/demoMode.ts`:

```ts
import { supabaseConfigError } from '../../integrations/supabase/env'

export const demoModeEnabled =
  import.meta.env.VITE_DEMO_MODE === 'true' &&
  import.meta.env.DEV &&
  supabaseConfigError === 'missing'
```

Demo Mode is active only when **all three** hold:

1. `VITE_DEMO_MODE === 'true'` — explicit opt-in. Set it in
   `web/.env.local` or in the shell when starting the dev server.
   Vite inlines env values at build/dev-server start; changing the file
   requires restarting `vite dev`.
2. `import.meta.env.DEV` — dev server only. `vite build` bakes
   `DEV === false` into the bundle, so **a production build can never
   offer Demo Mode, even if it was built with the flag set**. This closes
   the "flag left on, then deployed" accident vector.
3. `supabaseConfigError === 'missing'` — no Supabase URL/publishable key
   at all. If Supabase **is** configured, real auth wins and demo is
   never offered. If the error is `'secret_key'` (a secret key was
   supplied), demo is **not** offered either: the `ConfigErrorPage`
   secret-key warning must never be masked by demo mode.

Consequences (to document in `web/.env.example` and `docs/testing.md`):

| Situation | Behaviour |
|---|---|
| `vite dev` + `VITE_DEMO_MODE=true`, no Supabase vars | **Demo Mode**: demo login on `/auth/login`, mock profiles, local demo data |
| `vite dev`, no flag, no Supabase vars | No demo login; auth routes show `ConfigErrorPage` (as today) |
| `vite dev` + flag + Supabase configured | Real auth; demo never offered |
| `vite build` / `vite preview`, flag or not, vars or not | **Never Demo Mode**; auth routes show `ConfigErrorPage` or the real forms |
| Deployed production build | **Never Demo Mode**, by construction |

Local demo command: `VITE_DEMO_MODE=true npm run dev`
→ `http://localhost:5173`. `npm run preview` is for production-safety
verification, not for demo testing.

## 3. Mock user/profile data

New module `web/src/features/auth/demoUsers.ts`:

- `DEMO_USERS: Record<UserRole, Profile>` — one mock `Profile` per role,
  using the real `Profile` type from `types/database.ts`:
  - student: id `demo-student`, "Étudiante Démo",
    `demo.etudiant@demo.fstsbz-campus`
  - teacher: id `demo-teacher`, "Enseignant Démo",
    `demo.enseignant@demo.fstsbz-campus`
  - admin: id `demo-admin`, "Administrateur Démo",
    `demo.admin@demo.fstsbz-campus`
  - All: `phone: null`, `preferred_language: 'fr'`,
    `avatar_url: null`, `is_active: true`, fixed fictional
    `created_at`/`updated_at`. Names are French-only (same known
    limitation as the other demo personas).
  - The `@demo.fstsbz-campus` domain is not a real domain on purpose:
    these addresses can never be mistaken for real accounts.
- `DEMO_ADMIN_PERMISSIONS: AdminPermissionName[]` — all five
  permissions, shown on the demo admin account page as demo data.
- No mock `User` (Supabase Auth user) is fabricated: `user` stays `null`
  in Demo Mode. Only the profile is mocked, and it is labelled "Démo"
  everywhere it appears (banner, account page, login).

## 4. AuthProvider demo path

`web/src/features/auth/AuthProvider.tsx` (real auth untouched):

- Keep `authUnavailable = supabaseConfigError !== null` exactly as is:
  it guards the throwing Proxy for every real auth call.
- Add `demoActive = demoModeEnabled`. The demo session state is
  initialised **only** when `demoActive`; `signInDemo` is a no-op
  otherwise.
- Stale-session hygiene: when `!demoActive`, any demo session stored in
  `localStorage` (e.g. left over from the old implicit-demo behaviour)
  is cleared at provider start, so it can never unlock anything.
- Context `profile` becomes the mock profile when `demoActive` and a
  demo session exists (`DEMO_USERS[demoSession.role]`); `role` derives
  from it. Real profile loading, `getSession`, `onAuthStateChange`,
  `signIn`, `signUp`, `signOut`, password reset/update and
  `refreshProfile` are unchanged.
- `signOut` already clears the demo session; keep that.

## 5. Guards and routes

- `web/src/routes/RequireSupabase.tsx` (register, forgot-password,
  reset-password): if `demoModeEnabled`, render a demo notice page
  instead of the real forms (new `pages/auth/DemoAuthNoticePage.tsx`,
  using the existing `AuthShell`): creating a real account or resetting
  a password needs Supabase and does not exist in Demo Mode, with links
  to the demo login and to `/modules`. If `supabaseConfigError ===
  'secret_key'`, always render `ConfigErrorPage` (never masked).
  Otherwise unchanged.
- `web/src/routes/ProtectedRoute.tsx` (`/compte`): also accept a demo
  session (`!session && !demoSession` → redirect to `/auth/login`).
  Without a demo session, `/compte` still redirects to login.
- `web/src/routes/RoleRoute.tsx`: logic unchanged — the demo-session
  branch stays, but a demo session can now only exist when
  `demoModeEnabled` (guaranteed by the provider). Update its comment.
- `web/src/pages/auth/LoginPage.tsx`: `demoAvailable =
  demoModeEnabled`. When demo is off and Supabase is unconfigured,
  render `ConfigErrorPage` (instead of the demo login or the real form).
  The demo login UI itself is unchanged.
- `web/src/pages/account/AccountPage.tsx` (becomes reachable in Demo
  Mode via `ProtectedRoute`, so every Supabase touch must be guarded):
  - Profile form: read-only in Demo Mode (fields disabled, save never
    calls Supabase), with a demo note. Never pretend a save persisted.
  - Admin permissions: skip the `admin_permissions` query in Demo Mode;
    show `DEMO_ADMIN_PERMISSIONS` as demo data.
  - Password reset: disabled in Demo Mode, with a demo note (it needs a
    real Supabase account).
  - Email-verification row/notice: hidden in Demo Mode (there is no real
    email to verify). A demo banner is shown at the top of the page.
- `web/src/pages/public/HomePage.tsx`: verify the signed-in call-to-
  action; treat a demo session like a signed-in session for the
  "Mon espace" link only if the current code does not already do so.
- `web/src/components/layout/Header.tsx` and
  `web/src/layouts/RoleLayout.tsx`: no logic change — with the mock
  profile, the header shows the demo first name and the existing "Démo"
  banner stays. Verify during testing.
- `web/src/features/auth/demoSession.ts`: comments only — the storage
  functions stay pure; gating lives in the provider.
- `web/src/features/auth/index.ts`: export `demoModeEnabled` (and
  `DEMO_USERS` type access stays internal to the auth feature).

## 6. What does NOT change

- `web/src/integrations/supabase/env.ts` and `client.ts`: untouched.
  The secret-key refusal stays exactly as is.
- `web/src/services/announcements.ts`: untouched (guarded; currently has
  no page consumers — pages use the local demo collection).
- `web/src/main.tsx`, `web/src/App.tsx` (except the demo-login comment),
  `web/src/features/demo/*`, demo store/seed, UI, routing, FR/AR + RTL,
  responsive behaviour: untouched. No new dependencies, no redesign.
- No Supabase change at all: no schemas, migrations, contents, or
  Security Rules. `git diff --stat 6046ac97..HEAD -- supabase/` must
  stay empty.

## 7. New i18n copy (FR + AR)

Extend the `demo` block in `web/src/features/i18n/authTranslations.ts`
(type + FR + AR):

- `noRealAuthTitle` / `noRealAuthText` — creating an account or
  resetting a password is unavailable in Demo Mode; use the demo login.
- `profileReadOnly` — the demo profile is fictional, not editable, and
  saved nowhere.
- `noPasswordReset` — password reset needs a real Supabase account and
  is disabled in Demo Mode.

Existing demo copy (`title`, `text`, `chooseRole`, `note`, `banner`,
`enter`) is reused unchanged.

## 8. Files to modify

| File | Change |
|---|---|
| `docs/demo-mode-plan.md` (this file) | New — plan, committed first |
| `web/src/features/auth/demoMode.ts` | New — the switch |
| `web/src/features/auth/demoUsers.ts` | New — mock profiles + admin permissions |
| `web/src/features/auth/AuthProvider.tsx` | Demo path: mock profile, gated `signInDemo`, stale-session clear |
| `web/src/features/auth/demoSession.ts` | Comments only |
| `web/src/features/auth/index.ts` | Export `demoModeEnabled` |
| `web/src/routes/RequireSupabase.tsx` | Demo notice in Demo Mode; never mask `secret_key` |
| `web/src/routes/ProtectedRoute.tsx` | Accept demo session |
| `web/src/routes/RoleRoute.tsx` | Comment only |
| `web/src/pages/auth/LoginPage.tsx` | `demoAvailable = demoModeEnabled`; `ConfigErrorPage` when demo off + unconfigured |
| `web/src/pages/auth/DemoAuthNoticePage.tsx` | New — notice for register/forgot/reset in Demo Mode |
| `web/src/pages/account/AccountPage.tsx` | Demo-safe: read-only profile, demo permissions, no password reset |
| `web/src/pages/public/HomePage.tsx` | Verify only — demo-aware CTA if needed |
| `web/src/features/i18n/authTranslations.ts` | 3 new demo keys, type + FR + AR |
| `web/src/config/modules.ts` | Comment only |
| `web/.env.example` | Document `VITE_DEMO_MODE` + the exact rule |
| `README.md`, `DEVELOPMENT_PROGRESS.md`, `docs/architecture.md`, `docs/mock-data.md`, `docs/testing.md` | Document Demo Mode after implementation |

## 9. Verification (all actually executed, no invented verdicts)

1. `npm run lint` — 0 warnings/errors. `npm run build` — tsc + Vite pass.
2. **Demo Mode** (no Supabase env vars): `VITE_DEMO_MODE=true npm run
   dev` on port 5173, real headless Chrome via CDP (scripts in
   `~/workspace/fst-campus-qa/`): home, `/auth/login` demo login for
   each of the 3 roles, role dashboards, `/compte` (mock profile),
   `/auth/register` (demo notice), wrong-role → `/acces-refuse`,
   FR + AR, 390 px and 1440 px, console errors. Evidence + short
   report under `~/workspace/fst-campus-qa/demo-mode/`.
3. **Real mode intact**: build with dummy-but-well-formed Supabase env
   vars (publishable-key format, never a secret key), `vite preview`,
   browser check that the app takes the real path (real login form, no
   demo login, no `ConfigErrorPage`). Also dev server with flag ON +
   dummy Supabase vars: demo NOT offered (real auth precedence).
4. **Production safety**: build with `VITE_DEMO_MODE=true`, `vite
   preview`, no Supabase vars: confirm NO demo login is offered
   (`ConfigErrorPage` on `/auth/login`).
5. Honest caveat: full real-auth verification needs a real Supabase
   project, which is out of scope here; the dummy-key checks only prove
   the app takes the real path and does not crash.

## 10. Known limitations (to confirm during verification)

- Demo Mode works on the dev server only, by design — `vite preview`
  never offers it.
- Demo data lives in `localStorage` only; nothing persists to a server.
- Mock profile names are French-only (same limitation as the other demo
  personas).
- `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`
  have no demo equivalent — they show the demo notice.
- No automated tests exist in the project; verification is lint + build
  + browser checks.
