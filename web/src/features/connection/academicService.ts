import type {
  AcademicResource,
  AcademicSubject,
  AdminPermissionName,
  AdministrativeDocument,
  AnnouncementAudience,
  ContentStatus,
  ExamFile,
  ExamFileKind,
  ExamPaper,
  Favourite,
  FavouriteTargetType,
  ResourceKind,
  SubjectChapter,
  TeacherSubject,
  TimetableEntry,
  TimetableEntryType,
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
 * Real academic-content services (Lot A, SQL 10+11): subjects, teacher
 * assignments, chapters, resources, administrative documents, exam
 * archive, timetable, favourites.
 *
 * Visibility/writes are enforced by RLS + triggers in PostgreSQL; the
 * gates and validation here mirror them so the UI never offers an
 * action that would fail, and never presents a correction as visible
 * before its specific authorization + real file exist.
 */

export const BUCKETS = {
  resources: 'course-resources',
  documents: 'documents',
  exams: 'exam-papers',
} as const

/** Signed URLs are short-lived (15 min) for restricted content. */
export const SIGNED_URL_TTL_SECONDS = 900

export const MAX_PDF_BYTES = 10485760

/* ------------------------------------------------------------------ */
/* Permission gates (UI mirrors of RLS)                                */
/* ------------------------------------------------------------------ */

function has(
  role: UserRole | null,
  permissions: AdminPermissionName[],
  permission: AdminPermissionName,
): boolean {
  return role === 'admin' && permissions.includes(permission)
}

export function canManageSubjects(
  role: UserRole | null,
  permissions: AdminPermissionName[],
): boolean {
  return has(role, permissions, 'manage_academic_structure')
}

export function canManageDocuments(
  role: UserRole | null,
  permissions: AdminPermissionName[],
): boolean {
  return (
    has(role, permissions, 'manage_documents') ||
    has(role, permissions, 'manage_academic_structure')
  )
}

export function canManageExamArchive(
  role: UserRole | null,
  permissions: AdminPermissionName[],
): boolean {
  return has(role, permissions, 'manage_exam_archive')
}

export function canManageTimetable(
  role: UserRole | null,
  permissions: AdminPermissionName[],
): boolean {
  return has(role, permissions, 'manage_timetable')
}

/** Teacher writes only resources/chapters/exam drafts of own subjects. */
export function canWriteSubjectContent(
  role: UserRole | null,
  permissions: AdminPermissionName[],
  taughtSubjectIds: string[],
  subjectId: string,
): boolean {
  return (
    canManageDocuments(role, permissions) ||
    (role === 'teacher' && taughtSubjectIds.includes(subjectId))
  )
}

/* ------------------------------------------------------------------ */
/* Correction visibility (mirror of SQL readable() helpers)            */
/* ------------------------------------------------------------------ */

/**
 * A correction resource is visible to ordinary readers only when it is
 * published, specifically authorized, and backed by a real file.
 * Creator / teacher of the subject / documents admin still see drafts.
 */
export function isCorrectionResourceVisible(
  resource: Pick<
    AcademicResource,
    'kind' | 'status' | 'correction_authorized_at' | 'storage_path'
  >,
): boolean {
  if (resource.kind !== 'correction') return resource.status === 'published'
  return (
    resource.status === 'published' &&
    resource.correction_authorized_at !== null &&
    resource.storage_path !== null
  )
}

export function isExamCorrectionVisible(
  paper: Pick<ExamPaper, 'status'>,
  file: Pick<ExamFile, 'kind' | 'is_published' | 'correction_authorized_at'>,
): boolean {
  if (file.kind !== 'correction') return paper.status === 'published'
  return (
    paper.status === 'published' &&
    file.is_published &&
    file.correction_authorized_at !== null
  )
}

/* ------------------------------------------------------------------ */
/* Shared validation                                                   */
/* ------------------------------------------------------------------ */

const ACADEMIC_YEAR = /^[0-9]{4}-[0-9]{4}$/

function bilingual(
  errors: string[],
  fr: string,
  ar: string,
  min: number,
  max: number,
  keyFr: string,
  keyAr: string,
) {
  if (fr.trim().length < min || fr.trim().length > max) errors.push(keyFr)
  if (ar.trim().length < min || ar.trim().length > max) errors.push(keyAr)
}

export function validatePdfFile(file: {
  name: string
  size: number
  type: string
}): string[] {
  const errors: string[] = []
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf'))
    errors.push('fileType')
  if (file.size <= 0 || file.size > MAX_PDF_BYTES) errors.push('fileSize')
  return errors
}

/** Storage object name: keep it ASCII-safe, keep the .pdf extension. */
export function safeFileName(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(-100)
  return base.toLowerCase().endsWith('.pdf') ? base : `${base || 'document'}.pdf`
}

export function resourceStoragePath(
  subjectId: string,
  resourceId: string,
  fileName: string,
): string {
  return `${subjectId}/${resourceId}/${safeFileName(fileName)}`
}

export function documentStoragePath(
  documentId: string,
  fileName: string,
): string {
  return `${documentId}/${safeFileName(fileName)}`
}

export function examStoragePath(
  examPaperId: string,
  kind: ExamFileKind,
  fileName: string,
): string {
  return `${examPaperId}/${kind}/${safeFileName(fileName)}`
}

/* ------------------------------------------------------------------ */
/* Storage helpers (private buckets, signed URLs only)                 */
/* ------------------------------------------------------------------ */

export async function uploadPdf(
  bucket: string,
  path: string,
  file: Blob,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.storage
    .from(bucket)
    .upload(path, file, { contentType: 'application/pdf', upsert: true })
  if (error) return backendError(error.message)
  return ok(true)
}

export async function removeObject(
  bucket: string,
  path: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.storage.from(bucket).remove([path])
  if (error) return backendError(error.message)
  return ok(true)
}

export async function signedUrl(
  bucket: string,
  path: string,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS)
  if (error || !data?.signedUrl)
    return backendError(error?.message ?? 'signed_url_failed')
  return ok(data.signedUrl)
}

