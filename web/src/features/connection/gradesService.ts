import type {
  AdminPermissionName,
  GradeAssessment,
  GradeAssessmentStatus,
  GradeAssessmentType,
  GradeAuditEvent,
  GradeEntry,
  GradeEntryNote,
  GradeRosterStudent,
  UserRole,
} from '../../types/database'
import {
  backendError,
  notConfigured,
  ok,
  resolveClient,
  type DbClient,
  type ServiceResult,
} from './client.ts'

/**
 * Real results/grades services (Lot B, SQL 12): assessments, entries,
 * private entry notes, audit trail.
 *
 * The workflow and visibility are enforced by RLS + triggers in
 * PostgreSQL; the gates, validation and transition table here mirror
 * them so the UI never offers an action that would fail:
 *
 *   draft/rejected --owner submit--> submitted
 *   submitted --admin publish_grades--> under_review
 *   submitted/under_review --admin--> approved | rejected (reason)
 *   approved --admin--> published
 *   published --admin (reason)--> correcting --admin--> published
 *
 * No official grading rules exist yet: max_score and the optional
 * coefficient are entered explicitly per assessment, and the only
 * average computed here is a provisional/internal one, returned only
 * when every published entry carries an explicit coefficient.
 */

/* ------------------------------------------------------------------ */
/* Permission gates (UI mirrors of RLS)                                */
/* ------------------------------------------------------------------ */

export function canReviewGrades(
  role: UserRole | null,
  permissions: AdminPermissionName[],
): boolean {
  return role === 'admin' && permissions.includes('publish_grades')
}

export function canViewGradeAudit(
  role: UserRole | null,
  permissions: AdminPermissionName[],
): boolean {
  return (
    role === 'admin' &&
    (permissions.includes('view_audit_logs') ||
      permissions.includes('publish_grades'))
  )
}

/** Teacher creates only for own taught subjects; publish_grades admin too. */
export function canCreateAssessment(
  role: UserRole | null,
  permissions: AdminPermissionName[],
  taughtSubjectIds: string[],
  subjectId: string,
): boolean {
  if (canReviewGrades(role, permissions)) return true
  return role === 'teacher' && taughtSubjectIds.includes(subjectId)
}

export function isOwnerEditable(status: GradeAssessmentStatus): boolean {
  return status === 'draft' || status === 'rejected'
}

/** Entries writable: owner in draft/rejected, admin in correcting. */
export function canEditEntries(
  assessment: Pick<GradeAssessment, 'status' | 'teacher_id'>,
  userId: string | null,
  role: UserRole | null,
  permissions: AdminPermissionName[],
): boolean {
  if (userId !== null && assessment.teacher_id === userId) {
    return isOwnerEditable(assessment.status)
  }
  return (
    canReviewGrades(role, permissions) && assessment.status === 'correcting'
  )
}

export type GradeActor = 'owner' | 'reviewer'

/** Exact transition table mirrored from the SQL trigger. */
export function allowedTransitions(
  status: GradeAssessmentStatus,
  actor: GradeActor,
): GradeAssessmentStatus[] {
  if (actor === 'owner') {
    return status === 'draft' || status === 'rejected' ? ['submitted'] : []
  }
  switch (status) {
    case 'submitted':
      return ['under_review', 'approved', 'rejected']
    case 'under_review':
      return ['approved', 'rejected']
    case 'approved':
      return ['published']
    case 'published':
      return ['correcting']
    case 'correcting':
      return ['published']
    default:
      return []
  }
}

export function transitionNeedsReason(to: GradeAssessmentStatus): boolean {
  return to === 'rejected' || to === 'correcting'
}

/* ------------------------------------------------------------------ */
/* Validation mirrors                                                  */
/* ------------------------------------------------------------------ */

const ACADEMIC_YEAR = /^[0-9]{4}-[0-9]{4}$/

