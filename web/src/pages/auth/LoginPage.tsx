import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthShell } from '../../components/auth/AuthShell'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { PasswordField } from '../../components/ui/PasswordField'
import { useAuth, roleHome, type AuthErrorCode, type ValidationErrorKey } from '../../features/auth'
import { demoModeEnabled } from '../../features/auth/demoMode'
import { useLanguage } from '../../features/i18n'
import ConfigErrorPage from '../ConfigErrorPage'
import { supabaseConfigError } from '../../integrations/supabase/env'
import { usePageTitle } from '../../hooks/usePageTitle'
import type { UserRole } from '../../types/database'

interface LoginLocationState {
  from?: string
}

const DEMO_ROLES: readonly UserRole[] = ['student', 'teacher', 'admin']

/**
 * A demo session may only honour a redirect target inside its own role
 * space. Anything else (another role's space, /compte, …) falls back to
 * the demo role's home, so a demo login can never land on a page its
 * role may not see.
 */
function demoTarget(from: string | undefined, role: UserRole): string {
  const home = roleHome(role)
  if (from && from.startsWith(home)) {
    return from
  }
  return home
}

export default function LoginPage() {
  const { t } = useLanguage()
  const {
    session,
    profile,
    profileError,
    loading,
    signIn,
    demoSession,
    signInDemo,
  } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{
    email?: ValidationErrorKey
    password?: ValidationErrorKey
  }>({})
  const [error, setError] = useState<AuthErrorCode | null>(null)
  const [pending, setPending] = useState(false)

  usePageTitle(t.auth.loginTitle)

  const from = (location.state as LoginLocationState | null)?.from
  // Demo login is offered only in Demo Mode (explicit `VITE_DEMO_MODE`
  // flag + Vite dev server + no Supabase config). In real mode this is
  // false and only the real form below renders — the real auth path is
  // untouched. When Demo Mode is off and Supabase is not configured,
  // the configuration error page renders instead (see below).
  const demoAvailable = demoModeEnabled

  useEffect(() => {
    if (loading || pending) {
      return
    }

    if (demoSession) {
      navigate(demoTarget(from, demoSession.role), { replace: true })
      return
    }

    if (!session) {
      return
    }

    if (!profile && !profileError) {
      return
    }

    const target = from ?? (profile ? roleHome(profile.role) : '/compte')
    navigate(target, { replace: true })
  }, [loading, session, pending, from, profile, profileError, demoSession, navigate])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: {
      email?: ValidationErrorKey
      password?: ValidationErrorKey
    } = {}
    if (!email.trim()) {
      nextErrors.email = 'required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'email'
    }
    if (!password) {
      nextErrors.password = 'required'
    }

    setErrors(nextErrors)
    setError(null)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setPending(true)
    const result = await signIn(email, password)
    setPending(false)

    if (result.error) {
      setError(result.error)
    }
  }

  if (!demoAvailable && supabaseConfigError) {
    // Demo Mode is off and there is no usable Supabase config: the
    // real sign-in cannot work, so the configuration error page renders
    // instead of a form that could never succeed.
    return <ConfigErrorPage error={supabaseConfigError} />
  }

  if (demoAvailable) {
    const roleLabel =
      (role: UserRole) =>
        role === 'student'
          ? t.auth.roleStudent
          : role === 'teacher'
            ? t.auth.roleTeacher
            : t.auth.roleAdmin
    const roleHint =
      (role: UserRole) =>
        role === 'student'
          ? t.auth.roleStudentHint
          : role === 'teacher'
            ? t.auth.roleTeacherHint
            : null
    // No hint for admin here: the sign-up hint ("cannot be chosen at
    // sign-up") would contradict the demo admin button below it.

    return (
      <AuthShell
        title={t.auth.demo.title}
        description={t.auth.loginSubtitle}
      >
        <div className="space-y-5">
          <Alert tone="info">{t.auth.demo.text}</Alert>

          <div>
            <p className="text-sm font-semibold text-campus-navy">
              {t.auth.demo.chooseRole}
            </p>
            <div className="mt-3 space-y-2.5">
              {DEMO_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => signInDemo(role)}
                  className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-campus-navy/15 bg-campus-white px-4 py-3.5 text-start shadow-sm transition-colors hover:border-campus-blue/50 hover:bg-campus-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                >
                  <span className="min-w-0">
                    <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-bold text-campus-navy">
                      {roleLabel(role)}
                      <Badge tone="teal">{t.auth.demo.title}</Badge>
                    </span>
                    {roleHint(role) ? (
                      <span className="mt-0.5 block text-xs leading-5 text-campus-navy/55">
                        {roleHint(role)}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs font-bold text-campus-blue">
                    {t.auth.demo.enter}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs leading-5 text-campus-navy/55">
            {t.auth.demo.note}
          </p>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={t.auth.loginTitle}
      description={t.auth.loginSubtitle}
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {t.auth.noAccount}{' '}
            <Link
              to="/auth/register"
              className="font-semibold text-campus-blue hover:underline"
            >
              {t.auth.createAccount}
            </Link>
          </span>
          <Link
            to="/auth/forgot-password"
            className="font-semibold text-campus-blue hover:underline"
          >
            {t.auth.forgotPassword}
          </Link>
        </div>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        {error ? <Alert tone="error">{t.auth.errors[error]}</Alert> : null}

        <FormField
          label={t.auth.email}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          dir="ltr"
          spellCheck={false}
          placeholder={t.auth.emailPlaceholder}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email ? t.auth.validation[errors.email] : undefined}
          disabled={pending}
        />

        <PasswordField
          label={t.auth.password}
          name="password"
          autoComplete="current-password"
          dir="ltr"
          placeholder={t.auth.passwordPlaceholder}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password ? t.auth.validation[errors.password] : undefined}
          disabled={pending}
        />

        <Button type="submit" className="w-full" size="lg" disabled={pending}>
          {pending ? t.auth.loggingIn : t.auth.login}
        </Button>
      </form>
    </AuthShell>
  )
}
