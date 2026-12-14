import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { buttonStyles } from '../../components/ui/buttonStyles'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { CheckboxField, SelectField, TextareaField } from '../../components/demo/Fields'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { WidgetCard } from '../../pages/dashboard/DashboardWidgets'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { formatDate, formatDateTime } from '../demo/utils'
import { OFFICIAL_UNIVERSITY_EMAIL } from '../demo/officialLinks'
import type {
  AcademicDepartment,
  AcademicLevel,
  CampusPlace,
  Club,
  ClubEvent,
  ClubEventSummary,
  ClubMembership,
  ClubSummary,
  Internship,
  LostFoundItem,
  ReportCategory,
  StudentService,
} from '../../types/database'
import {
  campusLifeCopy,
  type CampusLifeCopy,
} from './campusLifeCopy'
import {
  answerClubInvitation,
  canClaimLostItem,
  canManageServices,
  canModerateCampusLife,
  canResolveLostItem,
  cancelClubEventRegistration,
  claimLostFoundItem,
  createCampusPlace,
  createClub,
  createClubEvent,
  createInternship,
  createLostFoundItem,
  createStudentService,
  decideMembership,
  deleteCampusPlace,
  deleteClub,
  deleteClubEvent,
  deleteInternship,
  deleteLostFoundItem,
  deleteStudentService,
  getLostFoundClaim,
  getMyCampusLifeSummary,
  inviteClubMember,
  isClubManagerSummary,
  isInternshipOpen,
  leaveClub,
  listCampusPlaces,
  listClubEventSummaries,
  listClubEvents,
  listClubMembers,
  listClubSummaries,
  listClubs,
  listInternships,
  listLostFoundItems,
  listMyMemberships,
  listStudentServices,
  moderateCampusLife,
  reapplyToClub,
  registerForClubEvent,
  removeClubMember,
  reportCampusLife,
  requestJoinClub,
  resolveLostFoundItem,
  setCampusPlaceStatus,
  setClubEventStatus,
  setClubLogoPath,
  setClubStatus,
  setInternshipStatus,
  setLostFoundPhotoPath,
  setMembershipBanned,
  setMembershipRole,
  setStudentServiceStatus,
  signedClubLogoUrl,
  signedLostFoundPhotoUrl,
  updateCampusPlace,
  updateClub,
  updateClubEvent,
  updateInternship,
  updateLostFoundItem,
  updateStudentService,
  uploadClubLogo,
  uploadLostFoundPhoto,
  withdrawLostFoundClaim,
  type CampusLifeReportTarget,
  type CampusPlaceInput,
  type ClubEventInput,
  type ClubInput,
  type InternshipInput,
  type LostFoundInput,
  type StudentServiceInput,
} from './campusLifeService'
import { listAcademicStructure } from './structureService'
import { listPublicProfiles } from './directoryService'

/**
 * Lot G real campus-life pages (SQL 17). Content starts empty and is
 * entered by the administration (manage_services), club managers and
 * members — nothing official is invented or seeded here. Drafts are
 * only shown to their managers/admin (RLS + client filter), lost &
 * found claims never expose an email/phone, and the campus map is a
 * list view (no external map CDN).
 */

type Language = 'fr' | 'ar'

function pick(fr: string, ar: string | null | undefined, language: Language) {
  return language === 'ar' && ar ? ar : fr
}

function useCampusLife() {
  const { language } = useDemoCopy()
  const { user, role, adminPermissions, loading } = useAuth()
  const copy = campusLifeCopy[language]
  return {
    language,
    copy,
    user,
    role,
    loading,
    manage: canManageServices(role, adminPermissions),
    moderate: canModerateCampusLife(role, adminPermissions),
  }
}

function LoginGate({ copy }: { copy: CampusLifeCopy }) {
  return (
    <Card className="p-6 text-center">
      <p className="text-sm leading-6 text-campus-navy/65">{copy.loginNote}</p>
      <Link
        to="/auth/login"
        className={buttonStyles({ variant: 'primary', size: 'sm', className: 'mt-4' })}
      >
        {copy.login}
      </Link>
    </Card>
  )
}

function Notice({ text, tone = 'ok' }: { text: string; tone?: 'ok' | 'error' }) {
  if (!text) return null
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error'
          ? 'mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800'
          : 'mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800'
      }
    >
      {text}
    </p>
  )
}

function Toolbar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3">{children}</div>
  )
}

function SearchField({
  copy,
  value,
  onChange,
}: {
  copy: CampusLifeCopy
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="min-w-56 flex-1">
      <FormField
        label={copy.searchPlaceholder}
        type="search"
        value={value}
        placeholder={copy.searchPlaceholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

function StatusBadge({
  status,
  copy,
}: {
  status: string
  copy: CampusLifeCopy
}) {
  if (status === 'published') return null
  const label =
    copy.statuses[status as keyof typeof copy.statuses] ?? status
  return <Badge tone="accent">{label}</Badge>
}

function SourceLine({
  sourceUrl,
  sourceDate,
  copy,
  language,
}: {
  sourceUrl: string | null
  sourceDate: string | null
  copy: CampusLifeCopy
  language: Language
}) {
  if (!sourceUrl && !sourceDate) return null
  return (
    <p className="mt-2 text-xs text-campus-navy/50">
      {copy.source}
      {sourceDate ? ` · ${formatDate(sourceDate, language)}` : ''}
      {sourceUrl ? (
        <>
          {' · '}
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-campus-blue underline"
          >
            {sourceUrl}
          </a>
        </>
      ) : null}
    </p>
  )
}

function SignedImage({
  path,
  kind,
  alt,
}: {
  path: string | null
  kind: 'logo' | 'photo'
  alt: string
}) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    if (!path) return
    void (async () => {
      const result =
        kind === 'logo'
          ? await signedClubLogoUrl(path)
          : await signedLostFoundPhotoUrl(path)
      if (!cancelled && result.data) setUrl(result.data)
    })()
    return () => {
      cancelled = true
    }
  }, [path, kind])
  if (!path || !url) return null
  return (
    <img
      src={url}
      alt={alt}
      className="mb-3 max-h-48 w-full rounded-xl object-cover"
    />
  )
}

function ReportControls({
  targetType,
  targetId,
  copy,
  moderate,
  removed,
  onDone,
}: {
  targetType: CampusLifeReportTarget
  targetId: string
  copy: CampusLifeCopy
  moderate: boolean
  removed: boolean
  onDone: () => void
}) {
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState<ReportCategory>('other')
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const submitReport = async () => {
    const result = await reportCampusLife(targetType, targetId, category, reason)
    if (result.error) {
      setError(copy.genericError)
      return
    }
    setOpen(false)
    setMessage(copy.reportSent)
  }

  const moderateAction = async (action: 'removed' | 'restored') => {
    const result = await moderateCampusLife(
      targetType,
      targetId,
      action,
      reason.trim() || copy.moderateReason,
    )
    if (result.error) {
      setError(copy.genericError)
      return
    }
    onDone()
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        {copy.report}
      </Button>
      {moderate ? (
        <Button
          variant="ghost"
          size="sm"
          className="text-red-600 hover:bg-red-50"
          onClick={() => void moderateAction(removed ? 'restored' : 'removed')}
        >
          {removed ? copy.moderateRestore : copy.moderateRemove}
        </Button>
      ) : null}
      {message ? (
        <span role="status" className="text-xs font-semibold text-emerald-700">
          {message}
        </span>
      ) : null}
      {error ? (
        <span role="alert" className="text-xs font-semibold text-red-600">
          {error}
        </span>
      ) : null}
      <Modal
        open={open}
        title={copy.reportTitle}
        onClose={() => setOpen(false)}
        closeLabel={copy.close}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void submitReport()}>{copy.report}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <SelectField
            label={copy.reportCategory}
            value={category}
            onChange={(event) => setCategory(event.target.value as ReportCategory)}
            options={(
              Object.entries(copy.reportCategories) as [ReportCategory, string][]
            ).map(([value, label]) => ({ value, label }))}
          />
          <TextareaField
            label={copy.reportReason}
            value={reason}
            rows={3}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
      </Modal>
    </span>
  )
}

function BilingualFields({
  copy,
  nameFr,
  nameAr,
  descriptionFr,
  descriptionAr,
  onChange,
  nameLabels = false,
}: {
  copy: CampusLifeCopy
  nameFr: string
  nameAr: string
  descriptionFr: string
  descriptionAr: string
  onChange: (patch: Record<string, string>) => void
  nameLabels?: boolean
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label={nameLabels ? copy.nameFr : copy.titleFr}
          value={nameFr}
          onChange={(event) => onChange({ nameFr: event.target.value })}
          required
        />
        <FormField
          label={nameLabels ? copy.nameAr : copy.titleAr}
          value={nameAr}
          dir="rtl"
          onChange={(event) => onChange({ nameAr: event.target.value })}
          required
        />
      </div>
      <TextareaField
        label={copy.descriptionFr}
        value={descriptionFr}
        rows={3}
        onChange={(event) => onChange({ descriptionFr: event.target.value })}
        required
      />
      <TextareaField
        label={copy.descriptionAr}
        value={descriptionAr}
        dir="rtl"
        rows={3}
        onChange={(event) => onChange({ descriptionAr: event.target.value })}
        required
      />
    </>
  )
}

function SourceFields({
  copy,
  sourceUrl,
  sourceDate,
  onChange,
}: {
  copy: CampusLifeCopy
  sourceUrl: string
  sourceDate: string
  onChange: (patch: Record<string, string>) => void
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField
        label={copy.sourceUrl}
        value={sourceUrl}
        onChange={(event) => onChange({ sourceUrl: event.target.value })}
      />
      <FormField
        label={copy.sourceDate}
        type="date"
        value={sourceDate}
        onChange={(event) => onChange({ sourceDate: event.target.value })}
      />
    </div>
  )
}

