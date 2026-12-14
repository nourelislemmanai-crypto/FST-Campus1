import type {
  AcademicAnnouncement,
  AcademicResource,
  AcademicSubject,
  AdministrativeDocument,
  ExamPaper,
  FavouriteTargetType,
  GradeAuditEvent,
  ModerationAuditRow,
  NotificationType,
  SubjectChapter,
  TimetableEntry,
} from '../../types/database'
import type { PublicProfile } from './directoryService'

/**
 * Lot H — cross-module consolidation helpers (pure, unit-tested).
 *
 * Privacy contract for real-mode global search: only content that is
 * already readable by the caller AND published/active is mapped.
 * Drafts, withdrawn content, unauthorized corrections, private
 * messages, personal productivity, hidden profiles, blocked users
 * and reports are never search categories here — the backend RLS /
 * RPCs are the first gate, these filters are the second, so a row
 * that should not be shown cannot leak through the search UI even
 * if a service returns it (e.g. an admin seeing drafts elsewhere).
 */

export type RealSearchKind =
  | 'announcement'
  | 'subject'
  | 'resource'
  | 'document'
  | 'exam'
  | 'directory'

export interface RealSearchItem {
  id: string
  kind: RealSearchKind
  titleFr: string
  titleAr: string
  detailFr: string
  detailAr: string
  path: string
}

function matches(query: string, ...fields: (string | null | undefined)[]) {
  const needle = query.trim().toLowerCase()
  if (needle.length < 2) return false
  return fields.some((field) => field?.toLowerCase().includes(needle))
}

/** A correction resource is searchable only once explicitly authorized. */
export function isSearchableResource(resource: AcademicResource): boolean {
  if (resource.status !== 'published') return false
  if (resource.kind === 'correction' && !resource.correction_authorized_at) {
    return false
  }
  return true
}

export function mapAcademicSearch(
  input: {
    announcements: AcademicAnnouncement[]
    subjects: AcademicSubject[]
    resources: AcademicResource[]
    documents: AdministrativeDocument[]
    exams: ExamPaper[]
  },
  query: string,
  limitPerKind = 10,
): RealSearchItem[] {
  const items: RealSearchItem[] = []
  for (const row of input.announcements) {
    if (!row.is_published) continue
    if (!matches(query, row.title_fr, row.title_ar, row.body_fr, row.body_ar)) continue
    items.push({
      id: `announcement:${row.id}`, kind: 'announcement',
      titleFr: row.title_fr, titleAr: row.title_ar,
      detailFr: row.body_fr, detailAr: row.body_ar, path: '/annonces',
    })
  }
  for (const row of input.subjects) {
    if (!row.is_active) continue
    if (!matches(query, row.code, row.name_fr, row.name_ar, row.description_fr, row.description_ar)) continue
    items.push({
      id: `subject:${row.id}`, kind: 'subject',
      titleFr: `${row.code} — ${row.name_fr}`,
      titleAr: `${row.code} — ${row.name_ar}`,
      detailFr: row.description_fr ?? '', detailAr: row.description_ar ?? '',
      path: `/cours/${row.id}`,
    })
  }
  for (const row of input.resources) {
    if (!isSearchableResource(row)) continue
    if (!matches(query, row.title_fr, row.title_ar, row.description_fr, row.description_ar)) continue
    items.push({
      id: `resource:${row.id}`, kind: 'resource',
      titleFr: row.title_fr, titleAr: row.title_ar,
      detailFr: row.description_fr ?? '', detailAr: row.description_ar ?? '',
      path: `/cours/${row.subject_id}`,
    })
  }
  for (const row of input.documents) {
    if (row.status !== 'published') continue
    if (!matches(query, row.title_fr, row.title_ar, row.description_fr, row.description_ar)) continue
    items.push({
      id: `document:${row.id}`, kind: 'document',
      titleFr: row.title_fr, titleAr: row.title_ar,
      detailFr: row.description_fr ?? '', detailAr: row.description_ar ?? '',
      path: '/modules/documents',
    })
  }
  for (const row of input.exams) {
    if (row.status !== 'published') continue
    if (!matches(query, row.title_fr, row.title_ar, row.session_label, row.academic_year)) continue
    items.push({
      id: `exam:${row.id}`, kind: 'exam',
      titleFr: row.title_fr, titleAr: row.title_ar,
      detailFr: [row.session_label, row.academic_year].filter(Boolean).join(' · '),
      detailAr: [row.session_label, row.academic_year].filter(Boolean).join(' · '),
      path: '/modules/exams',
    })
  }
  const counts = new Map<RealSearchKind, number>()
  return items.filter((item) => {
    const count = (counts.get(item.kind) ?? 0) + 1
    counts.set(item.kind, count)
    return count <= limitPerKind
  })
}

