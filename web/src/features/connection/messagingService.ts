import type {
  ConversationMessageRow,
  ConversationParticipant,
  ConversationParticipantRole,
  MessageAttachment,
  MessageReaction,
  MessageReactionKind,
  MessageSearchRow,
  MyConversationRow,
  ReportCategory,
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
 * Real private/group messaging services (Lot E, SQL 15).
 *
 * PERMANENT RULE: an administrator never reads private message content
 * or conversations they do not participate in. There is no admin read
 * path in SQL 15 (no admin RLS policy, no global list/search RPC, no
 * storage admin policy on message-attachments) and none here either:
 * every query is scoped to the caller's own participations, whatever
 * their role. The single exception is moderation of a specifically
 * reported message, which sees only the server-captured snapshot in
 * the moderation queue (communityService / RealCommunity).
 *
 * The database is the authority: participant-only readability, direct
 * pair uniqueness, message_preference + blocks + directory-hidden
 * contact refusals, group-admin management, edit window, soft delete,
 * read receipts, attachment paths and report snapshots are enforced by
 * RLS + triggers + RPCs. This layer mirrors the rules for honest UI,
 * builds exact payloads, and propagates backend errors unchanged.
 * Role badges come only from public_profiles (profiles.role, Lot C);
 * a directory-hidden participant resolves to no profile and the UI
 * shows a generic member label without inventing a name or role.
 */

export const MESSAGE_ATTACHMENTS_BUCKET = 'message-attachments'
export const MESSAGE_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024
export const MESSAGE_ATTACHMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]
export const MAX_ATTACHMENTS_PER_MESSAGE = 5
export const MAX_MESSAGE_LENGTH = 500
export const MAX_CONVERSATION_TITLE_LENGTH = 80
export const MIN_CONVERSATION_TITLE_LENGTH = 2
export const EDIT_WINDOW_MINUTES = 15
export const MAX_GROUP_PARTICIPANTS = 100
export const MESSAGING_PAGE_SIZE = 30
export const MESSAGING_MAX_LIMIT = 100
/** Signed URLs for message attachments: 15 minutes (restricted content). */
export const MESSAGE_ATTACHMENT_SIGNED_URL_TTL_SECONDS = 900

/* ------------------------------------------------------------------ */
/* Refusal codes (SQL 15 raises 'messaging_refused: <code>')           */
/* ------------------------------------------------------------------ */

export type MessagingRefusalCode =
  | 'not_authenticated'
  | 'recipient_unavailable'
  | 'self'
  | 'blocked'
  | 'privacy_closed'
  | 'conversation_not_found'
  | 'message_not_found'
  | 'not_conversation_admin'
  | 'not_group_conversation'
  | 'already_participant'
  | 'last_admin'
  | 'invalid_title'
  | 'invalid_body'
  | 'reply_target_invalid'
  | 'not_author'
  | 'message_deleted'
  | 'edit_window_expired'
  | 'own_message'
  | 'already_reported'
  | 'rate_limited'
  | 'too_few_participants'
  | 'too_many_participants'
  | 'community_group_not_found'
  | 'not_community_group_member'
  | 'invalid_attachment'

const REFUSAL_CODES: readonly MessagingRefusalCode[] = [
  'not_authenticated',
  'recipient_unavailable',
  'self',
  'blocked',
  'privacy_closed',
  'conversation_not_found',
  'message_not_found',
  'not_conversation_admin',
  'not_group_conversation',
  'already_participant',
  'last_admin',
  'invalid_title',
  'invalid_body',
  'reply_target_invalid',
  'not_author',
  'message_deleted',
  'edit_window_expired',
  'own_message',
  'already_reported',
  'rate_limited',
  'too_few_participants',
  'too_many_participants',
  'community_group_not_found',
  'not_community_group_member',
  'invalid_attachment',
]

/** Extract the coded refusal from a backend error message, if any. */
export function mapMessagingError(
  error: string | null | undefined,
): MessagingRefusalCode | null {
  if (!error) return null
  if (error.includes('already_reported')) return 'already_reported'
  if (error.includes('rate_limited')) return 'rate_limited'
  for (const code of REFUSAL_CODES) {
    if (error.includes(`messaging_refused: ${code}`)) return code
  }
  return null
}

/* ------------------------------------------------------------------ */
/* Pure rules (mirror SQL 15)                                          */
/* ------------------------------------------------------------------ */

/**
 * Who may read a conversation: an active participant, and nobody else.
 * The role argument is deliberately ignored — an admin non-participant
 * has exactly the same (zero) access as any other non-participant.
 */
