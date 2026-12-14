import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { CheckboxField, SelectField } from '../../components/demo/Fields'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import type {
  ProfileContactPreference,
  ProfileDirectoryVisibility,
  UserRole,
} from '../../types/database'
import { connectionCopy } from './copy'
import { directoryCopy, type DirectoryCopy } from './directoryCopy'
import {
  canContactProfile,
  canMessageProfile,
  DIRECTORY_PAGE_SIZE,
  getOwnPrivacySettings,
  getPublicProfile,
  searchDirectory,
  searchTeachers,
  signAvatarPaths,
  updateOwnPrivacySettings,
  type PrivacySettingsInput,
  type PublicProfile,
} from './directoryService'
import {
  listAcademicStructure,
  type AcademicStructure,
} from './structureService'

/**
 * Real (cut-over) directory + public profiles, Lot C (SQL 13).
 *
 * Everything shown comes from the SECURITY DEFINER RPCs: role badge
 * from profiles.role server-side, fields only when the person allows
 * them, message/contact buttons only when the server booleans say
 * so. Emails and phones are never returned by the backend and never
 * displayed. Internal messaging is real since Lot E: the message
 * button links to the messages route with the recipient prepared, with an
 * honest notice.
 */

function useCtx() {
  const { session, profile, role } = useAuth()
  const { language, copy: demoCopy } = useDemoCopy()
  return {
    session,
    userId: profile?.id ?? session?.user.id ?? null,
    role,
    language,
    demoCopy,
    copy: directoryCopy[language],
    base: connectionCopy[language],
  }
}

type Ctx = ReturnType<typeof useCtx>

const roleTone: Record<UserRole, 'blue' | 'teal' | 'accent'> = {
  student: 'blue',
  teacher: 'teal',
  admin: 'accent',
}

export function RoleBadge({
  copy,
  role,
}: {
  copy: DirectoryCopy
  role: UserRole
}) {
  return <Badge tone={roleTone[role]}>{copy.roles[role]}</Badge>
}

function localized(language: string, fr: string | null, ar: string | null) {
  return (language === 'ar' ? ar : fr) ?? fr ?? ar ?? ''
}

/** Signed avatar URLs for the paths the viewer may read. */
function useAvatarUrls(profiles: PublicProfile[]) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const pathsKey = profiles
    .map((profile) => profile.avatarPath ?? '')
    .filter(Boolean)
    .sort()
    .join('|')
  useEffect(() => {
    if (!pathsKey) return
    let cancelled = false
    void signAvatarPaths(pathsKey.split('|')).then((result) => {
      if (!cancelled && result.data) setUrls(result.data)
    })
    return () => {
      cancelled = true
    }
  }, [pathsKey])
  return pathsKey ? urls : {}
}

