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
import {
  ADMIN_PERMISSION_NAMES,
  useAdminPermissions,
} from '../../features/demo/permissions'
import { useLanguage, type Language } from '../../features/i18n'
import { supabase } from '../../integrations/supabase'
import type {
  AdminPermissionName,
  Profile,
} from '../../types/database'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import { lookupDemoProfile } from '../../features/demo/groups'
import { formatDate } from '../../features/demo/utils'
import { directoryCopy } from '../../features/connection/directoryCopy'
import { PrivacySettingsEditor } from '../../features/connection/RealDirectory'
import {
  listPublicProfiles,
  removeOwnAvatar,
  signAvatarPaths,
  updateOwnProfile,
  uploadOwnAvatar,
  type PublicProfile,
} from '../../features/connection/directoryService'
import {
  listMyBlocks,
  unblockUser,
} from '../../features/connection/communityService'
import { consolidationCopy } from '../../features/connection/consolidationCopy'
import type { UserBlock } from '../../types/database'

/**
 * L3.6 — manageable block list (demo). Blocking lives in the local
 * demo store (`userBlocks`), so this card only exists in Demo Mode:
 * with a real Supabase session there is no block list to show yet
 * and inventing one would be a fake feature. Unblocking here is
 * effective immediately everywhere the block applies.
 */