/* ------------------------------------------------------------------ */
/* Subjects + teacher assignments + chapters                           */
/* ------------------------------------------------------------------ */

export interface SubjectInput {
  departmentId: string
  levelId: string | null
  semester: number | null
  academicYear: string | null
  code: string
  nameFr: string
  nameAr: string
  descriptionFr: string | null
  descriptionAr: string | null
  credits: number | null
  isActive: boolean
}

export function validateSubjectInput(input: SubjectInput): string[] {
  const errors: string[] = []
  if (!input.departmentId) errors.push('departmentId')
  if (input.code.trim().length < 1 || input.code.trim().length > 30)
    errors.push('code')
  bilingual(errors, input.nameFr, input.nameAr, 2, 200, 'nameFr', 'nameAr')
  if (input.semester !== null && ![1, 2].includes(input.semester))
    errors.push('semester')
  if (input.academicYear && !ACADEMIC_YEAR.test(input.academicYear))
    errors.push('academicYear')
  if (input.credits !== null && !(input.credits > 0)) errors.push('credits')
  return errors
}

export function buildSubjectPayload(input: SubjectInput) {
  return {
    department_id: input.departmentId,
    level_id: input.levelId,
    semester: input.semester,
    academic_year: input.academicYear?.trim() || null,
    code: input.code.trim(),
    name_fr: input.nameFr.trim(),
    name_ar: input.nameAr.trim(),
    description_fr: input.descriptionFr?.trim() || null,
    description_ar: input.descriptionAr?.trim() || null,
    credits: input.credits,
    is_active: input.isActive,
  }
}

