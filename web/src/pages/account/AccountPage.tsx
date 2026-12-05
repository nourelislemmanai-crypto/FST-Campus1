import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { Card } from '../../components/ui/Card'
import { Container } from '../../components/ui/Container'
import { FormField } from '../../components/ui/FormField'
import { PageLoader } from '../../components/ui/PageLoader'
import { useAuth, roleHome, type ValidationErrorKey } from '../../features/auth'
import { useLanguage, type Language } from '../../features/i18n'
import { supabase } from '../../integrations/supabase'
import type {
  AdminPermissionName,
  Profile,
} from '../../types/database'
import { usePageTitle } from '../../hooks/usePageTitle'

function ProfileForm({ profile }: { profile: Profile }) {
  const { t, language, setLanguage } = useLanguage()
  const { refreshProfile } = useAuth()
  const [fullName, setFullName] = useState(profile.full_name)
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [nameError, setNameError] = useState<ValidationErrorKey | undefined>()
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaved(false)
    setSaveError(false)

    if (fullName.trim().length < 2) {
      setNameError('nameMin')
      return
    }

    setNameError(undefined)
    setSaving(true)

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        preferred_language: language,
      })
      .eq('id', profile.id)

    setSaving(false)

    if (error) {
      setSaveError(true)
      return
    }

    await refreshProfile()
    setSaved(true)
  }

  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-lg font-bold text-campus-navy">
        {t.auth.profileTitle}
      </h2>
      <p className="mt-2 text-sm leading-6 text-campus-navy/55">
        {t.auth.profileDescription}
      </p>

      <form className="mt-6 space-y-5" onSubmit={handleSave} noValidate>
        {saveError ? (
          <Alert tone="error">{t.auth.errors.unknown}</Alert>
        ) : null}
        {saved ? <Alert tone="success">{t.auth.profileSaved}</Alert> : null}

        <FormField
          label={t.auth.fullName}
          type="text"
          name="fullName"
          autoComplete="name"
          value={fullName}
          onChange={(event) => {
            setFullName(event.target.value)
            setSaved(false)
          }}
          error={nameError ? t.auth.validation[nameError] : undefined}
          disabled={saving}
        />

        <FormField
          label={t.auth.email}
          type="email"
          name="email"
          dir="ltr"
          value={profile.email}
          hint={t.auth.emailReadOnly}
          disabled
          readOnly
        />

        <FormField
          label={t.auth.phone}
          type="tel"
          name="phone"
          autoComplete="tel"
          dir="ltr"
          placeholder={t.auth.phonePlaceholder}
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value)
            setSaved(false)
          }}
          disabled={saving}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="preferred-language"
            className="block text-sm font-semibold text-campus-navy"
          >
            {t.auth.preferredLanguage}
          </label>
          <select
            id="preferred-language"
            value={language}
            onChange={(event) => {
              setLanguage(event.target.value as Language)
              setSaved(false)
            }}
            disabled={saving}
            className="w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none transition-colors focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20 disabled:opacity-60"
          >
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={saving}>
            {saving ? t.auth.savingProfile : t.auth.saveProfile}
          </Button>
          <p className="text-xs leading-5 text-campus-navy/45">
            {t.auth.roleReadOnly}
          </p>
        </div>
      </form>
    </Card>
  )
}

