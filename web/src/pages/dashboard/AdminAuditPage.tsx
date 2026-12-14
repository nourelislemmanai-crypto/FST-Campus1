import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import {
  DemoFilterSelect,
  DemoToolbar,
} from '../../components/demo/DemoToolbar'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { adminCopy } from '../../features/demo/adminCopy'
import { lookupDemoProfile } from '../../features/demo/groups'
import { useAdminPermissions } from '../../features/demo/permissions'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { formatDate, formatDateTime, pick } from '../../features/demo/utils'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { useAuth } from '../../features/auth'
import { listModerationAudit } from '../../features/connection/communityService'
import { listGradeAudit } from '../../features/connection/gradesService'
import {
  mergeRealAuditRows,
  type RealAuditRow,
} from '../../features/connection/consolidation'
import { consolidationCopy } from '../../features/connection/consolidationCopy'
import { useEffect } from 'react'

type AuditSource = 'admin' | 'moderation' | 'grades'

interface AuditRow {
  id: string
  source: AuditSource
  action: string
  actor: string
  target: string
  reason?: string
  at: string
}

const ACTOR_LABELS: Record<string, string> = {
  'demo-admin': 'Administrateur Démo',
  'demo-teacher': 'Enseignant Démo',
  'demo-student': 'Étudiante Démo',
}

/**
 * Lot 8 — unified administration journal (/espace/administration/audit).
 * Merges the three demo traces: `adminAudit` (announcements,
 * permission toggles, academic writes), `moderationActions`
 * (decisions, incl. reported-message snapshot decisions — the
 * snapshot itself is never shown here) and `gradeAudit` (results
 * workflow). Route-guarded to the admin space and gated by the
 * `view_audit_logs` switch. Entries are read-only: no edit/delete
 * control exists in this UI. Demo JavaScript/localStorage only.
 */