/**
 * Directory search results come from the privacy RPC: hidden/inactive
 * profiles are already excluded server-side and no email/phone field
 * exists on PublicProfile. Mapping adds nothing private.
 */
export function mapDirectorySearch(profiles: PublicProfile[]): RealSearchItem[] {
  return profiles.map((profile) => ({
    id: `directory:${profile.id}`,
    kind: 'directory' as const,
    titleFr: profile.fullName,
    titleAr: profile.fullName,
    detailFr: profile.title ?? profile.departmentNameFr ?? '',
    detailAr: profile.title ?? profile.departmentNameAr ?? '',
    path: `/profils/${profile.id}`,
  }))
}

/* ------------------------------------------------------------------ */
/* Favourites: every target type resolves a title + a deep link        */
/* ------------------------------------------------------------------ */

export function favouriteTargetPath(
  targetType: FavouriteTargetType,
  targetId: string,
  subjectId?: string | null,
): string {
  switch (targetType) {
    case 'subject':
      return `/cours/${targetId}`
    case 'chapter':
    case 'resource':
      return subjectId ? `/cours/${subjectId}` : '/cours'
    case 'document':
      return '/modules/documents'
    case 'exam_paper':
      return '/modules/exams'
    case 'timetable_entry':
      return '/modules/timetable'
  }
}

export function buildFavouriteTitles(input: {
  subjects: AcademicSubject[]
  chapters: SubjectChapter[]
  resources: AcademicResource[]
  documents: AdministrativeDocument[]
  exams: ExamPaper[]
  timetable: TimetableEntry[]
  language: 'fr' | 'ar'
}): Record<string, { title: string; subjectId: string | null }> {
  const pick = (fr: string, ar: string) => (input.language === 'ar' ? ar : fr)
  const map: Record<string, { title: string; subjectId: string | null }> = {}
  const subjectName = new Map(
    input.subjects.map((s) => [s.id, `${s.code} — ${pick(s.name_fr, s.name_ar)}`]),
  )
  for (const s of input.subjects) {
    map[`subject:${s.id}`] = { title: subjectName.get(s.id) ?? s.code, subjectId: s.id }
  }
  for (const c of input.chapters) {
    // A chapter of an inactive/unknown subject is not readable content.
    if (!subjectName.has(c.subject_id)) continue
    map[`chapter:${c.id}`] = {
      title: `${subjectName.get(c.subject_id)} · ${pick(c.title_fr, c.title_ar)}`,
      subjectId: c.subject_id,
    }
  }
  for (const r of input.resources) {
    if (!isSearchableResource(r)) continue
    map[`resource:${r.id}`] = { title: pick(r.title_fr, r.title_ar), subjectId: r.subject_id }
  }
  for (const d of input.documents) {
    if (d.status !== 'published') continue
    map[`document:${d.id}`] = { title: pick(d.title_fr, d.title_ar), subjectId: null }
  }
  for (const e of input.exams) {
    if (e.status !== 'published') continue
    map[`exam_paper:${e.id}`] = { title: pick(e.title_fr, e.title_ar), subjectId: e.subject_id }
  }
  for (const t of input.timetable) {
    if (t.status !== 'published') continue
    map[`timetable_entry:${t.id}`] = {
      title: `${subjectName.get(t.subject_id) ?? ''} · ${t.start_time.slice(0, 5)}–${t.end_time.slice(0, 5)}`.trim(),
      subjectId: t.subject_id,
    }
  }
  return map
}

/* ------------------------------------------------------------------ */
/* Notification preferences (SQL 19)                                   */
/* ------------------------------------------------------------------ */

/**
 * Types a user may switch off. `system`, `account` and
 * `moderation_decision` are mandatory (security / decisions about
 * the user's own content) and have no toggle; the SQL trigger
 * enforces the same list server-side.
 */
export const MANDATORY_NOTIFICATION_TYPES: readonly NotificationType[] = [
  'system',
  'account',
  'moderation_decision',
]

