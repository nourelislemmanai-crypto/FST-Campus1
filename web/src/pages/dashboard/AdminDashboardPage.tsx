import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import { adminCopy } from '../../features/demo/adminCopy'
import { demoDirectoryPeople } from '../../features/demo/groups'
import {
  ADMIN_PERMISSION_NAMES,
  logAdminAction,
  useAdminPermissions,
} from '../../features/demo/permissions'
import { useLanguage } from '../../features/i18n'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { formatDate, pick } from '../../features/demo/utils'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { useRealResultsSummary } from '../../features/connection/useRealResultsSummary'
import { gradesCopy } from '../../features/connection/gradesCopy'
import { connectionCopy } from '../../features/connection/copy'
import { useRealDashboardData } from '../../features/connection/useRealDashboardData'
import {
  mergeRealAuditRows,
  recentPublishedAnnouncements,
  type RealAuditRow,
} from '../../features/connection/consolidation'
import { consolidationCopy } from '../../features/connection/consolidationCopy'
import { listModerationAudit } from '../../features/connection/communityService'
import { listGradeAudit } from '../../features/connection/gradesService'
import { useAuth } from '../../features/auth'
import { useEffect, useState } from 'react'
import { DashboardHeader, StatCard, WidgetCard } from './DashboardWidgets'
import {
  CalendarWidget,
  NotesWidget,
  PomodoroWidget,
  QuoteWidget,
  TasksWidget,
} from './DashboardWorkspaceWidgets'

