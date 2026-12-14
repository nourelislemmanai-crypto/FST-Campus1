import type {
  CommunityComment,
  CommunityGroup,
  CommunityGroupListRow,
  CommunityGroupType,
  CommunityGroupVisibility,
  CommunityPost,
  CommunityPostKind,
  CommunityPostSearchRow,
  CommunityReport,
  GroupMembership,
  ModerationActionKind,
  ModerationAuditRow,
  ModerationQueueRow,
  PostAttachment,
  PostReaction,
  PostReactionKind,
  ReportCategory,
  ReportStatus,
  ReportTargetType,
  UserBlock,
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
import { listPublicProfiles, type PublicProfile } from './directoryService.ts'

/**
 * Real Community services (Lot D, SQL 14).
 *
 * The database is the authority: group visibility (incl. teacher_only
 * invisible to students), post/comment readability inheritance, blocks,
 * archived read-only, accepted-answer uniqueness, anti-spam and
 * moderation traceability are all enforced by RLS + triggers + RPCs.
 * This layer mirrors the rules for honest UI (never offer an action
 * that would fail), builds exact payloads, and propagates backend
 * errors unchanged.
 *
 * Identity: the role badge comes ONLY from `public_profiles`
 * (profiles.role server-side, Lot C). Anonymous content shows neither
 * name nor role to readers and its author id is never even resolved;
 * the real author is known to moderation through the queue RPC.
 * A directory-hidden author ('nobody') resolves to no public profile:
 * the UI then shows a generic member label without inventing a role.
 */

export const POST_ATTACHMENTS_BUCKET = 'post-attachments'
export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024
export const ATTACHMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]
export const MAX_ATTACHMENTS_PER_POST = 5
export const MAX_REVISION_GROUPS_PER_USER = 5
export const POST_RATE_LIMIT_COUNT = 5
export const POST_RATE_WINDOW_MINUTES = 10
export const DUPLICATE_WINDOW_MINUTES = 60
export const COMMUNITY_PAGE_SIZE = 30
export const COMMUNITY_MAX_LIMIT = 100

export type CommunitySort = 'recent' | 'discussed' | 'liked'

/* ------------------------------------------------------------------ */
/* Pure rules (mirror SQL 14)                                          */
/* ------------------------------------------------------------------ */

/**
 * Group types creatable per role (SQL trigger is the enforcement):
 * student revision only; teacher revision / exam revision / official /
 * teacher-only / subject (own subjects); admin every type, including
 * the academic-structure groups (class / specialty / level).
 */
export function creatableGroupTypes(
  role: UserRole | null | undefined,
): CommunityGroupType[] {
  if (role === 'admin') {
    return [
      'class',
      'specialty',
      'level',
      'subject',
      'revision',
      'exam_revision',
      'teacher_official',
      'teacher_only',
    ]
  }
  if (role === 'teacher') {
    return [
      'revision',
      'exam_revision',
      'teacher_official',
      'teacher_only',
      'subject',
    ]
  }
  if (role === 'student') return ['revision']
  return []
}

export function isGroupArchived(
  group: Pick<CommunityGroup, 'archived_at'>,
): boolean {
  return group.archived_at != null
}

export interface MembershipLike {
  status: GroupMembership['status']
  role: GroupMembership['role']
}

export function isActiveMember(
  membership: MembershipLike | null | undefined,
): boolean {
  return membership?.status === 'active'
}

export function isActiveManager(
  membership: MembershipLike | null | undefined,
): boolean {
  return membership?.status === 'active' && membership.role === 'manager'
}

/**
 * May this user publish in this group? Active membership, not
 * archived, teacher_only reserved to teachers/admins, official
 * teacher group published by teachers/admins only (students comment).
 */
export function canPostInGroup(
  group: Pick<CommunityGroup, 'type' | 'archived_at'>,
  membership: MembershipLike | null | undefined,
  role: UserRole | null | undefined,
): boolean {
  if (!role || isGroupArchived(group) || !isActiveMember(membership)) {
    return false
  }
  if (group.type === 'teacher_only' && role === 'student') return false
  if (group.type === 'teacher_official' && role === 'student') return false
  return true
}

/** Commenting in a group also requires active membership. */
export function canCommentInGroup(
  group: Pick<CommunityGroup, 'type' | 'archived_at'>,
  membership: MembershipLike | null | undefined,
  role: UserRole | null | undefined,
): boolean {
  if (!role || isGroupArchived(group) || !isActiveMember(membership)) {
    return false
  }
  if (group.type === 'teacher_only' && role === 'student') return false
  return true
}

export interface AuthorContentLike {
  author_id: string | null
  anonymous: boolean
}

