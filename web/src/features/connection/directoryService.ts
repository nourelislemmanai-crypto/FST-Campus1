import type {
  PreferredLanguage,
  ProfileContactPreference,
  ProfileDirectoryVisibility,
  PublicProfileRow,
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
 * Real directory / public profiles / privacy services (Lot C, SQL 13).
 *
 * The directory never reads `profiles` directly: the SECURITY DEFINER
 * RPCs (search_directory / get_public_profile / public_profiles) are
 * the only read path, and they never return email, phone, student or
 * employee numbers, or admin notes. The role badge always comes from
 * `profiles.role` server-side. Privacy choices live in
 * `profile_privacy_settings` (owner-only writes, RLS-enforced); the
 * validation and payload builders here mirror the SQL so the UI never
 * offers an action that would fail.
 *
 * Later lots: `searchTeachers` is the reusable teacher picker API,
 * `listPublicProfiles` resolves role badges in bulk (Community /
 * messaging), and `preferenceAllows` mirrors the server-side
 * contact/message computation for explanatory UI only — the booleans
 * returned by the RPCs remain the authority.
 */

/* ------------------------------------------------------------------ */
/* Public profile shape (client side)                                  */
/* ------------------------------------------------------------------ */

export interface PublicProfile {
  id: string
  fullName: string
  role: UserRole
  avatarPath: string | null
  departmentId: string | null
  departmentNameFr: string | null
  departmentNameAr: string | null
  levelId: string | null
  levelNameFr: string | null
  levelNameAr: string | null
  groupId: string | null
  groupCode: string | null
  groupNameFr: string | null
  groupNameAr: string | null
  title: string | null
  officeRoom: string | null
  contactAllowed: boolean
  messageAllowed: boolean
  isSelf: boolean
  isDirectoryHidden: boolean
}

export interface DirectoryPage {
  profiles: PublicProfile[]
  totalCount: number
}

/**
 * Map an RPC row to the client shape, picking ONLY the public fields.
 * Anything else a backend might add (email, phone, numbers, notes)
 * is dropped here and can never reach the UI.
 */
export function mapPublicProfile(row: PublicProfileRow): PublicProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    role: row.role,
    avatarPath: row.avatar_path,
    departmentId: row.department_id,
    departmentNameFr: row.department_name_fr,
    departmentNameAr: row.department_name_ar,
    levelId: row.level_id,
    levelNameFr: row.level_name_fr,
    levelNameAr: row.level_name_ar,
    groupId: row.group_id,
    groupCode: row.group_code,
    groupNameFr: row.group_name_fr,
    groupNameAr: row.group_name_ar,
    title: row.title,
    officeRoom: row.office_room,
    contactAllowed: row.contact_allowed === true,
    messageAllowed: row.message_allowed === true,
    isSelf: row.is_self === true,
    isDirectoryHidden: row.is_directory_hidden === true,
  }
}

/* ------------------------------------------------------------------ */
/* Directory search                                                    */
/* ------------------------------------------------------------------ */

export interface DirectoryFilters {
  query?: string
  role?: UserRole | null
  departmentId?: string | null
  levelId?: string | null
  groupId?: string | null
  limit?: number
  offset?: number
}

export const DIRECTORY_PAGE_SIZE = 24
export const DIRECTORY_MAX_LIMIT = 100

/** Pure RPC-argument builder (mirrors the SQL clamps). */
export function buildDirectorySearchArgs(filters: DirectoryFilters) {
  const query = filters.query?.trim() ?? ''
  const limit = Math.min(
    Math.max(Math.trunc(filters.limit ?? DIRECTORY_PAGE_SIZE), 1),
    DIRECTORY_MAX_LIMIT,
  )
  return {
    p_query: query === '' ? null : query,
    p_role: filters.role ?? null,
    p_department_id: filters.departmentId || null,
    p_level_id: filters.levelId || null,
    p_group_id: filters.groupId || null,
    p_limit: limit,
    p_offset: Math.max(Math.trunc(filters.offset ?? 0), 0),
  }
}

export async function searchDirectory(
  filters: DirectoryFilters = {},
  client?: DbClient,
): Promise<ServiceResult<DirectoryPage>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc(
    'search_directory',
    buildDirectorySearchArgs(filters),
  )
  if (error) return backendError(error.message)
  const rows = (data ?? []) as PublicProfileRow[]
  return ok({
    profiles: rows.map(mapPublicProfile),
    totalCount: rows.length > 0 ? Number(rows[0].total_count) : 0,
  })
}

/** One public profile, or null when hidden / inactive / unknown. */
export async function getPublicProfile(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<PublicProfile | null>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('get_public_profile', {
    p_user_id: userId,
  })
  if (error) return backendError(error.message)
  const rows = (data ?? []) as PublicProfileRow[]
  return ok(rows.length > 0 ? mapPublicProfile(rows[0]) : null)
}

/**
 * Bulk public profiles for role badges (Community / messaging lots).
 * Hidden profiles are simply absent from the result.
 */