export default function AdminDashboardPage() {
  const { t, language } = useLanguage()
  const { copy } = useDemoCopy()
  const announcements = useDemoCollection('announcements')
  const results = useDemoCollection('results')
  const students = useDemoCollection('students')
  const audit = useDemoCollection('gradeAudit')
  const subjects = useDemoCollection('subjects')
  const admin = adminCopy(language)
  const permissions = useAdminPermissions()
  const { sessionProfileId, displayName } = useDemoIdentity()
  const canViewAudit =
    permissions.ready && permissions.has('view_audit_logs')
  const canManageUsers =
    permissions.ready && permissions.has('manage_users')

  // Lot 8: toggling a switch really enables/disables the matching
  // demo surface and is traced in the administration journal. The
  // panel itself stays reachable so a switch can always be turned
  // back on in the demo (no real security is claimed).
  const togglePermission = async (name: string, enabled: boolean) => {
    if (sessionProfileId === null) return
    await permissions.update(name, {
      enabled,
      updatedAt: new Date().toISOString(),
      updatedBy: sessionProfileId,
    })
    await logAdminAction({
      actorId: sessionProfileId,
      actorLabel: displayName ?? (language === 'ar' ? 'المسؤول التجريبي' : 'Administrateur Démo'),
      action: enabled ? 'permission_enabled' : 'permission_disabled',
      targetType: 'permission',
      targetId: name,
      targetLabel: t.auth.permissions[name as keyof typeof t.auth.permissions],
    })
  }

  usePageTitle(t.auth.dashboard.adminTitle)

  const subjectName = (id: string) => {
    const item = subjects.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }
  const studentName = (id: string) => {
    const item = students.items.find((entry) => entry.id === id)
    return item ? pick(item.name, language) : copy.common.notSpecified
  }

  const pending = results.items.filter(
    (item) => item.status === 'submitted' || item.status === 'under_review',
  )
  const published = results.items.filter(
    (item) => (item.status ?? 'published') === 'published',
  )
  const real = isRealModule('auth')
  const realData = useRealDashboardData()
  const lotH = consolidationCopy[language]
  const { adminPermissions } = useAuth()
  const [realAudit, setRealAudit] = useState<RealAuditRow[]>([])
  useEffect(() => {
    if (!real) return
    let cancelled = false
    void (async () => {
      const [mod, gradesAudit] = await Promise.all([
        listModerationAudit(5),
        listGradeAudit(null),
      ])
      if (cancelled) return
      setRealAudit(
        mergeRealAuditRows(mod.data?.actions ?? [], (gradesAudit.data ?? []).slice(0, 5), {
          unknownActor: lotH.auditUnknownActor,
          moderationTarget: (type) => type,
          gradeTarget: lotH.auditGradeTarget,
        }).slice(0, 5),
      )
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [real])
  const recentAnnouncements = real
    ? recentPublishedAnnouncements(realData.announcements).map((item) => ({
        id: item.id,
        title: language === 'ar' ? item.title_ar : item.title_fr,
        date: (item.published_at ?? item.created_at).slice(0, 10),
      }))
    : [...announcements.items]
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .slice(0, 3)
        .map((item) => ({
          id: item.id,
          title: pick(item.title, language),
          date: item.publishedAt,
        }))
  const recentAudit = [...audit.items]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5)
  // Lot B: in real mode the results widgets read the real circuit
  // (review queue), never the demo store.
  const realResults = isRealModule('results')
  const realSummary = useRealResultsSummary()
  const grades = gradesCopy[language]

  const loading = real
    ? realData.loading
    : announcements.loading ||
      results.loading ||
      students.loading ||
      audit.loading ||
      subjects.loading

  return (
    <div>
      <DashboardHeader
        title={t.auth.dashboard.adminTitle}
        description={real ? connectionCopy[language].dashboardGreeting : copy.dashboards.greeting}
      />

      {loading ? (
        <p className="mt-8 text-sm text-campus-navy/55">{real ? connectionCopy[language].loading : copy.common.loading}</p>
      ) : (
        <>
          {realResults ? (
            <p className="mt-8 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm leading-6 text-teal-900">
              {grades.dashboardReal}
            </p>
          ) : null}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={copy.dashboards.pendingReview}
              value={String(
                realResults ? realSummary.pendingReview : pending.length,
              )}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
            />
            <StatCard
              label={copy.dashboards.publishedResults}
              value={String(
                realResults ? realSummary.published : published.length,
              )}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
            />
            {/* D19 — display-only card: no students page exists, so
                the count must not link anywhere (it used to point at
                /modules/structure, the wrong destination). */}
            <StatCard
              label={real ? lotH.membersVisible : copy.dashboards.demoStudents}
              value={String(real ? realData.directoryTotal : students.items.length)}
            />
            <StatCard
              label={
                real ? lotH.announcementsPublished : copy.dashboards.demoAnnouncements
              }
              value={String(
                real
                  ? realData.announcements.filter((item) => item.is_published).length
                  : announcements.items.length,
              )}
              to="/espace/administration/annonces"
              linkLabel={copy.dashboards.viewAll}
            />
          </div>

          <div className="mt-6">
            <h2 className="text-lg font-bold text-campus-navy">
              {copy.dashboards.workspace}
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <QuoteWidget />
              <CalendarWidget />
              <TasksWidget />
              <PomodoroWidget />
              <NotesWidget />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <WidgetCard
              title={copy.dashboards.reviewQueue}
              to="/modules/results"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.results.workflow.reviewQueueEmpty}
              isEmpty={
                realResults
                  ? realSummary.queue.length === 0
                  : pending.length === 0
              }
            >
              <ul className="space-y-3">
                {realResults
                  ? realSummary.queue.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                      >
                        <span className="font-semibold text-campus-navy">
                          {item.title}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                          {grades.statuses[item.status]}
                        </span>
                      </li>
                    ))
                  : pending.slice(0, 4).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                      >
                        <span className="font-semibold text-campus-navy">
                          {studentName(item.studentId)} —{' '}
                          {subjectName(item.subjectId)}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-campus-navy/55">
                          {
                            copy.results.workflow.statuses[
                              item.status ?? 'published'
                            ]
                          }
                        </span>
                      </li>
                    ))}
              </ul>
            </WidgetCard>

            <WidgetCard
              title={copy.dashboards.recentAudit}
              to={
                real
                  ? '/espace/administration/audit'
                  : canViewAudit
                    ? '/espace/administration/audit'
                    : undefined
              }
              linkLabel={
                real || canViewAudit ? copy.dashboards.viewAll : undefined
              }
              empty={
                real
                  ? lotH.auditEmpty
                  : canViewAudit
                    ? copy.dashboards.noAudit
                    : admin.auditDenied
              }
              isEmpty={
                real
                  ? realAudit.length === 0
                  : !canViewAudit || recentAudit.length === 0
              }
            >
              <ul className="space-y-3">
                {real
                  ? realAudit.map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                      >
                        <span className="font-semibold text-campus-navy">
                          {entry.action} — {entry.target}
                        </span>
                        <span className="mt-0.5 block text-xs text-campus-navy/50">
                          {entry.actor} · {formatDate(entry.at.slice(0, 10), language)}
                        </span>
                      </li>
                    ))
                  : recentAudit.map((entry) => {
                  const record = results.items.find((item) => item.id === entry.recordId)
                  return (
                    <li
                      key={entry.id}
                      className="rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-semibold text-campus-navy">
                        {entry.action} —{' '}
                        {record
                          ? `${studentName(record.studentId)} · ${subjectName(record.subjectId)}`
                          : entry.recordId}
                      </span>
                      <span className="mt-0.5 block text-xs text-campus-navy/50">
                        {entry.actor} · {formatDate(entry.at, language)}
                      </span>
                    </li>
                    )
                  })}
              </ul>
            </WidgetCard>

            <WidgetCard
              title={copy.dashboards.recentAnnouncements}
              to="/espace/administration/annonces"
              linkLabel={copy.dashboards.viewAll}
              empty={copy.dashboards.noAnnouncements}
              isEmpty={recentAnnouncements.length === 0}
            >
              <ul className="space-y-3">
                {recentAnnouncements.map((item) => (
                  <li key={item.id}>
                    <Link
                      to="/espace/administration/annonces"
                      className="block rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-blue/5"
                    >
                      {item.title}
                      <span className="mt-0.5 block text-xs font-normal text-campus-navy/50">
                        {formatDate(item.date, language)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </WidgetCard>

            <WidgetCard title={copy.dashboards.quickLinks}>
              <div className="flex flex-wrap gap-2">
                {[
                  { to: '/modules/structure', label: copy.structure.title },
                  { to: '/modules/documents', label: copy.documents.title },
                  { to: '/modules/announcements', label: copy.announcements.title },
                  { to: '/modules/calendrier', label: copy.calendar.title },
                  { to: '/modules/services', label: copy.services.title },
                  { to: '/modules', label: copy.nav },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="rounded-full bg-campus-surface px-3.5 py-2 text-sm font-semibold text-campus-navy/70 transition-colors hover:bg-campus-navy hover:text-white"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-campus-navy/50">
                {copy.results.workflow.adminHint}
              </p>
            </WidgetCard>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <WidgetCard title={admin.permissionsTitle}>
              <p className="text-sm leading-6 text-campus-navy/60">
                {real ? lotH.permissionsRealNote : admin.permissionsDescription}
              </p>
              {real ? (
                <ul className="mt-4 space-y-2">
                  {ADMIN_PERMISSION_NAMES.map((name) => (
                    <li
                      key={name}
                      className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-semibold text-campus-navy">
                        {t.auth.permissions[name]}
                      </span>
                      <Badge
                        tone={adminPermissions.includes(name) ? 'teal' : 'neutral'}
                      >
                        {adminPermissions.includes(name)
                          ? admin.permissionEnabled
                          : admin.permissionDisabled}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
              <>
              <ul className="mt-4 space-y-3">
                {ADMIN_PERMISSION_NAMES.map((name) => {
                  const enabled = permissions.has(name)
                  return (
                    <li
                      key={name}
                      className="flex items-start justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-3"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-campus-navy">
                          {t.auth.permissions[name]}
                        </span>
                        <span className="mt-0.5 block text-xs leading-5 text-campus-navy/55">
                          {admin.permissionEffects[name]}
                        </span>
                        <span className="mt-1 block text-xs font-semibold text-campus-navy/45">
                          {enabled
                            ? admin.permissionEnabled
                            : admin.permissionDisabled}
                        </span>
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={t.auth.permissions[name]}
                        disabled={!permissions.ready}
                        onClick={() => void togglePermission(name, !enabled)}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue disabled:opacity-50 ${
                          enabled ? 'bg-campus-teal' : 'bg-campus-navy/25'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${
                            enabled ? 'start-[22px]' : 'start-0.5'
                          }`}
                        />
                      </button>
                    </li>
                  )
                })}
              </ul>
              <p
                role="note"
                className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold leading-5 text-amber-900"
              >
                {admin.permissionsDemoNote}
              </p>
              </>
              )}
            </WidgetCard>

            <WidgetCard title={admin.usersTitle}>
              <p className="text-sm leading-6 text-campus-navy/60">
                {real ? lotH.usersRealNote : admin.usersDescription}
              </p>
              {real ? (
                realData.directoryProfiles.length === 0 ? (
                  <p className="mt-4 text-sm text-campus-navy/55">
                    {copy.common.emptyText}
                  </p>
                ) : (
                  <ul className="mt-4 space-y-2">
                    {realData.directoryProfiles.map((person) => (
                      <li
                        key={person.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                      >
                        <Link
                          to={`/profils/${person.id}`}
                          className="font-semibold text-campus-navy hover:underline"
                        >
                          {person.fullName}
                        </Link>
                        <Badge
                          tone={
                            person.role === 'teacher'
                              ? 'teal'
                              : person.role === 'admin'
                                ? 'accent'
                                : 'blue'
                          }
                        >
                          {person.role === 'teacher'
                            ? t.auth.roleTeacher
                            : person.role === 'admin'
                              ? t.auth.roleAdmin
                              : t.auth.roleStudent}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )
              ) : canManageUsers ? (
                <ul className="mt-4 space-y-2">
                  {demoDirectoryPeople().map((person) => (
                    <li
                      key={person.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-semibold text-campus-navy">
                        {person.name}
                      </span>
                      <Badge
                        tone={
                          person.role === 'teacher'
                            ? 'teal'
                            : person.role === 'admin'
                              ? 'accent'
                              : 'blue'
                        }
                      >
                        {person.role === 'teacher'
                          ? t.auth.roleTeacher
                          : person.role === 'admin'
                            ? t.auth.roleAdmin
                            : t.auth.roleStudent}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p
                  role="note"
                  className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900"
                >
                  {admin.usersDenied}
                </p>
              )}
              <p className="mt-4 text-xs text-campus-navy/50">
                {admin.usersNoEmail}
              </p>
            </WidgetCard>
          </div>
        </>
      )}
    </div>
  )
}