function DemoAdminAuditPage() {
  const { language, copy } = useDemoCopy()
  const admin = adminCopy(language)
  const permissions = useAdminPermissions()
  const adminAudit = useDemoCollection('adminAudit')
  const moderation = useDemoCollection('moderationActions')
  const gradeAudit = useDemoCollection('gradeAudit')
  const results = useDemoCollection('results')
  const students = useDemoCollection('students')
  const subjects = useDemoCollection('subjects')
  const posts = useDemoCollection('communityPosts')
  const [search, setSearch] = useState('')
  const [source, setSource] = useState('all')

  usePageTitle(admin.auditTitle)

  const canView = permissions.ready && permissions.has('view_audit_logs')
  const loading =
    permissions.loading ||
    adminAudit.loading ||
    moderation.loading ||
    gradeAudit.loading ||
    results.loading ||
    students.loading ||
    subjects.loading ||
    posts.loading
  const error =
    adminAudit.error || moderation.error || gradeAudit.error || results.error

  const rows = useMemo<AuditRow[]>(() => {
    const studentName = (id: string) => {
      const item = students.items.find((entry) => entry.id === id)
      return item ? pick(item.name, language) : id
    }
    const subjectName = (id: string) => {
      const item = subjects.items.find((entry) => entry.id === id)
      return item ? pick(item.name, language) : id
    }
    const merged: AuditRow[] = [
      ...adminAudit.items.map((entry) => ({
        id: entry.id,
        source: 'admin' as const,
        action: admin.actionLabels[entry.action] ?? entry.action,
        actor: entry.actorLabel,
        target: entry.targetLabel ?? entry.targetId,
        reason: entry.reason,
        at: entry.at,
      })),
      ...moderation.items.map((entry) => ({
        id: entry.id,
        source: 'moderation' as const,
        action: entry.action,
        actor: ACTOR_LABELS[entry.actorId] ?? entry.actorId,
        // Never the reported content itself here — only its family.
        // The snapshot stays in the moderation queue.
        target:
          entry.targetType === 'post'
            ? (posts.items.find((item) => item.id === entry.targetId)
                ?.title ?? copy.moderation.targetPost)
            : entry.targetType === 'comment'
              ? copy.moderation.targetComment
              : entry.targetType === 'message'
                ? copy.moderation.targetMessage
                : (lookupDemoProfile(entry.targetId)?.name ??
                  copy.moderation.targetUser),
        reason: entry.reason,
        at: entry.createdAt,
      })),
      ...gradeAudit.items.map((entry) => {
        const record = results.items.find((item) => item.id === entry.recordId)
        return {
          id: entry.id,
          source: 'grades' as const,
          action: entry.action,
          actor: entry.actor,
          target: record
            ? `${studentName(record.studentId)} · ${subjectName(record.subjectId)}`
            : entry.recordId,
          reason: entry.note,
          at: entry.at,
        }
      }),
    ]
    const query = search.trim().toLowerCase()
    return merged
      .filter((row) => source === 'all' || row.source === source)
      .filter(
        (row) =>
          !query ||
          [row.action, row.actor, row.target, row.reason ?? '']
            .join(' ')
            .toLowerCase()
            .includes(query),
      )
      .sort((a, b) => b.at.localeCompare(a.at))
  }, [
    adminAudit.items,
    moderation.items,
    gradeAudit.items,
    results.items,
    students.items,
    subjects.items,
    posts.items,
    search,
    source,
    language,
    admin,
    copy,
  ])

  const sourceLabel = (value: AuditSource) =>
    value === 'admin'
      ? admin.auditSourceAdmin
      : value === 'moderation'
        ? admin.auditSourceModeration
        : admin.auditSourceGrades

  return (
    <div>
      <p className="mb-4">
        <Link
          to="/espace/administration"
          className="text-sm font-semibold text-campus-blue hover:underline"
        >
          ← {copy.dashboards.workspace}
        </Link>
      </p>
      <h1 className="text-2xl font-bold tracking-tight text-campus-navy rtl:tracking-normal">
        {admin.auditTitle}
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-campus-navy/60">
        {admin.auditDescription}
      </p>
      <p className="mt-2 text-xs font-semibold text-campus-navy/50">
        {admin.auditImmutableNote}
      </p>

      {loading ? (
        <div className="mt-6">
          <DemoLoading />
        </div>
      ) : error ? (
        <div className="mt-6">
          <DemoError
            onRetry={() => {
              adminAudit.reload()
              moderation.reload()
              gradeAudit.reload()
              results.reload()
            }}
          />
        </div>
      ) : !canView ? (
        <div className="mt-6">
          <DemoEmpty
            title={language === 'ar' ? 'تم رفض الوصول' : 'Accès refusé'}
            description={admin.auditDenied}
          />
        </div>
      ) : (
        <>
          <div className="mt-6">
            <DemoToolbar
              search={search}
              onSearchChange={setSearch}
              placeholder={admin.auditSearchPlaceholder}
              resultCount={rows.length}
            >
              <DemoFilterSelect
                label={admin.auditSourceAll}
                value={source}
                onChange={setSource}
                options={[
                  { value: 'all', label: admin.auditSourceAll },
                  { value: 'admin', label: admin.auditSourceAdmin },
                  { value: 'moderation', label: admin.auditSourceModeration },
                  { value: 'grades', label: admin.auditSourceGrades },
                ]}
              />
            </DemoToolbar>
          </div>
          {rows.length === 0 ? (
            <p className="mt-4 text-sm text-campus-navy/55">
              {admin.auditEmpty}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {rows.map((row) => (
                <li key={`${row.source}-${row.id}`}>
                  <Card className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="navy">{row.action}</Badge>
                      <Badge tone="neutral">{sourceLabel(row.source)}</Badge>
                      <span className="ms-auto text-xs text-campus-navy/45">
                        {row.at.includes('T')
                          ? formatDateTime(row.at, language)
                          : formatDate(row.at, language)}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-sm font-bold text-campus-navy">
                      {row.target}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-campus-navy/70">
                      {admin.auditBy.replace('{actor}', row.actor)}
                      {row.reason ? ` · ${row.reason}` : ''}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

/**
 * Lot H — real admin audit: moderation_actions (Community, reported
 * messages, campus life) + grade_audit_events. Gated by the real
 * permissions (view_audit_logs, or moderate_content / publish_grades
 * for the matching source — RLS/RPC enforce it server-side too).
 * Reported content and private messages are never shown.
 */
function RealAdminAuditPage() {
  const { language, copy } = useDemoCopy()
  const admin = adminCopy(language)
  const lotH = consolidationCopy[language]
  const { adminPermissions } = useAuth()
  const canView =
    adminPermissions.includes('view_audit_logs') ||
    adminPermissions.includes('moderate_content') ||
    adminPermissions.includes('publish_grades')
  const [rows, setRows] = useState<RealAuditRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [source, setSource] = useState('all')

  usePageTitle(admin.auditTitle)

  useEffect(() => {
    if (!canView) return
    let cancelled = false
    void (async () => {
      const [mod, grades] = await Promise.all([
        listModerationAudit(50),
        listGradeAudit(null),
      ])
      if (cancelled) return
      setRows(
        mergeRealAuditRows(mod.data?.actions ?? [], grades.data ?? [], {
          unknownActor: lotH.auditUnknownActor,
          moderationTarget: (type) =>
            type === 'post'
              ? copy.moderation.targetPost
              : type === 'comment'
                ? copy.moderation.targetComment
                : type === 'message'
                  ? copy.moderation.targetMessage
                  : type,
          gradeTarget: lotH.auditGradeTarget,
        }),
      )
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView])

  const query = search.trim().toLowerCase()
  const visible = rows
    .filter((row) => source === 'all' || row.source === source)
    .filter(
      (row) =>
        !query ||
        [row.action, row.actor, row.target, row.reason ?? '']
          .join(' ')
          .toLowerCase()
          .includes(query),
    )

  return (
    <div>
      <p className="mb-4">
        <Link
          to="/espace/administration"
          className="text-sm font-semibold text-campus-blue hover:underline"
        >
          ← {copy.dashboards.workspace}
        </Link>
      </p>
      <h1 className="text-2xl font-bold tracking-tight text-campus-navy rtl:tracking-normal">
        {admin.auditTitle}
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-campus-navy/60">
        {lotH.auditRealNote}
      </p>
      {!canView ? (
        <div className="mt-6">
          <DemoEmpty
            title={language === 'ar' ? 'تم رفض الوصول' : 'Accès refusé'}
            description={lotH.auditDenied}
          />
        </div>
      ) : loading ? (
        <div className="mt-6">
          <DemoLoading variant="real" />
        </div>
      ) : (
        <>
          <div className="mt-6">
            <DemoToolbar
              search={search}
              onSearchChange={setSearch}
              placeholder={admin.auditSearchPlaceholder}
              resultCount={visible.length}
            >
              <DemoFilterSelect
                label={admin.auditSourceAll}
                value={source}
                onChange={setSource}
                options={[
                  { value: 'all', label: admin.auditSourceAll },
                  { value: 'moderation', label: lotH.auditSourceModeration },
                  { value: 'grades', label: lotH.auditSourceGrades },
                ]}
              />
            </DemoToolbar>
          </div>
          {visible.length === 0 ? (
            <p className="mt-4 text-sm text-campus-navy/55">{lotH.auditEmpty}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {visible.map((row) => (
                <li key={row.id}>
                  <Card className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="navy">{row.action}</Badge>
                      <Badge tone="neutral">
                        {row.source === 'moderation'
                          ? lotH.auditSourceModeration
                          : lotH.auditSourceGrades}
                      </Badge>
                      <span className="ms-auto text-xs text-campus-navy/45">
                        {formatDateTime(row.at, language)}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-sm font-bold text-campus-navy">
                      {row.target}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-campus-navy/70">
                      {admin.auditBy.replace('{actor}', row.actor)}
                      {row.reason ? ` · ${row.reason}` : ''}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

export default function AdminAuditPage() {
  if (isRealModule('auth')) return <RealAdminAuditPage />
  return <DemoAdminAuditPage />
}