function StatusField({
  copy,
  value,
  onChange,
  options,
}: {
  copy: CampusLifeCopy
  value: string
  onChange: (value: string) => void
  options: string[]
}) {
  return (
    <SelectField
      label={copy.status}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      options={options.map((option) => ({
        value: option,
        label: copy.statuses[option as keyof typeof copy.statuses] ?? option,
      }))}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Clubs + events                                                      */
/* ------------------------------------------------------------------ */

const emptyClubDraft = (): ClubInput => ({
  nameFr: '',
  nameAr: '',
  descriptionFr: '',
  descriptionAr: '',
  category: 'other',
  contactEmail: '',
  contactPhone: '',
  contactUrl: '',
  meetingInfoFr: '',
  meetingInfoAr: '',
  sourceUrl: '',
  sourceDate: '',
  status: 'draft',
})

const emptyEventDraft = (clubId: string): ClubEventInput => ({
  clubId,
  titleFr: '',
  titleAr: '',
  descriptionFr: '',
  descriptionAr: '',
  locationFr: '',
  locationAr: '',
  startsAt: '',
  endsAt: '',
  audience: 'all',
  capacity: null,
  status: 'draft',
})

function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function RealClubs() {
  const { language, copy, user, loading, manage, moderate } = useCampusLife()
  const [searchParams] = useSearchParams()
  const [clubs, setClubs] = useState<Club[]>([])
  const [summaries, setSummaries] = useState<Map<string, ClubSummary>>(new Map())
  const [events, setEvents] = useState<ClubEvent[]>([])
  const [eventSummaries, setEventSummaries] = useState<
    Map<string, ClubEventSummary>
  >(new Map())
  const [myMemberships, setMyMemberships] = useState<ClubMembership[]>([])
  const [members, setMembers] = useState<ClubMembership[]>([])
  const [memberNames, setMemberNames] = useState<Map<string, string>>(new Map())
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [selectedClubId, setSelectedClubId] = useState<string | null>(
    searchParams.get('club'),
  )
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [clubEditor, setClubEditor] = useState<{
    club: Club | null
    draft: ClubInput
    logo: File | null
  } | null>(null)
  const [eventEditor, setEventEditor] = useState<{
    event: ClubEvent | null
    draft: ClubEventInput
  } | null>(null)
  const [inviteUserId, setInviteUserId] = useState('')

  const reload = useCallback(async () => {
    if (!user) return
    const [clubsResult, summariesResult, eventsResult, eventSummariesResult, mineResult] =
      await Promise.all([
        listClubs({ includeDrafts: true }),
        listClubSummaries(),
        listClubEvents({ includeDrafts: true }),
        listClubEventSummaries(),
        listMyMemberships(user.id),
      ])
    if (
      clubsResult.error ||
      summariesResult.error ||
      eventsResult.error ||
      eventSummariesResult.error ||
      mineResult.error
    ) {
      setState('error')
      return
    }
    setClubs(clubsResult.data ?? [])
    setSummaries(summariesResult.data ?? new Map())
    setEvents(eventsResult.data ?? [])
    setEventSummaries(eventSummariesResult.data ?? new Map())
    setMyMemberships(mineResult.data ?? [])
    setState('ready')
  }, [user])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await reload()
    })()
    return () => {
      cancelled = true
    }
  }, [reload])

  const visibleClubs = useMemo(
    () =>
      clubs.filter((club) => {
        // Drafts/archived: manager or admin only (RLS already gates).
        if (
          club.status !== 'published' &&
          !manage &&
          !isClubManagerSummary(summaries.get(club.id))
        ) {
          return false
        }
        if (category !== 'all' && club.category !== category) return false
        const needle = search.trim().toLowerCase()
        if (!needle) return true
        return [club.name_fr, club.name_ar, club.description_fr, club.description_ar]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      }),
    [clubs, summaries, manage, category, search],
  )

  const selectedClub =
    visibleClubs.find((club) => club.id === selectedClubId) ??
    clubs.find((club) => club.id === selectedClubId) ??
    null
  const selectedSummary = selectedClub
    ? summaries.get(selectedClub.id)
    : undefined
  const canManageSelected =
    manage || isClubManagerSummary(selectedSummary)
  const myMembershipByClub = useMemo(
    () => new Map(myMemberships.map((m) => [m.club_id, m])),
    [myMemberships],
  )
  const manageableClubs = clubs.filter(
    (club) => manage || isClubManagerSummary(summaries.get(club.id)),
  )

  const loadMembers = useCallback(
    async (clubId: string) => {
      const result = await listClubMembers(clubId)
      if (result.error || !result.data) {
        setMembers([])
        return
      }
      setMembers(result.data)
      const profiles = await listPublicProfiles(
        result.data.map((member) => member.user_id),
      )
      setMemberNames(
        new Map((profiles.data ?? []).map((profile) => [profile.id, profile.fullName])),
      )
    },
    [],
  )

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (cancelled) return
      if (selectedClub && canManageSelected) {
        await loadMembers(selectedClub.id)
      } else {
        setMembers([])
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClubId, canManageSelected])

  if (loading) return <DemoLoading variant="real" />
  if (!user) return <LoginGate copy={copy} />

  const act = async (action: Promise<{ error: string | null }>) => {
    const result = await action
    if (result.error) {
      setError(copy.genericError)
      return false
    }
    setError('')
    setNotice(copy.saved)
    await reload()
    if (selectedClub) await loadMembers(selectedClub.id)
    return true
  }

  const saveClub = async () => {
    if (!clubEditor) return
    const result = clubEditor.club
      ? await updateClub(clubEditor.club.id, clubEditor.draft)
      : await createClub(clubEditor.draft, user.id)
    if (result.error || !result.data) {
      setError(copy.required)
      return
    }
    if (clubEditor.logo) {
      const uploaded = await uploadClubLogo(result.data.id, clubEditor.logo)
      if (uploaded.data) {
        await setClubLogoPath(result.data.id, uploaded.data)
      }
    }
    setClubEditor(null)
    setSelectedClubId(result.data.id)
    setNotice(copy.saved)
    await reload()
  }

  const saveEvent = async () => {
    if (!eventEditor) return
    const draft = {
      ...eventEditor.draft,
      startsAt: eventEditor.draft.startsAt
        ? new Date(eventEditor.draft.startsAt).toISOString()
        : '',
      endsAt: eventEditor.draft.endsAt
        ? new Date(eventEditor.draft.endsAt).toISOString()
        : null,
    }
    const result = eventEditor.event
      ? await updateClubEvent(eventEditor.event.id, draft)
      : await createClubEvent(draft, user.id)
    if (result.error) {
      setError(copy.required)
      return
    }
    setEventEditor(null)
    setNotice(copy.saved)
    await reload()
  }

  const clubEvents = selectedClub
    ? events.filter(
        (event) =>
          event.club_id === selectedClub.id &&
          (event.status === 'published' || canManageSelected),
      )
    : events.filter((event) => event.status === 'published')

  const membershipButton = (club: Club) => {
    const summary = summaries.get(club.id)
    const mine = myMembershipByClub.get(club.id)
    if (club.status !== 'published') return null
    if (!summary?.my_status) {
      return (
        <Button
          size="sm"
          onClick={() => void act(requestJoinClub(club.id, user.id))}
        >
          {copy.joinClub}
        </Button>
      )
    }
    if (summary.my_status === 'pending') {
      return <Badge tone="accent">{copy.joinPending}</Badge>
    }
    if (summary.my_status === 'invited' && mine) {
      return (
        <span className="flex gap-1">
          <Button
            size="sm"
            onClick={() => void act(answerClubInvitation(mine.id, true))}
          >
            {copy.acceptInvitation}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void act(answerClubInvitation(mine.id, false))}
          >
            {copy.declineInvitation}
          </Button>
        </span>
      )
    }
    if (summary.my_status === 'rejected' && mine) {
      return (
        <span className="flex items-center gap-2">
          <Badge tone="neutral">{copy.rejectedClub}</Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void act(reapplyToClub(mine.id, user.id))}
          >
            {copy.reapplyClub}
          </Button>
        </span>
      )
    }
    if (summary.my_status === 'banned') {
      return <Badge tone="accent">{copy.bannedClub}</Badge>
    }
    return (
      <span className="flex items-center gap-2">
        <Badge tone="teal">
          {summary.my_role === 'manager' ? copy.managerBadge : copy.joinedClub}
        </Badge>
        {mine ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void act(leaveClub(mine.id, user.id))}
          >
            {copy.leaveClub}
          </Button>
        ) : null}
      </span>
    )
  }

  return (
    <div>
      <Notice text={notice} />
      <Notice text={error} tone="error" />
      <Toolbar>
        <SearchField copy={copy} value={search} onChange={setSearch} />
        <div className="min-w-48">
          <SelectField
            label={copy.category}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            options={[
              { value: 'all', label: copy.all },
              ...(
                Object.entries(copy.clubCategories) as [string, string][]
              ).map(([value, label]) => ({ value, label })),
            ]}
          />
        </div>
        {manage ? (
          <Button
            onClick={() =>
              setClubEditor({ club: null, draft: emptyClubDraft(), logo: null })
            }
          >
            {copy.addClub}
          </Button>
        ) : null}
        {manageableClubs.length > 0 ? (
          <Button
            variant="outline"
            onClick={() =>
              setEventEditor({
                event: null,
                draft: emptyEventDraft(
                  selectedClub?.id ?? manageableClubs[0].id,
                ),
              })
            }
          >
            {copy.addEvent}
          </Button>
        ) : null}
      </Toolbar>

      {state === 'loading' ? (
        <DemoLoading variant="real" />
      ) : state === 'error' ? (
        <DemoError variant="real" onRetry={() => void reload()} />
      ) : visibleClubs.length === 0 ? (
        <DemoEmpty title={copy.emptyClubsTitle} description={copy.emptyClubsText} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleClubs.map((club) => {
            const summary = summaries.get(club.id)
            return (
              <Card key={club.id} className="flex h-full flex-col p-5">
                <SignedImage
                  path={club.logo_path}
                  kind="logo"
                  alt={pick(club.name_fr, club.name_ar, language)}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue">{copy.clubCategories[club.category]}</Badge>
                  <StatusBadge status={club.status} copy={copy} />
                  <span className="text-xs font-semibold text-campus-navy/50">
                    {copy.memberCount.replace(
                      '{count}',
                      String(summary?.member_count ?? 0),
                    )}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-campus-navy">
                  {pick(club.name_fr, club.name_ar, language)}
                </h2>
                <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-6 text-campus-navy/65">
                  {pick(club.description_fr, club.description_ar, language)}
                </p>
                {pick(club.meeting_info_fr ?? '', club.meeting_info_ar, language) ? (
                  <p className="mt-2 text-xs text-campus-navy/55">
                    {pick(club.meeting_info_fr ?? '', club.meeting_info_ar, language)}
                  </p>
                ) : null}
                <SourceLine
                  sourceUrl={club.source_url}
                  sourceDate={club.source_date}
                  copy={copy}
                  language={language}
                />
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-campus-navy/10 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedClubId(club.id)}
                  >
                    {copy.clubDetail}
                  </Button>
                  {membershipButton(club)}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {selectedClub ? (
        <Card className="mt-6 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-campus-navy">
                {pick(selectedClub.name_fr, selectedClub.name_ar, language)}
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-campus-navy/65">
                {pick(
                  selectedClub.description_fr,
                  selectedClub.description_ar,
                  language,
                )}
              </p>
              {selectedClub.contact_email || selectedClub.contact_phone || selectedClub.contact_url ? (
                <p className="mt-2 text-sm text-campus-navy/60">
                  {[selectedClub.contact_email, selectedClub.contact_phone, selectedClub.contact_url]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              ) : null}
              <SourceLine
                sourceUrl={selectedClub.source_url}
                sourceDate={selectedClub.source_date}
                copy={copy}
                language={language}
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {canManageSelected ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setClubEditor({
                        club: selectedClub,
                        logo: null,
                        draft: {
                          nameFr: selectedClub.name_fr,
                          nameAr: selectedClub.name_ar,
                          descriptionFr: selectedClub.description_fr,
                          descriptionAr: selectedClub.description_ar,
                          category: selectedClub.category,
                          contactEmail: selectedClub.contact_email ?? '',
                          contactPhone: selectedClub.contact_phone ?? '',
                          contactUrl: selectedClub.contact_url ?? '',
                          meetingInfoFr: selectedClub.meeting_info_fr ?? '',
                          meetingInfoAr: selectedClub.meeting_info_ar ?? '',
                          sourceUrl: selectedClub.source_url ?? '',
                          sourceDate: selectedClub.source_date ?? '',
                          status: selectedClub.status,
                        },
                      })
                    }
                  >
                    {copy.edit}
                  </Button>
                  {selectedClub.status !== 'published' ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        void act(setClubStatus(selectedClub.id, 'published'))
                      }
                    >
                      {copy.publish}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void act(setClubStatus(selectedClub.id, 'draft'))
                      }
                    >
                      {copy.unpublish}
                    </Button>
                  )}
                  {selectedClub.status !== 'archived' ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void act(setClubStatus(selectedClub.id, 'archived'))
                      }
                    >
                      {copy.archive}
                    </Button>
                  ) : null}
                </>
              ) : null}
              {manage ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => void act(deleteClub(selectedClub.id))}
                >
                  {copy.remove}
                </Button>
              ) : null}
              <ReportControls
                targetType="club"
                targetId={selectedClub.id}
                copy={copy}
                moderate={moderate}
                removed={selectedClub.status === 'archived'}
                onDone={() => void reload()}
              />
            </div>
          </div>

          {canManageSelected ? (
            <div className="mt-6 border-t border-campus-navy/10 pt-4">
              <h3 className="text-base font-bold text-campus-navy">
                {copy.clubMembers}
              </h3>
              {members.length === 0 ? (
                <p className="mt-2 text-sm text-campus-navy/55">
                  {copy.noClubMembers}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {members.map((member) => (
                    <li
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-semibold text-campus-navy">
                        {memberNames.get(member.user_id) ?? member.user_id}
                        <span className="ms-2 font-normal text-campus-navy/50">
                          {copy.membershipRoles[member.role]} ·{' '}
                          {copy.membershipStatuses[member.status]}
                        </span>
                      </span>
                      <span className="flex flex-wrap gap-1">
                        {member.status === 'pending' ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() =>
                                void act(decideMembership(member.id, 'active'))
                              }
                            >
                              {copy.approveMember}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void act(decideMembership(member.id, 'rejected'))
                              }
                            >
                              {copy.rejectMember}
                            </Button>
                          </>
                        ) : null}
                        {member.status === 'active' && member.role === 'member' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void act(setMembershipRole(member.id, 'manager'))
                            }
                          >
                            {copy.promoteManager}
                          </Button>
                        ) : null}
                        {member.status === 'active' && member.role === 'manager' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void act(setMembershipRole(member.id, 'member'))
                            }
                          >
                            {copy.demoteManager}
                          </Button>
                        ) : null}
                        {member.status === 'active' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              void act(setMembershipBanned(member.id, true))
                            }
                          >
                            {copy.banMember}
                          </Button>
                        ) : null}
                        {member.status === 'banned' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void act(setMembershipBanned(member.id, false))
                            }
                          >
                            {copy.unbanMember}
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => void act(removeClubMember(member.id))}
                        >
                          {copy.removeMember}
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <div className="min-w-64 flex-1">
                  <FormField
                    label={copy.inviteUserId}
                    value={inviteUserId}
                    onChange={(event) => setInviteUserId(event.target.value)}
                  />
                  <p className="mt-1 text-xs text-campus-navy/50">{copy.inviteHint}</p>
                </div>
                <Button
                  variant="outline"
                  disabled={!inviteUserId.trim()}
                  onClick={() =>
                    void act(
                      inviteClubMember(selectedClub.id, inviteUserId.trim()),
                    ).then((done) => {
                      if (done) setInviteUserId('')
                    })
                  }
                >
                  {copy.inviteMember}
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      ) : null}

      <h2 className="mt-8 text-xl font-bold text-campus-navy">
        {copy.eventsTitle}
      </h2>
      {clubEvents.length === 0 ? (
        <div className="mt-4">
          <DemoEmpty title={copy.emptyEventsTitle} description={copy.emptyEventsText} />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {clubEvents.map((event) => {
            const summary = eventSummaries.get(event.id)
            const club = clubs.find((entry) => entry.id === event.club_id)
            const canManageEvent =
              manage || isClubManagerSummary(summaries.get(event.club_id))
            return (
              <Card key={event.id} className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue">{copy.audiences[event.audience]}</Badge>
                  <StatusBadge status={event.status} copy={copy} />
                  {club ? (
                    <span className="text-xs font-semibold text-campus-navy/50">
                      {pick(club.name_fr, club.name_ar, language)}
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-3 text-base font-bold text-campus-navy">
                  {pick(event.title_fr, event.title_ar, language)}
                </h3>
                <p className="mt-1 text-sm leading-6 text-campus-navy/65">
                  {pick(event.description_fr, event.description_ar, language)}
                </p>
                <p className="mt-2 text-xs font-semibold text-campus-navy/55">
                  {formatDateTime(event.starts_at, language)}
                  {event.ends_at
                    ? ` → ${formatDateTime(event.ends_at, language)}`
                    : ''}
                  {pick(event.location_fr ?? '', event.location_ar, language)
                    ? ` · ${pick(event.location_fr ?? '', event.location_ar, language)}`
                    : ''}
                </p>
                <p className="mt-1 text-xs text-campus-navy/50">
                  {copy.registeredCount.replace(
                    '{count}',
                    String(summary?.registered_count ?? 0),
                  )}
                  {event.capacity ? ` / ${event.capacity}` : ''}
                  {(summary?.waitlisted_count ?? 0) > 0
                    ? ` · ${copy.waitlistedCount.replace('{count}', String(summary?.waitlisted_count))}`
                    : ''}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-campus-navy/10 pt-3">
                  {event.status === 'published' ? (
                    summary?.my_status === 'registered' ||
                    summary?.my_status === 'waitlisted' ? (
                      <>
                        <Badge tone="teal">
                          {summary.my_status === 'registered'
                            ? copy.registeredEvent
                            : copy.waitlistedEvent}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void act(cancelClubEventRegistration(event.id))
                          }
                        >
                          {copy.cancelRegistration}
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => void act(registerForClubEvent(event.id))}
                      >
                        {copy.registerEvent}
                      </Button>
                    )
                  ) : null}
                  {canManageEvent ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setEventEditor({
                            event,
                            draft: {
                              clubId: event.club_id,
                              titleFr: event.title_fr,
                              titleAr: event.title_ar,
                              descriptionFr: event.description_fr,
                              descriptionAr: event.description_ar,
                              locationFr: event.location_fr ?? '',
                              locationAr: event.location_ar ?? '',
                              startsAt: toLocalInput(event.starts_at),
                              endsAt: toLocalInput(event.ends_at),
                              audience: event.audience,
                              capacity: event.capacity,
                              status: event.status,
                            },
                          })
                        }
                      >
                        {copy.edit}
                      </Button>
                      {event.status === 'draft' ? (
                        <Button
                          size="sm"
                          onClick={() =>
                            void act(setClubEventStatus(event.id, 'published'))
                          }
                        >
                          {copy.publish}
                        </Button>
                      ) : null}
                      {event.status === 'published' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            void act(setClubEventStatus(event.id, 'cancelled'))
                          }
                        >
                          {copy.cancelEvent}
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => void act(deleteClubEvent(event.id))}
                      >
                        {copy.remove}
                      </Button>
                    </>
                  ) : null}
                  <ReportControls
                    targetType="club_event"
                    targetId={event.id}
                    copy={copy}
                    moderate={moderate}
                    removed={event.status === 'cancelled'}
                    onDone={() => void reload()}
                  />
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal
        open={Boolean(clubEditor)}
        title={clubEditor?.club ? copy.editClub : copy.addClub}
        onClose={() => setClubEditor(null)}
        closeLabel={copy.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setClubEditor(null)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void saveClub()}>{copy.save}</Button>
          </>
        }
      >
        {clubEditor ? (
          <div className="space-y-4">
            <BilingualFields
              copy={copy}
              nameLabels
              nameFr={clubEditor.draft.nameFr}
              nameAr={clubEditor.draft.nameAr}
              descriptionFr={clubEditor.draft.descriptionFr}
              descriptionAr={clubEditor.draft.descriptionAr}
              onChange={(patch) =>
                setClubEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, ...patch } }
                    : current,
                )
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={copy.category}
                value={clubEditor.draft.category}
                onChange={(event) =>
                  setClubEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            category: event.target.value as ClubInput['category'],
                          },
                        }
                      : current,
                  )
                }
                options={(
                  Object.entries(copy.clubCategories) as [string, string][]
                ).map(([value, label]) => ({ value, label }))}
              />
              <StatusField
                copy={copy}
                value={clubEditor.draft.status}
                options={['draft', 'published', 'archived']}
                onChange={(value) =>
                  setClubEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            status: value as ClubInput['status'],
                          },
                        }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.contactEmail}
                value={clubEditor.draft.contactEmail ?? ''}
                onChange={(event) =>
                  setClubEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, contactEmail: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.contactPhone}
                value={clubEditor.draft.contactPhone ?? ''}
                onChange={(event) =>
                  setClubEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, contactPhone: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.meetingInfoFr}
                value={clubEditor.draft.meetingInfoFr ?? ''}
                onChange={(event) =>
                  setClubEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, meetingInfoFr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.meetingInfoAr}
                value={clubEditor.draft.meetingInfoAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setClubEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, meetingInfoAr: event.target.value } }
                      : current,
                  )
                }
              />
            </div>
            <SourceFields
              copy={copy}
              sourceUrl={clubEditor.draft.sourceUrl ?? ''}
              sourceDate={clubEditor.draft.sourceDate ?? ''}
              onChange={(patch) =>
                setClubEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, ...patch } }
                    : current,
                )
              }
            />
            <div>
              <FormField
                label={copy.uploadLogo}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  setClubEditor((current) =>
                    current
                      ? { ...current, logo: event.target.files?.[0] ?? null }
                      : current,
                  )
                }
              />
              <p className="mt-1 text-xs text-campus-navy/50">{copy.logoNote}</p>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(eventEditor)}
        title={eventEditor?.event ? copy.editEvent : copy.addEvent}
        onClose={() => setEventEditor(null)}
        closeLabel={copy.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEventEditor(null)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void saveEvent()}>{copy.save}</Button>
          </>
        }
      >
        {eventEditor ? (
          <div className="space-y-4">
            <SelectField
              label={copy.eventClub}
              value={eventEditor.draft.clubId}
              disabled={Boolean(eventEditor.event)}
              onChange={(event) =>
                setEventEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, clubId: event.target.value } }
                    : current,
                )
              }
              options={manageableClubs.map((club) => ({
                value: club.id,
                label: pick(club.name_fr, club.name_ar, language),
              }))}
            />
            <BilingualFields
              copy={copy}
              nameFr={eventEditor.draft.titleFr}
              nameAr={eventEditor.draft.titleAr}
              descriptionFr={eventEditor.draft.descriptionFr}
              descriptionAr={eventEditor.draft.descriptionAr}
              onChange={(patch) =>
                setEventEditor((current) =>
                  current
                    ? {
                        ...current,
                        draft: {
                          ...current.draft,
                          titleFr: patch.nameFr ?? current.draft.titleFr,
                          titleAr: patch.nameAr ?? current.draft.titleAr,
                          descriptionFr:
                            patch.descriptionFr ?? current.draft.descriptionFr,
                          descriptionAr:
                            patch.descriptionAr ?? current.draft.descriptionAr,
                        },
                      }
                    : current,
                )
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={copy.startsAt}
                type="datetime-local"
                value={eventEditor.draft.startsAt}
                onChange={(event) =>
                  setEventEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, startsAt: event.target.value } }
                      : current,
                  )
                }
                required
              />
              <FormField
                label={copy.endsAt}
                type="datetime-local"
                value={eventEditor.draft.endsAt ?? ''}
                onChange={(event) =>
                  setEventEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, endsAt: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.locationFr}
                value={eventEditor.draft.locationFr ?? ''}
                onChange={(event) =>
                  setEventEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, locationFr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.locationAr}
                value={eventEditor.draft.locationAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setEventEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, locationAr: event.target.value } }
                      : current,
                  )
                }
              />
              <SelectField
                label={copy.audience}
                value={eventEditor.draft.audience}
                onChange={(event) =>
                  setEventEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            audience: event.target.value as ClubEventInput['audience'],
                          },
                        }
                      : current,
                  )
                }
                options={(
                  Object.entries(copy.audiences) as [string, string][]
                ).map(([value, label]) => ({ value, label }))}
              />
              <FormField
                label={copy.capacity}
                type="number"
                min={1}
                value={eventEditor.draft.capacity ?? ''}
                onChange={(event) =>
                  setEventEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            capacity: event.target.value
                              ? Number(event.target.value)
                              : null,
                          },
                        }
                      : current,
                  )
                }
              />
              <StatusField
                copy={copy}
                value={eventEditor.draft.status}
                options={['draft', 'published', 'cancelled']}
                onChange={(value) =>
                  setEventEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            status: value as ClubEventInput['status'],
                          },
                        }
                      : current,
                  )
                }
              />
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Lost & found                                                        */
/* ------------------------------------------------------------------ */