export interface AuthorDisplay {
  kind: 'anonymous' | 'named' | 'hidden' | 'deleted'
  /** Public name when kind === 'named', otherwise null. */
  name: string | null
  /** Server role when kind === 'named', otherwise null (never invented). */
  role: UserRole | null
  isSelf: boolean
}

/**
 * How an author may be shown to readers. Anonymous: neither name nor
 * role, even for the author themself (isSelf only adds a "you" hint).
 * Directory-hidden / unresolved: generic label, no invented role.
 * Deleted account (author_id null): generic deleted label.
 */
export function authorDisplay(
  content: AuthorContentLike,
  profiles: ReadonlyMap<string, PublicProfile>,
  viewerId: string | null | undefined,
): AuthorDisplay {
  const isSelf =
    content.author_id !== null && content.author_id === viewerId
  if (content.anonymous) {
    return { kind: 'anonymous', name: null, role: null, isSelf }
  }
  if (content.author_id === null) {
    return { kind: 'deleted', name: null, role: null, isSelf: false }
  }
  const profile = profiles.get(content.author_id)
  if (!profile) {
    return { kind: 'hidden', name: null, role: null, isSelf }
  }
  return { kind: 'named', name: profile.fullName, role: profile.role, isSelf }
}

/**
 * Author ids whose public profile may be resolved: never anonymous
 * authors (their identity must not even be requested), never null.
 */
export function authorIdsToResolve(
  contents: readonly AuthorContentLike[],
): string[] {
  const ids = new Set<string>()
  for (const content of contents) {
    if (!content.anonymous && content.author_id) ids.add(content.author_id)
  }
  return [...ids]
}

/** Resolve role badges in bulk through public_profiles (Lot C). */
export async function resolveAuthorProfiles(
  contents: readonly AuthorContentLike[],
  client?: DbClient,
): Promise<ServiceResult<Map<string, PublicProfile>>> {
  const ids = authorIdsToResolve(contents)
  if (ids.length === 0) return ok(new Map())
  const result = await listPublicProfiles(ids, client)
  if (result.error || !result.data) {
    return backendError(result.error ?? 'profiles_unavailable')
  }
  return ok(new Map(result.data.map((profile) => [profile.id, profile])))
}

/** Anti-spam mirror (5 posts / 10 min) for a polite pre-check. */
export function checkPostRateLimit(
  ownPosts: readonly { created_at: string }[],
  nowIso: string,
): { allowed: boolean; count: number; retryAfterMinutes: number } {
  const now = new Date(nowIso).getTime()
  const windowStart = now - POST_RATE_WINDOW_MINUTES * 60 * 1000
  const recent = ownPosts
    .map((post) => new Date(post.created_at).getTime())
    .filter((time) => !Number.isNaN(time) && time > windowStart && time <= now)
    .sort((a, b) => a - b)
  if (recent.length < POST_RATE_LIMIT_COUNT) {
    return { allowed: true, count: recent.length, retryAfterMinutes: 0 }
  }
  const retryAfterMinutes = Math.max(
    1,
    Math.ceil((recent[0] + POST_RATE_WINDOW_MINUTES * 60 * 1000 - now) / 60000),
  )
  return { allowed: false, count: recent.length, retryAfterMinutes }
}

