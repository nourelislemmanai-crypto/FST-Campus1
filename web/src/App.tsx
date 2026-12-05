import { BrowserRouter, Route, Routes } from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout'
import AccountPage from './pages/account/AccountPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'
import RoleDashboardPage from './pages/dashboard/RoleDashboardPage'
import ForbiddenPage from './pages/ForbiddenPage'
import NotFoundPage from './pages/NotFoundPage'
import HomePage from './pages/public/HomePage'
import { ProtectedRoute } from './routes/ProtectedRoute'
import { RoleRoute } from './routes/RoleRoute'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />

          <Route path="auth/login" element={<LoginPage />} />
          <Route path="auth/register" element={<RegisterPage />} />
          <Route
            path="auth/forgot-password"
            element={<ForgotPasswordPage />}
          />
          <Route
            path="auth/reset-password"
            element={<ResetPasswordPage />}
          />

          <Route element={<ProtectedRoute />}>
            <Route path="compte" element={<AccountPage />} />

            <Route element={<RoleRoute allow="student" />}>
              <Route
                path="espace/etudiant"
                element={<RoleDashboardPage role="student" />}
              />
            </Route>

            <Route element={<RoleRoute allow="teacher" />}>
              <Route
                path="espace/enseignant"
                element={<RoleDashboardPage role="teacher" />}
              />
            </Route>

            <Route element={<RoleRoute allow="admin" />}>
              <Route
                path="espace/administration"
                element={<RoleDashboardPage role="admin" />}
              />
            </Route>
          </Route>

          <Route path="acces-refuse" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