const emptyLostDraft = (): LostFoundInput => ({
  itemType: 'lost',
  titleFr: '',
  titleAr: '',
  descriptionFr: '',
  descriptionAr: '',
  category: 'other',
  locationFr: '',
  locationAr: '',
  occurredAt: '',
  contactPreference: 'in_app',
})

export function RealLostFound() {
  const { language, copy, user, loading, manage, moderate } = useCampusLife()
  const [items, setItems] = useState<LostFoundItem[]>([])
  const [claims, setClaims] = useState<Map<string, string | null>>(new Map())
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading')
  const [search, setSearch] = useState('')
  const [itemType, setItemType] = useState('all')
  const [category, setCategory] = useState('all')
  const [mineOnly, setMineOnly] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<{
    item: LostFoundItem | null
    draft: LostFoundInput
    photo: File | null
  } | null>(null)

  const reload = useCallback(async () => {
    if (!user) return
    const result = await listLostFoundItems({
      statuses: mineOnly
        ? ['open', 'claimed', 'resolved', 'removed']
        : ['open', 'claimed'],
      reporterId: mineOnly ? user.id : undefined,
    })
    if (result.error || !result.data) {
      setState('error')
      return
    }
    setItems(result.data)
    setState('ready')
    // Claimer identity: only reporter/admin/claimer get a row back.
    const claimed = result.data.filter((item) => item.status === 'claimed')
    const entries = await Promise.all(
      claimed.map(async (item) => {
        const claim = await getLostFoundClaim(item.id)
        return [item.id, claim.data?.claimed_by ?? null] as const
      }),
    )
    setClaims(new Map(entries))
  }, [user, mineOnly])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await reload()
    })()
    return () => {
      cancelled = true
    }
  }, [reload])

  if (loading) return <DemoLoading variant="real" />
  if (!user) return <LoginGate copy={copy} />

  const visible = items.filter((item) => {
    if (itemType !== 'all' && item.item_type !== itemType) return false
    if (category !== 'all' && item.category !== category) return false
    const needle = search.trim().toLowerCase()
    if (!needle) return true
    return [
      item.title_fr,
      item.title_ar ?? '',
      item.description_fr,
      item.description_ar ?? '',
      item.location_fr ?? '',
      item.location_ar ?? '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle)
  })

  const act = async (action: Promise<{ error: string | null }>) => {
    const result = await action
    if (result.error) {
      setError(copy.genericError)
      return
    }
    setError('')
    setNotice(copy.saved)
    await reload()
  }

  const save = async () => {
    if (!editor) return
    const draft = {
      ...editor.draft,
      occurredAt: editor.draft.occurredAt
        ? new Date(editor.draft.occurredAt).toISOString()
        : null,
    }
    let itemId = editor.item?.id
    if (editor.item) {
      const result = await updateLostFoundItem(editor.item.id, draft)
      if (result.error) {
        setError(copy.required)
        return
      }
    } else {
      itemId = crypto.randomUUID()
      const result = await createLostFoundItem(draft, user.id, itemId)
      if (result.error) {
        setError(copy.required)
        return
      }
    }
    if (editor.photo && itemId) {
      const uploaded = await uploadLostFoundPhoto(user.id, itemId, editor.photo)
      if (uploaded.data) {
        await setLostFoundPhotoPath(itemId, uploaded.data)
      }
    }
    setEditor(null)
    setNotice(copy.saved)
    await reload()
  }

  return (
    <div>
      <Notice text={notice} />
      <Notice text={error} tone="error" />
      <p className="mb-4 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-3 text-sm leading-6 text-campus-navy/70">
        {copy.privacyNote}
      </p>
      <Toolbar>
        <SearchField copy={copy} value={search} onChange={setSearch} />
        <div className="min-w-40">
          <SelectField
            label={copy.lostTypes.lost + ' / ' + copy.lostTypes.found}
            value={itemType}
            onChange={(event) => setItemType(event.target.value)}
            options={[
              { value: 'all', label: copy.allItems },
              { value: 'lost', label: copy.lostTypes.lost },
              { value: 'found', label: copy.lostTypes.found },
            ]}
          />
        </div>
        <div className="min-w-40">
          <SelectField
            label={copy.category}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            options={[
              { value: 'all', label: copy.all },
              ...(
                Object.entries(copy.lostCategories) as [string, string][]
              ).map(([value, label]) => ({ value, label })),
            ]}
          />
        </div>
        <CheckboxField
          label={copy.myReports}
          checked={mineOnly}
          onChange={setMineOnly}
        />
        <Button
          onClick={() =>
            setEditor({ item: null, draft: emptyLostDraft(), photo: null })
          }
        >
          {copy.addLostItem}
        </Button>
      </Toolbar>

      {state === 'loading' ? (
        <DemoLoading variant="real" />
      ) : state === 'error' ? (
        <DemoError variant="real" onRetry={() => void reload()} />
      ) : visible.length === 0 ? (
        <DemoEmpty title={copy.emptyLostTitle} description={copy.emptyLostText} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => {
            const mine = item.reporter_id === user.id
            const claimedByMe = claims.get(item.id) === user.id
            return (
              <Card key={item.id} className="flex h-full flex-col p-5">
                <SignedImage
                  path={item.photo_path}
                  kind="photo"
                  alt={pick(item.title_fr, item.title_ar, language)}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={item.item_type === 'lost' ? 'accent' : 'teal'}>
                    {copy.lostTypes[item.item_type]}
                  </Badge>
                  <Badge tone="blue">{copy.lostCategories[item.category]}</Badge>
                  <Badge tone="neutral">{copy.lostStatuses[item.status]}</Badge>
                </div>
                <h2 className="mt-3 text-base font-bold text-campus-navy">
                  {pick(item.title_fr, item.title_ar, language)}
                </h2>
                <p className="mt-1.5 flex-1 text-sm leading-6 text-campus-navy/65">
                  {pick(item.description_fr, item.description_ar, language)}
                </p>
                <p className="mt-2 text-xs text-campus-navy/50">
                  {pick(item.location_fr ?? '', item.location_ar, language)}
                  {item.occurred_at
                    ? ` · ${formatDateTime(item.occurred_at, language)}`
                    : ''}
                  {' · '}
                  {copy.contactPreferences[item.contact_preference]}
                </p>
                {item.status === 'claimed' ? (
                  <p className="mt-1 text-xs font-semibold text-campus-navy/55">
                    {copy.claimedByNote}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-campus-navy/10 pt-3">
                  {canClaimLostItem(item, user.id) ? (
                    <Button
                      size="sm"
                      onClick={() => void act(claimLostFoundItem(item.id))}
                    >
                      {copy.claimItem}
                    </Button>
                  ) : null}
                  {item.status === 'claimed' && claimedByMe ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void act(withdrawLostFoundClaim(item.id))}
                    >
                      {copy.withdrawClaim}
                    </Button>
                  ) : null}
                  {canResolveLostItem(item, user.id, manage) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void act(resolveLostFoundItem(item.id))}
                    >
                      {copy.resolveItem}
                    </Button>
                  ) : null}
                  {mine || manage ? (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setEditor({
                            item,
                            photo: null,
                            draft: {
                              itemType: item.item_type,
                              titleFr: item.title_fr,
                              titleAr: item.title_ar ?? '',
                              descriptionFr: item.description_fr,
                              descriptionAr: item.description_ar ?? '',
                              category: item.category,
                              locationFr: item.location_fr ?? '',
                              locationAr: item.location_ar ?? '',
                              occurredAt: toLocalInput(item.occurred_at),
                              contactPreference: item.contact_preference,
                            },
                          })
                        }
                      >
                        {copy.edit}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => void act(deleteLostFoundItem(item.id))}
                      >
                        {copy.remove}
                      </Button>
                    </>
                  ) : null}
                  {!mine ? (
                    <ReportControls
                      targetType="lost_found_item"
                      targetId={item.id}
                      copy={copy}
                      moderate={moderate}
                      removed={item.status === 'removed'}
                      onDone={() => void reload()}
                    />
                  ) : null}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal
        open={Boolean(editor)}
        title={editor?.item ? copy.editLostItem : copy.addLostItem}
        onClose={() => setEditor(null)}
        closeLabel={copy.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditor(null)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void save()}>{copy.save}</Button>
          </>
        }
      >
        {editor ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={copy.lostTypes.lost + ' / ' + copy.lostTypes.found}
                value={editor.draft.itemType}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            itemType: event.target.value as LostFoundInput['itemType'],
                          },
                        }
                      : current,
                  )
                }
                options={[
                  { value: 'lost', label: copy.lostTypes.lost },
                  { value: 'found', label: copy.lostTypes.found },
                ]}
              />
              <SelectField
                label={copy.category}
                value={editor.draft.category}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            category: event.target.value as LostFoundInput['category'],
                          },
                        }
                      : current,
                  )
                }
                options={(
                  Object.entries(copy.lostCategories) as [string, string][]
                ).map(([value, label]) => ({ value, label }))}
              />
              <FormField
                label={copy.titleFr}
                value={editor.draft.titleFr}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, titleFr: event.target.value } }
                      : current,
                  )
                }
                required
              />
              <FormField
                label={copy.titleAr}
                value={editor.draft.titleAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, titleAr: event.target.value } }
                      : current,
                  )
                }
              />
            </div>
            <TextareaField
              label={copy.descriptionFr}
              value={editor.draft.descriptionFr}
              rows={3}
              onChange={(event) =>
                setEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, descriptionFr: event.target.value } }
                    : current,
                )
              }
              required
            />
            <TextareaField
              label={copy.descriptionAr}
              value={editor.draft.descriptionAr ?? ''}
              dir="rtl"
              rows={3}
              onChange={(event) =>
                setEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, descriptionAr: event.target.value } }
                    : current,
                )
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={copy.locationFr}
                value={editor.draft.locationFr ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, locationFr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.locationAr}
                value={editor.draft.locationAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, locationAr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.occurredAt}
                type="datetime-local"
                value={editor.draft.occurredAt ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, occurredAt: event.target.value } }
                      : current,
                  )
                }
              />
              <SelectField
                label={copy.contactPreference}
                value={editor.draft.contactPreference}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            contactPreference:
                              event.target.value as LostFoundInput['contactPreference'],
                          },
                        }
                      : current,
                  )
                }
                options={(
                  Object.entries(copy.contactPreferences) as [string, string][]
                ).map(([value, label]) => ({ value, label }))}
              />
            </div>
            <div>
              <FormField
                label={copy.uploadPhoto}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, photo: event.target.files?.[0] ?? null }
                      : current,
                  )
                }
              />
              <p className="mt-1 text-xs text-campus-navy/50">{copy.photoNote}</p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Internships                                                         */