/** Duplicate mirror: same title + body among own posts within 1 hour. */
export function findDuplicateOwnPost<T extends { title: string; body: string; created_at: string }>(
  ownPosts: readonly T[],
  title: string,
  body: string,
  nowIso: string,
): T | null {
  const now = new Date(nowIso).getTime()
  const windowStart = now - DUPLICATE_WINDOW_MINUTES * 60 * 1000
  const normTitle = title.trim().toLowerCase()
  const normBody = body.trim().toLowerCase()
  const matches = ownPosts
    .filter((post) => {
      const time = new Date(post.created_at).getTime()
      return (
        !Number.isNaN(time) &&
        time > windowStart &&
        time <= now &&
        post.title.trim().toLowerCase() === normTitle &&
        post.body.trim().toLowerCase() === normBody
      )
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  return matches[0] ?? null
}

/** Only the question author accepts; never their own answer. */
export function canAcceptAnswer(
  post: Pick<CommunityPost, 'kind' | 'author_id' | 'status' | 'deleted_at'>,
  comment: Pick<
    CommunityComment,
    'parent_id' | 'author_id' | 'status' | 'deleted_at'
  >,
  viewerId: string | null | undefined,
): boolean {
  return (
    post.kind === 'question' &&
    post.status === 'visible' &&
    post.deleted_at === null &&
    viewerId != null &&
    post.author_id === viewerId &&
    comment.parent_id === null &&
    comment.author_id !== viewerId &&
    comment.status === 'visible' &&
    comment.deleted_at === null
  )
}

/* ------------------------------------------------------------------ */
/* Validation + payload builders                                       */
/* ------------------------------------------------------------------ */

export interface GroupInput {
  name: string
  description: string
  type: CommunityGroupType
  visibility: CommunityGroupVisibility
  subjectId: string | null
  departmentId: string | null
  levelId: string | null
  academicGroupId: string | null
  examSession: string | null
  endsAt: string | null
}

export function validateGroupInput(
  input: GroupInput,
  role: UserRole | null | undefined,
): string[] {
  const errors: string[] = []
  const name = input.name.trim()
  if (name.length < 2 || name.length > 120) errors.push('name')
  if (input.description.trim().length > 1000) errors.push('description')
  if (!creatableGroupTypes(role).includes(input.type)) errors.push('type')
  if (!['public', 'request', 'invite'].includes(input.visibility)) {
    errors.push('visibility')
  }
  if (input.type === 'class' && !input.academicGroupId) {
    errors.push('academicGroupId')
  }
  if (input.type === 'specialty' && !input.departmentId) {
    errors.push('departmentId')
  }
  if (input.type === 'level' && !input.levelId) errors.push('levelId')
  if (
    (input.type === 'subject' || input.type === 'exam_revision') &&
    !input.subjectId
  ) {
    errors.push('subjectId')
  }
  if (input.type === 'exam_revision') {
    if (!input.examSession) errors.push('examSession')
    if (!input.endsAt) errors.push('endsAt')
  }
  return errors
}

export function buildGroupPayload(input: GroupInput, createdBy: string) {
  return {
    name: input.name.trim(),
    description: input.description.trim() || null,
    type: input.type,
    visibility: input.visibility,
    subject_id: input.subjectId || null,
    department_id: input.departmentId || null,
    level_id: input.levelId || null,
    academic_group_id: input.academicGroupId || null,
    exam_session:
      input.type === 'exam_revision' ? input.examSession || null : null,
    ends_at: input.type === 'exam_revision' ? input.endsAt || null : null,
    created_by: createdBy,
  }
}

export interface PostInput {
  title: string
  body: string
  kind: CommunityPostKind
  anonymous: boolean
  groupId: string | null
  subjectId: string | null
}

export function validatePostInput(input: PostInput): string[] {
  const errors: string[] = []
  const title = input.title.trim()
  const body = input.body.trim()
  if (title.length < 3 || title.length > 200) errors.push('title')
  if (body.length < 3 || body.length > 10000) errors.push('body')
  if (!['discussion', 'question'].includes(input.kind)) errors.push('kind')
  return errors
}

export function buildPostPayload(input: PostInput, authorId: string) {
  return {
    author_id: authorId,
    group_id: input.groupId || null,
    subject_id: input.subjectId || null,
    kind: input.kind,
    title: input.title.trim(),
    body: input.body.trim(),
    anonymous: input.anonymous,
  }
}

export function buildPostUpdatePayload(input: {
  title: string
  body: string
  anonymous: boolean
}) {
  return {
    title: input.title.trim(),
    body: input.body.trim(),
    anonymous: input.anonymous,
  }
}

export interface CommentInput {
  postId: string
  parentId: string | null
  body: string
  anonymous: boolean
}

export function validateCommentInput(input: CommentInput): string[] {
  const errors: string[] = []
  const body = input.body.trim()
  if (body.length < 1 || body.length > 5000) errors.push('body')
  if (!input.postId) errors.push('postId')
  return errors
}

export function buildCommentPayload(input: CommentInput, authorId: string) {
  return {
    post_id: input.postId,
    parent_id: input.parentId || null,
    author_id: authorId,
    body: input.body.trim(),
    anonymous: input.anonymous,
  }
}

export interface ReportInput {
  targetType: ReportTargetType
  targetId: string
  category: ReportCategory | ''
  reason: string
}

export function validateReportInput(input: ReportInput): string[] {
  const errors: string[] = []
  if (!input.targetId) errors.push('targetId')
  if (!input.category) errors.push('category')
  const reason = input.reason.trim()
  if (reason.length < 3 || reason.length > 1000) errors.push('reason')
  return errors
}

/** Exact report_content RPC arguments (category + reason mandatory). */
export function buildReportArgs(input: ReportInput) {
  return {
    p_target_type: input.targetType,
    p_target_id: input.targetId,
    p_category: input.category as ReportCategory,
    p_reason: input.reason.trim(),
  }
}

export function buildModerationArgs(input: {
  reportId: string
  action: ModerationActionKind
  reason: string
}) {
  return {
    p_report_id: input.reportId,
    p_action: input.action,
    p_reason: input.reason.trim(),
  }
}

export function validateModerationInput(input: {
  action: ModerationActionKind
  reason: string
}): string[] {
  const errors: string[] = []
  if (input.action !== 'kept' && input.reason.trim().length < 3) {
    errors.push('reason')
  }
  if (input.reason.trim().length > 1000) errors.push('reason')
  return errors
}

export interface PostSearchFilters {
  query?: string
  groupId?: string | null
  subjectId?: string | null
  kind?: CommunityPostKind | null
  unansweredOnly?: boolean
  sort?: CommunitySort
  limit?: number
  offset?: number
}

/** Pure search_community_posts argument builder (mirrors SQL clamps). */
export function buildPostSearchArgs(filters: PostSearchFilters) {
  const query = filters.query?.trim() ?? ''
  return {
    p_query: query || null,
    p_group_id: filters.groupId || null,
    p_subject_id: filters.subjectId || null,
    p_kind: filters.kind ?? null,
    p_unanswered_only: filters.unansweredOnly === true,
    p_sort: filters.sort ?? 'recent',
    p_limit: Math.min(
      Math.max(Math.trunc(filters.limit ?? COMMUNITY_PAGE_SIZE), 1),
      COMMUNITY_MAX_LIMIT,
    ),
    p_offset: Math.max(Math.trunc(filters.offset ?? 0), 0),
  }
}

export interface GroupListFilters {
  query?: string
  type?: CommunityGroupType | null
  onlyMine?: boolean
  limit?: number
  offset?: number
}

export function buildGroupListArgs(filters: GroupListFilters) {
  const query = filters.query?.trim() ?? ''
  return {
    p_query: query || null,
    p_type: filters.type ?? null,
    p_only_mine: filters.onlyMine === true,
    p_limit: Math.min(
      Math.max(Math.trunc(filters.limit ?? 50), 1),
      COMMUNITY_MAX_LIMIT,
    ),
    p_offset: Math.max(Math.trunc(filters.offset ?? 0), 0),
  }
}

export function validateAttachmentFile(file: {
  type: string
  size: number
}): string[] {
  const errors: string[] = []
  if (!ATTACHMENT_MIME_TYPES.includes(file.type)) errors.push('type')
  if (!(file.size > 0) || file.size > ATTACHMENT_MAX_BYTES) {
    errors.push('size')
  }
  return errors
}

const ATTACHMENT_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/** Storage convention (SQL 14): post-attachments/<post_id>/<file>. */
export function attachmentStoragePath(
  postId: string,
  fileName: string,
  mimeType: string,
): string {
  const base = fileName
    .replace(/\.[^.]*$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  const ext = ATTACHMENT_EXTENSIONS[mimeType] ?? 'bin'
  return `${postId}/${base || 'piece-jointe'}.${ext}`
}

export function buildAttachmentPayload(input: {
  postId: string
  createdBy: string
  resourceId?: string | null
  storagePath?: string | null
  fileName?: string | null
  fileSizeBytes?: number | null
  mimeType?: string | null
}): {
  post_id: string
  resource_id: string | null
  storage_path: string | null
  file_name: string | null
  file_size_bytes: number | null
  mime_type: string | null
  created_by: string
} {
  // Resource XOR storage file, exactly like the SQL check.
  if (input.resourceId) {
    return {
      post_id: input.postId,
      resource_id: input.resourceId,
      storage_path: null,
      file_name: null,
      file_size_bytes: null,
      mime_type: null,
      created_by: input.createdBy,
    }
  }
  return {
    post_id: input.postId,
    resource_id: null,
    storage_path: input.storagePath ?? null,
    file_name: input.fileName ?? null,
    file_size_bytes: input.fileSizeBytes ?? null,
    mime_type: input.mimeType ?? null,
    created_by: input.createdBy,
  }
}

/* ------------------------------------------------------------------ */
/* Groups + memberships                                                */
/* ------------------------------------------------------------------ */

export interface GroupListPage {
  groups: CommunityGroupListRow[]
  totalCount: number
}

export async function listCommunityGroups(
  filters: GroupListFilters = {},
  client?: DbClient,
): Promise<ServiceResult<GroupListPage>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc(
    'list_community_groups',
    buildGroupListArgs(filters),
  )
  if (error) return backendError(error.message)
  const rows = (data ?? []) as CommunityGroupListRow[]
  return ok({ groups: rows, totalCount: rows[0]?.total_count ?? 0 })
}

export async function getCommunityGroup(
  groupId: string,
  userId: string | null,
  client?: DbClient,
): Promise<ServiceResult<CommunityGroupListRow | null>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('community_groups')
    .select('*')
    .eq('id', groupId)
    .maybeSingle()
  if (error) return backendError(error.message)
  if (!data) return ok(null)
  const group = data as CommunityGroup
  const memberships = await listGroupMemberships(groupId, client)
  const rows = memberships.data ?? []
  const mine = userId
    ? rows.find((row) => row.user_id === userId)
    : undefined
  return ok({
    ...group,
    member_count: rows.filter((row) => row.status === 'active').length,
    post_count: 0,
    latest_post_at: null,
    my_status: mine?.status ?? null,
    my_role: mine?.role ?? null,
    total_count: 1,
  })
}

export async function createCommunityGroup(
  input: GroupInput,
  createdBy: string,
  role: UserRole | null | undefined,
  client?: DbClient,
): Promise<ServiceResult<CommunityGroup>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateGroupInput(input, role).length > 0) {
    return backendError('invalid_group')
  }
  const { data, error } = await db
    .from('community_groups')
    .insert(buildGroupPayload(input, createdBy))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as CommunityGroup)
}

