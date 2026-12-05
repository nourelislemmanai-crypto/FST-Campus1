import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthShell } from '../../components/auth/AuthShell'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { PasswordField } from '../../components/ui/PasswordField'
import { PageLoader } from '../../components/ui/PageLoader'
import { useAuth, type AuthErrorCode, type ValidationErrorKey } from '../../features/auth'
import { useLanguage } from '../../features/i18n'
import { usePageTitle } from '../../hooks/usePageTitle'

export default function ResetPasswordPage() {
  const { t } = useLanguage()
  const { session, loading, updatePassword } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<{
    password?: ValidationErrorKey
    confirmPassword?: ValidationErrorKey
  }>({})
  const [error, setError] = useState<AuthErrorCode | null>(null)
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  usePageTitle(t.auth.resetTitle)

  if (loading) {
    return <PageLoader />
  }

  if (!session) {
    return (
      <AuthShell
        title={t.auth.resetInvalidTitle}
        description={t.auth.resetInvalidText}
        footer={
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Link
              to="/auth/forgot-password"
              className="font-semibold text-campus-blue hover:underline"
            >
              {t.auth.forgotPassword}
            </Link>
            <Link
              to="/auth/login"
              className="font-semibold text-campus-blue hover:underline"
            >
              {t.auth.backToLogin}
            </Link>
          </div>
        }
      >
        <Alert tone="error">{t.auth.resetInvalidText}</Alert>
      </AuthShell>
    )
  }

  if (done) {
    return (
      <AuthShell
        title={t.auth.passwordUpdatedTitle}
        description={t.auth.passwordUpdatedText}
        footer={
          <Link
            to="/compte"
            className="font-semibold text-campus-blue hover:underline"
          >
            {t.auth.account}
          </Link>
        }
      >
        <Alert tone="success">{t.auth.passwordUpdatedText}</Alert>
      </AuthShell>
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: {
      password?: ValidationErrorKey
      confirmPassword?: ValidationErrorKey
    } = {}
    if (password.length < 8) {
      nextErrors.password = 'passwordMin'
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'passwordMismatch'
    }

    setErrors(nextErrors)
    setError(null)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setPending(true)
    const result = await updatePassword(password)
    setPending(false)

    if (result.error) {
      setError(result.error)
      return
    }

    setDone(true)
  }

  return (
    <AuthShell
      title={t.auth.resetTitle}
      description={t.auth.resetSubtitle}
      footer={
        <Link
          to="/auth/login"
          className="font-semibold text-campus-blue hover:underline"
        >
          {t.auth.backToLogin}
        </Link>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        {error ? <Alert tone="error">{t.auth.errors[error]}</Alert> : null}

        <PasswordField
          label={t.auth.newPassword}
          name="password"
          autoComplete="new-password"
          dir="ltr"
          placeholder={t.auth.passwordPlaceholder}
          hint={t.auth.passwordHint}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={
            errors.password ? t.auth.validation[errors.password] : undefined
          }
          disabled={pending}
        />

        <PasswordField
          label={t.auth.confirmPassword}
          name="confirmPassword"
          autoComplete="new-password"
          dir="ltr"
          placeholder={t.auth.confirmPasswordPlaceholder}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          error={
            errors.confirmPassword
              ? t.auth.validation[errors.confirmPassword]
              : undefined
          }
          disabled={pending}
        />

        <Button type="submit" className="w-full" size="lg" disabled={pending}>
          {pending ? t.auth.updatingPassword : t.auth.updatePassword}
        </Button>
      </form>
    </AuthShell>
  )
}