/* ------------------------------------------------------------------ */

const emptyInternshipDraft = (): InternshipInput => ({
  titleFr: '',
  titleAr: '',
  organizationFr: '',
  organizationAr: '',
  descriptionFr: '',
  descriptionAr: '',
  locationFr: '',
  locationAr: '',
  startsOn: '',
  endsOn: '',
  applicationDeadline: '',
  departmentId: '',
  levelId: '',
  applicationUrl: '',
  contactEmail: '',
  sourceUrl: '',
  sourceDate: '',
  status: 'draft',
})

export function RealInternships() {
  const { language, copy, user, loading, manage } = useCampusLife()
  const [items, setItems] = useState<Internship[]>([])
  const [departments, setDepartments] = useState<AcademicDepartment[]>([])
  const [levels, setLevels] = useState<AcademicLevel[]>([])
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading')
  const [search, setSearch] = useState('')
  const [departmentId, setDepartmentId] = useState('all')
  const [levelId, setLevelId] = useState('all')
  const [openOnly, setOpenOnly] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<{
    item: Internship | null
    draft: InternshipInput
  } | null>(null)
  const [today] = useState(() => new Date().toISOString().slice(0, 10))

  const reload = useCallback(async () => {
    if (!user) return
    const [result, structure] = await Promise.all([
      listInternships({ includeDrafts: manage }),
      listAcademicStructure(),
    ])
    if (result.error) {
      setState('error')
      return
    }
    setItems(result.data ?? [])
    setDepartments(structure.data?.departments ?? [])
    setLevels(structure.data?.levels ?? [])
    setState('ready')
  }, [user, manage])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await reload()
    })()
    return () => {
      cancelled = true
    }
  }, [reload])

  if (loading) return <DemoLoading variant="real" />
  if (!user) return <LoginGate copy={copy} />

  const visible = items.filter((item) => {
    if (!manage && item.status !== 'published') return false
    if (departmentId !== 'all' && item.department_id !== departmentId) return false
    if (levelId !== 'all' && item.level_id !== levelId) return false
    if (openOnly && !isInternshipOpen(item, today)) return false
    const needle = search.trim().toLowerCase()
    if (!needle) return true
    return [
      item.title_fr,
      item.title_ar,
      item.organization_fr,
      item.organization_ar ?? '',
      item.description_fr,
      item.description_ar,
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle)
  })

  const act = async (action: Promise<{ error: string | null }>) => {
    const result = await action
    if (result.error) {
      setError(copy.genericError)
      return
    }
    setError('')
    setNotice(copy.saved)
    await reload()
  }

  const save = async () => {
    if (!editor) return
    const result = editor.item
      ? await updateInternship(editor.item.id, editor.draft)
      : await createInternship(editor.draft, user.id)
    if (result.error) {
      setError(copy.required)
      return
    }
    setEditor(null)
    setNotice(copy.saved)
    await reload()
  }

  const departmentName = (id: string | null) => {
    const department = departments.find((entry) => entry.id === id)
    return department
      ? pick(department.name_fr, department.name_ar, language)
      : null
  }
  const levelName = (id: string | null) => {
    const level = levels.find((entry) => entry.id === id)
    return level ? pick(level.name_fr, level.name_ar, language) : null
  }

  return (
    <div>
      <Notice text={notice} />
      <Notice text={error} tone="error" />
      <Toolbar>
        <SearchField copy={copy} value={search} onChange={setSearch} />
        <div className="min-w-48">
          <SelectField
            label={copy.department}
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
            options={[
              { value: 'all', label: copy.allDepartments },
              ...departments.map((department) => ({
                value: department.id,
                label: pick(department.name_fr, department.name_ar, language),
              })),
            ]}
          />
        </div>
        <div className="min-w-40">
          <SelectField
            label={copy.level}
            value={levelId}
            onChange={(event) => setLevelId(event.target.value)}
            options={[
              { value: 'all', label: copy.allLevels },
              ...levels.map((level) => ({
                value: level.id,
                label: pick(level.name_fr, level.name_ar, language),
              })),
            ]}
          />
        </div>
        <CheckboxField label={copy.openOnly} checked={openOnly} onChange={setOpenOnly} />
        {manage ? (
          <Button
            onClick={() => setEditor({ item: null, draft: emptyInternshipDraft() })}
          >
            {copy.addInternship}
          </Button>
        ) : null}
      </Toolbar>

      {state === 'loading' ? (
        <DemoLoading variant="real" />
      ) : state === 'error' ? (
        <DemoError variant="real" onRetry={() => void reload()} />
      ) : visible.length === 0 ? (
        <DemoEmpty
          title={copy.emptyInternshipsTitle}
          description={copy.emptyInternshipsText}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((item) => (
            <Card key={item.id} className="flex h-full flex-col p-5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={item.status} copy={copy} />
                {departmentName(item.department_id) ? (
                  <Badge tone="blue">{departmentName(item.department_id)}</Badge>
                ) : null}
                {levelName(item.level_id) ? (
                  <Badge tone="neutral">{levelName(item.level_id)}</Badge>
                ) : null}
                {item.status === 'published' && !isInternshipOpen(item, today) ? (
                  <Badge tone="accent">{copy.deadlinePassed}</Badge>
                ) : null}
              </div>
              <h2 className="mt-3 text-base font-bold text-campus-navy">
                {pick(item.title_fr, item.title_ar, language)}
              </h2>
              <p className="text-sm font-semibold text-campus-navy/60">
                {pick(item.organization_fr, item.organization_ar, language)}
                {pick(item.location_fr ?? '', item.location_ar, language)
                  ? ` · ${pick(item.location_fr ?? '', item.location_ar, language)}`
                  : ''}
              </p>
              <p className="mt-1.5 flex-1 text-sm leading-6 text-campus-navy/65">
                {pick(item.description_fr, item.description_ar, language)}
              </p>
              <p className="mt-2 text-xs text-campus-navy/50">
                {item.starts_on ? `${formatDate(item.starts_on, language)}` : ''}
                {item.ends_on ? ` → ${formatDate(item.ends_on, language)}` : ''}
                {item.application_deadline
                  ? ` · ${copy.applicationDeadline} : ${formatDate(item.application_deadline, language)}`
                  : ''}
              </p>
              <SourceLine
                sourceUrl={item.source_url}
                sourceDate={item.source_date}
                copy={copy}
                language={language}
              />
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-campus-navy/10 pt-3">
                {item.application_url ? (
                  <a
                    href={item.application_url}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonStyles({ variant: 'primary', size: 'sm' })}
                  >
                    {copy.applyExternal}
                  </a>
                ) : null}
                {item.contact_email ? (
                  <span className="text-sm text-campus-navy/60">
                    {item.contact_email}
                  </span>
                ) : null}
                {manage ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setEditor({
                          item,
                          draft: {
                            titleFr: item.title_fr,
                            titleAr: item.title_ar,
                            organizationFr: item.organization_fr,
                            organizationAr: item.organization_ar ?? '',
                            descriptionFr: item.description_fr,
                            descriptionAr: item.description_ar,
                            locationFr: item.location_fr ?? '',
                            locationAr: item.location_ar ?? '',
                            startsOn: item.starts_on ?? '',
                            endsOn: item.ends_on ?? '',
                            applicationDeadline: item.application_deadline ?? '',
                            departmentId: item.department_id ?? '',
                            levelId: item.level_id ?? '',
                            applicationUrl: item.application_url ?? '',
                            contactEmail: item.contact_email ?? '',
                            sourceUrl: item.source_url ?? '',
                            sourceDate: item.source_date ?? '',
                            status: item.status,
                          },
                        })
                      }
                    >
                      {copy.edit}
                    </Button>
                    {item.status !== 'published' ? (
                      <Button
                        size="sm"
                        onClick={() =>
                          void act(setInternshipStatus(item.id, 'published'))
                        }
                      >
                        {copy.publish}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void act(setInternshipStatus(item.id, 'expired'))
                        }
                      >
                        {copy.expire}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => void act(deleteInternship(item.id))}
                    >
                      {copy.remove}
                    </Button>
                  </>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editor)}
        title={editor?.item ? copy.editInternship : copy.addInternship}
        onClose={() => setEditor(null)}
        closeLabel={copy.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditor(null)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void save()}>{copy.save}</Button>
          </>
        }
      >
        {editor ? (
          <div className="space-y-4">
            <BilingualFields
              copy={copy}
              nameFr={editor.draft.titleFr}
              nameAr={editor.draft.titleAr}
              descriptionFr={editor.draft.descriptionFr}
              descriptionAr={editor.draft.descriptionAr}
              onChange={(patch) =>
                setEditor((current) =>
                  current
                    ? {
                        ...current,
                        draft: {
                          ...current.draft,
                          titleFr: patch.nameFr ?? current.draft.titleFr,
                          titleAr: patch.nameAr ?? current.draft.titleAr,
                          descriptionFr:
                            patch.descriptionFr ?? current.draft.descriptionFr,
                          descriptionAr:
                            patch.descriptionAr ?? current.draft.descriptionAr,
                        },
                      }
                    : current,
                )
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={copy.organizationFr}
                value={editor.draft.organizationFr}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, organizationFr: event.target.value } }
                      : current,
                  )
                }
                required
              />
              <FormField
                label={copy.organizationAr}
                value={editor.draft.organizationAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, organizationAr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.locationFr}
                value={editor.draft.locationFr ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, locationFr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.locationAr}
                value={editor.draft.locationAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, locationAr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.startsOn}
                type="date"
                value={editor.draft.startsOn ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, startsOn: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.endsOn}
                type="date"
                value={editor.draft.endsOn ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, endsOn: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.applicationDeadline}
                type="date"
                value={editor.draft.applicationDeadline ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, applicationDeadline: event.target.value } }
                      : current,
                  )
                }
              />
              <SelectField
                label={copy.department}
                value={editor.draft.departmentId ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, departmentId: event.target.value } }
                      : current,
                  )
                }
                options={[
                  { value: '', label: copy.allDepartments },
                  ...departments.map((department) => ({
                    value: department.id,
                    label: pick(department.name_fr, department.name_ar, language),
                  })),
                ]}
              />
              <SelectField
                label={copy.level}
                value={editor.draft.levelId ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, levelId: event.target.value } }
                      : current,
                  )
                }
                options={[
                  { value: '', label: copy.allLevels },
                  ...levels.map((level) => ({
                    value: level.id,
                    label: pick(level.name_fr, level.name_ar, language),
                  })),
                ]}
              />
              <FormField
                label={copy.applicationUrl}
                value={editor.draft.applicationUrl ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, applicationUrl: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.contactEmail}
                value={editor.draft.contactEmail ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, contactEmail: event.target.value } }
                      : current,
                  )
                }
              />
              <StatusField
                copy={copy}
                value={editor.draft.status}
                options={['draft', 'published', 'expired', 'archived']}
                onChange={(value) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            status: value as InternshipInput['status'],
                          },
                        }
                      : current,
                  )
                }
              />
            </div>
            <SourceFields
              copy={copy}
              sourceUrl={editor.draft.sourceUrl ?? ''}
              sourceDate={editor.draft.sourceDate ?? ''}
              onChange={(patch) =>
                setEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, ...patch } }
                    : current,
                )
              }
            />
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Student services                                                    */
/* ------------------------------------------------------------------ */