export function canReadConversation(
  _role: UserRole | null | undefined,
  isActiveParticipant: boolean,
): boolean {
  return isActiveParticipant
}

export function validateMessageBody(body: string): string[] {
  const clean = body.trim()
  if (clean.length === 0 || clean.length > MAX_MESSAGE_LENGTH) {
    return ['invalid_body']
  }
  return []
}

export function validateGroupTitle(title: string): string[] {
  const clean = title.trim()
  if (
    clean.length < MIN_CONVERSATION_TITLE_LENGTH ||
    clean.length > MAX_CONVERSATION_TITLE_LENGTH
  ) {
    return ['invalid_title']
  }
  return []
}

export interface MessageLike {
  sender_id: string | null
  body: string
  deleted_at: string | null
  moderation_removed_at: string | null
  created_at: string
}

/** Own message, alive, inside the 15-minute edit window. */
export function canEditMessage(
  message: MessageLike,
  userId: string | null | undefined,
  nowIso: string,
): boolean {
  if (!userId || message.sender_id !== userId) return false
  if (message.deleted_at || message.moderation_removed_at) return false
  const created = new Date(message.created_at).getTime()
  const now = new Date(nowIso).getTime()
  if (Number.isNaN(created) || Number.isNaN(now)) return false
  return now - created <= EDIT_WINDOW_MINUTES * 60 * 1000
}

export function canDeleteMessage(
  message: MessageLike,
  userId: string | null | undefined,
): boolean {
  return (
    !!userId &&
    message.sender_id === userId &&
    !message.deleted_at &&
    !message.moderation_removed_at
  )
}

/** Reportable: someone else's living message (participant checked by SQL). */
export function canReportMessage(
  message: MessageLike,
  userId: string | null | undefined,
): boolean {
  return (
    !!userId &&
    message.sender_id !== userId &&
    !message.deleted_at &&
    !message.moderation_removed_at
  )
}

export type MessageDisplayState = 'visible' | 'deleted' | 'moderation_removed'

export function messageDisplayState(
  message: Pick<MessageLike, 'deleted_at' | 'moderation_removed_at'>,
): MessageDisplayState {
  if (message.moderation_removed_at) return 'moderation_removed'
  if (message.deleted_at) return 'deleted'
  return 'visible'
}

/**
 * Display title of an inbox row: group title, else the other direct
 * participant's public name, else the caller's generic fallback (a
 * directory-hidden participant never gets an invented name).
 */
export function conversationDisplayTitle(
  row: Pick<MyConversationRow, 'type' | 'title' | 'participant_ids'>,
  profiles: ReadonlyMap<string, PublicProfile>,
  userId: string | null | undefined,
  fallback: string,
): string {
  if (row.type === 'group') return row.title?.trim() || fallback
  const otherId = row.participant_ids.find((id) => id !== userId)
  if (!otherId) return fallback
  return profiles.get(otherId)?.fullName ?? fallback
}

/** Participant ids whose public profile may be resolved (role badges). */
export function participantIdsToResolve(
  rows: readonly Pick<MyConversationRow, 'participant_ids'>[],
): string[] {
  const ids = new Set<string>()
  for (const row of rows) {
    for (const id of row.participant_ids) if (id) ids.add(id)
  }
  return [...ids]
}

/** Resolve participant names/role badges through public_profiles. */
export async function resolveParticipantProfiles(
  userIds: readonly string[],
  client?: DbClient,
): Promise<ServiceResult<Map<string, PublicProfile>>> {
  const unique = [...new Set(userIds.filter(Boolean))]
  if (unique.length === 0) return ok(new Map())
  const result = await listPublicProfiles(unique, client)
  if (result.error || !result.data) {
    return backendError(result.error ?? 'profiles_unavailable')
  }
  return ok(new Map(result.data.map((profile) => [profile.id, profile])))
}

/** Total unread across inbox rows (badge), archived excluded by caller. */
export function totalUnreadFromRows(
  rows: readonly Pick<MyConversationRow, 'unread_count' | 'my_archived_at'>[],
): number {
  return rows
    .filter((row) => row.my_archived_at === null)
    .reduce((sum, row) => sum + Math.max(0, Number(row.unread_count) || 0), 0)
}

/* ------------------------------------------------------------------ */
/* RPC argument builders (pure, exact payloads)                        */
/* ------------------------------------------------------------------ */

