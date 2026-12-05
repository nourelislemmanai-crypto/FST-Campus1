import { Outlet } from 'react-router-dom'
import ConfigErrorPage from '../pages/ConfigErrorPage'
import { supabaseConfigError } from '../integrations/supabase/env'

/**
 * Gate for flows that genuinely need Supabase (sign-in, sign-up,
 * password reset). When the backend is not configured, those routes show
 * the configuration error page instead of a broken form. Every other
 * route — including all demo routes — renders normally.
 */
export function RequireSupabase() {
  if (supabaseConfigError) {
    return <ConfigErrorPage error={supabaseConfigError} />
  }

  return <Outlet />
}