export async function updateCommunityGroup(
  groupId: string,
  input: { name: string; description: string; visibility: CommunityGroupVisibility },
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (input.name.trim().length < 2 || input.name.trim().length > 120) {
    return backendError('invalid_group')
  }
  const { error } = await db
    .from('community_groups')
    .update({
      name: input.name.trim(),
      description: input.description.trim() || null,
      visibility: input.visibility,
    })
    .eq('id', groupId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function archiveCommunityGroup(
  groupId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('community_groups')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', groupId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function unarchiveCommunityGroup(
  groupId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('community_groups')
    .update({ archived_at: null })
    .eq('id', groupId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function listGroupMemberships(
  groupId: string,
  client?: DbClient,
): Promise<ServiceResult<GroupMembership[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('group_memberships')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok((data ?? []) as GroupMembership[])
}

export async function listMyMemberships(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<GroupMembership[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('group_memberships')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok((data ?? []) as GroupMembership[])
}

/**
 * Join a public group (active) or request a request-group (pending).
 * Invite-only groups refuse server-side; the UI never offers this.
 */
export async function joinOrRequestGroup(
  group: Pick<CommunityGroup, 'id' | 'visibility'>,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<GroupMembership>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (group.visibility === 'invite') {
    return backendError('invite_only_group')
  }
  const { data, error } = await db
    .from('group_memberships')
    .insert({
      group_id: group.id,
      user_id: userId,
      role: 'member',
      status: group.visibility === 'public' ? 'active' : 'pending',
    })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as GroupMembership)
}

/** Re-join / re-request after a refusal (rejected row already exists). */
export async function rejoinOrRequestGroup(
  group: Pick<CommunityGroup, 'id' | 'visibility'>,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (group.visibility === 'invite') {
    return backendError('invite_only_group')
  }
  const { error } = await db
    .from('group_memberships')
    .update({
      status: group.visibility === 'public' ? 'active' : 'pending',
      role: 'member',
    })
    .eq('group_id', group.id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

async function updateMembership(
  groupId: string,
  userId: string,
  patch: { status?: GroupMembership['status']; role?: GroupMembership['role'] },
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('group_memberships')
    .update(patch)
    .eq('group_id', groupId)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

export function acceptGroupInvitation(
  groupId: string,
  userId: string,
  client?: DbClient,
) {
  return updateMembership(groupId, userId, { status: 'active' }, client)
}

export function declineGroupInvitation(
  groupId: string,
  userId: string,
  client?: DbClient,
) {
  return updateMembership(groupId, userId, { status: 'rejected' }, client)
}

export function approveGroupRequest(
  groupId: string,
  userId: string,
  client?: DbClient,
) {
  return updateMembership(groupId, userId, { status: 'active' }, client)
}

export function rejectGroupRequest(
  groupId: string,
  userId: string,
  client?: DbClient,
) {
  return updateMembership(groupId, userId, { status: 'rejected' }, client)
}

export function promoteGroupManager(
  groupId: string,
  userId: string,
  client?: DbClient,
) {
  return updateMembership(groupId, userId, { role: 'manager' }, client)
}

export function demoteGroupManager(
  groupId: string,
  userId: string,
  client?: DbClient,
) {
  return updateMembership(groupId, userId, { role: 'member' }, client)
}

export function banGroupMember(
  groupId: string,
  userId: string,
  client?: DbClient,
) {
  return updateMembership(
    groupId,
    userId,
    { status: 'banned', role: 'member' },
    client,
  )
}

export function unbanGroupMember(
  groupId: string,
  userId: string,
  client?: DbClient,
) {
  return updateMembership(groupId, userId, { status: 'rejected' }, client)
}

/** Leave / withdraw own request / remove a member (manager). */
export async function removeGroupMembership(
  groupId: string,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('group_memberships')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

/** Invite by manager: invited status, consent required to join. */
export async function inviteGroupMember(
  groupId: string,
  userId: string,
  invitedBy: string,
  client?: DbClient,
): Promise<ServiceResult<GroupMembership>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('group_memberships')
    .insert({
      group_id: groupId,
      user_id: userId,
      role: 'member',
      status: 'invited',
      invited_by: invitedBy,
    })
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as GroupMembership)
}

/** Re-invite someone whose row exists (rejected / declined). */
export function reinviteGroupMember(
  groupId: string,
  userId: string,
  client?: DbClient,
) {
  return updateMembership(groupId, userId, { status: 'invited' }, client)
}

/* ------------------------------------------------------------------ */
/* Posts                                                               */
/* ------------------------------------------------------------------ */

export interface PostSearchPage {
  posts: CommunityPostSearchRow[]
  totalCount: number
}

export async function searchCommunityPosts(
  filters: PostSearchFilters = {},
  client?: DbClient,
): Promise<ServiceResult<PostSearchPage>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc(
    'search_community_posts',
    buildPostSearchArgs(filters),
  )
  if (error) return backendError(error.message)
  const rows = (data ?? []) as CommunityPostSearchRow[]
  return ok({ posts: rows, totalCount: rows[0]?.total_count ?? 0 })
}

export async function getCommunityPost(
  postId: string,
  client?: DbClient,
): Promise<ServiceResult<CommunityPostSearchRow | null>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  // RPC, not a table select: anonymous author ids are masked
  // server-side and author_id is not directly readable (SQL 14).
  const { data, error } = await db.rpc('get_community_post', {
    p_post_id: postId,
  })
  if (error) return backendError(error.message)
  const rows = (data ?? []) as CommunityPostSearchRow[]
  return ok(rows[0] ?? null)
}

export async function createCommunityPost(
  input: PostInput,
  authorId: string,
  client?: DbClient,
): Promise<ServiceResult<CommunityPost>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validatePostInput(input).length > 0) {
    return backendError('invalid_post')
  }
  const { data, error } = await db
    .from('community_posts')
    .insert(buildPostPayload(input, authorId))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as CommunityPost)
}

export async function updateCommunityPost(
  postId: string,
  input: { title: string; body: string; anonymous: boolean },
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (
    validatePostInput({
      ...input,
      kind: 'discussion',
      groupId: null,
      subjectId: null,
    }).length > 0
  ) {
    return backendError('invalid_post')
  }
  const { error } = await db
    .from('community_posts')
    .update(buildPostUpdatePayload(input))
    .eq('id', postId)
  if (error) return backendError(error.message)
  return ok(true)
}

/** Soft delete: the server clears title/body and unpins. */
export async function deleteCommunityPost(
  postId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('community_posts')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', postId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function setPostPinned(
  postId: string,
  pinned: boolean,
  reason = '',
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.rpc('set_post_pinned', {
    p_post_id: postId,
    p_pinned: pinned,
    p_reason: reason.trim(),
  })
  if (error) return backendError(error.message)
  return ok(true)
}

export async function findDuplicatePost(
  title: string,
  body: string,
  client?: DbClient,
): Promise<ServiceResult<string | null>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('find_duplicate_post', {
    p_title: title.trim(),
    p_body: body.trim(),
  })
  if (error) return backendError(error.message)
  return ok((data as string | null) ?? null)
}

