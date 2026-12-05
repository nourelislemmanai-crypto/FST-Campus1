import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthShell } from '../../components/auth/AuthShell'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { useAuth, type AuthErrorCode, type ValidationErrorKey } from '../../features/auth'
import { useLanguage } from '../../features/i18n'
import { usePageTitle } from '../../hooks/usePageTitle'

export default function ForgotPasswordPage() {
  const { t } = useLanguage()
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<ValidationErrorKey | undefined>()
  const [error, setError] = useState<AuthErrorCode | null>(null)
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  usePageTitle(t.auth.forgotTitle)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!email.trim()) {
      setFieldError('required')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldError('email')
      return
    }

    setFieldError(undefined)
    setError(null)
    setPending(true)
    const result = await requestPasswordReset(email)
    setPending(false)

    if (result.error) {
      setError(result.error)
      return
    }

    setSent(true)
  }

  if (sent) {
    return (
      <AuthShell
        title={t.auth.resetSentTitle}
        description={t.auth.resetSentText}
        footer={
          <Link
            to="/auth/login"
            className="font-semibold text-campus-blue hover:underline"
          >
            {t.auth.backToLogin}
          </Link>
        }
      >
        <Alert tone="success">{t.auth.resetSentText}</Alert>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={t.auth.forgotTitle}
      description={t.auth.forgotSubtitle}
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
          error={fieldError ? t.auth.validation[fieldError] : undefined}
          disabled={pending}
        />

        <Button type="submit" className="w-full" size="lg" disabled={pending}>
          {pending ? t.auth.sendingResetLink : t.auth.sendResetLink}
        </Button>
      </form>
    </AuthShell>
  )
}