function clampLimit(limit: number | undefined): number {
  return Math.min(
    Math.max(Math.trunc(limit ?? MESSAGING_PAGE_SIZE), 1),
    MESSAGING_MAX_LIMIT,
  )
}

export function buildDirectConversationArgs(recipientId: string) {
  return { p_recipient_id: recipientId }
}

export function buildGroupConversationArgs(input: {
  title: string
  participantIds: string[]
  communityGroupId?: string | null
}) {
  return {
    p_title: input.title.trim(),
    p_participant_ids: [...new Set(input.participantIds.filter(Boolean))],
    p_community_group_id: input.communityGroupId || null,
  }
}

export function buildListConversationsArgs(input: {
  query?: string
  archived?: boolean
  limit?: number
  offset?: number
}) {
  const query = input.query?.trim() ?? ''
  return {
    p_query: query === '' ? null : query,
    p_archived: input.archived === true,
    p_limit: clampLimit(input.limit),
    p_offset: Math.max(Math.trunc(input.offset ?? 0), 0),
  }
}

export interface MessageCursor {
  createdAt: string
  id: string
}

export function buildListMessagesArgs(
  conversationId: string,
  cursor?: MessageCursor | null,
  limit?: number,
) {
  return {
    p_conversation_id: conversationId,
    p_before_created_at: cursor?.createdAt ?? null,
    p_before_id: cursor?.id ?? null,
    p_limit: clampLimit(limit),
  }
}

export function buildSearchMessagesArgs(
  query: string,
  limit?: number,
  offset?: number,
) {
  return {
    p_query: query.trim(),
    p_limit: clampLimit(limit),
    p_offset: Math.max(Math.trunc(offset ?? 0), 0),
  }
}

export function buildSendMessageArgs(input: {
  conversationId: string
  body: string
  replyToId?: string | null
  hasAttachment?: boolean
}) {
  return {
    p_conversation_id: input.conversationId,
    p_body: input.body.trim(),
    p_reply_to_id: input.replyToId || null,
    p_has_attachment: input.hasAttachment === true,
  }
}

export function buildConversationStateArgs(
  conversationId: string,
  state: {
    muted?: boolean | null
    archived?: boolean | null
    manualUnread?: boolean | null
  },
) {
  return {
    p_conversation_id: conversationId,
    p_muted: state.muted ?? null,
    p_archived: state.archived ?? null,
    p_manual_unread: state.manualUnread ?? null,
  }
}

/**
 * Report args for a message: target + category + reason ONLY. The
 * snapshot (body/sender/time) is captured server-side by SQL 15; the
 * client never sends message content to the moderation queue.
 */
export function buildReportMessageArgs(input: {
  messageId: string
  category: ReportCategory
  reason: string
}) {
  return {
    p_target_type: 'message' as const,
    p_target_id: input.messageId,
    p_category: input.category,
    p_reason: input.reason.trim(),
  }
}

export function validateAttachmentFile(file: {
  name: string
  type: string
  size: number
}): string[] {
  const errors: string[] = []
  if (!MESSAGE_ATTACHMENT_MIME_TYPES.includes(file.type)) {
    errors.push('invalid_attachment_type')
  }
  if (!(file.size > 0) || file.size > MESSAGE_ATTACHMENT_MAX_BYTES) {
    errors.push('invalid_attachment_size')
  }
  if (!file.name.trim()) errors.push('invalid_attachment_name')
  return errors
}

const ATTACHMENT_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/**
 * Storage path <conversation_id>/<message_id>/<unique>.<ext> — the
 * prefix is what SQL 15 checks; the file name itself never carries
 * user-chosen path segments.
 */
export function messageAttachmentStoragePath(
  conversationId: string,
  messageId: string,
  mimeType: string,
  unique: string,
): string {
  const extension = ATTACHMENT_EXTENSIONS[mimeType] ?? 'bin'
  const safeUnique = unique.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
  return `${conversationId}/${messageId}/${safeUnique || 'file'}.${extension}`
}

export function buildMessageAttachmentPayload(input: {
  messageId: string
  conversationId: string
  storagePath: string
  fileName: string
  fileSizeBytes: number
  mimeType: string
  createdBy: string
}) {
  return {
    message_id: input.messageId,
    conversation_id: input.conversationId,
    storage_path: input.storagePath,
    file_name: input.fileName.slice(0, 255),
    file_size_bytes: input.fileSizeBytes,
    mime_type: input.mimeType,
    created_by: input.createdBy,
  }
}

/* ------------------------------------------------------------------ */
/* Reads (own participations only)                                     */
/* ------------------------------------------------------------------ */

