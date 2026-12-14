import { Outlet } from 'react-router-dom'
import { demoModeEnabled } from '../features/auth/demoMode'
import { supabaseConfigError } from '../integrations/supabase/env'
import ConfigErrorPage from '../pages/ConfigErrorPage'

/**
 * Gate for module routes (announcements, hub, courses, modules/*,
 * profiles, search).
 *
 * Every module is declared `supabase` in the cutover switch, so the
 * demo pages may only render inside the explicit, labelled Demo Mode
 * profile. Outside it:
 *
 * - a `secret_key` misconfiguration is never masked by demo data —
 *   the configuration error page is shown instead;
 * - Supabase missing without Demo Mode (e.g. a production build with
 *   no env) is the honest `unavailable` state: configuration page,
 *   never seeded fictional data presented in place of the real app.
 *
 * Real mode and Demo Mode both pass through unchanged.
 */
export function ModuleGate() {
  if (supabaseConfigError === 'secret_key') {
    return <ConfigErrorPage error="secret_key" />
  }

  if (supabaseConfigError && !demoModeEnabled) {
    return <ConfigErrorPage error={supabaseConfigError} />
  }

  return <Outlet />
}