export async function listPublicProfiles(
  userIds: string[],
  client?: DbClient,
): Promise<ServiceResult<PublicProfile[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const unique = [...new Set(userIds.filter(Boolean))].slice(0, 200)
  if (unique.length === 0) return ok([])
  const { data, error } = await db.rpc('public_profiles', {
    p_user_ids: unique,
  })
  if (error) return backendError(error.message)
  return ok(((data ?? []) as PublicProfileRow[]).map(mapPublicProfile))
}

/**
 * Teacher picker API for later lots (academic assignment, timetable):
 * directory search restricted to the teacher role. Only teachers who
 * are visible in the directory are returned — a teacher who chose
 * 'nobody' cannot be picked here (admins keep the UUID fallback).
 */
export async function searchTeachers(
  query = '',
  client?: DbClient,
): Promise<ServiceResult<PublicProfile[]>> {
  const result = await searchDirectory(
    { query, role: 'teacher', limit: 20 },
    client,
  )
  if (result.error || !result.data) {
    return { data: null, error: result.error }
  }
  return ok(result.data.profiles)
}

/* ------------------------------------------------------------------ */
/* Contact / message preference mirror (explanatory UI only)           */
/* ------------------------------------------------------------------ */

/**
 * Mirror of the SQL computation. The RPC booleans stay authoritative;
 * this exists so the UI can explain a preference and tests can pin
 * the semantics: never self, teachers_only = teacher or admin viewer.
 */
export function preferenceAllows(
  preference: ProfileContactPreference,
  viewerRole: UserRole | null,
  isSelf: boolean,
): boolean {
  if (isSelf || viewerRole === null) return false
  if (preference === 'everyone') return true
  if (preference === 'teachers_only') {
    return viewerRole === 'teacher' || viewerRole === 'admin'
  }
  return false
}

/** Message button gate: server boolean, never towards oneself. */
export function canMessageProfile(
  profile: Pick<PublicProfile, 'messageAllowed' | 'isSelf'>,
): boolean {
  return profile.messageAllowed && !profile.isSelf
}

/** Contact gate: server boolean, never towards oneself. */
export function canContactProfile(
  profile: Pick<PublicProfile, 'contactAllowed' | 'isSelf'>,
): boolean {
  return profile.contactAllowed && !profile.isSelf
}

/* ------------------------------------------------------------------ */
/* Own privacy settings                                                */
/* ------------------------------------------------------------------ */

export interface PrivacySettingsInput {
  directoryVisibility: ProfileDirectoryVisibility
  showDepartment: boolean
  showLevel: boolean
  showGroup: boolean
  showTitle: boolean
  showOffice: boolean
  showAvatar: boolean
  contactPreference: ProfileContactPreference
  messagePreference: ProfileContactPreference
}

/** SQL defaults (SQL 13): visible to signed-in members, fields shown. */
export const DEFAULT_PRIVACY_SETTINGS: PrivacySettingsInput = {
  directoryVisibility: 'authenticated',
  showDepartment: true,
  showLevel: true,
  showGroup: true,
  showTitle: true,
  showOffice: true,
  showAvatar: true,
  contactPreference: 'everyone',
  messagePreference: 'everyone',
}

const VISIBILITIES: ProfileDirectoryVisibility[] = [
  'everyone',
  'authenticated',
  'nobody',
]
const PREFERENCES: ProfileContactPreference[] = [
  'everyone',
  'teachers_only',
  'nobody',
]

export function validatePrivacySettings(
  input: PrivacySettingsInput,
): string[] {
  const errors: string[] = []
  if (!VISIBILITIES.includes(input.directoryVisibility)) {
    errors.push('directoryVisibility')
  }
  if (!PREFERENCES.includes(input.contactPreference)) {
    errors.push('contactPreference')
  }
  if (!PREFERENCES.includes(input.messagePreference)) {
    errors.push('messagePreference')
  }
  for (const key of [
    'showDepartment',
    'showLevel',
    'showGroup',
    'showTitle',
    'showOffice',
    'showAvatar',
  ] as const) {
    if (typeof input[key] !== 'boolean') errors.push(key)
  }
  return errors
}

/** Upsert payload: own row only, privacy fields only. */
export function buildPrivacySettingsPayload(
  userId: string,
  input: PrivacySettingsInput,
) {
  return {
    user_id: userId,
    directory_visibility: input.directoryVisibility,
    show_department: input.showDepartment,
    show_level: input.showLevel,
    show_group: input.showGroup,
    show_title: input.showTitle,
    show_office: input.showOffice,
    show_avatar: input.showAvatar,
    contact_preference: input.contactPreference,
    message_preference: input.messagePreference,
  }
}