export interface ConversationListPage {
  conversations: MyConversationRow[]
  totalCount: number
}

export async function listMyConversations(
  input: {
    query?: string
    archived?: boolean
    limit?: number
    offset?: number
  } = {},
  client?: DbClient,
): Promise<ServiceResult<ConversationListPage>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc(
    'list_my_conversations',
    buildListConversationsArgs(input),
  )
  if (error) return backendError(error.message)
  const rows = (data ?? []) as MyConversationRow[]
  return ok({
    conversations: rows,
    totalCount: rows.length > 0 ? Number(rows[0].total_count) : 0,
  })
}

/**
 * Participant rows of one conversation. RLS returns rows only when the
 * caller is an active participant (admin non-participant: 0 rows).
 */
export async function listConversationParticipants(
  conversationId: string,
  client?: DbClient,
): Promise<ServiceResult<ConversationParticipant[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('conversation_participants')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('joined_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok((data ?? []) as ConversationParticipant[])
}

export async function listConversationMessages(
  conversationId: string,
  cursor?: MessageCursor | null,
  limit?: number,
  client?: DbClient,
): Promise<ServiceResult<ConversationMessageRow[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc(
    'list_conversation_messages',
    buildListMessagesArgs(conversationId, cursor, limit),
  )
  if (error) return backendError(error.message)
  // RPC pages newest-first (cursor); display is chronological.
  return ok([...((data ?? []) as ConversationMessageRow[])].reverse())
}

/** Search bodies of the caller's own conversations only. */
export async function searchMyMessages(
  query: string,
  limit?: number,
  offset?: number,
  client?: DbClient,
): Promise<ServiceResult<MessageSearchRow[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (query.trim() === '') return ok([])
  const { data, error } = await db.rpc(
    'search_my_messages',
    buildSearchMessagesArgs(query, limit, offset),
  )
  if (error) return backendError(error.message)
  return ok((data ?? []) as MessageSearchRow[])
}

export async function getMyUnreadMessageCount(
  client?: DbClient,
): Promise<ServiceResult<number>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('my_unread_message_count')
  if (error) return backendError(error.message)
  return ok(Number(data ?? 0))
}

/* ------------------------------------------------------------------ */
/* Conversation creation / management (RPCs)                           */
/* ------------------------------------------------------------------ */

export async function createOrGetDirectConversation(
  recipientId: string,
  client?: DbClient,
): Promise<ServiceResult<{ conversationId: string; created: boolean }>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc(
    'create_or_get_direct_conversation',
    buildDirectConversationArgs(recipientId),
  )
  if (error) return backendError(error.message)
  const row = ((data ?? []) as { conversation_id: string; created: boolean }[])[0]
  if (!row) return backendError('conversation_not_found')
  return ok({ conversationId: row.conversation_id, created: row.created === true })
}

export async function createGroupConversation(
  input: {
    title: string
    participantIds: string[]
    communityGroupId?: string | null
  },
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateGroupTitle(input.title).length > 0) {
    return backendError('messaging_refused: invalid_title')
  }
  const { data, error } = await db.rpc(
    'create_group_conversation',
    buildGroupConversationArgs(input),
  )
  if (error) return backendError(error.message)
  return ok(data as string)
}

export async function addConversationParticipants(
  conversationId: string,
  userIds: string[],
  client?: DbClient,
): Promise<ServiceResult<number>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('add_conversation_participants', {
    p_conversation_id: conversationId,
    p_user_ids: [...new Set(userIds.filter(Boolean))],
  })
  if (error) return backendError(error.message)
  return ok(Number(data ?? 0))
}

export async function removeConversationParticipant(
  conversationId: string,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.rpc('remove_conversation_participant', {
    p_conversation_id: conversationId,
    p_user_id: userId,
  })
  if (error) return backendError(error.message)
  return ok(true)
}

export async function leaveConversation(
  conversationId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.rpc('leave_conversation', {
    p_conversation_id: conversationId,
  })
  if (error) return backendError(error.message)
  return ok(true)
}

export async function setConversationParticipantRole(
  conversationId: string,
  userId: string,
  role: ConversationParticipantRole,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.rpc('set_conversation_participant_role', {
    p_conversation_id: conversationId,
    p_user_id: userId,
    p_role: role,
  })
  if (error) return backendError(error.message)
  return ok(true)
}

