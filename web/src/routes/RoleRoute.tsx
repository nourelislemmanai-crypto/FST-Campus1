import { Navigate, Outlet } from 'react-router-dom'
import { PageLoader } from '../components/ui/PageLoader'
import { useAuth } from '../features/auth'
import type { UserRole } from '../types/database'

interface RoleRouteProps {
  allow: UserRole
}

export function RoleRoute({ allow }: RoleRouteProps) {
  const { session, role, profile, profileError, loading, demoSession } =
    useAuth()

  if (loading) {
    return <PageLoader />
  }

  // Demo session (Demo Mode only — the provider only ever sets one
  // while Demo Mode is enabled): it unlocks exactly one role space. A
  // demo role that does not match is refused, never silently shown
  // another role's dashboard.
  if (demoSession) {
    if (demoSession.role !== allow) {
      return <Navigate to="/acces-refuse" replace />
    }
    return <Outlet />
  }

  if (!session) {
    return <Navigate to="/auth/login" replace />
  }

  if (!profile && !profileError) {
    return <PageLoader />
  }

  if (role !== allow) {
    return <Navigate to="/acces-refuse" replace />
  }

  return <Outlet />
}