/* ------------------------------------------------------------------ */
/* Comments + accepted answer                                          */
/* ------------------------------------------------------------------ */

export async function listPostComments(
  postId: string,
  client?: DbClient,
): Promise<ServiceResult<CommunityComment[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  // RPC, not a table select: anonymous commenter ids are masked
  // server-side and author_id is not directly readable (SQL 14).
  const { data, error } = await db.rpc('list_post_comments', {
    p_post_id: postId,
  })
  if (error) return backendError(error.message)
  return ok((data ?? []) as CommunityComment[])
}

export async function createCommunityComment(
  input: CommentInput,
  authorId: string,
  client?: DbClient,
): Promise<ServiceResult<CommunityComment>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateCommentInput(input).length > 0) {
    return backendError('invalid_comment')
  }
  const { data, error } = await db
    .from('community_comments')
    .insert(buildCommentPayload(input, authorId))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as CommunityComment)
}

export async function updateCommunityComment(
  commentId: string,
  input: { body: string; anonymous: boolean },
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (input.body.trim().length < 1 || input.body.trim().length > 5000) {
    return backendError('invalid_comment')
  }
  const { error } = await db
    .from('community_comments')
    .update({ body: input.body.trim(), anonymous: input.anonymous })
    .eq('id', commentId)
  if (error) return backendError(error.message)
  return ok(true)
}