function BlockedUsersCard() {
  const { language, copy } = useDemoCopy()
  const { sessionProfileId } = useDemoIdentity()
  const blocks = useDemoCollection('userBlocks')
  const mine = blocks.items
    .filter((row) => row.blockerId === sessionProfileId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-lg font-bold text-campus-navy">
        {copy.blocking.title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-campus-navy/55">
        {copy.blocking.description}
      </p>
      {blocks.loading ? null : blocks.error ? (
        <Alert tone="error" className="mt-4">
          {copy.common.emptyText}
        </Alert>
      ) : mine.length === 0 ? (
        <p className="mt-4 text-sm leading-6 text-campus-navy/55">
          {copy.blocking.empty}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {mine.map((row) => {
            const profile = lookupDemoProfile(row.blockedId)
            return (
              <li
                key={row.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-campus-navy/10 bg-campus-surface/70 px-3 py-2.5"
              >
                <span className="text-sm font-bold text-campus-navy">
                  {profile?.name ?? copy.moderation.targetUser}
                </span>
                {profile ? (
                  <Badge tone="blue">
                    {copy.community.roles[profile.role]}
                  </Badge>
                ) : null}
                <span className="text-xs text-campus-navy/50">
                  {copy.blocking.since.replace(
                    '{date}',
                    formatDate(row.createdAt.slice(0, 10), language),
                  )}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="ms-auto"
                  onClick={() => void blocks.remove(row.id)}
                >
                  {copy.blocking.unblock}
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

/**
 * Lot H — real block list (SQL 14 user_blocks, own rows only).
 * Names resolve through the privacy RPC; a hidden profile shows a
 * generic label, never an email/phone.
 */
function RealBlockedUsersCard({ userId }: { userId: string }) {
  const { language, copy } = useDemoCopy()
  const lotH = consolidationCopy[language]
  const [blocks, setBlocks] = useState<UserBlock[]>([])
  const [profiles, setProfiles] = useState<Map<string, PublicProfile>>(
    new Map(),
  )
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const result = await listMyBlocks(userId)
      if (cancelled) return
      if (result.error) {
        setError(true)
        return
      }
      const rows = result.data ?? []
      setBlocks(rows)
      if (rows.length > 0) {
        const resolved = await listPublicProfiles(
          rows.map((row) => row.blocked_id),
        )
        if (!cancelled && resolved.data)
          setProfiles(new Map(resolved.data.map((person) => [person.id, person])))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [userId, reloadKey])

  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-lg font-bold text-campus-navy">{lotH.blockedTitle}</h2>
      <p className="mt-2 text-sm leading-6 text-campus-navy/55">
        {copy.blocking.description}
      </p>
      {error ? (
        <Alert tone="error" className="mt-4">
          {copy.common.emptyText}
        </Alert>
      ) : blocks.length === 0 ? (
        <p className="mt-4 text-sm leading-6 text-campus-navy/55">
          {lotH.blockedEmpty}
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {blocks.map((row) => {
            const person = profiles.get(row.blocked_id)
            return (
              <li
                key={row.blocked_id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-campus-navy/10 bg-campus-surface/70 px-3 py-2.5"
              >
                <span className="text-sm font-bold text-campus-navy">
                  {person?.fullName ?? copy.moderation.targetUser}
                </span>
                {person ? (
                  <Badge tone="blue">{copy.community.roles[person.role]}</Badge>
                ) : null}
                <span className="text-xs text-campus-navy/50">
                  {copy.blocking.since.replace(
                    '{date}',
                    formatDate(row.created_at.slice(0, 10), language),
                  )}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="ms-auto"
                  onClick={() =>
                    void (async () => {
                      const result = await unblockUser(userId, row.blocked_id)
                      if (!result.error) setReloadKey((key) => key + 1)
                    })()
                  }
                >
                  {lotH.unblock}
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-4 text-xs leading-5 text-campus-navy/50">
        {lotH.emailAbsent}
      </p>
    </Card>
  )
}

function ProfileForm({ profile }: { profile: Profile }) {
  const { t, language, setLanguage } = useLanguage()
  const { refreshProfile, demoSession } = useAuth()
  const [fullName, setFullName] = useState(profile.full_name)
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [nameError, setNameError] = useState<ValidationErrorKey | undefined>()
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [saved, setSaved] = useState(false)
  // Demo Mode: the mock profile is read-only.
  const formDisabled = saving || Boolean(demoSession)

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaved(false)
    setSaveError(false)

    // Demo Mode: the mock profile is read-only. Never call Supabase
    // from here — a demo save must not pretend to persist anywhere.
    if (demoSession) {
      return
    }

    if (fullName.trim().length < 2) {
      setNameError('nameMin')
      return
    }

    setNameError(undefined)
    setSaving(true)

    // Lot C: self-service fields only (name / phone / language).
    // Role, email and activation stay server-managed.
    const { error } = await updateOwnProfile(profile.id, {
      fullName,
      phone,
      preferredLanguage: language,
    })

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
      {demoSession ? (
        <Alert tone="info" className="mt-4">
          {t.auth.demo.profileReadOnly}
        </Alert>
      ) : null}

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
          disabled={formDisabled}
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
          disabled={formDisabled}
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
            disabled={formDisabled}
            className="w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none transition-colors focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20 disabled:opacity-60"
          >
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={formDisabled}>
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

/**
 * Lot C — real-mode avatar management. The bucket is private: the
 * preview uses a short-lived signed URL, uploads land in the user's
 * own folder, and visibility follows the show_avatar privacy setting
 * (SQL 13). Never rendered in Demo Mode.
 */
function AvatarCard({ profile }: { profile: Profile }) {
  const { language } = useLanguage()
  const { refreshProfile } = useAuth()
  const copy = directoryCopy[language].avatar
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!profile.avatar_url) return
    void signAvatarPaths([profile.avatar_url]).then((result) => {
      if (!cancelled && result.data) {
        setPreviewUrl(result.data[profile.avatar_url as string] ?? null)
      }
    })
    return () => {
      cancelled = true
    }
  }, [profile.avatar_url])

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setNotice('')
    setError(false)
    const result = await uploadOwnAvatar(profile.id, file)
    setBusy(false)
    if (result.error) {
      setError(true)
      return
    }
    await refreshProfile()
    setNotice(copy.saved)
  }

  const handleRemove = async () => {
    setBusy(true)
    setNotice('')
    setError(false)
    const result = await removeOwnAvatar(profile.id, profile.avatar_url)
    setBusy(false)
    if (result.error) {
      setError(true)
      return
    }
    await refreshProfile()
    setNotice(copy.removed)
  }

  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-lg font-bold text-campus-navy">{copy.title}</h2>
      <p className="mt-2 text-sm leading-6 text-campus-navy/55">{copy.note}</p>
      {notice ? (
        <Alert tone="success" className="mt-4">
          {notice}
        </Alert>
      ) : null}
      {error ? (
        <Alert tone="error" className="mt-4">
          {copy.error}
        </Alert>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center gap-4">
        {profile.avatar_url && previewUrl ? (
          <img
            src={previewUrl}
            alt=""
            className="size-20 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-campus-blue/10 px-2 text-center text-xs font-semibold text-campus-navy/60">
            {copy.none}
          </span>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center rounded-xl bg-campus-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-campus-blue/90 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-campus-blue">
            {copy.upload}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={(event) =>
                void handleFile(event.target.files?.[0])
              }
            />
          </label>
          {profile.avatar_url ? (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void handleRemove()}
            >
              {copy.remove}
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  )
}

export default function AccountPage() {
  const { t, language } = useLanguage()
  const { profile, profileError, user, demoSession } = useAuth()
  const [fetchedPermissions, setFetchedPermissions] = useState<
    AdminPermissionName[]
  >([])
  const [resetSent, setResetSent] = useState(false)
  const [resetError, setResetError] = useState(false)
  // Demo Mode: no real `admin_permissions` rows exist. Lot 8: the
  // demo permission switches live in the local demo database and are
  // toggled from the admin dashboard — this card shows the ones
  // currently enabled, never anything fetched from Supabase.
  const adminPermissions = useAdminPermissions()
  const permissions =
    demoSession && profile?.role === 'admin'
      ? ADMIN_PERMISSION_NAMES.filter((name) => adminPermissions.has(name))
      : fetchedPermissions

  usePageTitle(t.auth.accountTitle)

  useEffect(() => {
    if (profile?.role !== 'admin' || demoSession) {
      return
    }

    let active = true

    void supabase
      .from('admin_permissions')
      .select('permission')
      .eq('user_id', profile.id)
      .then(({ data }) => {
        if (active) {
          setFetchedPermissions((data ?? []).map((row) => row.permission))
        }
      })

    return () => {
      active = false
    }
  }, [profile, demoSession])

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

  // Demo Mode has no real email to verify: `null` means "not
  // applicable" and the row + notice below are hidden.
  const emailVerified: boolean | null = demoSession
    ? null
    : Boolean(user?.email_confirmed_at)

  const handleResetPassword = async () => {
    // Demo Mode: password reset needs a real Supabase account.
    if (demoSession || !user?.email) {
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
          {demoSession ? (
            <Alert tone="info" className="mb-5">
              {t.auth.demo.banner}
            </Alert>
          ) : null}
          <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-5">
              <ProfileForm profile={profile} />
              {/* Lot C: real account only — avatar + directory privacy.
                  Demo Mode keeps its labelled read-only profile. */}
              {!demoSession ? (
                <>
                  <AvatarCard profile={profile} />
                  <PrivacySettingsEditor userId={profile.id} />
                </>
              ) : null}
            </div>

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
                  {emailVerified !== null ? (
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
                  ) : null}
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-campus-navy/55">
                      {t.auth.memberSince}
                    </span>
                    <span className="font-semibold text-campus-navy">
                      {memberSince}
                    </span>
                  </div>
                </div>

                {emailVerified === false ? (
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
                {demoSession ? (
                  <Alert tone="info" className="mt-4">
                    {t.auth.demo.noPasswordReset}
                  </Alert>
                ) : null}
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
                  disabled={Boolean(demoSession)}
                >
                  {t.auth.sendPasswordLink}
                </Button>
              </Card>

              {demoSession ? (
                <BlockedUsersCard />
              ) : (
                <RealBlockedUsersCard userId={profile.id} />
              )}
            </div>
          </div>
        </Container>
      </section>
    </div>
  )
}