export async function renameGroupConversation(
  conversationId: string,
  title: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateGroupTitle(title).length > 0) {
    return backendError('messaging_refused: invalid_title')
  }
  const { error } = await db.rpc('rename_group_conversation', {
    p_conversation_id: conversationId,
    p_title: title.trim(),
  })
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */

export async function sendMessage(
  input: {
    conversationId: string
    body: string
    replyToId?: string | null
    hasAttachment?: boolean
  },
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (
    input.body.trim() === '' &&
    input.hasAttachment !== true
  ) {
    return backendError('messaging_refused: invalid_body')
  }
  if (input.body.trim().length > MAX_MESSAGE_LENGTH) {
    return backendError('messaging_refused: invalid_body')
  }
  const { data, error } = await db.rpc(
    'send_message',
    buildSendMessageArgs(input),
  )
  if (error) return backendError(error.message)
  return ok(data as string)
}

export async function editMessage(
  messageId: string,
  body: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateMessageBody(body).length > 0) {
    return backendError('messaging_refused: invalid_body')
  }
  const { error } = await db.rpc('edit_message', {
    p_message_id: messageId,
    p_body: body.trim(),
  })
  if (error) return backendError(error.message)
  return ok(true)
}

/**
 * Soft-delete own message. Attachment storage objects are removed
 * best-effort afterwards; the RPC already detached the metadata rows,
 * so any earlier signed URL stops working regardless.
 */
export async function deleteMessage(
  messageId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const attachments = await db
    .from('message_attachments')
    .select('storage_path')
    .eq('message_id', messageId)
  const paths = ((attachments.data ?? []) as { storage_path: string }[]).map(
    (row) => row.storage_path,
  )
  const { error } = await db.rpc('delete_message', {
    p_message_id: messageId,
  })
  if (error) return backendError(error.message)
  if (paths.length > 0) {
    await db.storage.from(MESSAGE_ATTACHMENTS_BUCKET).remove(paths)
  }
  return ok(true)
}

export async function markConversationRead(
  conversationId: string,
  upToMessageId?: string | null,
  client?: DbClient,
): Promise<ServiceResult<number>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db.rpc('mark_conversation_read', {
    p_conversation_id: conversationId,
    p_up_to_message_id: upToMessageId || null,
  })
  if (error) return backendError(error.message)
  return ok(Number(data ?? 0))
}