/** Soft delete: placeholder row, body cleared server-side. */
export async function deleteCommunityComment(
  commentId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('community_comments')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', commentId)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function acceptAnswer(
  commentId: string,
  accept = true,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.rpc('accept_answer', {
    p_comment_id: commentId,
    p_accept: accept,
  })
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Reactions                                                           */
/* ------------------------------------------------------------------ */

export async function listPostReactions(
  postIds: readonly string[],
  client?: DbClient,
): Promise<ServiceResult<PostReaction[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (postIds.length === 0) return ok([])
  const { data, error } = await db
    .from('post_reactions')
    .select('*')
    .in('post_id', [...postIds])
  if (error) return backendError(error.message)
  return ok((data ?? []) as PostReaction[])
}

/** One reaction per user per post: upsert changes the kind. */
export async function setPostReaction(
  postId: string,
  userId: string,
  kind: PostReactionKind,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('post_reactions')
    .upsert(
      { post_id: postId, user_id: userId, kind },
      { onConflict: 'post_id,user_id' },
    )
  if (error) return backendError(error.message)
  return ok(true)
}

export async function removePostReaction(
  postId: string,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('post_reactions')
    .delete()
    .eq('post_id', postId)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Attachments                                                         */
/* ------------------------------------------------------------------ */

export async function listPostAttachments(
  postId: string,
  client?: DbClient,
): Promise<ServiceResult<PostAttachment[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  // created_by is deliberately not selected: it is not readable
  // directly (it would de-anonymize anonymous post authors, SQL 14).
  const { data, error } = await db
    .from('post_attachments')
    .select(
      'id, post_id, resource_id, storage_path, file_name, file_size_bytes, mime_type, created_at',
    )
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok(
    ((data ?? []) as Omit<PostAttachment, 'created_by'>[]).map(
      (row) => ({ ...row, created_by: null }),
    ),
  )
}

export interface PublishedResourceOption {
  id: string
  title_fr: string
  title_ar: string
  kind: string
  subject_id: string
}

/** Attachable resources: published only (server re-checks). */
export async function listPublishedResources(
  subjectId: string | null,
  client?: DbClient,
): Promise<ServiceResult<PublishedResourceOption[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  let query = db
    .from('academic_resources')
    .select('id, title_fr, title_ar, kind, subject_id')
    .eq('status', 'published')
    .order('title_fr', { ascending: true })
    .limit(COMMUNITY_MAX_LIMIT)
  if (subjectId) query = query.eq('subject_id', subjectId)
  const { data, error } = await query
  if (error) return backendError(error.message)
  return ok((data ?? []) as PublishedResourceOption[])
}

export async function attachResourceToPost(
  postId: string,
  resourceId: string,
  createdBy: string,
  client?: DbClient,
): Promise<ServiceResult<PostAttachment>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('post_attachments')
    .insert(buildAttachmentPayload({ postId, createdBy, resourceId }))
    .select('*')
    .single()
  if (error) return backendError(error.message)
  return ok(data as PostAttachment)
}

/**
 * Upload a file to the private bucket then register the attachment
 * row. If the row insert fails, the uploaded object is removed so no
 * orphan file stays readable by guessed path (it would not be
 * readable anyway: storage read requires the attachment row).
 */
export async function uploadPostAttachment(
  postId: string,
  createdBy: string,
  file: { name: string; type: string; size: number },
  body: Blob,
  client?: DbClient,
): Promise<ServiceResult<PostAttachment>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateAttachmentFile(file).length > 0) {
    return backendError('invalid_attachment_file')
  }
  const path = attachmentStoragePath(postId, file.name, file.type)
  const upload = await db.storage
    .from(POST_ATTACHMENTS_BUCKET)
    .upload(path, body, { contentType: file.type, upsert: false })
  if (upload.error) return backendError(upload.error.message)
  const { data, error } = await db
    .from('post_attachments')
    .insert(
      buildAttachmentPayload({
        postId,
        createdBy,
        storagePath: path,
        fileName: file.name,
        fileSizeBytes: file.size,
        mimeType: file.type,
      }),
    )
    .select('*')
    .single()
  if (error) {
    await db.storage.from(POST_ATTACHMENTS_BUCKET).remove([path])
    return backendError(error.message)
  }
  return ok(data as PostAttachment)
}

