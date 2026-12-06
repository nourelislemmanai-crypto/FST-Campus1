import { Outlet } from 'react-router-dom'
import { demoModeEnabled } from '../features/auth/demoMode'
import { supabaseConfigError } from '../integrations/supabase/env'
import DemoAuthNoticePage from '../pages/auth/DemoAuthNoticePage'
import ConfigErrorPage from '../pages/ConfigErrorPage'

/**
 * Gate for flows that genuinely need Supabase (sign-up, password reset).
 *
 * - A `secret_key` misconfiguration is never masked: it always shows
 *   the configuration error page, even in Demo Mode.
 * - In Demo Mode there is no real account, so these flows show the demo
 *   notice instead of the real forms.
 * - Otherwise, when the backend is not configured, those routes show
 *   the configuration error page instead of a broken form.
 */
export function RequireSupabase() {
  if (supabaseConfigError === 'secret_key') {
    return <ConfigErrorPage error="secret_key" />
  }

  if (demoModeEnabled) {
    return <DemoAuthNoticePage />
  }

  if (supabaseConfigError) {
    return <ConfigErrorPage error={supabaseConfigError} />
  }

  return <Outlet />
}