export async function listSubjects(
  client?: DbClient,
): Promise<ServiceResult<AcademicSubject[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('academic_subjects')
    .select('*')
    .order('code', { ascending: true })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createSubject(
  input: SubjectInput,
  client?: DbClient,
): Promise<ServiceResult<AcademicSubject>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateSubjectInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('academic_subjects')
    .insert(buildSubjectPayload(input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateSubject(
  id: string,
  input: SubjectInput,
  client?: DbClient,
): Promise<ServiceResult<AcademicSubject>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateSubjectInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('academic_subjects')
    .update(buildSubjectPayload(input))
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteSubject(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.from('academic_subjects').delete().eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

/** Subject ids the signed-in teacher is assigned to (own rows only). */
export async function listMyTaughtSubjectIds(
  teacherId: string,
  client?: DbClient,
): Promise<ServiceResult<string[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('teacher_subjects')
    .select('*')
    .eq('teacher_id', teacherId)
  if (error) return backendError(error.message)
  return ok((data ?? []).map((row: TeacherSubject) => row.subject_id))
}

export async function assignTeacherSubject(
  teacherId: string,
  subjectId: string,
  isResponsible: boolean,
  client?: DbClient,
): Promise<ServiceResult<TeacherSubject>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('teacher_subjects')
    .insert({
      teacher_id: teacherId,
      subject_id: subjectId,
      is_responsible: isResponsible,
    })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function unassignTeacherSubject(
  teacherId: string,
  subjectId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('teacher_subjects')
    .delete()
    .eq('teacher_id', teacherId)
    .eq('subject_id', subjectId)
  if (error) return backendError(error.message)
  return ok(true)
}

export interface ChapterInput {
  subjectId: string
  position: number
  titleFr: string
  titleAr: string
  descriptionFr: string | null
  descriptionAr: string | null
  isActive: boolean
}

export function validateChapterInput(input: ChapterInput): string[] {
  const errors: string[] = []
  if (!input.subjectId) errors.push('subjectId')
  if (!Number.isInteger(input.position) || input.position <= 0)
    errors.push('position')
  bilingual(errors, input.titleFr, input.titleAr, 2, 200, 'titleFr', 'titleAr')
  return errors
}

export function buildChapterPayload(input: ChapterInput) {
  return {
    subject_id: input.subjectId,
    position: input.position,
    title_fr: input.titleFr.trim(),
    title_ar: input.titleAr.trim(),
    description_fr: input.descriptionFr?.trim() || null,
    description_ar: input.descriptionAr?.trim() || null,
    is_active: input.isActive,
  }
}

export async function listChapters(
  subjectId?: string,
  client?: DbClient,
): Promise<ServiceResult<SubjectChapter[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('subject_chapters').select('*')
  if (subjectId) query = query.eq('subject_id', subjectId)
  const { data, error } = await query.order('position', { ascending: true })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createChapter(
  input: ChapterInput,
  client?: DbClient,
): Promise<ServiceResult<SubjectChapter>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateChapterInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('subject_chapters')
    .insert(buildChapterPayload(input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateChapter(
  id: string,
  input: ChapterInput,
  client?: DbClient,
): Promise<ServiceResult<SubjectChapter>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateChapterInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('subject_chapters')
    .update(buildChapterPayload(input))
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteChapter(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.from('subject_chapters').delete().eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Resources                                                           */
/* ------------------------------------------------------------------ */

export interface ResourceInput {
  subjectId: string
  chapterId: string | null
  kind: ResourceKind
  titleFr: string
  titleAr: string
  descriptionFr: string | null
  descriptionAr: string | null
  storagePath: string | null
  fileName: string | null
  fileSizeBytes: number | null
  externalUrl: string | null
  status: ContentStatus
}

export function validateResourceInput(input: ResourceInput): string[] {
  const errors: string[] = []
  if (!input.subjectId) errors.push('subjectId')
  bilingual(errors, input.titleFr, input.titleAr, 2, 200, 'titleFr', 'titleAr')
  if (input.storagePath && input.externalUrl) errors.push('fileXorUrl')
  if (
    input.externalUrl &&
    !/^https:\/\//.test(input.externalUrl.trim())
  )
    errors.push('externalUrl')
  if (
    input.status === 'published' &&
    !input.storagePath &&
    !input.externalUrl
  )
    errors.push('publishedNeedsContent')
  // A correction can never be an external link, and publishing one
  // additionally needs the admin authorization (separate action).
  if (input.kind === 'correction' && input.externalUrl)
    errors.push('correctionNeedsFile')
  if (
    input.fileSizeBytes !== null &&
    (input.fileSizeBytes <= 0 || input.fileSizeBytes > MAX_PDF_BYTES)
  )
    errors.push('fileSize')
  return errors
}

export function buildResourcePayload(input: ResourceInput) {
  return {
    subject_id: input.subjectId,
    chapter_id: input.chapterId,
    kind: input.kind,
    title_fr: input.titleFr.trim(),
    title_ar: input.titleAr.trim(),
    description_fr: input.descriptionFr?.trim() || null,
    description_ar: input.descriptionAr?.trim() || null,
    storage_path: input.storagePath,
    file_name: input.fileName,
    file_size_bytes: input.fileSizeBytes,
    mime_type: input.storagePath ? 'application/pdf' : null,
    external_url: input.externalUrl?.trim() || null,
    status: input.status,
  }
}

export async function listResources(
  filters: { subjectId?: string; kind?: ResourceKind } = {},
  client?: DbClient,
): Promise<ServiceResult<AcademicResource[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('academic_resources').select('*')
  if (filters.subjectId) query = query.eq('subject_id', filters.subjectId)
  if (filters.kind) query = query.eq('kind', filters.kind)
  const { data, error } = await query.order('created_at', {
    ascending: false,
  })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createResource(
  input: ResourceInput,
  id?: string,
  client?: DbClient,
): Promise<ServiceResult<AcademicResource>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateResourceInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('academic_resources')
    .insert({ ...buildResourcePayload(input), ...(id ? { id } : {}) })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateResource(
  id: string,
  input: ResourceInput,
  client?: DbClient,
): Promise<ServiceResult<AcademicResource>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateResourceInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('academic_resources')
    .update(buildResourcePayload(input))
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteResource(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.from('academic_resources').delete().eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

/**
 * Admin (manage_exam_archive) authorizes or revokes correction
 * publication. Authorizing also publishes; revoking returns to draft.
 * The trigger re-checks the permission server-side.
 */
export async function setResourceCorrectionAuthorization(
  id: string,
  authorize: boolean,
  adminId: string,
  now: string = new Date().toISOString(),
  client?: DbClient,
): Promise<ServiceResult<AcademicResource>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('academic_resources')
    .update(
      authorize
        ? {
            correction_authorized_at: now,
            correction_authorized_by: adminId,
            status: 'published' as ContentStatus,
          }
        : {
            correction_authorized_at: null,
            correction_authorized_by: null,
            status: 'draft' as ContentStatus,
          },
    )
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

/* ------------------------------------------------------------------ */
/* Administrative documents                                            */
/* ------------------------------------------------------------------ */

export interface DocumentInput {
  titleFr: string
  titleAr: string
  descriptionFr: string | null
  descriptionAr: string | null
  audience: AnnouncementAudience
  departmentId: string | null
  levelId: string | null
  groupId: string | null
  storagePath: string | null
  fileName: string | null
  fileSizeBytes: number | null
  status: ContentStatus
}

export function validateDocumentInput(input: DocumentInput): string[] {
  const errors: string[] = []
  bilingual(errors, input.titleFr, input.titleAr, 2, 200, 'titleFr', 'titleAr')
  if (input.status === 'published' && !input.storagePath)
    errors.push('publishedNeedsFile')
  if (
    input.fileSizeBytes !== null &&
    (input.fileSizeBytes <= 0 || input.fileSizeBytes > MAX_PDF_BYTES)
  )
    errors.push('fileSize')
  return errors
}

export function buildDocumentPayload(input: DocumentInput) {
  return {
    title_fr: input.titleFr.trim(),
    title_ar: input.titleAr.trim(),
    description_fr: input.descriptionFr?.trim() || null,
    description_ar: input.descriptionAr?.trim() || null,
    audience: input.audience,
    department_id: input.departmentId,
    level_id: input.levelId,
    group_id: input.groupId,
    storage_path: input.storagePath,
    file_name: input.fileName,
    file_size_bytes: input.fileSizeBytes,
    mime_type: input.storagePath ? 'application/pdf' : null,
    status: input.status,
  }
}

export async function listDocuments(
  client?: DbClient,
): Promise<ServiceResult<AdministrativeDocument[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('administrative_documents')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createDocument(
  input: DocumentInput,
  id?: string,
  client?: DbClient,
): Promise<ServiceResult<AdministrativeDocument>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateDocumentInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('administrative_documents')
    .insert({ ...buildDocumentPayload(input), ...(id ? { id } : {}) })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateDocument(
  id: string,
  input: DocumentInput,
  client?: DbClient,
): Promise<ServiceResult<AdministrativeDocument>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateDocumentInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('administrative_documents')
    .update(buildDocumentPayload(input))
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteDocument(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('administrative_documents')
    .delete()
    .eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Exam archive                                                        */
/* ------------------------------------------------------------------ */

export interface ExamPaperInput {
  subjectId: string
  titleFr: string
  titleAr: string
  sessionLabel: string | null
  academicYear: string | null
  semester: number | null
  examDate: string | null
  sourceNote: string | null
  version: number
  status: ContentStatus
  withdrawnReason: string | null
}

export function validateExamPaperInput(input: ExamPaperInput): string[] {
  const errors: string[] = []
  if (!input.subjectId) errors.push('subjectId')
  bilingual(errors, input.titleFr, input.titleAr, 2, 200, 'titleFr', 'titleAr')
  if (input.academicYear && !ACADEMIC_YEAR.test(input.academicYear))
    errors.push('academicYear')
  if (input.semester !== null && ![1, 2].includes(input.semester))
    errors.push('semester')
  if (!Number.isInteger(input.version) || input.version <= 0)
    errors.push('version')
  if (
    input.status === 'withdrawn' &&
    (input.withdrawnReason?.trim().length ?? 0) < 3
  )
    errors.push('withdrawnReason')
  return errors
}

export function buildExamPaperPayload(input: ExamPaperInput) {
  return {
    subject_id: input.subjectId,
    title_fr: input.titleFr.trim(),
    title_ar: input.titleAr.trim(),
    session_label: input.sessionLabel?.trim() || null,
    academic_year: input.academicYear?.trim() || null,
    semester: input.semester,
    exam_date: input.examDate || null,
    source_note: input.sourceNote?.trim() || null,
    version: input.version,
    status: input.status,
    withdrawn_reason:
      input.status === 'withdrawn'
        ? input.withdrawnReason?.trim() || null
        : null,
  }
}

export async function listExamPapers(
  subjectId?: string,
  client?: DbClient,
): Promise<ServiceResult<ExamPaper[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('exam_papers').select('*')
  if (subjectId) query = query.eq('subject_id', subjectId)
  const { data, error } = await query.order('created_at', {
    ascending: false,
  })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createExamPaper(
  input: ExamPaperInput,
  client?: DbClient,
): Promise<ServiceResult<ExamPaper>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateExamPaperInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('exam_papers')
    .insert(buildExamPaperPayload(input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateExamPaper(
  id: string,
  input: ExamPaperInput,
  client?: DbClient,
): Promise<ServiceResult<ExamPaper>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateExamPaperInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('exam_papers')
    .update(buildExamPaperPayload(input))
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteExamPaper(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.from('exam_papers').delete().eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function listExamFiles(
  examPaperId?: string,
  client?: DbClient,
): Promise<ServiceResult<ExamFile[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('exam_files').select('*')
  if (examPaperId) query = query.eq('exam_paper_id', examPaperId)
  const { data, error } = await query.order('created_at', {
    ascending: true,
  })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export interface ExamFileInput {
  examPaperId: string
  kind: ExamFileKind
  storagePath: string
  fileName: string | null
  fileSizeBytes: number | null
}

export function validateExamFileInput(input: ExamFileInput): string[] {
  const errors: string[] = []
  if (!input.examPaperId) errors.push('examPaperId')
  if (input.storagePath.trim().length < 3) errors.push('storagePath')
  if (
    input.fileSizeBytes !== null &&
    (input.fileSizeBytes <= 0 || input.fileSizeBytes > MAX_PDF_BYTES)
  )
    errors.push('fileSize')
  return errors
}

export async function createExamFile(
  input: ExamFileInput,
  client?: DbClient,
): Promise<ServiceResult<ExamFile>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateExamFileInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('exam_files')
    .insert({
      exam_paper_id: input.examPaperId,
      kind: input.kind,
      storage_path: input.storagePath,
      file_name: input.fileName,
      file_size_bytes: input.fileSizeBytes,
      mime_type: 'application/pdf',
      // Corrections always start unpublished; admin authorizes separately.
      is_published: false,
    })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteExamFile(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.from('exam_files').delete().eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

/**
 * Admin (manage_exam_archive) publishes/unpublishes a correction file.
 * Publishing stamps the authorization (trigger enforces permission).
 */
export async function setExamCorrectionPublished(
  fileId: string,
  publish: boolean,
  adminId: string,
  now: string = new Date().toISOString(),
  client?: DbClient,
): Promise<ServiceResult<ExamFile>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('exam_files')
    .update(
      publish
        ? {
            is_published: true,
            correction_authorized_at: now,
            correction_authorized_by: adminId,
          }
        : {
            is_published: false,
            correction_authorized_at: null,
            correction_authorized_by: null,
          },
    )
    .eq('id', fileId)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

/** Record my own download (own-row insert; RLS checks file readability). */
export async function recordExamDownload(
  userId: string,
  examFileId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('exam_downloads')
    .insert({ user_id: userId, exam_file_id: examFileId })
  if (error) return backendError(error.message)
  return ok(true)
}

/** Aggregate counts only (admin RPC; no identities ever returned). */
export async function examDownloadCounts(
  client?: DbClient,
): Promise<ServiceResult<{ exam_file_id: string; downloads: number }[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('exam_download_counts', {})
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

/* ------------------------------------------------------------------ */
/* Timetable                                                           */
/* ------------------------------------------------------------------ */

export interface TimetableInput {
  groupId: string
  subjectId: string
  teacherId: string | null
  weekday: number
  startTime: string
  endTime: string
  room: string | null
  entryType: TimetableEntryType
  semester: number | null
  academicYear: string | null
  status: ContentStatus
}

export function validateTimetableInput(input: TimetableInput): string[] {
  const errors: string[] = []
  if (!input.groupId) errors.push('groupId')
  if (!input.subjectId) errors.push('subjectId')
  if (!Number.isInteger(input.weekday) || input.weekday < 1 || input.weekday > 7)
    errors.push('weekday')
  if (!input.startTime || !input.endTime || input.endTime <= input.startTime)
    errors.push('timeOrder')
  if (input.semester !== null && ![1, 2].includes(input.semester))
    errors.push('semester')
  if (input.academicYear && !ACADEMIC_YEAR.test(input.academicYear))
    errors.push('academicYear')
  return errors
}

export function buildTimetablePayload(input: TimetableInput) {
  return {
    group_id: input.groupId,
    subject_id: input.subjectId,
    teacher_id: input.teacherId,
    weekday: input.weekday,
    start_time: input.startTime,
    end_time: input.endTime,
    room: input.room?.trim() || null,
    entry_type: input.entryType,
    semester: input.semester,
    academic_year: input.academicYear?.trim() || null,
    status: input.status,
  }
}

export async function listTimetableEntries(
  groupId?: string,
  client?: DbClient,
): Promise<ServiceResult<TimetableEntry[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db.from('timetable_entries').select('*')
  if (groupId) query = query.eq('group_id', groupId)
  const { data, error } = await query
    .order('weekday', { ascending: true })
    .order('start_time', { ascending: true })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createTimetableEntry(
  input: TimetableInput,
  client?: DbClient,
): Promise<ServiceResult<TimetableEntry>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateTimetableInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('timetable_entries')
    .insert(buildTimetablePayload(input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateTimetableEntry(
  id: string,
  input: TimetableInput,
  client?: DbClient,
): Promise<ServiceResult<TimetableEntry>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateTimetableInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('timetable_entries')
    .update(buildTimetablePayload(input))
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteTimetableEntry(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('timetable_entries')
    .delete()
    .eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Favourites (owner-only; every query filters user_id)                */
/* ------------------------------------------------------------------ */

export async function listMyFavourites(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<Favourite[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('favourites')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function addFavourite(
  userId: string,
  targetType: FavouriteTargetType,
  targetId: string,
  client?: DbClient,
): Promise<ServiceResult<Favourite>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('favourites')
    .insert({ user_id: userId, target_type: targetType, target_id: targetId })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function removeFavourite(
  userId: string,
  targetType: FavouriteTargetType,
  targetId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('favourites')
    .delete()
    .eq('user_id', userId)
    .eq('target_type', targetType)
    .eq('target_id', targetId)
  if (error) return backendError(error.message)
  return ok(true)
}

export function isFavourite(
  favourites: Favourite[],
  targetType: FavouriteTargetType,
  targetId: string,
): boolean {
  return favourites.some(
    (favourite) =>
      favourite.target_type === targetType &&
      favourite.target_id === targetId,
  )
}
