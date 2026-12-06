import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageLoader } from '../components/ui/PageLoader'
import { useAuth } from '../features/auth'

export function ProtectedRoute() {
  const { session, loading, demoSession } = useAuth()
  const location = useLocation()

  if (loading) {
    return <PageLoader />
  }

  // A demo session (Demo Mode only) also unlocks the account page,
  // which renders the clearly labelled mock profile. Without any
  // session, the visitor is sent to the login page.
  if (!session && !demoSession) {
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