export interface AssessmentInput {
  subjectId: string
  departmentId: string | null
  levelId: string | null
  groupId: string | null
  titleFr: string
  titleAr: string
  assessmentType: GradeAssessmentType
  semester: number | null
  academicYear: string | null
  assessmentDate: string | null
  maxScore: number
  coefficient: number | null
}

export function validateAssessmentInput(input: AssessmentInput): string[] {
  const errors: string[] = []
  if (!input.subjectId) errors.push('subjectId')
  if (!input.groupId && !input.levelId && !input.departmentId)
    errors.push('target')
  if (input.titleFr.trim().length < 2 || input.titleFr.trim().length > 200)
    errors.push('titleFr')
  if (input.titleAr.trim().length < 2 || input.titleAr.trim().length > 200)
    errors.push('titleAr')
  if (!['ds', 'tp', 'exam', 'other'].includes(input.assessmentType))
    errors.push('assessmentType')
  if (input.semester !== null && ![1, 2].includes(input.semester))
    errors.push('semester')
  if (input.academicYear && !ACADEMIC_YEAR.test(input.academicYear))
    errors.push('academicYear')
  if (!(input.maxScore > 0) || input.maxScore > 1000) errors.push('maxScore')
  if (input.coefficient !== null && !(input.coefficient > 0))
    errors.push('coefficient')
  return errors
}

export function buildAssessmentPayload(
  input: AssessmentInput,
  teacherId: string,
) {
  return {
    subject_id: input.subjectId,
    department_id: input.departmentId,
    level_id: input.levelId,
    group_id: input.groupId,
    teacher_id: teacherId,
    title_fr: input.titleFr.trim(),
    title_ar: input.titleAr.trim(),
    assessment_type: input.assessmentType,
    semester: input.semester,
    academic_year: input.academicYear?.trim() || null,
    assessment_date: input.assessmentDate || null,
    max_score: input.maxScore,
    coefficient: input.coefficient,
    status: 'draft' as GradeAssessmentStatus,
  }
}

/** Draft edit payload: descriptive fields only, never workflow stamps. */
export function buildAssessmentEditPayload(input: AssessmentInput) {
  return {
    department_id: input.departmentId,
    level_id: input.levelId,
    group_id: input.groupId,
    title_fr: input.titleFr.trim(),
    title_ar: input.titleAr.trim(),
    assessment_type: input.assessmentType,
    semester: input.semester,
    academic_year: input.academicYear?.trim() || null,
    assessment_date: input.assessmentDate || null,
    max_score: input.maxScore,
    coefficient: input.coefficient,
  }
}

export interface EntryInput {
  studentId: string
  /** Raw score text from the grid; empty means "no entry yet". */
  scoreText: string
  isAbsent: boolean
}

export function parseScore(text: string): number | null {
  const normalized = text.trim().replace(',', '.')
  if (!normalized) return null
  const value = Number(normalized)
  return Number.isFinite(value) ? value : null
}

/** Returns an error key, or null when the entry is valid / empty. */
export function validateEntryInput(
  input: EntryInput,
  maxScore: number,
): string | null {
  if (!input.studentId) return 'studentId'
  if (input.isAbsent) {
    return input.scoreText.trim() ? 'absentWithScore' : null
  }
  if (!input.scoreText.trim()) return null // empty cell: no entry
  const score = parseScore(input.scoreText)
  if (score === null) return 'scoreNotNumber'
  if (score < 0) return 'scoreNegative'
  if (score > maxScore) return 'scoreAboveMax'
  return null
}

export function isEntryFilled(input: EntryInput): boolean {
  return input.isAbsent || input.scoreText.trim().length > 0
}

export function buildEntryPayload(assessmentId: string, input: EntryInput) {
  return {
    assessment_id: assessmentId,
    student_id: input.studentId,
    score: input.isAbsent ? null : parseScore(input.scoreText),
    is_absent: input.isAbsent,
  }
}

export function validateReason(reason: string): string | null {
  const trimmed = reason.trim()
  if (trimmed.length < 3 || trimmed.length > 2000) return 'reason'
  return null
}