export async function deletePostAttachment(
  attachment: Pick<PostAttachment, 'id' | 'storage_path'>,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('post_attachments')
    .delete()
    .eq('id', attachment.id)
  if (error) return backendError(error.message)
  if (attachment.storage_path) {
    await db.storage
      .from(POST_ATTACHMENTS_BUCKET)
      .remove([attachment.storage_path])
  }
  return ok(true)
}

const ATTACHMENT_SIGNED_URL_TTL_SECONDS = 3600

/** Signed URLs for attachment files the viewer may read (RLS-gated). */
export async function signAttachmentPaths(
  paths: readonly string[],
  client?: DbClient,
): Promise<ServiceResult<Record<string, string>>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const unique = [...new Set(paths.filter(Boolean))]
  if (unique.length === 0) return ok({})
  const { data, error } = await db.storage
    .from(POST_ATTACHMENTS_BUCKET)
    .createSignedUrls(unique, ATTACHMENT_SIGNED_URL_TTL_SECONDS)
  if (error) return backendError(error.message)
  const urls: Record<string, string> = {}
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) urls[entry.path] = entry.signedUrl
  }
  return ok(urls)
}

/* ------------------------------------------------------------------ */
/* Blocks                                                              */
/* ------------------------------------------------------------------ */

export async function listMyBlocks(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<UserBlock[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('user_blocks')
    .select('*')
    .eq('blocker_id', userId)
    .order('created_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok((data ?? []) as UserBlock[])
}

export async function blockUser(
  blockerId: string,
  blockedId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (blockerId === blockedId) return backendError('cannot_block_self')
  const { error } = await db
    .from('user_blocks')
    .insert({ blocker_id: blockerId, blocked_id: blockedId })
  if (error) return backendError(error.message)
  return ok(true)
}

export async function unblockUser(
  blockerId: string,
  blockedId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('user_blocks')
    .delete()
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Reports + moderation                                                */
/* ------------------------------------------------------------------ */

export async function reportContent(
  input: ReportInput,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateReportInput(input).length > 0) {
    return backendError('invalid_report')
  }
  const { data, error } = await db.rpc('report_content', buildReportArgs(input))
  if (error) return backendError(error.message)
  return ok(data as string)
}

/** Own reports only (RLS): status follow-up, nobody else's. */
export async function listMyReports(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<CommunityReport[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('reports')
    .select('*')
    .eq('reporter_id', userId)
    .order('created_at', { ascending: false })
    .limit(COMMUNITY_MAX_LIMIT)
  if (error) return backendError(error.message)
  return ok((data ?? []) as CommunityReport[])
}

export interface ModerationQueuePage {
  reports: ModerationQueueRow[]
  totalCount: number
}

export async function listModerationQueue(
  status: ReportStatus | null = 'open',
  limit = 50,
  offset = 0,
  client?: DbClient,
): Promise<ServiceResult<ModerationQueuePage>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('moderation_queue', {
    p_status: status,
    p_limit: Math.min(Math.max(Math.trunc(limit), 1), COMMUNITY_MAX_LIMIT),
    p_offset: Math.max(Math.trunc(offset), 0),
  })
  if (error) return backendError(error.message)
  const rows = (data ?? []) as ModerationQueueRow[]
  return ok({ reports: rows, totalCount: rows[0]?.total_count ?? 0 })
}

export async function moderateContent(
  input: { reportId: string; action: ModerationActionKind; reason: string },
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateModerationInput(input).length > 0) {
    return backendError('invalid_moderation')
  }
  const { data, error } = await db.rpc(
    'moderate_content',
    buildModerationArgs(input),
  )
  if (error) return backendError(error.message)
  return ok(data as string)
}

export async function moderateTarget(
  input: {
    targetType: ReportTargetType
    targetId: string
    action: ModerationActionKind
    reason: string
  },
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateModerationInput(input).length > 0) {
    return backendError('invalid_moderation')
  }
  const { data, error } = await db.rpc('moderate_target', {
    p_target_type: input.targetType,
    p_target_id: input.targetId,
    p_action: input.action,
    p_reason: input.reason.trim(),
  })
  if (error) return backendError(error.message)
  return ok(data as string)
}