const emptyServiceDraft = (): StudentServiceInput => ({
  nameFr: '',
  nameAr: '',
  descriptionFr: '',
  descriptionAr: '',
  category: 'other',
  locationFr: '',
  locationAr: '',
  openingHoursFr: '',
  openingHoursAr: '',
  contactEmail: '',
  contactPhone: '',
  contactUrl: '',
  sourceUrl: '',
  sourceDate: '',
  status: 'draft',
})

export function RealServices() {
  const { language, copy, user, loading, manage } = useCampusLife()
  const [items, setItems] = useState<StudentService[]>([])
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<{
    item: StudentService | null
    draft: StudentServiceInput
  } | null>(null)

  const reload = useCallback(async () => {
    if (!user) return
    const result = await listStudentServices({ includeDrafts: manage })
    if (result.error) {
      setState('error')
      return
    }
    setItems(result.data ?? [])
    setState('ready')
  }, [user, manage])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await reload()
    })()
    return () => {
      cancelled = true
    }
  }, [reload])

  if (loading) return <DemoLoading variant="real" />
  if (!user) return <LoginGate copy={copy} />

  const visible = items.filter((item) => {
    if (!manage && item.status !== 'published') return false
    if (category !== 'all' && item.category !== category) return false
    const needle = search.trim().toLowerCase()
    if (!needle) return true
    return [item.name_fr, item.name_ar, item.description_fr, item.description_ar]
      .join(' ')
      .toLowerCase()
      .includes(needle)
  })

  const act = async (action: Promise<{ error: string | null }>) => {
    const result = await action
    if (result.error) {
      setError(copy.genericError)
      return
    }
    setError('')
    setNotice(copy.saved)
    await reload()
  }

  const save = async () => {
    if (!editor) return
    const result = editor.item
      ? await updateStudentService(editor.item.id, editor.draft)
      : await createStudentService(editor.draft, user.id)
    if (result.error) {
      setError(copy.required)
      return
    }
    setEditor(null)
    setNotice(copy.saved)
    await reload()
  }

  return (
    <div>
      <Notice text={notice} />
      <Notice text={error} tone="error" />
      {/* Only verified contact shown as-is (already in the demo UI):
          the university email. No faculty email is invented. */}
      <p className="mb-4 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-3 text-sm text-campus-navy/70">
        {OFFICIAL_UNIVERSITY_EMAIL}
      </p>
      <Toolbar>
        <SearchField copy={copy} value={search} onChange={setSearch} />
        <div className="min-w-48">
          <SelectField
            label={copy.category}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            options={[
              { value: 'all', label: copy.all },
              ...(
                Object.entries(copy.serviceCategories) as [string, string][]
              ).map(([value, label]) => ({ value, label })),
            ]}
          />
        </div>
        {manage ? (
          <Button
            onClick={() => setEditor({ item: null, draft: emptyServiceDraft() })}
          >
            {copy.addService}
          </Button>
        ) : null}
      </Toolbar>

      {state === 'loading' ? (
        <DemoLoading variant="real" />
      ) : state === 'error' ? (
        <DemoError variant="real" onRetry={() => void reload()} />
      ) : visible.length === 0 ? (
        <DemoEmpty title={copy.emptyServicesTitle} description={copy.emptyServicesText} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => (
            <Card key={item.id} className="flex h-full flex-col p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">{copy.serviceCategories[item.category]}</Badge>
                <StatusBadge status={item.status} copy={copy} />
              </div>
              <h2 className="mt-3 text-base font-bold text-campus-navy">
                {pick(item.name_fr, item.name_ar, language)}
              </h2>
              <p className="mt-1.5 flex-1 text-sm leading-6 text-campus-navy/65">
                {pick(item.description_fr, item.description_ar, language)}
              </p>
              <p className="mt-2 text-xs text-campus-navy/55">
                {[
                  pick(item.location_fr ?? '', item.location_ar, language),
                  pick(item.opening_hours_fr ?? '', item.opening_hours_ar, language),
                  item.contact_email ?? '',
                  item.contact_phone ?? '',
                  item.contact_url ?? '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <SourceLine
                sourceUrl={item.source_url}
                sourceDate={item.source_date}
                copy={copy}
                language={language}
              />
              {manage ? (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-campus-navy/10 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setEditor({
                        item,
                        draft: {
                          nameFr: item.name_fr,
                          nameAr: item.name_ar,
                          descriptionFr: item.description_fr,
                          descriptionAr: item.description_ar,
                          category: item.category,
                          locationFr: item.location_fr ?? '',
                          locationAr: item.location_ar ?? '',
                          openingHoursFr: item.opening_hours_fr ?? '',
                          openingHoursAr: item.opening_hours_ar ?? '',
                          contactEmail: item.contact_email ?? '',
                          contactPhone: item.contact_phone ?? '',
                          contactUrl: item.contact_url ?? '',
                          sourceUrl: item.source_url ?? '',
                          sourceDate: item.source_date ?? '',
                          status: item.status,
                        },
                      })
                    }
                  >
                    {copy.edit}
                  </Button>
                  {item.status !== 'published' ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        void act(setStudentServiceStatus(item.id, 'published'))
                      }
                    >
                      {copy.publish}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void act(setStudentServiceStatus(item.id, 'draft'))
                      }
                    >
                      {copy.unpublish}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => void act(deleteStudentService(item.id))}
                  >
                    {copy.remove}
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editor)}
        title={editor?.item ? copy.editService : copy.addService}
        onClose={() => setEditor(null)}
        closeLabel={copy.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditor(null)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void save()}>{copy.save}</Button>
          </>
        }
      >
        {editor ? (
          <div className="space-y-4">
            <BilingualFields
              copy={copy}
              nameLabels
              nameFr={editor.draft.nameFr}
              nameAr={editor.draft.nameAr}
              descriptionFr={editor.draft.descriptionFr}
              descriptionAr={editor.draft.descriptionAr}
              onChange={(patch) =>
                setEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, ...patch } }
                    : current,
                )
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={copy.category}
                value={editor.draft.category}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            category: event.target.value as StudentServiceInput['category'],
                          },
                        }
                      : current,
                  )
                }
                options={(
                  Object.entries(copy.serviceCategories) as [string, string][]
                ).map(([value, label]) => ({ value, label }))}
              />
              <StatusField
                copy={copy}
                value={editor.draft.status}
                options={['draft', 'published', 'archived']}
                onChange={(value) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            status: value as StudentServiceInput['status'],
                          },
                        }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.locationFr}
                value={editor.draft.locationFr ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, locationFr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.locationAr}
                value={editor.draft.locationAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, locationAr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.openingHoursFr}
                value={editor.draft.openingHoursFr ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, openingHoursFr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.openingHoursAr}
                value={editor.draft.openingHoursAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, openingHoursAr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.contactEmail}
                value={editor.draft.contactEmail ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, contactEmail: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.contactPhone}
                value={editor.draft.contactPhone ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, contactPhone: event.target.value } }
                      : current,
                  )
                }
              />
            </div>
            <SourceFields
              copy={copy}
              sourceUrl={editor.draft.sourceUrl ?? ''}
              sourceDate={editor.draft.sourceDate ?? ''}
              onChange={(patch) =>
                setEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, ...patch } }
                    : current,
                )
              }
            />
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Campus places (list view, no external map)                          */
/* ------------------------------------------------------------------ */