function AvatarImage({
  profile,
  urls,
  sizeClass = 'size-14',
}: {
  profile: PublicProfile
  urls: Record<string, string>
  sizeClass?: string
}) {
  const url = profile.avatarPath ? urls[profile.avatarPath] : undefined
  if (url) {
    return (
      <img
        src={url}
        alt=""
        className={`${sizeClass} shrink-0 rounded-2xl object-cover`}
      />
    )
  }
  const initials = profile.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
  return (
    <span
      aria-hidden
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-2xl bg-campus-blue/10 text-base font-bold text-campus-navy`}
    >
      {initials || '—'}
    </span>
  )
}

function profileMetaLines(ctx: Ctx, profile: PublicProfile): string[] {
  const lines: string[] = []
  const department = localized(
    ctx.language,
    profile.departmentNameFr,
    profile.departmentNameAr,
  )
  if (department) lines.push(department)
  const level = localized(
    ctx.language,
    profile.levelNameFr,
    profile.levelNameAr,
  )
  if (level) lines.push(level)
  const group =
    localized(ctx.language, profile.groupNameFr, profile.groupNameAr) ||
    profile.groupCode
  if (group) lines.push(group)
  if (profile.title) lines.push(profile.title)
  if (profile.officeRoom) lines.push(profile.officeRoom)
  return lines
}

function MessageAction({
  ctx,
  profile,
}: {
  ctx: Ctx
  profile: PublicProfile
}) {
  if (profile.isSelf) return null
  if (canMessageProfile(profile)) {
    return (
      <Link
        to={`/modules/messages?recipient=${profile.id}`}
        className="inline-flex items-center rounded-xl border border-campus-navy/15 bg-campus-white px-4 py-2 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
      >
        {ctx.copy.message}
      </Link>
    )
  }
  return (
    <p role="note" className="w-full text-xs leading-5 text-campus-navy/60">
      {ctx.copy.messageRefused}
    </p>
  )
}

function LoginRequired({ ctx }: { ctx: Ctx }) {
  return (
    <Card className="p-6 text-center">
      <p className="text-sm leading-7 text-campus-navy/70">
        {ctx.copy.loginNote}
      </p>
      <Link
        to="/auth/login"
        className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
      >
        {ctx.demoCopy.messages.login}
      </Link>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Directory                                                           */
/* ------------------------------------------------------------------ */

export function RealDirectory() {
  const ctx = useCtx()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<UserRole | ''>('')
  const [departmentId, setDepartmentId] = useState('')
  const [levelId, setLevelId] = useState('')
  const [groupId, setGroupId] = useState('')
  const [structure, setStructure] = useState<AcademicStructure | null>(null)
  const [profiles, setProfiles] = useState<PublicProfile[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const avatarUrls = useAvatarUrls(profiles)

  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void listAcademicStructure().then((result) => {
      if (!cancelled && result.data) setStructure(result.data)
    })
    return () => {
      cancelled = true
    }
  }, [ctx.userId])

  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        setLoading(true)
        const result = await searchDirectory({
          query,
          role: role || null,
          departmentId: departmentId || null,
          levelId: levelId || null,
          groupId: groupId || null,
          limit: DIRECTORY_PAGE_SIZE,
          offset: 0,
        })
        if (cancelled) return
        setLoading(false)
        if (result.error || !result.data) {
          setError(true)
          return
        }
        setError(false)
        setProfiles(result.data.profiles)
        setTotalCount(result.data.totalCount)
      })()
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [ctx.userId, query, role, departmentId, levelId, groupId, reloadKey])

  if (!ctx.userId) return <LoginRequired ctx={ctx} />

  const hasFilters = Boolean(
    query.trim() || role || departmentId || levelId || groupId,
  )
  const loadMore = async () => {
    setLoadingMore(true)
    const result = await searchDirectory({
      query,
      role: role || null,
      departmentId: departmentId || null,
      levelId: levelId || null,
      groupId: groupId || null,
      limit: DIRECTORY_PAGE_SIZE,
      offset: profiles.length,
    })
    setLoadingMore(false)
    if (result.error || !result.data) {
      setError(true)
      return
    }
    setProfiles((current) => [...current, ...result.data!.profiles])
    setTotalCount(result.data.totalCount)
  }

  const departmentOptions = [
    { value: '', label: ctx.copy.allDepartments },
    ...(structure?.departments ?? []).map((item) => ({
      value: item.id,
      label: localized(ctx.language, item.name_fr, item.name_ar),
    })),
  ]
  const levelOptions = [
    { value: '', label: ctx.copy.allLevels },
    ...(structure?.levels ?? []).map((item) => ({
      value: item.id,
      label: localized(ctx.language, item.name_fr, item.name_ar),
    })),
  ]
  const groupOptions = [
    { value: '', label: ctx.copy.allGroups },
    ...(structure?.groups ?? [])
      .filter(
        (item) =>
          (!departmentId || item.department_id === departmentId) &&
          (!levelId || item.level_id === levelId),
      )
      .map((item) => ({
        value: item.id,
        label:
          localized(ctx.language, item.name_fr, item.name_ar) || item.code,
      })),
  ]

  return (
    <div>
      <p
        role="note"
        className="mb-5 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm font-semibold leading-6 text-campus-navy"
      >
        {ctx.copy.messagingSoon}
      </p>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <FormField
          label={ctx.copy.searchLabel}
          type="search"
          value={query}
          placeholder={ctx.copy.searchPlaceholder}
          onChange={(event) => setQuery(event.target.value)}
        />
        <SelectField
          label={ctx.copy.roleLabel}
          value={role}
          onChange={(event) => setRole(event.target.value as UserRole | '')}
          options={[
            { value: '', label: ctx.copy.allRoles },
            { value: 'student', label: ctx.copy.roles.student },
            { value: 'teacher', label: ctx.copy.roles.teacher },
            { value: 'admin', label: ctx.copy.roles.admin },
          ]}
        />
        <SelectField
          label={ctx.copy.departmentLabel}
          value={departmentId}
          onChange={(event) => {
            setDepartmentId(event.target.value)
            setGroupId('')
          }}
          options={departmentOptions}
        />
        <SelectField
          label={ctx.copy.levelLabel}
          value={levelId}
          onChange={(event) => {
            setLevelId(event.target.value)
            setGroupId('')
          }}
          options={levelOptions}
        />
        <SelectField
          label={ctx.copy.groupLabel}
          value={groupId}
          onChange={(event) => setGroupId(event.target.value)}
          options={groupOptions}
        />
      </div>

      <div className="mt-6">
        {loading ? (
          <DemoLoading variant="real" />
        ) : error ? (
          <DemoError variant="real" onRetry={() => setReloadKey((key) => key + 1)} />
        ) : profiles.length === 0 ? (
          <DemoEmpty
            title={hasFilters ? ctx.copy.noResultsTitle : ctx.copy.emptyTitle}
            description={
              hasFilters ? ctx.copy.noResultsText : ctx.copy.emptyText
            }
          />
        ) : (
          <>
            <p className="mb-4 text-sm font-semibold text-campus-navy/60">
              {ctx.copy.resultsCount.replace('{count}', String(totalCount))}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profiles.map((profile) => {
                const meta = profileMetaLines(ctx, profile)
                return (
                  <Card key={profile.id} className="flex flex-col p-5">
                    <div className="flex items-start gap-3">
                      <AvatarImage profile={profile} urls={avatarUrls} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-campus-navy">
                            {profile.fullName}
                          </h2>
                          {profile.isSelf ? (
                            <Badge tone="navy">{ctx.copy.you}</Badge>
                          ) : null}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <RoleBadge copy={ctx.copy} role={profile.role} />
                          {profile.isDirectoryHidden ? (
                            <Badge tone="neutral">
                              {ctx.copy.hiddenBadge}
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 flex-1 text-sm leading-6 text-campus-navy/60">
                      {meta.length > 0
                        ? meta.join(' · ')
                        : ctx.copy.departmentNotSpecified}
                    </p>
                    <div className="mt-3 flex flex-wrap items-start gap-2 border-t border-campus-navy/10 pt-3">
                      <Link
                        to={`/profils/${profile.id}`}
                        className="inline-flex items-center rounded-xl bg-campus-blue px-4 py-2 text-sm font-semibold text-white hover:bg-campus-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                      >
                        {ctx.copy.viewProfile}
                      </Link>
                      <MessageAction ctx={ctx} profile={profile} />
                    </div>
                  </Card>
                )
              })}
            </div>
            {profiles.length < totalCount ? (
              <div className="mt-6 text-center">
                <Button
                  variant="outline"
                  disabled={loadingMore}
                  onClick={() => void loadMore()}
                >
                  {ctx.copy.loadMore}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Own privacy settings editor (profile page + account page)           */
/* ------------------------------------------------------------------ */

export function PrivacySettingsEditor({ userId }: { userId: string }) {
  const { language } = useDemoCopy()
  const copy = directoryCopy[language].privacy
  const [settings, setSettings] = useState<PrivacySettingsInput | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    void getOwnPrivacySettings(userId).then((result) => {
      if (cancelled) return
      if (result.error || !result.data) {
        setLoadError(true)
        return
      }
      setLoadError(false)
      setSettings(result.data)
    })
    return () => {
      cancelled = true
    }
  }, [userId, reloadKey])

  const patch = (partial: Partial<PrivacySettingsInput>) => {
    setSaved(false)
    setSaveError(false)
    setSettings((current) => (current ? { ...current, ...partial } : current))
  }

  const save = async () => {
    if (!settings) return
    setSaving(true)
    setSaved(false)
    setSaveError(false)
    const result = await updateOwnPrivacySettings(userId, settings)
    setSaving(false)
    if (result.error) {
      setSaveError(true)
      return
    }
    setSaved(true)
  }

  const visibilityOptions = (
    Object.entries(copy.visibilityOptions) as [
      ProfileDirectoryVisibility,
      string,
    ][]
  ).map(([value, label]) => ({ value, label }))
  const preferenceOptions = (
    Object.entries(copy.preferenceOptions) as [
      ProfileContactPreference,
      string,
    ][]
  ).map(([value, label]) => ({ value, label }))

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-bold text-campus-navy">{copy.title}</h2>
      <p className="mt-1 text-sm leading-6 text-campus-navy/60">{copy.note}</p>
      {loadError ? (
        <div className="mt-4">
          <DemoError variant="real" onRetry={() => setReloadKey((key) => key + 1)} />
        </div>
      ) : settings === null ? (
        <div className="mt-4">
          <DemoLoading variant="real" />
        </div>
      ) : (
        <>
          {saved ? (
            <p
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
            >
              {copy.saved}
            </p>
          ) : null}
          {saveError ? (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
            >
              {copy.saveError}
            </p>
          ) : null}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.visibilityLabel}
              value={settings.directoryVisibility}
              onChange={(event) =>
                patch({
                  directoryVisibility: event.target
                    .value as ProfileDirectoryVisibility,
                })
              }
              options={visibilityOptions}
            />
            <SelectField
              label={copy.contactLabel}
              value={settings.contactPreference}
              onChange={(event) =>
                patch({
                  contactPreference: event.target
                    .value as ProfileContactPreference,
                })
              }
              options={preferenceOptions}
            />
            <SelectField
              label={copy.messageLabel}
              value={settings.messagePreference}
              onChange={(event) =>
                patch({
                  messagePreference: event.target
                    .value as ProfileContactPreference,
                })
              }
              options={preferenceOptions}
            />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <CheckboxField
              label={copy.showDepartment}
              checked={settings.showDepartment}
              onChange={(checked) => patch({ showDepartment: checked })}
            />
            <CheckboxField
              label={copy.showLevel}
              checked={settings.showLevel}
              onChange={(checked) => patch({ showLevel: checked })}
            />
            <CheckboxField
              label={copy.showGroup}
              checked={settings.showGroup}
              onChange={(checked) => patch({ showGroup: checked })}
            />
            <CheckboxField
              label={copy.showTitle}
              checked={settings.showTitle}
              onChange={(checked) => patch({ showTitle: checked })}
            />
            <CheckboxField
              label={copy.showOffice}
              checked={settings.showOffice}
              onChange={(checked) => patch({ showOffice: checked })}
            />
            <CheckboxField
              label={copy.showAvatar}
              checked={settings.showAvatar}
              onChange={(checked) => patch({ showAvatar: checked })}
            />
          </div>
          <div className="mt-5">
            <Button disabled={saving} onClick={() => void save()}>
              {copy.save}
            </Button>
          </div>
        </>
      )}
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Public profile                                                      */
/* ------------------------------------------------------------------ */

export function RealProfile({ profileId }: { profileId: string }) {
  const ctx = useCtx()
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const avatarUrls = useAvatarUrls(profile ? [profile] : [])

  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      const result = await getPublicProfile(profileId)
      if (cancelled) return
      setLoading(false)
      if (result.error) {
        setError(true)
        return
      }
      setError(false)
      setProfile(result.data)
    })()
    return () => {
      cancelled = true
    }
  }, [ctx.userId, profileId, reloadKey])

  if (!ctx.userId) return <LoginRequired ctx={ctx} />
  if (loading) return <DemoLoading variant="real" />
  if (error) {
    return <DemoError variant="real" onRetry={() => setReloadKey((key) => key + 1)} />
  }
  if (!profile) {
    return (
      <DemoEmpty
        title={ctx.copy.notFoundTitle}
        description={ctx.copy.notFoundText}
      />
    )
  }

  const meta = profileMetaLines(ctx, profile)
  return (
    <div>
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <AvatarImage
            profile={profile}
            urls={avatarUrls}
            sizeClass="size-20"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-campus-navy">
                {profile.fullName}
              </h2>
              {profile.isSelf ? (
                <Badge tone="navy">{ctx.copy.you}</Badge>
              ) : null}
              {profile.isDirectoryHidden ? (
                <Badge tone="neutral">{ctx.copy.hiddenBadge}</Badge>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <RoleBadge copy={ctx.copy} role={profile.role} />
              {!profile.isSelf ? (
                <Badge tone={canContactProfile(profile) ? 'teal' : 'neutral'}>
                  {canContactProfile(profile)
                    ? ctx.copy.contactAccepted
                    : ctx.copy.contactRefused}
                </Badge>
              ) : null}
            </div>
            <p className="mt-3 text-sm leading-6 text-campus-navy/60">
              {meta.length > 0
                ? meta.join(' · ')
                : ctx.copy.departmentNotSpecified}
            </p>
          </div>
        </div>
      </Card>

      <Card className="mt-6 p-5 sm:p-6">
        {profile.isSelf ? (
          <p className="text-sm leading-6 text-campus-navy/70">
            {ctx.copy.itsYou}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-start gap-2">
              <MessageAction ctx={ctx} profile={profile} />
            </div>
            <p className="mt-3 text-xs leading-5 text-campus-navy/55">
              {ctx.copy.messagingSoon}
            </p>
          </>
        )}
      </Card>

      {profile.isSelf && ctx.userId ? (
        <div className="mt-6">
          <PrivacySettingsEditor userId={ctx.userId} />
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Teacher picker (reusable: academic assignment, later lots)          */
/* ------------------------------------------------------------------ */

export function TeacherPicker({
  onSelect,
}: {
  onSelect: (teacher: PublicProfile) => void
}) {
  const { language } = useDemoCopy()
  const copy = directoryCopy[language]
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicProfile[]>([])
  const [searched, setSearched] = useState(false)
  const [selectedName, setSelectedName] = useState('')

  const queryTooShort = query.trim().length < 2
  const visibleResults = queryTooShort ? [] : results
  const visibleSearched = queryTooShort ? false : searched

  useEffect(() => {
    if (query.trim().length < 2) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void searchTeachers(query).then((result) => {
        if (cancelled) return
        setSearched(true)
        setResults(result.data ?? [])
      })
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query])

  return (
    <div>
      <FormField
        label={copy.picker.label}
        type="search"
        value={query}
        placeholder={copy.picker.placeholder}
        onChange={(event) => setQuery(event.target.value)}
      />
      {selectedName ? (
        <p role="status" className="mt-2 text-sm font-semibold text-campus-navy">
          {copy.picker.selected.replace('{name}', selectedName)}
        </p>
      ) : null}
      {visibleSearched && visibleResults.length === 0 ? (
        <p role="note" className="mt-2 text-xs leading-5 text-campus-navy/60">
          {copy.picker.empty}
        </p>
      ) : null}
      {visibleResults.length > 0 ? (
        <ul className="mt-2 space-y-2">
          {visibleResults.map((teacher) => (
            <li key={teacher.id}>
              <button
                type="button"
                className="flex w-full flex-wrap items-center gap-2 rounded-xl border border-campus-navy/10 bg-campus-white px-3.5 py-2.5 text-start text-sm font-semibold text-campus-navy hover:bg-campus-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                onClick={() => {
                  setSelectedName(teacher.fullName)
                  onSelect(teacher)
                }}
              >
                {teacher.fullName}
                <RoleBadge copy={copy} role={teacher.role} />
                {teacher.departmentNameFr || teacher.departmentNameAr ? (
                  <span className="text-xs font-medium text-campus-navy/55">
                    {localized(
                      language,
                      teacher.departmentNameFr,
                      teacher.departmentNameAr,
                    )}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
