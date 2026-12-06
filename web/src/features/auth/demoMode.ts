import { supabaseConfigError } from '../../integrations/supabase/env'

/**
 * Explicit Demo Mode switch.
 *
 * Demo Mode is active only when ALL three hold:
 *
 * 1. `VITE_DEMO_MODE` is explicitly set to `'true'` (in `web/.env.local`
 *    or in the shell when starting the dev server). Vite inlines env
 *    values at build/dev-server start; changing the file requires
 *    restarting `vite dev`.
 * 2. The app runs on the Vite dev server (`import.meta.env.DEV`) — OR it
 *    is the demo APK build (`VITE_DEMO_APK === 'true'`). A production
 *    build (`vite build`) bakes `DEV === false` into the bundle, so a
 *    production build — `vite preview` or any deployment — can NEVER
 *    offer Demo Mode, even if it was built with the flag set, unless
 *    it was explicitly built as the demo APK. This closes the "flag
 *    left on, then deployed" accident vector.
 * 3. Supabase is not configured at all (`supabaseConfigError ===
 *    'missing'`). When Supabase IS configured, real auth wins and demo
 *    is never offered. When the error is `'secret_key'` (a secret key
 *    was supplied), demo is not offered either: the `ConfigErrorPage`
 *    secret-key warning must never be masked by Demo Mode.
 *
 * Local demo command: `VITE_DEMO_MODE=true npm run dev`.
 * Demo APK build: `VITE_DEMO_MODE=true VITE_DEMO_APK=true npm run build`
 * (see `docs/demo-mode-plan.md` and the demo APK proposal).
 */
export const demoModeEnabled =
  import.meta.env.VITE_DEMO_MODE === 'true' &&
  (import.meta.env.DEV || import.meta.env.VITE_DEMO_APK === 'true') &&
  supabaseConfigError === 'missing'
