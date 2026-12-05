import { Navigate, Outlet } from 'react-router-dom'
import { PageLoader } from '../components/ui/PageLoader'
import { useAuth } from '../features/auth'
import type { UserRole } from '../types/database'

interface RoleRouteProps {
  allow: UserRole
}

export function RoleRoute({ allow }: RoleRouteProps) {
  const { session, role, profile, profileError, loading } = useAuth()

  if (loading) {
    return <PageLoader />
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