export default function AccountPage() {
  const { t, language } = useLanguage()
  const { profile, profileError, user } = useAuth()
  const [permissions, setPermissions] = useState<AdminPermissionName[]>([])
  const [resetSent, setResetSent] = useState(false)
  const [resetError, setResetError] = useState(false)

  usePageTitle(t.auth.accountTitle)

  useEffect(() => {
    if (profile?.role !== 'admin') {
      return
    }

    let active = true

    void supabase
      .from('admin_permissions')
      .select('permission')
      .eq('user_id', profile.id)
      .then(({ data }) => {
        if (active) {
          setPermissions((data ?? []).map((row) => row.permission))
        }
      })

    return () => {
      active = false
    }
  }, [profile])

  if (!profile && !profileError) {
    return <PageLoader />
  }

  if (!profile) {
    return (
      <section className="bg-campus-surface py-16">
        <Container>
          <Card className="mx-auto max-w-xl p-8">
            <Alert tone="error">
              {profileError ? t.auth.errors[profileError] : t.auth.errors.unknown}
            </Alert>
            <Link
              to="/"
              className={buttonStyles({ variant: 'outline', className: 'mt-5' })}
            >
              {t.auth.backHome}
            </Link>
          </Card>
        </Container>
      </section>
    )
  }

  const roleLabel = {
    student: t.auth.roleStudent,
    teacher: t.auth.roleTeacher,
    admin: t.auth.roleAdmin,
  }[profile.role]

  const memberSince = new Intl.DateTimeFormat(
    language === 'ar' ? 'ar-TN' : 'fr-FR',
    { dateStyle: 'long' },
  ).format(new Date(profile.created_at))

  const emailVerified = Boolean(user?.email_confirmed_at)

  const handleResetPassword = async () => {
    if (!user?.email) {
      return
    }

    setResetSent(false)
    setResetError(false)
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })

    if (error) {
      setResetError(true)
      return
    }

    setResetSent(true)
  }

  return (
    <div>
      <section className="border-b border-campus-navy/10 bg-[radial-gradient(circle_at_12%_0%,rgba(40,121,200,0.13),transparent_36%),radial-gradient(circle_at_88%_15%,rgba(32,166,138,0.1),transparent_34%)]">
        <Container className="py-12 lg:py-16">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge tone="teal">{t.brand.stage}</Badge>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-campus-navy rtl:tracking-normal sm:text-4xl">
                {t.auth.accountTitle}
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-campus-navy/65">
                {t.auth.accountSubtitle}
              </p>
            </div>
            <Link
              to={roleHome(profile.role)}
              className={buttonStyles()}
            >
              {t.auth.mySpace}
            </Link>
          </div>
        </Container>
      </section>

      <section className="bg-campus-surface py-12 lg:py-16">
        <Container>
          <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <ProfileForm profile={profile} />

            <div className="space-y-5">
              <Card className="p-6 sm:p-8">
                <h2 className="text-lg font-bold text-campus-navy">
                  {t.auth.roleLabel}
                </h2>
                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-campus-navy/55">
                      {t.auth.signedInAs}
                    </span>
                    <Badge tone="blue">{roleLabel}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-campus-navy/55">
                      {t.auth.accountStatus}
                    </span>
                    <Badge tone={emailVerified ? 'teal' : 'accent'}>
                      {emailVerified
                        ? t.auth.emailVerified
                        : t.auth.emailNotVerified}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-campus-navy/55">
                      {t.auth.memberSince}
                    </span>
                    <span className="font-semibold text-campus-navy">
                      {memberSince}
                    </span>
                  </div>
                </div>

                {!emailVerified ? (
                  <Alert tone="info" className="mt-4">
                    {t.auth.emailVerificationNotice}
                  </Alert>
                ) : null}
              </Card>

              {profile.role === 'admin' ? (
                <Card className="p-6 sm:p-8">
                  <h2 className="text-lg font-bold text-campus-navy">
                    {t.auth.permissionsTitle}
                  </h2>
                  {permissions.length > 0 ? (
                    <ul className="mt-4 space-y-2.5">
                      {permissions.map((permission) => (
                        <li
                          key={permission}
                          className="flex items-center gap-2.5 rounded-xl border border-campus-navy/10 bg-campus-surface/70 px-3 py-2.5 text-sm text-campus-navy/70"
                        >
                          <span className="size-1.5 rounded-full bg-campus-teal" />
                          {t.auth.permissions[permission]}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm leading-6 text-campus-navy/55">
                      {t.auth.permissionsEmpty}
                    </p>
                  )}
                </Card>
              ) : null}

              <Card className="p-6 sm:p-8">
                <h2 className="text-lg font-bold text-campus-navy">
                  {t.auth.securityTitle}
                </h2>
                <p className="mt-2 text-sm leading-6 text-campus-navy/55">
                  {t.auth.securityDescription}
                </p>
                {resetSent ? (
                  <Alert tone="success" className="mt-4">
                    {t.auth.passwordLinkSent}
                  </Alert>
                ) : null}
                {resetError ? (
                  <Alert tone="error" className="mt-4">
                    {t.auth.errors.unknown}
                  </Alert>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 w-full"
                  onClick={handleResetPassword}
                >
                  {t.auth.sendPasswordLink}
                </Button>
              </Card>
            </div>
          </div>
        </Container>
      </section>
    </div>
  )
}