/** Transition payload: status plus the mandatory reason when required. */
export function buildTransitionPayload(
  to: GradeAssessmentStatus,
  reason?: string,
) {
  if (to === 'rejected') {
    return { status: to, rejection_reason: (reason ?? '').trim() }
  }
  if (to === 'correcting') {
    return { status: to, correction_reason: (reason ?? '').trim() }
  }
  return { status: to }
}

/* ------------------------------------------------------------------ */
/* Provisional average (never an official transcript)                  */
/* ------------------------------------------------------------------ */

export interface ProvisionalItem {
  score: number | null
  isAbsent: boolean
  maxScore: number
  coefficient: number | null
}

/**
 * Weighted average on a /20 scale, computed ONLY from the explicit
 * scale (max_score) and coefficient entered per assessment. Returns
 * null unless the configuration is complete: at least one item, every
 * item has a coefficient, and none is absent. Callers must label the
 * result provisional/internal — official rules (MCCC) are unknown.
 */
export function provisionalAverage(items: ProvisionalItem[]): number | null {
  if (items.length === 0) return null
  let weighted = 0
  let coefficients = 0
  for (const item of items) {
    if (item.isAbsent || item.score === null) return null
    if (item.coefficient === null || !(item.coefficient > 0)) return null
    if (!(item.maxScore > 0)) return null
    weighted += (item.score / item.maxScore) * 20 * item.coefficient
    coefficients += item.coefficient
  }
  if (coefficients === 0) return null
  return Math.round((weighted / coefficients) * 100) / 100
}

/** Dashboard counters from an assessment list (role-scoped by query). */
export function summarizeAssessments(
  assessments: Pick<GradeAssessment, 'status'>[],
) {
  const count = (statuses: GradeAssessmentStatus[]) =>
    assessments.filter((item) => statuses.includes(item.status)).length
  return {
    drafts: count(['draft', 'rejected']),
    pendingReview: count(['submitted', 'under_review', 'approved']),
    published: count(['published']),
    correcting: count(['correcting']),
    total: assessments.length,
  }
}

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */

/** Teacher: own assessments only (explicit teacher filter + RLS). */
export async function listTeacherAssessments(
  teacherId: string,
  client?: DbClient,
): Promise<ServiceResult<GradeAssessment[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('grade_assessments')
    .select('*')
    .eq('teacher_id', teacherId)
    .order('created_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

/**
 * Admin review scope: submitted and beyond (never other people's
 * drafts — RLS enforces it, the status filter mirrors it client-side).
 */
export const ADMIN_REVIEW_STATUSES: GradeAssessmentStatus[] = [
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'published',
  'correcting',
]

export async function listAdminAssessments(
  client?: DbClient,
): Promise<ServiceResult<GradeAssessment[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('grade_assessments')
    .select('*')
    .in('status', ADMIN_REVIEW_STATUSES)
    .order('submitted_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export interface StudentResult {
  entry: GradeEntry
  assessment: GradeAssessment
}

/**
 * Student: own entries only, published assessments only. Both filters
 * are explicit client-side; RLS enforces the same rule server-side.
 */
export async function listStudentResults(
  studentId: string,
  client?: DbClient,
): Promise<ServiceResult<StudentResult[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('grade_entries')
    .select('*, grade_assessments!inner(*)')
    .eq('student_id', studentId)
    .eq('grade_assessments.status', 'published')
    .order('created_at', { ascending: false })
  if (error) return backendError(error.message)
  const rows = (data ?? []) as unknown as (GradeEntry & {
    grade_assessments: GradeAssessment
  })[]
  return ok(
    rows.map((row) => {
      const { grade_assessments, ...entry } = row
      return { entry: entry as GradeEntry, assessment: grade_assessments }
    }),
  )
}

export async function listAssessmentEntries(
  assessmentId: string,
  client?: DbClient,
): Promise<ServiceResult<GradeEntry[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('grade_entries')
    .select('*')
    .eq('assessment_id', assessmentId)
    .order('created_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function listEntryNotes(
  entryIds: string[],
  client?: DbClient,
): Promise<ServiceResult<GradeEntryNote[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (entryIds.length === 0) return ok([])
  const { data, error } = await db
    .from('grade_entry_notes')
    .select('*')
    .in('entry_id', entryIds)
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

/** Targeted class list via the SECURITY DEFINER roster RPC. */
export async function gradeRoster(
  assessmentId: string,
  client?: DbClient,
): Promise<ServiceResult<GradeRosterStudent[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('grade_roster', {
    p_assessment_id: assessmentId,
  })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

/** Display names for admin review (admins may read profiles, SQL 03). */
export async function listProfileNames(
  userIds: string[],
  client?: DbClient,
): Promise<ServiceResult<Record<string, string>>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (userIds.length === 0) return ok({})
  const { data, error } = await db
    .from('profiles')
    .select('id, full_name')
    .in('id', userIds)
  if (error) return backendError(error.message)
  const names: Record<string, string> = {}
  for (const row of (data ?? []) as { id: string; full_name: string }[]) {
    names[row.id] = row.full_name
  }
  return ok(names)
}

export async function listGradeAudit(
  assessmentId: string | null,
  client?: DbClient,
): Promise<ServiceResult<GradeAuditEvent[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db
    .from('grade_audit_events')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)
  if (assessmentId) query = query.eq('assessment_id', assessmentId)
  const { data, error } = await query
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

export async function createAssessment(
  input: AssessmentInput,
  teacherId: string,
  client?: DbClient,
): Promise<ServiceResult<GradeAssessment>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateAssessmentInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('grade_assessments')
    .insert(buildAssessmentPayload(input, teacherId))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateAssessmentDraft(
  id: string,
  input: AssessmentInput,
  client?: DbClient,
): Promise<ServiceResult<GradeAssessment>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateAssessmentInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('grade_assessments')
    .update(buildAssessmentEditPayload(input))
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteAssessment(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.from('grade_assessments').delete().eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function transitionAssessment(
  id: string,
  to: GradeAssessmentStatus,
  reason?: string,
  client?: DbClient,
): Promise<ServiceResult<GradeAssessment>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (transitionNeedsReason(to) && validateReason(reason ?? '') !== null) {
    return backendError('validation:reason')
  }
  const { data, error } = await db
    .from('grade_assessments')
    .update(buildTransitionPayload(to, reason))
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

/** Upsert filled grid rows on the (assessment, student) unique key. */
export async function upsertEntries(
  assessmentId: string,
  inputs: EntryInput[],
  maxScore: number,
  client?: DbClient,
): Promise<ServiceResult<GradeEntry[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  for (const input of inputs) {
    const error = validateEntryInput(input, maxScore)
    if (error) return backendError(`validation:${error}`)
  }
  const filled = inputs.filter(isEntryFilled)
  if (filled.length === 0) return ok([])
  const { data, error } = await db
    .from('grade_entries')
    .upsert(
      filled.map((input) => buildEntryPayload(assessmentId, input)),
      { onConflict: 'assessment_id,student_id' },
    )
    .select('*')
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function deleteEntry(
  entryId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.from('grade_entries').delete().eq('id', entryId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function upsertEntryNote(
  entryId: string,
  note: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const trimmed = note.trim()
  if (!trimmed) {
    const { error } = await db
      .from('grade_entry_notes')
      .delete()
      .eq('entry_id', entryId)
    if (error) return backendError(error.message)
    return ok(true)
  }
  if (trimmed.length > 2000) return backendError('validation:note')
  const { error } = await db
    .from('grade_entry_notes')
    .upsert({ entry_id: entryId, note: trimmed }, { onConflict: 'entry_id' })
  if (error) return backendError(error.message)
  return ok(true)
}
