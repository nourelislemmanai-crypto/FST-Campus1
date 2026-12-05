import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthShell } from '../../components/auth/AuthShell'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { PasswordField } from '../../components/ui/PasswordField'
import { useAuth, roleHome, type AuthErrorCode, type ValidationErrorKey } from '../../features/auth'
import { useLanguage } from '../../features/i18n'
import { usePageTitle } from '../../hooks/usePageTitle'

interface LoginLocationState {
  from?: string
}

export default function LoginPage() {
  const { t } = useLanguage()
  const { session, profile, profileError, loading, signIn } = useAuth()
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

  useEffect(() => {
    if (loading || !session || pending) {
      return
    }

    if (!profile && !profileError) {
      return
    }

    const target = from ?? (profile ? roleHome(profile.role) : '/compte')
    navigate(target, { replace: true })
  }, [loading, session, pending, from, profile, profileError, navigate])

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