/** Own participant state only: mute / archive / manual unread. */
export async function setConversationState(
  conversationId: string,
  state: {
    muted?: boolean | null
    archived?: boolean | null
    manualUnread?: boolean | null
  },
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.rpc(
    'set_conversation_state',
    buildConversationStateArgs(conversationId, state),
  )
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Reactions                                                           */
/* ------------------------------------------------------------------ */

export async function listMessageReactions(
  messageIds: readonly string[],
  client?: DbClient,
): Promise<ServiceResult<MessageReaction[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const unique = [...new Set(messageIds.filter(Boolean))]
  if (unique.length === 0) return ok([])
  const { data, error } = await db
    .from('message_reactions')
    .select('*')
    .in('message_id', unique)
    .order('created_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok((data ?? []) as MessageReaction[])
}

export async function setMessageReaction(
  messageId: string,
  userId: string,
  kind: MessageReactionKind,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('message_reactions')
    .upsert(
      { message_id: messageId, user_id: userId, kind },
      { onConflict: 'message_id,user_id' },
    )
  if (error) return backendError(error.message)
  return ok(true)
}

export async function removeMessageReaction(
  messageId: string,
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('message_reactions')
    .delete()
    .eq('message_id', messageId)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Attachments                                                         */
/* ------------------------------------------------------------------ */

export async function listMessageAttachments(
  conversationId: string,
  client?: DbClient,
): Promise<ServiceResult<MessageAttachment[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('message_attachments')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
  if (error) return backendError(error.message)
  return ok((data ?? []) as MessageAttachment[])
}

/**
 * Upload a file to the private bucket then register its metadata.
 * If registration fails the object is removed; no orphan stays (and an
 * unregistered object would not be readable anyway: storage read
 * requires the metadata row + active participation).
 */
export async function uploadMessageAttachment(
  input: {
    conversationId: string
    messageId: string
    userId: string
    file: { name: string; type: string; size: number }
  },
  body: Blob,
  client?: DbClient,
): Promise<ServiceResult<MessageAttachment>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (validateAttachmentFile(input.file).length > 0) {
    return backendError('messaging_refused: invalid_attachment')
  }
  const unique =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}`
  const path = messageAttachmentStoragePath(
    input.conversationId,
    input.messageId,
    input.file.type,
    unique,
  )
  const upload = await db.storage
    .from(MESSAGE_ATTACHMENTS_BUCKET)
    .upload(path, body, { contentType: input.file.type, upsert: false })
  if (upload.error) return backendError(upload.error.message)
  const { data, error } = await db
    .from('message_attachments')
    .insert(
      buildMessageAttachmentPayload({
        messageId: input.messageId,
        conversationId: input.conversationId,
        storagePath: path,
        fileName: input.file.name,
        fileSizeBytes: input.file.size,
        mimeType: input.file.type,
        createdBy: input.userId,
      }),
    )
    .select('*')
    .single()
  if (error) {
    await db.storage.from(MESSAGE_ATTACHMENTS_BUCKET).remove([path])
    return backendError(error.message)
  }
  return ok(data as MessageAttachment)
}

/**
 * Send a message with one attachment (caption optional). If the upload
 * fails, the just-created message is soft-deleted so no empty
 * placeholder is left behind.
 */
export async function sendMessageWithAttachment(
  input: {
    conversationId: string
    body: string
    replyToId?: string | null
    userId: string
    file: { name: string; type: string; size: number }
  },
  body: Blob,
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const sent = await sendMessage(
    {
      conversationId: input.conversationId,
      body: input.body,
      replyToId: input.replyToId,
      hasAttachment: true,
    },
    client,
  )
  if (sent.error || !sent.data) {
    return backendError(sent.error ?? 'messaging_refused: invalid_body')
  }
  const uploaded = await uploadMessageAttachment(
    {
      conversationId: input.conversationId,
      messageId: sent.data,
      userId: input.userId,
      file: input.file,
    },
    body,
    client,
  )
  if (uploaded.error) {
    await deleteMessage(sent.data, client)
    return backendError(uploaded.error)
  }
  return ok(sent.data)
}

/** Short-lived signed URLs; RLS decides who may sign what. */
export async function signMessageAttachmentPaths(
  paths: readonly string[],
  client?: DbClient,
): Promise<ServiceResult<Record<string, string>>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const unique = [...new Set(paths.filter(Boolean))]
  if (unique.length === 0) return ok({})
  const { data, error } = await db.storage
    .from(MESSAGE_ATTACHMENTS_BUCKET)
    .createSignedUrls(unique, MESSAGE_ATTACHMENT_SIGNED_URL_TTL_SECONDS)
  if (error) return backendError(error.message)
  const urls: Record<string, string> = {}
  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) urls[entry.path] = entry.signedUrl
  }
  return ok(urls)
}

/* ------------------------------------------------------------------ */
/* Report (snapshot captured server-side, SQL 15)                      */
/* ------------------------------------------------------------------ */

export async function reportMessage(
  input: { messageId: string; category: ReportCategory; reason: string },
  client?: DbClient,
): Promise<ServiceResult<string>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  if (!input.category || input.reason.trim().length < 3) {
    return backendError('invalid_report')
  }
  const { data, error } = await db.rpc(
    'report_content',
    buildReportMessageArgs(input),
  )
  if (error) return backendError(error.message)
  return ok(data as string)
}

/* ------------------------------------------------------------------ */
/* Realtime (RLS-gated events; caller keeps a polling fallback)        */
/* ------------------------------------------------------------------ */

export type MessagingRealtimeStatus = 'subscribed' | 'error' | 'closed'

/**
 * Subscribe to message/participant/notification changes. Events are
 * filtered by RLS server-side: a non-participant (admin included)
 * receives nothing from other people's conversations. The callback
 * only signals "something changed" — the caller refetches through the
 * participant-scoped queries above, never trusting event payloads.
 * Returns an unsubscribe function. When the channel errors, onStatus
 * reports 'error' and the caller falls back to polling.
 */
export function subscribeToMessaging(
  userId: string,
  onChange: () => void,
  onStatus?: (status: MessagingRealtimeStatus) => void,
  client?: DbClient,
): () => void {
  const db = resolveClient(client)
  if (!db || !userId) {
    onStatus?.('error')
    return () => {}
  }
  const channel = db
    .channel(`messaging-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'messages' },
      () => onChange(),
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'conversation_participants',
        filter: `user_id=eq.${userId}`,
      },
      () => onChange(),
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      () => onChange(),
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') onStatus?.('subscribed')
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onStatus?.('error')
      } else if (status === 'CLOSED') onStatus?.('closed')
    })
  return () => {
    void db.removeChannel(channel)
  }
}