export interface ModerationAuditPage {
  actions: ModerationAuditRow[]
  totalCount: number
}

export async function listModerationAudit(
  limit = 50,
  offset = 0,
  client?: DbClient,
): Promise<ServiceResult<ModerationAuditPage>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('moderation_audit', {
    p_limit: Math.min(Math.max(Math.trunc(limit), 1), COMMUNITY_MAX_LIMIT),
    p_offset: Math.max(Math.trunc(offset), 0),
  })
  if (error) return backendError(error.message)
  const rows = (data ?? []) as ModerationAuditRow[]
  return ok({ actions: rows, totalCount: rows[0]?.total_count ?? 0 })
}

/* ------------------------------------------------------------------ */
/* Seen state                                                          */
/* ------------------------------------------------------------------ */

export async function markPostSeen(
  userId: string,
  postId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('community_seen')
    .upsert(
      { user_id: userId, post_id: postId, seen_at: new Date().toISOString() },
      { onConflict: 'user_id,post_id' },
    )
  if (error) return backendError(error.message)
  return ok(true)
}

export async function listSeenPostIds(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<string[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('community_seen')
    .select('post_id')
    .eq('user_id', userId)
    .limit(COMMUNITY_MAX_LIMIT * 5)
  if (error) return backendError(error.message)
  return ok(
    ((data ?? []) as { post_id: string }[]).map((row) => row.post_id),
  )
}