export async function getOwnPrivacySettings(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<PrivacySettingsInput>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('profile_privacy_settings')
    .select(
      'directory_visibility, show_department, show_level, show_group, ' +
        'show_title, show_office, show_avatar, contact_preference, ' +
        'message_preference',
    )
    .eq('user_id', userId)
    .maybeSingle()
  if (error) return backendError(error.message)
  if (!data) return ok({ ...DEFAULT_PRIVACY_SETTINGS })
  const row = data as unknown as Record<string, unknown>
  return ok({
    directoryVisibility:
      (row.directory_visibility as ProfileDirectoryVisibility) ??
      DEFAULT_PRIVACY_SETTINGS.directoryVisibility,
    showDepartment: row.show_department !== false,
    showLevel: row.show_level !== false,
    showGroup: row.show_group !== false,
    showTitle: row.show_title !== false,
    showOffice: row.show_office !== false,
    showAvatar: row.show_avatar !== false,
    contactPreference:
      (row.contact_preference as ProfileContactPreference) ??
      DEFAULT_PRIVACY_SETTINGS.contactPreference,
    messagePreference:
      (row.message_preference as ProfileContactPreference) ??
      DEFAULT_PRIVACY_SETTINGS.messagePreference,
  })
}

export async function updateOwnPrivacySettings(
  userId: string,
  input: PrivacySettingsInput,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validatePrivacySettings(input).length > 0) {
    return backendError('invalid_privacy_settings')
  }
  const { error } = await db
    .from('profile_privacy_settings')
    .upsert(buildPrivacySettingsPayload(userId, input), {
      onConflict: 'user_id',
    })
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Own profile (account page, real mode)                               */
/* ------------------------------------------------------------------ */

export interface OwnProfileInput {
  fullName: string
  phone: string
  preferredLanguage: PreferredLanguage
}

export function validateOwnProfileInput(input: OwnProfileInput): string[] {
  const errors: string[] = []
  const name = input.fullName.trim()
  if (name.length < 2 || name.length > 120) errors.push('fullName')
  if (input.phone.trim().length > 30) errors.push('phone')
  if (!['fr', 'ar'].includes(input.preferredLanguage)) {
    errors.push('preferredLanguage')
  }
  return errors
}

/**
 * Self-service profile payload: name / phone / language ONLY.
 * Role, email and activation are server-managed (SQL 02 trigger)
 * and are never sent from here.
 */
export function buildOwnProfilePayload(input: OwnProfileInput) {
  return {
    full_name: input.fullName.trim(),
    phone: input.phone.trim() || null,
    preferred_language: input.preferredLanguage,
  }
}

export async function updateOwnProfile(
  userId: string,
  input: OwnProfileInput,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateOwnProfileInput(input).length > 0) {
    return backendError('invalid_profile')
  }
  const { error } = await db
    .from('profiles')
    .update(buildOwnProfilePayload(input))
    .eq('id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Avatar (private bucket, signed URLs only)                           */
/* ------------------------------------------------------------------ */

export const AVATAR_BUCKET = 'avatars'
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024
export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const AVATAR_SIGNED_URL_TTL_SECONDS = 3600

const AVATAR_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/** Storage convention (SQL 06/13): avatars/<user_id>/avatar.<ext>. */
export function avatarStoragePath(userId: string, mimeType: string): string {
  return `${userId}/avatar.${AVATAR_EXTENSIONS[mimeType] ?? 'jpg'}`
}

export function validateAvatarFile(file: {
  type: string
  size: number
}): string[] {
  const errors: string[] = []
  if (!AVATAR_MIME_TYPES.includes(file.type)) errors.push('type')
  if (!(file.size > 0) || file.size > AVATAR_MAX_BYTES) errors.push('size')
  return errors
}

/**
 * Upload own avatar then point profiles.avatar_url at the storage
 * path (never a public URL: the bucket is private and reads are
 * privacy-gated by SQL 13).
 */
export async function uploadOwnAvatar(
  userId: string,
  file: Blob & { type: string; size: number },
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateAvatarFile(file).length > 0) {
    return backendError('invalid_avatar_file')
  }
  const path = avatarStoragePath(userId, file.type)
  const { error: uploadError } = await db.storage
    .from(AVATAR_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: true })
  if (uploadError) return backendError(uploadError.message)
  const { error } = await db
    .from('profiles')
    .update({ avatar_url: path })
    .eq('id', userId)
  if (error) return backendError(error.message)
  return ok(path)
}

export async function removeOwnAvatar(
  userId: string,
  currentPath: string | null,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('profiles')
    .update({ avatar_url: null })
    .eq('id', userId)
  if (error) return backendError(error.message)
  if (currentPath) {
    // Best effort: the profile no longer references the object, and
    // SQL 13 read policies gate it by privacy in the meantime.
    await db.storage.from(AVATAR_BUCKET).remove([currentPath])
  }
  return ok(true)
}

/** Signed URLs for avatar paths the viewer is allowed to read. */
export async function signAvatarPaths(
  paths: string[],
  client?: DbClient,
): Promise<ServiceResult<Record<string, string>>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const unique = [...new Set(paths.filter(Boolean))]
  if (unique.length === 0) return ok({})
  const { data, error } = await db.storage
    .from(AVATAR_BUCKET)
    .createSignedUrls(unique, AVATAR_SIGNED_URL_TTL_SECONDS)
  if (error) return backendError(error.message)
  const urls: Record<string, string> = {}
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl && !entry.error) {
      urls[entry.path] = entry.signedUrl
    }
  }
  return ok(urls)
}