const emptyPlaceDraft = (): CampusPlaceInput => ({
  nameFr: '',
  nameAr: '',
  descriptionFr: '',
  descriptionAr: '',
  category: 'other',
  buildingFr: '',
  buildingAr: '',
  floor: '',
  room: '',
  latitude: null,
  longitude: null,
  accessibilityFr: '',
  accessibilityAr: '',
  sourceUrl: '',
  sourceDate: '',
  status: 'draft',
})

export function RealCampusMap() {
  const { language, copy, user, loading, manage } = useCampusLife()
  const [searchParams] = useSearchParams()
  const [items, setItems] = useState<CampusPlace[]>([])
  const [state, setState] = useState<'loading' | 'error' | 'ready'>('loading')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(
    searchParams.get('place'),
  )
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<{
    item: CampusPlace | null
    draft: CampusPlaceInput
  } | null>(null)

  const reload = useCallback(async () => {
    if (!user) return
    const result = await listCampusPlaces({ includeDrafts: manage })
    if (result.error) {
      setState('error')
      return
    }
    setItems(result.data ?? [])
    setState('ready')
  }, [user, manage])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await reload()
    })()
    return () => {
      cancelled = true
    }
  }, [reload])

  if (loading) return <DemoLoading variant="real" />
  if (!user) return <LoginGate copy={copy} />

  const visible = items.filter((item) => {
    if (!manage && item.status !== 'published') return false
    if (category !== 'all' && item.category !== category) return false
    const needle = search.trim().toLowerCase()
    if (!needle) return true
    return [
      item.name_fr,
      item.name_ar,
      item.description_fr ?? '',
      item.description_ar ?? '',
      item.building_fr ?? '',
      item.building_ar ?? '',
      item.room ?? '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle)
  })
  const selected = visible.find((item) => item.id === selectedId) ?? null

  const act = async (action: Promise<{ error: string | null }>) => {
    const result = await action
    if (result.error) {
      setError(copy.genericError)
      return
    }
    setError('')
    setNotice(copy.saved)
    await reload()
  }

  const save = async () => {
    if (!editor) return
    const result = editor.item
      ? await updateCampusPlace(editor.item.id, editor.draft)
      : await createCampusPlace(editor.draft, user.id)
    if (result.error) {
      setError(copy.required)
      return
    }
    setEditor(null)
    setNotice(copy.saved)
    await reload()
  }

  return (
    <div>
      <Notice text={notice} />
      <Notice text={error} tone="error" />
      <p className="mb-4 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-3 text-sm leading-6 text-campus-navy/70">
        {copy.mapNote}
      </p>
      <Toolbar>
        <SearchField copy={copy} value={search} onChange={setSearch} />
        <div className="min-w-48">
          <SelectField
            label={copy.category}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            options={[
              { value: 'all', label: copy.all },
              ...(
                Object.entries(copy.placeCategories) as [string, string][]
              ).map(([value, label]) => ({ value, label })),
            ]}
          />
        </div>
        {manage ? (
          <Button
            onClick={() => setEditor({ item: null, draft: emptyPlaceDraft() })}
          >
            {copy.addPlace}
          </Button>
        ) : null}
      </Toolbar>

      {state === 'loading' ? (
        <DemoLoading variant="real" />
      ) : state === 'error' ? (
        <DemoError variant="real" onRetry={() => void reload()} />
      ) : visible.length === 0 ? (
        <DemoEmpty title={copy.emptyPlacesTitle} description={copy.emptyPlacesText} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <ul className="space-y-3">
            {visible.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  aria-pressed={selectedId === item.id}
                  className={
                    selectedId === item.id
                      ? 'block w-full rounded-2xl border-2 border-campus-blue bg-campus-white p-4 text-start shadow-sm'
                      : 'block w-full rounded-2xl border border-campus-navy/10 bg-campus-white p-4 text-start hover:border-campus-blue/40'
                  }
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-campus-navy">
                      {pick(item.name_fr, item.name_ar, language)}
                    </span>
                    <Badge tone="blue">{copy.placeCategories[item.category]}</Badge>
                    <StatusBadge status={item.status} copy={copy} />
                  </span>
                  <span className="mt-1 block text-xs text-campus-navy/55">
                    {[
                      pick(item.building_fr ?? '', item.building_ar, language),
                      item.floor ? `${copy.floor} : ${item.floor}` : '',
                      item.room ? `${copy.room} : ${item.room}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div>
            {selected ? (
              <Card className="p-5 lg:sticky lg:top-24">
                <h2 className="text-lg font-bold text-campus-navy">
                  {pick(selected.name_fr, selected.name_ar, language)}
                </h2>
                {pick(selected.description_fr ?? '', selected.description_ar, language) ? (
                  <p className="mt-2 text-sm leading-6 text-campus-navy/65">
                    {pick(selected.description_fr ?? '', selected.description_ar, language)}
                  </p>
                ) : null}
                <dl className="mt-4 space-y-1.5 text-sm text-campus-navy/65">
                  {pick(selected.building_fr ?? '', selected.building_ar, language) ? (
                    <div>
                      <dt className="inline font-semibold">{copy.buildingFr} : </dt>
                      <dd className="inline">
                        {pick(selected.building_fr ?? '', selected.building_ar, language)}
                      </dd>
                    </div>
                  ) : null}
                  {selected.floor ? (
                    <div>
                      <dt className="inline font-semibold">{copy.floor} : </dt>
                      <dd className="inline">{selected.floor}</dd>
                    </div>
                  ) : null}
                  {selected.room ? (
                    <div>
                      <dt className="inline font-semibold">{copy.room} : </dt>
                      <dd className="inline">{selected.room}</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="inline font-semibold">{copy.coordinates} : </dt>
                    <dd className="inline">
                      {selected.latitude !== null && selected.longitude !== null
                        ? `${selected.latitude}, ${selected.longitude}`
                        : copy.noCoordinates}
                    </dd>
                  </div>
                  {pick(selected.accessibility_fr ?? '', selected.accessibility_ar, language) ? (
                    <div>
                      <dt className="inline font-semibold">
                        {copy.accessibilityFr} :{' '}
                      </dt>
                      <dd className="inline">
                        {pick(
                          selected.accessibility_fr ?? '',
                          selected.accessibility_ar,
                          language,
                        )}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <SourceLine
                  sourceUrl={selected.source_url}
                  sourceDate={selected.source_date}
                  copy={copy}
                  language={language}
                />
                {manage ? (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-campus-navy/10 pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setEditor({
                          item: selected,
                          draft: {
                            nameFr: selected.name_fr,
                            nameAr: selected.name_ar,
                            descriptionFr: selected.description_fr ?? '',
                            descriptionAr: selected.description_ar ?? '',
                            category: selected.category,
                            buildingFr: selected.building_fr ?? '',
                            buildingAr: selected.building_ar ?? '',
                            floor: selected.floor ?? '',
                            room: selected.room ?? '',
                            latitude: selected.latitude,
                            longitude: selected.longitude,
                            accessibilityFr: selected.accessibility_fr ?? '',
                            accessibilityAr: selected.accessibility_ar ?? '',
                            sourceUrl: selected.source_url ?? '',
                            sourceDate: selected.source_date ?? '',
                            status: selected.status,
                          },
                        })
                      }
                    >
                      {copy.edit}
                    </Button>
                    {selected.status !== 'published' ? (
                      <Button
                        size="sm"
                        onClick={() =>
                          void act(setCampusPlaceStatus(selected.id, 'published'))
                        }
                      >
                        {copy.publish}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void act(setCampusPlaceStatus(selected.id, 'draft'))
                        }
                      >
                        {copy.unpublish}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => void act(deleteCampusPlace(selected.id))}
                    >
                      {copy.remove}
                    </Button>
                  </div>
                ) : null}
              </Card>
            ) : (
              <Card className="p-5">
                <p className="text-sm text-campus-navy/55">{copy.emptyPlacesText}</p>
              </Card>
            )}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(editor)}
        title={editor?.item ? copy.editPlace : copy.addPlace}
        onClose={() => setEditor(null)}
        closeLabel={copy.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditor(null)}>
              {copy.cancel}
            </Button>
            <Button onClick={() => void save()}>{copy.save}</Button>
          </>
        }
      >
        {editor ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={copy.nameFr}
                value={editor.draft.nameFr}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, nameFr: event.target.value } }
                      : current,
                  )
                }
                required
              />
              <FormField
                label={copy.nameAr}
                value={editor.draft.nameAr}
                dir="rtl"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, nameAr: event.target.value } }
                      : current,
                  )
                }
                required
              />
            </div>
            <TextareaField
              label={copy.descriptionFr}
              value={editor.draft.descriptionFr ?? ''}
              rows={2}
              onChange={(event) =>
                setEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, descriptionFr: event.target.value } }
                    : current,
                )
              }
            />
            <TextareaField
              label={copy.descriptionAr}
              value={editor.draft.descriptionAr ?? ''}
              dir="rtl"
              rows={2}
              onChange={(event) =>
                setEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, descriptionAr: event.target.value } }
                    : current,
                )
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={copy.category}
                value={editor.draft.category}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            category: event.target.value as CampusPlaceInput['category'],
                          },
                        }
                      : current,
                  )
                }
                options={(
                  Object.entries(copy.placeCategories) as [string, string][]
                ).map(([value, label]) => ({ value, label }))}
              />
              <StatusField
                copy={copy}
                value={editor.draft.status}
                options={['draft', 'published', 'archived']}
                onChange={(value) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            status: value as CampusPlaceInput['status'],
                          },
                        }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.buildingFr}
                value={editor.draft.buildingFr ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, buildingFr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.buildingAr}
                value={editor.draft.buildingAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, buildingAr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.floor}
                value={editor.draft.floor ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, floor: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.room}
                value={editor.draft.room ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, room: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.latitude}
                type="number"
                step="any"
                value={editor.draft.latitude ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            latitude: event.target.value
                              ? Number(event.target.value)
                              : null,
                          },
                        }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.longitude}
                type="number"
                step="any"
                value={editor.draft.longitude ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? {
                          ...current,
                          draft: {
                            ...current.draft,
                            longitude: event.target.value
                              ? Number(event.target.value)
                              : null,
                          },
                        }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.accessibilityFr}
                value={editor.draft.accessibilityFr ?? ''}
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, accessibilityFr: event.target.value } }
                      : current,
                  )
                }
              />
              <FormField
                label={copy.accessibilityAr}
                value={editor.draft.accessibilityAr ?? ''}
                dir="rtl"
                onChange={(event) =>
                  setEditor((current) =>
                    current
                      ? { ...current, draft: { ...current.draft, accessibilityAr: event.target.value } }
                      : current,
                  )
                }
              />
            </div>
            <SourceFields
              copy={copy}
              sourceUrl={editor.draft.sourceUrl ?? ''}
              sourceDate={editor.draft.sourceDate ?? ''}
              onChange={(patch) =>
                setEditor((current) =>
                  current
                    ? { ...current, draft: { ...current.draft, ...patch } }
                    : current,
                )
              }
            />
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Dashboard widget                                                    */
/* ------------------------------------------------------------------ */

export function RealClubsWidget() {
  const { language, copy, user } = useCampusLife()
  const [summary, setSummary] = useState<{
    myClubs: Club[]
    upcomingEvents: ClubEvent[]
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!user) return
    void (async () => {
      const result = await getMyCampusLifeSummary(
        user.id,
        new Date().toISOString(),
      )
      if (!cancelled && result.data) setSummary(result.data)
    })()
    return () => {
      cancelled = true
    }
  }, [user])

  const isEmpty =
    !summary ||
    (summary.myClubs.length === 0 && summary.upcomingEvents.length === 0)

  return (
    <WidgetCard
      title={copy.widgetClubs}
      to="/modules/clubs"
      linkLabel={copy.viewAll}
      empty={copy.widgetEmpty}
      isEmpty={isEmpty}
    >
      <div className="space-y-3">
        {summary?.myClubs.slice(0, 2).map((club) => (
          <Link
            key={club.id}
            to={`/modules/clubs?club=${club.id}`}
            className="block rounded-xl bg-campus-surface px-3.5 py-3 hover:bg-campus-blue/5"
          >
            <p className="truncate text-sm font-bold text-campus-navy">
              {pick(club.name_fr, club.name_ar, language)}
            </p>
            <p className="mt-0.5 text-xs text-campus-navy/55">
              {copy.clubCategories[club.category]} · {copy.joinedClub}
            </p>
          </Link>
        ))}
        {summary?.upcomingEvents.map((event) => (
          <Link
            key={event.id}
            to={`/modules/clubs?event=${event.id}`}
            className="block rounded-xl bg-campus-surface px-3.5 py-3 hover:bg-campus-blue/5"
          >
            <p className="truncate text-sm font-bold text-campus-navy">
              {pick(event.title_fr, event.title_ar, language)}
            </p>
            <p className="mt-0.5 text-xs text-campus-navy/55">
              {formatDateTime(event.starts_at, language)}
            </p>
          </Link>
        ))}
      </div>
    </WidgetCard>
  )
}