export const NOTIFICATION_PREFERENCE_TYPES: readonly NotificationType[] = [
  'announcement',
  'grade_submitted',
  'grade_rejected',
  'grade_under_review',
  'grade_published',
  'exam_published',
  'correction_published',
  'timetable_published',
  'document_published',
  'club_event',
  'report_filed',
  'community_reply',
  'community_reaction',
  'group_invitation',
  'group_approved',
  'message_received',
  'accepted_answer',
  'task_reminder',
]

export interface NotificationPreferenceRow {
  user_id: string
  type: NotificationType
  enabled: boolean
}

/** Missing row = enabled (default), mandatory types always enabled. */
export function notificationTypeEnabled(
  rows: NotificationPreferenceRow[],
  type: NotificationType,
): boolean {
  if (MANDATORY_NOTIFICATION_TYPES.includes(type)) return true
  return rows.find((row) => row.type === type)?.enabled ?? true
}

export function buildNotificationPreferencePayload(
  userId: string,
  type: NotificationType,
  enabled: boolean,
): NotificationPreferenceRow | null {
  if (MANDATORY_NOTIFICATION_TYPES.includes(type)) return null
  if (!NOTIFICATION_PREFERENCE_TYPES.includes(type)) return null
  return { user_id: userId, type, enabled }
}

/* ------------------------------------------------------------------ */
/* Dashboards                                                          */
/* ------------------------------------------------------------------ */

export function recentPublishedAnnouncements(
  rows: AcademicAnnouncement[],
  limit = 3,
): AcademicAnnouncement[] {
  return rows
    .filter((row) => row.is_published)
    .sort((a, b) =>
      (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at),
    )
    .slice(0, limit)
}

export interface RealSubjectCard {
  id: string
  code: string
  nameFr: string
  nameAr: string
  semester: number | null
  courseCount: number
  tdCount: number
  tpCount: number
  examCount: number
}

/** Published-only counts; drafts/corrections never inflate a card. */
export function buildRealSubjectCards(
  subjects: AcademicSubject[],
  resources: AcademicResource[],
  exams: ExamPaper[],
  limit = 4,
): RealSubjectCard[] {
  return subjects
    .filter((subject) => subject.is_active)
    .sort(
      (a, b) =>
        (a.semester ?? 99) - (b.semester ?? 99) || a.code.localeCompare(b.code),
    )
    .slice(0, limit)
    .map((subject) => {
      const own = resources.filter(
        (r) => r.subject_id === subject.id && isSearchableResource(r),
      )
      return {
        id: subject.id,
        code: subject.code,
        nameFr: subject.name_fr,
        nameAr: subject.name_ar,
        semester: subject.semester,
        courseCount: own.filter((r) => r.kind === 'cours').length,
        tdCount: own.filter((r) => r.kind === 'td').length,
        tpCount: own.filter((r) => r.kind === 'tp').length,
        examCount: exams.filter(
          (e) => e.subject_id === subject.id && e.status === 'published',
        ).length,
      }
    })
}

/* ------------------------------------------------------------------ */
/* Admin audit (real sources only)                                     */
/* ------------------------------------------------------------------ */

export interface RealAuditRow {
  id: string
  source: 'moderation' | 'grades'
  action: string
  actor: string
  target: string
  reason: string | null
  at: string
}

/**
 * Merges the two real audit sources available to an admin:
 * moderation_actions (community + messaging snapshot decisions +
 * campus-life moderation, all written there) and grade_audit_events.
 * Reported content / snapshots / grade metadata are never included.
 */
export function mergeRealAuditRows(
  moderation: ModerationAuditRow[],
  grades: GradeAuditEvent[],
  labels: { unknownActor: string; moderationTarget: (type: string) => string; gradeTarget: string },
): RealAuditRow[] {
  const rows: RealAuditRow[] = [
    ...moderation.map((row) => ({
      id: `moderation:${row.id}`,
      source: 'moderation' as const,
      action: row.action,
      actor: row.actor_name ?? labels.unknownActor,
      target: labels.moderationTarget(row.target_type),
      reason: row.reason,
      at: row.created_at,
    })),
    ...grades.map((row) => ({
      id: `grades:${row.id}`,
      source: 'grades' as const,
      action: row.action,
      actor: labels.unknownActor,
      target: labels.gradeTarget,
      reason: row.reason,
      at: row.created_at,
    })),
  ]
  return rows.sort((a, b) => b.at.localeCompare(a.at))
}
