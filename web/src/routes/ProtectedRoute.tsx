import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageLoader } from '../components/ui/PageLoader'
import { useAuth } from '../features/auth'

export function ProtectedRoute() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <PageLoader />
  }

  if (!session) {
    return (
      <Navigate
        to="/auth/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <Outlet />
}
