import type {
  AcademicAnnouncement,
  AdminPermissionName,
  AnnouncementAudience,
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
 * Real announcements service (academic_announcements, SQL 01+04).
 *
 * Visibility is enforced by RLS (published + audience + department /
 * level / group targeting; admin sees drafts). Writes require the
 * `manage_announcements` admin permission, also enforced by RLS —
 * the UI gate here only avoids offering actions that would fail.
 */

export interface AnnouncementInput {
  titleFr: string
  titleAr: string
  bodyFr: string
  bodyAr: string
  audience: AnnouncementAudience
  departmentId: string | null
  levelId: string | null
  groupId: string | null
  isPublished: boolean
}

export function canManageAnnouncements(
  role: UserRole | null,
  permissions: AdminPermissionName[],
): boolean {
  return role === 'admin' && permissions.includes('manage_announcements')
}

/** Mirrors the CHECK constraints of academic_announcements. */
export function validateAnnouncementInput(
  input: AnnouncementInput,
): string[] {
  const errors: string[] = []
  const titleFr = input.titleFr.trim()
  const titleAr = input.titleAr.trim()
  const bodyFr = input.bodyFr.trim()
  const bodyAr = input.bodyAr.trim()
  if (titleFr.length < 3 || titleFr.length > 200) errors.push('titleFr')
  if (titleAr.length < 3 || titleAr.length > 200) errors.push('titleAr')
  if (bodyFr.length < 3 || bodyFr.length > 10000) errors.push('bodyFr')
  if (bodyAr.length < 3 || bodyAr.length > 10000) errors.push('bodyAr')
  return errors
}

/**
 * Row payload for insert/update. `published_at` is set exactly when
 * the announcement is (or stays) published — the schema requires it
 * for published rows — and cleared for drafts.
 */
export function buildAnnouncementPayload(
  input: AnnouncementInput,
  existingPublishedAt: string | null = null,
  now: string = new Date().toISOString(),
) {
  return {
    title_fr: input.titleFr.trim(),
    title_ar: input.titleAr.trim(),
    body_fr: input.bodyFr.trim(),
    body_ar: input.bodyAr.trim(),
    audience: input.audience,
    department_id: input.departmentId,
    level_id: input.levelId,
    group_id: input.groupId,
    is_published: input.isPublished,
    published_at: input.isPublished
      ? (existingPublishedAt ?? now)
      : null,
  }
}

/** All announcements visible to the caller under RLS, newest first. */
export async function listRealAnnouncements(
  client?: DbClient,
): Promise<ServiceResult<AcademicAnnouncement[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('academic_announcements')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function createRealAnnouncement(
  input: AnnouncementInput,
  client?: DbClient,
): Promise<ServiceResult<AcademicAnnouncement>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateAnnouncementInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('academic_announcements')
    .insert(buildAnnouncementPayload(input))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function updateRealAnnouncement(
  id: string,
  input: AnnouncementInput,
  existingPublishedAt: string | null,
  client?: DbClient,
): Promise<ServiceResult<AcademicAnnouncement>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const errors = validateAnnouncementInput(input)
  if (errors.length > 0) return backendError(`validation:${errors.join(',')}`)
  const { data, error } = await db
    .from('academic_announcements')
    .update(buildAnnouncementPayload(input, existingPublishedAt))
    .eq('id', id)
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data)
}

export async function deleteRealAnnouncement(
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('academic_announcements')
    .delete()
    .eq('id', id)
  if (error) return backendError(error.message)
  return ok(true)
}
