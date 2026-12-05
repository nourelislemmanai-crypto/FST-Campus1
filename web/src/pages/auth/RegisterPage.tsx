import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthShell } from '../../components/auth/AuthShell'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { PasswordField } from '../../components/ui/PasswordField'
import {
  useAuth,
  roleHome,
  type AuthErrorCode,
  type PublicSignUpRole,
  type ValidationErrorKey,
} from '../../features/auth'
import { useLanguage } from '../../features/i18n'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../utils/cn'

interface FormErrors {
  fullName?: ValidationErrorKey
  email?: ValidationErrorKey
  password?: ValidationErrorKey
  confirmPassword?: ValidationErrorKey
}

export default function RegisterPage() {
  const { t, language } = useLanguage()
  const { session, profile, profileError, loading, signUp } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<PublicSignUpRole>('student')
  const [errors, setErrors] = useState<FormErrors>({})
  const [error, setError] = useState<AuthErrorCode | null>(null)
  const [pending, setPending] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)

  usePageTitle(t.auth.registerTitle)

  useEffect(() => {
    if (loading || !session || pending || needsConfirmation) {
      return
    }

    if (!profile && !profileError) {
      return
    }

    navigate(profile ? roleHome(profile.role) : '/compte', { replace: true })
  }, [
    loading,
    session,
    pending,
    needsConfirmation,
    profile,
    profileError,
    navigate,
  ])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FormErrors = {}
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'nameMin'
    }
    if (!email.trim()) {
      nextErrors.email = 'required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'email'
    }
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
    const result = await signUp({
      fullName,
      email,
      password,
      role,
      language,
    })
    setPending(false)

    if (result.error) {
      setError(result.error)
      return
    }

    if (result.needsEmailConfirmation) {
      setNeedsConfirmation(true)
    } else {
      navigate(roleHome(role), { replace: true })
    }
  }

  if (needsConfirmation) {
    return (
      <AuthShell
        title={t.auth.checkEmailTitle}
        description={t.auth.checkEmailText}
        footer={
          <Link
            to="/auth/login"
            className="font-semibold text-campus-blue hover:underline"
          >
            {t.auth.backToLogin}
          </Link>
        }
      >
        <Alert tone="success">
          {t.auth.checkEmailText}
        </Alert>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={t.auth.registerTitle}
      description={t.auth.registerSubtitle}
      footer={
        <span>
          {t.auth.hasAccount}{' '}
          <Link
            to="/auth/login"
            className="font-semibold text-campus-blue hover:underline"
          >
            {t.auth.login}
          </Link>
        </span>
      }
    >
      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        {error ? <Alert tone="error">{t.auth.errors[error]}</Alert> : null}

        <FormField
          label={t.auth.fullName}
          type="text"
          name="fullName"
          autoComplete="name"
          placeholder={t.auth.fullNamePlaceholder}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          error={
            errors.fullName ? t.auth.validation[errors.fullName] : undefined
          }
          disabled={pending}
        />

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

        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField
            label={t.auth.password}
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
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-campus-navy">
            {t.auth.role}
          </legend>
          <p className="text-xs leading-5 text-campus-navy/50">
            {t.auth.roleHelp}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                {
                  value: 'student',
                  label: t.auth.roleStudent,
                  hint: t.auth.roleStudentHint,
                },
                {
                  value: 'teacher',
                  label: t.auth.roleTeacher,
                  hint: t.auth.roleTeacherHint,
                },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors',
                  role === option.value
                    ? 'border-campus-blue bg-campus-blue/5 ring-1 ring-campus-blue'
                    : 'border-campus-navy/15 bg-campus-white hover:border-campus-blue/40',
                )}
              >
                <input
                  type="radio"
                  name="role"
                  value={option.value}
                  checked={role === option.value}
                  onChange={() => setRole(option.value)}
                  className="mt-1 size-4 accent-campus-blue"
                  disabled={pending}
                />
                <span>
                  <span className="block text-sm font-semibold text-campus-navy">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-campus-navy/55">
                    {option.hint}
                  </span>
                </span>
              </label>
            ))}
          </div>
          <p className="rounded-lg bg-campus-surface px-3 py-2 text-xs leading-5 text-campus-navy/55">
            {t.auth.roleAdminHint}
          </p>
        </fieldset>

        <Button type="submit" className="w-full" size="lg" disabled={pending}>
          {pending ? t.auth.registering : t.auth.register}
        </Button>

        <p className="text-xs leading-5 text-campus-navy/45">
          {t.auth.secureNote}
        </p>
      </form>
    </AuthShell>
  )
}
