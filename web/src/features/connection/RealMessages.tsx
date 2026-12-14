import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import {
  SelectField,
  TextareaField,
} from '../../components/demo/Fields'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { Modal } from '../../components/demo/Modal'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { formatDateTime } from '../demo/utils'
import { cn } from '../../utils/cn'
import type {
  ConversationMessageRow,
  ConversationParticipant,
  MessageAttachment,
  MessageReaction,
  MessageReactionKind,
  MyConversationRow,
  ReportCategory,
} from '../../types/database'
import {
  blockUser,
  listCommunityGroups,
  listMyBlocks,
  unblockUser,
} from './communityService'
import { directoryCopy } from './directoryCopy'
import {
  searchDirectory,
  type PublicProfile,
} from './directoryService'
import { messagingCopy, type MessagingCopy } from './messagingCopy'
import {
  addConversationParticipants,
  canDeleteMessage,
  canEditMessage,
  canReportMessage,
  conversationDisplayTitle,
  createGroupConversation,
  createOrGetDirectConversation,
  deleteMessage,
  editMessage,
  leaveConversation,
  listConversationMessages,
  listConversationParticipants,
  listMessageAttachments,
  listMessageReactions,
  listMyConversations,
  mapMessagingError,
  markConversationRead,
  messageDisplayState,
  participantIdsToResolve,
  removeConversationParticipant,
  removeMessageReaction,
  renameGroupConversation,
  reportMessage,
  resolveParticipantProfiles,
  sendMessage,
  sendMessageWithAttachment,
  setConversationParticipantRole,
  setConversationState,
  setMessageReaction,
  signMessageAttachmentPaths,
  subscribeToMessaging,
  totalUnreadFromRows,
  validateAttachmentFile,
  MESSAGING_PAGE_SIZE,
  type MessagingRealtimeStatus,
} from './messagingService'
import { RoleBadge } from './RealDirectory'

/**
 * Real (cut-over) messaging, Lot E (SQL 15): inbox, thread, group
 * management, attachments, reactions, blocks and message reports.
 *
 * Absolute admin privacy: this page only ever queries the signed-in
 * user's own participations (list_my_conversations and friends), for
 * every role including admin. There is no admin inbox of other
 * people's conversations; moderation sees only a specifically
 * reported message snapshot, in the moderation queue.
 */

function useCtx() {
  const { session, profile, role } = useAuth()
  const { language } = useDemoCopy()
  return {
    session,
    userId: profile?.id ?? session?.user.id ?? null,
    role,
    language,
    copy: messagingCopy[language],
    directory: directoryCopy[language],
  }
}

type Ctx = ReturnType<typeof useCtx>

const REACTION_EMOJI: Record<MessageReactionKind, string> = {
  like: '👍',
  love: '❤️',
  idea: '💡',
  thanks: '🙏',
}
const REACTION_ORDER: MessageReactionKind[] = ['like', 'love', 'idea', 'thanks']
const REPORT_CATEGORIES: ReportCategory[] = [
  'spam',
  'inappropriate',
  'harassment',
  'misinformation',
  'rights',
  'exam_leak',
  'other',
]

function errorText(copy: MessagingCopy, error: string | null): string {
  const code = mapMessagingError(error)
  if (code) return copy.refusals[code]
  if (error === 'invalid_report') return copy.genericError
  return copy.genericError
}

function PersonLine({
  ctx,
  userId,
  profiles,
}: {
  ctx: Ctx
  userId: string | null
  profiles: ReadonlyMap<string, PublicProfile>
}) {
  if (userId === null) {
    return (
      <span className="font-semibold text-campus-navy">
        {ctx.copy.deletedMember}
      </span>
    )
  }
  const profile = profiles.get(userId)
  if (!profile) {
    // Directory-hidden participant: no invented name, no invented role.
    return (
      <span className="font-semibold text-campus-navy">
        {userId === ctx.userId ? ctx.copy.you : ctx.copy.hiddenMember}
      </span>
    )
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="font-semibold text-campus-navy">{profile.fullName}</span>
      <RoleBadge copy={ctx.directory} role={profile.role} />
      {userId === ctx.userId ? (
        <Badge tone="neutral">{ctx.copy.you}</Badge>
      ) : null}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Recipient picker (directory, message-allowed only)                  */
/* ------------------------------------------------------------------ */

function RecipientPicker({
  ctx,
  selected,
  onToggle,
  excludeIds,
  single,
}: {
  ctx: Ctx
  selected: string[]
  onToggle: (profile: PublicProfile) => void
  excludeIds: ReadonlySet<string>
  single?: boolean
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicProfile[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        setLoading(true)
        const result = await searchDirectory({ query, limit: 20 })
        if (cancelled) return
        setLoading(false)
        setResults(
          (result.data?.profiles ?? []).filter(
            (profile) =>
              profile.messageAllowed &&
              !profile.isSelf &&
              !excludeIds.has(profile.id),
          ),
        )
      })()
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query, excludeIds])

  return (
    <div className="space-y-3">
      <FormField
        label={ctx.copy.recipients}
        type="search"
        value={query}
        placeholder={ctx.copy.recipientSearchPlaceholder}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p role="note" className="text-xs leading-5 text-campus-navy/60">
        {ctx.copy.recipientsNote}
      </p>
      {loading ? (
        <p className="text-sm text-campus-navy/60">…</p>
      ) : results.length === 0 ? (
        <p className="text-sm text-campus-navy/60">{ctx.copy.noRecipients}</p>
      ) : (
        <ul className="max-h-64 space-y-1.5 overflow-y-auto">
          {results.map((profile) => {
            const isSelected = selected.includes(profile.id)
            return (
              <li key={profile.id}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggle(profile)}
                  className={cn(
                    'flex w-full flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-start text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue',
                    isSelected
                      ? 'border-campus-blue bg-campus-blue/10'
                      : 'border-campus-navy/10 bg-campus-white hover:bg-campus-navy/5',
                  )}
                >
                  <span className="font-semibold text-campus-navy">
                    {profile.fullName}
                  </span>
                  <RoleBadge copy={ctx.directory} role={profile.role} />
                  {isSelected ? (
                    <Badge tone="teal">{single ? '✓' : '✓'}</Badge>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* New conversation modal                                              */
/* ------------------------------------------------------------------ */

function NewConversationModal({
  ctx,
  initialMode,
  initialCommunityGroupId,
  onClose,
  onCreated,
  onNotice,
}: {
  ctx: Ctx
  initialMode: 'direct' | 'group'
  initialCommunityGroupId: string | null
  onClose: () => void
  onCreated: (conversationId: string) => void
  onNotice: (message: string) => void
}) {
  const [mode, setMode] = useState<'direct' | 'group'>(initialMode)
  const [selected, setSelected] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [communityGroupId, setCommunityGroupId] = useState(
    initialCommunityGroupId ?? '',
  )
  const [myGroups, setMyGroups] = useState<{ id: string; name: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void (async () => {
      const result = await listCommunityGroups({ onlyMine: true, limit: 100 })
      setMyGroups(
        (result.data?.groups ?? []).map((group) => ({
          id: group.id,
          name: group.name,
        })),
      )
    })()
  }, [])

  const toggle = (profile: PublicProfile) => {
    setSelected((current) =>
      mode === 'direct'
        ? [profile.id]
        : current.includes(profile.id)
          ? current.filter((id) => id !== profile.id)
          : [...current, profile.id],
    )
  }

  const submit = async () => {
    setBusy(true)
    setError('')
    if (mode === 'direct') {
      if (selected.length !== 1) {
        setBusy(false)
        return
      }
      const result = await createOrGetDirectConversation(selected[0])
      setBusy(false)
      if (result.error || !result.data) {
        setError(errorText(ctx.copy, result.error))
        return
      }
      onNotice(
        result.data.created ? ctx.copy.createdNotice : ctx.copy.reusedNotice,
      )
      onCreated(result.data.conversationId)
      return
    }
    const result = await createGroupConversation({
      title,
      participantIds: selected,
      communityGroupId: communityGroupId || null,
    })
    setBusy(false)
    if (result.error || !result.data) {
      setError(errorText(ctx.copy, result.error))
      return
    }
    onNotice(ctx.copy.groupCreatedNotice)
    onCreated(result.data)
  }

  const canSubmit =
    mode === 'direct'
      ? selected.length === 1
      : selected.length >= 2 && title.trim().length >= 2

  return (
    <Modal
      open
      title={ctx.copy.newMessage}
      onClose={onClose}
      closeLabel={ctx.copy.cancel}
      size="lg"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {ctx.copy.cancel}
          </Button>
          <Button onClick={() => void submit()} disabled={busy || !canSubmit}>
            {mode === 'direct'
              ? ctx.copy.startConversation
              : ctx.copy.createGroup}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-2" role="tablist" aria-label={ctx.copy.newMessage}>
          {(
            [
              ['direct', ctx.copy.newDirect],
              ['group', ctx.copy.newGroup],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={mode === value ? 'primary' : 'outline'}
              onClick={() => {
                setMode(value)
                setSelected([])
              }}
            >
              {label}
            </Button>
          ))}
        </div>
        {mode === 'group' ? (
          <>
            <FormField
              label={ctx.copy.groupTitleLabel}
              value={title}
              placeholder={ctx.copy.groupTitlePlaceholder}
              maxLength={80}
              onChange={(event) => setTitle(event.target.value)}
            />
            <SelectField
              label={ctx.copy.communityGroupLink}
              value={communityGroupId}
              onChange={(event) => setCommunityGroupId(event.target.value)}
              options={[
                { value: '', label: ctx.copy.noCommunityGroupLink },
                ...myGroups.map((group) => ({
                  value: group.id,
                  label: group.name,
                })),
              ]}
            />
            <p role="note" className="text-xs leading-5 text-campus-navy/60">
              {ctx.copy.communityGroupLinkNote}
            </p>
            <p role="note" className="text-xs leading-5 text-campus-navy/60">
              {ctx.copy.groupNeedsTwo}
            </p>
          </>
        ) : null}
        <RecipientPicker
          ctx={ctx}
          selected={selected}
          onToggle={toggle}
          excludeIds={new Set()}
          single={mode === 'direct'}
        />
        {error ? (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Report dialog (snapshot captured server-side)                       */
/* ------------------------------------------------------------------ */

function ReportMessageDialog({
  ctx,
  messageId,
  onClose,
  onDone,
}: {
  ctx: Ctx
  messageId: string | null
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [category, setCategory] = useState<ReportCategory | ''>('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!messageId) return null
  const submit = async () => {
    if (!category) return
    setBusy(true)
    setError('')
    const result = await reportMessage({ messageId, category, reason })
    setBusy(false)
    if (result.error) {
      setError(errorText(ctx.copy, result.error))
      return
    }
    onDone(ctx.copy.reportSent)
    onClose()
  }
  return (
    <Modal
      open
      title={ctx.copy.reportTitle}
      onClose={onClose}
      closeLabel={ctx.copy.cancel}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {ctx.copy.cancel}
          </Button>
          <Button
            onClick={() => void submit()}
            disabled={busy || !category || reason.trim().length < 3}
          >
            {ctx.copy.report}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <SelectField
          label={ctx.copy.reportCategoryLabel}
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as ReportCategory | '')
          }
          options={[
            { value: '', label: ctx.copy.selectPlaceholder },
            ...REPORT_CATEGORIES.map((value) => ({
              value,
              label: ctx.copy.reportCategories[value],
            })),
          ]}
        />
        <TextareaField
          label={ctx.copy.reportReasonLabel}
          value={reason}
          placeholder={ctx.copy.reportReasonPlaceholder}
          rows={4}
          onChange={(event) => setReason(event.target.value)}
        />
        <p role="note" className="text-xs leading-5 text-campus-navy/60">
          {ctx.copy.reportNote}
        </p>
        {error ? (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Group management                                                    */
/* ------------------------------------------------------------------ */

function ManageGroupModal({
  ctx,
  row,
  participants,
  profiles,
  onClose,
  onChanged,
  onLeft,
  onNotice,
}: {
  ctx: Ctx
  row: MyConversationRow
  participants: ConversationParticipant[]
  profiles: ReadonlyMap<string, PublicProfile>
  onClose: () => void
  onChanged: () => void
  onLeft: () => void
  onNotice: (message: string) => void
}) {
  const [title, setTitle] = useState(row.title ?? '')
  const [adding, setAdding] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  const isAdmin = row.my_role === 'admin'
  const active = participants.filter((p) => p.left_at === null)
  const departed = participants.filter((p) => p.left_at !== null)

  const run = async (
    action: () => Promise<{ error: string | null }>,
    done?: () => void,
  ) => {
    setBusy(true)
    setError('')
    const result = await action()
    setBusy(false)
    if (result.error) {
      setError(errorText(ctx.copy, result.error))
      return
    }
    onNotice(ctx.copy.savedNotice)
    onChanged()
    done?.()
  }

  return (
    <Modal
      open
      title={ctx.copy.manageGroup}
      onClose={onClose}
      closeLabel={ctx.copy.cancel}
      size="lg"
      footer={
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => setLeaving(true)}
          >
            {ctx.copy.leaveGroup}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {ctx.copy.cancel}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {!isAdmin ? (
          <p role="note" className="text-xs leading-5 text-campus-navy/60">
            {ctx.copy.onlyAdminManages}
          </p>
        ) : (
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-56 flex-1">
              <FormField
                label={ctx.copy.groupTitleLabel}
                value={title}
                maxLength={80}
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
            <Button
              size="sm"
              disabled={busy || title.trim().length < 2}
              onClick={() =>
                void run(() =>
                  renameGroupConversation(row.conversation_id, title),
                )
              }
            >
              {ctx.copy.rename}
            </Button>
          </div>
        )}

        <div>
          <h3 className="text-sm font-bold text-campus-navy">
            {ctx.copy.participants} (
            {ctx.copy.participantCount.replace(
              '{count}',
              String(active.length),
            )}
            )
          </h3>
          <ul className="mt-2 space-y-2">
            {active.map((participant) => (
              <li
                key={participant.user_id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-campus-navy/10 px-3 py-2 text-sm"
              >
                <PersonLine
                  ctx={ctx}
                  userId={participant.user_id}
                  profiles={profiles}
                />
                <Badge tone={participant.role === 'admin' ? 'accent' : 'neutral'}>
                  {participant.role === 'admin'
                    ? ctx.copy.conversationAdmin
                    : ctx.copy.conversationMember}
                </Badge>
                <span className="text-xs text-campus-navy/50">
                  {ctx.copy.joinedOn.replace(
                    '{date}',
                    formatDateTime(participant.joined_at, ctx.language),
                  )}
                </span>
                {isAdmin && participant.user_id !== ctx.userId ? (
                  <span className="ms-auto flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run(() =>
                          setConversationParticipantRole(
                            row.conversation_id,
                            participant.user_id,
                            participant.role === 'admin' ? 'member' : 'admin',
                          ),
                        )
                      }
                    >
                      {participant.role === 'admin'
                        ? ctx.copy.demote
                        : ctx.copy.promote}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => setRemovingId(participant.user_id)}
                    >
                      {ctx.copy.removeMember}
                    </Button>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          {departed.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {departed.map((participant) => (
                <li
                  key={participant.user_id}
                  className="flex flex-wrap items-center gap-2 px-3 text-sm opacity-60"
                >
                  <PersonLine
                    ctx={ctx}
                    userId={participant.user_id}
                    profiles={profiles}
                  />
                  <Badge tone="neutral">{ctx.copy.leftParticipant}</Badge>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {isAdmin ? (
          <div className="space-y-3 border-t border-campus-navy/10 pt-4">
            <h3 className="text-sm font-bold text-campus-navy">
              {ctx.copy.addMember}
            </h3>
            <RecipientPicker
              ctx={ctx}
              selected={adding}
              excludeIds={new Set(active.map((p) => p.user_id))}
              onToggle={(profile) =>
                setAdding((current) =>
                  current.includes(profile.id)
                    ? current.filter((id) => id !== profile.id)
                    : [...current, profile.id],
                )
              }
            />
            <Button
              size="sm"
              disabled={busy || adding.length === 0}
              onClick={() =>
                void run(
                  () =>
                    addConversationParticipants(row.conversation_id, adding),
                  () => setAdding([]),
                )
              }
            >
              {ctx.copy.addSelected}
            </Button>
          </div>
        ) : null}

        {row.community_group_id ? (
          <p className="text-sm text-campus-navy/70">
            {ctx.copy.linkedCommunityGroup} :{' '}
            <Link
              to={`/modules/community/groupes/${row.community_group_id}`}
              className="font-semibold text-campus-blue underline underline-offset-2"
            >
              {ctx.copy.openCommunityGroup}
            </Link>
          </p>
        ) : null}

        {error ? (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        ) : null}
      </div>

      <ConfirmDialog
        open={removingId !== null}
        title={ctx.copy.removeConfirmTitle}
        description={ctx.copy.removeConfirmText.replace(
          '{name}',
          removingId
            ? (profiles.get(removingId)?.fullName ?? ctx.copy.hiddenMember)
            : '',
        )}
        confirmLabel={ctx.copy.removeMember}
        onCancel={() => setRemovingId(null)}
        onConfirm={() => {
          const target = removingId
          setRemovingId(null)
          if (target) {
            void run(() =>
              removeConversationParticipant(row.conversation_id, target),
            )
          }
        }}
      />
      <ConfirmDialog
        open={leaving}
        title={ctx.copy.leaveConfirmTitle}
        description={ctx.copy.leaveConfirmText}
        confirmLabel={ctx.copy.leaveGroup}
        onCancel={() => setLeaving(false)}
        onConfirm={() => {
          setLeaving(false)
          void run(
            () => leaveConversation(row.conversation_id),
            () => {
              onClose()
              onLeft()
            },
          )
        }}
      />
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Thread                                                              */
/* ------------------------------------------------------------------ */

interface ThreadData {
  messages: ConversationMessageRow[]
  participants: ConversationParticipant[]
  attachments: MessageAttachment[]
  reactions: MessageReaction[]
  profiles: Map<string, PublicProfile>
  hasOlder: boolean
}

function Thread({
  ctx,
  row,
  refreshKey,
  onNotice,
  onChanged,
  onLeft,
}: {
  ctx: Ctx
  row: MyConversationRow
  refreshKey: number
  onNotice: (message: string) => void
  onChanged: () => void
  onLeft: () => void
}) {
  const [data, setData] = useState<ThreadData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [body, setBody] = useState('')
  const [replyTo, setReplyTo] = useState<ConversationMessageRow | null>(null)
  const [editing, setEditing] = useState<ConversationMessageRow | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [reportId, setReportId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [managing, setManaging] = useState(false)
  const [threadQuery, setThreadQuery] = useState('')
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})
  const [loadedAt, setLoadedAt] = useState('')
  const [blockedIds, setBlockedIds] = useState<ReadonlySet<string>>(new Set())
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const conversationId = row.conversation_id

  const load = useCallback(
    async (olderThan?: ConversationMessageRow) => {
      const [messagesResult, participantsResult, attachmentsResult] =
        await Promise.all([
          listConversationMessages(
            conversationId,
            olderThan
              ? { createdAt: olderThan.created_at, id: olderThan.id }
              : null,
          ),
          listConversationParticipants(conversationId),
          listMessageAttachments(conversationId),
        ])
      if (
        messagesResult.error ||
        participantsResult.error ||
        attachmentsResult.error
      ) {
        setError(true)
        setLoading(false)
        return
      }
      const participants = participantsResult.data ?? []
      const amParticipant = participants.some(
        (p) => p.user_id === ctx.userId && p.left_at === null,
      )
      if (!amParticipant) {
        setUnavailable(true)
        setLoading(false)
        return
      }
      setUnavailable(false)
      setError(false)
      const page = messagesResult.data ?? []
      setData((current) => {
        const messages = olderThan
          ? [...page, ...(current?.messages ?? [])]
          : page
        return {
          messages,
          participants,
          attachments: attachmentsResult.data ?? [],
          reactions: current?.reactions ?? [],
          profiles: current?.profiles ?? new Map(),
          hasOlder: page.length >= MESSAGING_PAGE_SIZE,
        }
      })
      setLoading(false)
      setLoadedAt(new Date().toISOString())
      const [reactionsResult, profilesResult, blocksResult] =
        await Promise.all([
          listMessageReactions(page.map((m) => m.id)),
          resolveParticipantProfiles(participants.map((p) => p.user_id)),
          ctx.userId ? listMyBlocks(ctx.userId) : Promise.resolve(null),
        ])
      setData((current) =>
        current
          ? {
              ...current,
              reactions: olderThan
                ? [
                    ...(reactionsResult.data ?? []),
                    ...current.reactions.filter(
                      (r) =>
                        !(reactionsResult.data ?? []).some(
                          (fresh) =>
                            fresh.message_id === r.message_id &&
                            fresh.user_id === r.user_id,
                        ),
                    ),
                  ]
                : (reactionsResult.data ?? []),
              profiles: profilesResult.data ?? current.profiles,
            }
          : current,
      )
      if (blocksResult?.data) {
        setBlockedIds(new Set(blocksResult.data.map((b) => b.blocked_id)))
      }
      const paths = (attachmentsResult.data ?? []).map((a) => a.storage_path)
      if (paths.length > 0) {
        const signed = await signMessageAttachmentPaths(paths)
        if (signed.data) setSignedUrls(signed.data)
      }
    },
    [conversationId, ctx.userId],
  )

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!cancelled) await load()
    })()
    return () => {
      cancelled = true
    }
  }, [load, refreshKey])

  const markedForRef = useRef<string | null>(null)
  const lastMessageId = data?.messages[data.messages.length - 1]?.id ?? null
  useEffect(() => {
    if (!data) return
    const key = `${conversationId}:${lastMessageId ?? 'empty'}`
    if (markedForRef.current === key) return
    markedForRef.current = key
    void markConversationRead(conversationId).then(() => onChanged())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, lastMessageId])

  useEffect(() => {
    const node = scrollRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [data?.messages.length, conversationId])

  const profiles = data?.profiles ?? new Map<string, PublicProfile>()
  const title = conversationDisplayTitle(
    row,
    profiles,
    ctx.userId,
    ctx.copy.hiddenMember,
  )
  const otherDirectId =
    row.type === 'direct'
      ? (row.participant_ids.find((id) => id !== ctx.userId) ?? null)
      : null
  const iBlockedOther = otherDirectId !== null && blockedIds.has(otherDirectId)

  const visibleMessages = useMemo(() => {
    const messages = data?.messages ?? []
    const needle = threadQuery.trim().toLowerCase()
    if (!needle) return messages
    return messages.filter(
      (message) =>
        messageDisplayState(message) === 'visible' &&
        message.body.toLowerCase().includes(needle),
    )
  }, [data?.messages, threadQuery])

  const attachmentsByMessage = useMemo(() => {
    const map = new Map<string, MessageAttachment[]>()
    for (const attachment of data?.attachments ?? []) {
      const list = map.get(attachment.message_id) ?? []
      list.push(attachment)
      map.set(attachment.message_id, list)
    }
    return map
  }, [data?.attachments])

  const reactionsByMessage = useMemo(() => {
    const map = new Map<string, MessageReaction[]>()
    for (const reaction of data?.reactions ?? []) {
      const list = map.get(reaction.message_id) ?? []
      list.push(reaction)
      map.set(reaction.message_id, list)
    }
    return map
  }, [data?.reactions])

  const messageById = useMemo(
    () => new Map((data?.messages ?? []).map((m) => [m.id, m])),
    [data?.messages],
  )

  const runAction = async (
    action: () => Promise<{ error: string | null }>,
    notice?: string,
  ) => {
    setBusy(true)
    setActionError('')
    const result = await action()
    setBusy(false)
    if (result.error) {
      setActionError(errorText(ctx.copy, result.error))
      return false
    }
    if (notice) onNotice(notice)
    await load()
    onChanged()
    return true
  }

  const submit = async () => {
    if (!ctx.userId) return
    if (editing) {
      const ok = await runAction(
        () => editMessage(editing.id, body),
        ctx.copy.savedNotice,
      )
      if (ok) {
        setEditing(null)
        setBody('')
      }
      return
    }
    if (file && validateAttachmentFile(file).length > 0) {
      setActionError(ctx.copy.attachmentInvalid)
      return
    }
    const ok = await runAction(
      () =>
        file
          ? sendMessageWithAttachment(
              {
                conversationId,
                body,
                replyToId: replyTo?.id ?? null,
                userId: ctx.userId as string,
                file,
              },
              file,
            )
          : sendMessage({
              conversationId,
              body,
              replyToId: replyTo?.id ?? null,
            }),
      ctx.copy.sentNotice,
    )
    if (ok) {
      setBody('')
      setReplyTo(null)
      setFile(null)
    }
  }

  if (loading && !data) return <DemoLoading variant="real" />
  if (unavailable) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm leading-7 text-campus-navy/70">
          {ctx.copy.conversationUnavailable}
        </p>
      </Card>
    )
  }
  if (error && !data) {
    return <DemoError variant="real" onRetry={() => void load()} />
  }

  const nowIso = loadedAt || '1970-01-01T00:00:00.000Z'

  return (
    <Card className="flex min-h-[540px] flex-col p-0">
      <div className="border-b border-campus-navy/10 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 truncate text-base font-bold text-campus-navy">
            {title}
          </h2>
          {otherDirectId ? (
            <PersonLine ctx={ctx} userId={otherDirectId} profiles={profiles} />
          ) : null}
          <Badge tone="neutral">
            {ctx.copy.participantCount.replace(
              '{count}',
              String(row.active_participant_count),
            )}
          </Badge>
          {row.my_muted ? <Badge tone="neutral">{ctx.copy.mutedBadge}</Badge> : null}
          {row.my_archived_at ? (
            <Badge tone="neutral">{ctx.copy.archivedBadge}</Badge>
          ) : null}
          <span className="ms-auto flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() =>
                void runAction(() =>
                  setConversationState(conversationId, {
                    muted: !row.my_muted,
                  }),
                )
              }
            >
              {row.my_muted ? ctx.copy.unmute : ctx.copy.mute}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() =>
                void runAction(() =>
                  setConversationState(conversationId, {
                    archived: row.my_archived_at === null,
                  }),
                )
              }
            >
              {row.my_archived_at ? ctx.copy.unarchive : ctx.copy.archive}
            </Button>
            {row.type === 'group' ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setManaging(true)}
              >
                {ctx.copy.manageGroup}
              </Button>
            ) : null}
            {otherDirectId && ctx.userId ? (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void runAction(() =>
                    iBlockedOther
                      ? unblockUser(ctx.userId as string, otherDirectId)
                      : blockUser(ctx.userId as string, otherDirectId),
                  )
                }
              >
                {iBlockedOther ? ctx.copy.unblock : ctx.copy.block}
              </Button>
            ) : null}
          </span>
        </div>
        {row.my_archived_at ? (
          <p role="note" className="mt-2 text-xs leading-5 text-campus-navy/60">
            {ctx.copy.archivedNotice}
          </p>
        ) : null}
        {iBlockedOther ? (
          <p role="note" className="mt-2 text-xs leading-5 text-amber-800">
            {ctx.copy.blockedNotice}
          </p>
        ) : null}
        <div className="mt-3 max-w-sm">
          <FormField
            label={ctx.copy.threadSearchPlaceholder}
            type="search"
            value={threadQuery}
            placeholder={ctx.copy.threadSearchPlaceholder}
            onChange={(event) => setThreadQuery(event.target.value)}
          />
        </div>
      </div>

      <div
        ref={scrollRef}
        className="max-h-[560px] flex-1 space-y-3 overflow-y-auto px-5 py-4"
      >
        {data?.hasOlder ? (
          <div className="text-center">
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => {
                const oldest = data.messages[0]
                if (oldest) void load(oldest)
              }}
            >
              {ctx.copy.loadOlder}
            </Button>
          </div>
        ) : null}
        {visibleMessages.length === 0 ? (
          <p className="py-8 text-center text-sm text-campus-navy/60">
            {threadQuery.trim()
              ? ctx.copy.noResultsText
              : ctx.copy.emptyMessages}
          </p>
        ) : (
          visibleMessages.map((message) => {
            const mine = message.sender_id === ctx.userId
            const state = messageDisplayState(message)
            const quoted = message.reply_to_id
              ? messageById.get(message.reply_to_id)
              : null
            const reactions = reactionsByMessage.get(message.id) ?? []
            const myReaction = reactions.find((r) => r.user_id === ctx.userId)
            const attachments = attachmentsByMessage.get(message.id) ?? []
            return (
              <div
                key={message.id}
                className={cn('flex', mine ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%]',
                    mine
                      ? 'bg-campus-navy text-white'
                      : 'border border-campus-navy/10 bg-campus-white text-campus-navy',
                  )}
                >
                  <div
                    className={cn(
                      'flex flex-wrap items-center gap-2 text-xs',
                      mine ? 'text-white/75' : 'text-campus-navy/60',
                    )}
                  >
                    <PersonLine
                      ctx={ctx}
                      userId={message.sender_id}
                      profiles={profiles}
                    />
                    <span>
                      {formatDateTime(message.created_at, ctx.language)}
                      {message.edited_at ? ` · ${ctx.copy.edited}` : ''}
                    </span>
                  </div>
                  {quoted ? (
                    <p
                      className={cn(
                        'mt-2 rounded-lg px-2.5 py-1.5 text-xs leading-5',
                        mine ? 'bg-white/10' : 'bg-campus-navy/5',
                      )}
                    >
                      {messageDisplayState(quoted) === 'visible'
                        ? quoted.body
                        : ctx.copy.quotedDeleted}
                    </p>
                  ) : null}
                  {state !== 'visible' ? (
                    <p className="mt-1.5 text-sm italic opacity-75">
                      {state === 'moderation_removed'
                        ? ctx.copy.deletedByModeration
                        : ctx.copy.deletedMessage}
                    </p>
                  ) : (
                    <>
                      {message.body ? (
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6">
                          {message.body}
                        </p>
                      ) : null}
                      {attachments.map((attachment) => (
                        <p key={attachment.id} className="mt-2 text-sm">
                          {signedUrls[attachment.storage_path] ? (
                            <a
                              href={signedUrls[attachment.storage_path]}
                              target="_blank"
                              rel="noreferrer"
                              className={cn(
                                'font-semibold underline underline-offset-2',
                                mine ? 'text-white' : 'text-campus-blue',
                              )}
                            >
                              📎 {attachment.file_name ?? ctx.copy.openAttachment}
                            </a>
                          ) : (
                            <span>📎 {attachment.file_name ?? ''}</span>
                          )}
                        </p>
                      ))}
                    </>
                  )}
                  {mine && state === 'visible' ? (
                    <p className="mt-1 text-end text-[11px] text-white/65">
                      {Number(message.read_count) > 0
                        ? row.type === 'group'
                          ? ctx.copy.readByCount.replace(
                              '{count}',
                              String(message.read_count),
                            )
                          : ctx.copy.statusRead
                        : ctx.copy.statusSent}
                    </p>
                  ) : null}
                  {reactions.length > 0 ? (
                    <p className="mt-1.5 flex flex-wrap gap-1 text-xs">
                      {REACTION_ORDER.map((kind) => {
                        const count = reactions.filter(
                          (r) => r.kind === kind,
                        ).length
                        return count > 0 ? (
                          <span
                            key={kind}
                            className={cn(
                              'rounded-full px-2 py-0.5',
                              mine ? 'bg-white/15' : 'bg-campus-navy/5',
                            )}
                          >
                            {REACTION_EMOJI[kind]} {count}
                          </span>
                        ) : null
                      })}
                    </p>
                  ) : null}
                  {state === 'visible' ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {REACTION_ORDER.map((kind) => (
                        <button
                          key={kind}
                          type="button"
                          aria-label={ctx.copy.reactions[kind]}
                          aria-pressed={myReaction?.kind === kind}
                          disabled={busy || !ctx.userId}
                          onClick={() =>
                            void runAction(() =>
                              myReaction?.kind === kind
                                ? removeMessageReaction(
                                    message.id,
                                    ctx.userId as string,
                                  )
                                : setMessageReaction(
                                    message.id,
                                    ctx.userId as string,
                                    kind,
                                  ),
                            )
                          }
                          className={cn(
                            'rounded-full px-2 py-0.5 text-sm focus-visible:outline-2 focus-visible:outline-campus-blue',
                            myReaction?.kind === kind
                              ? mine
                                ? 'bg-white/25'
                                : 'bg-campus-blue/15'
                              : mine
                                ? 'hover:bg-white/15'
                                : 'hover:bg-campus-navy/5',
                          )}
                        >
                          {REACTION_EMOJI[kind]}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setReplyTo(message)
                          setEditing(null)
                        }}
                        className={cn(
                          'rounded-full px-2 py-0.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-campus-blue',
                          mine ? 'text-white/85' : 'text-campus-blue',
                        )}
                      >
                        {ctx.copy.reply}
                      </button>
                      {canEditMessage(message, ctx.userId, nowIso) ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setEditing(message)
                            setBody(message.body)
                            setReplyTo(null)
                          }}
                          className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-campus-blue',
                            mine ? 'text-white/85' : 'text-campus-blue',
                          )}
                        >
                          {ctx.copy.edit}
                        </button>
                      ) : null}
                      {canDeleteMessage(message, ctx.userId) ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setDeleteId(message.id)}
                          className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-campus-blue',
                            mine ? 'text-white/85' : 'text-red-700',
                          )}
                        >
                          {ctx.copy.delete}
                        </button>
                      ) : null}
                      {canReportMessage(message, ctx.userId) ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setReportId(message.id)}
                          className="rounded-full px-2 py-0.5 text-xs font-semibold text-campus-navy/60 focus-visible:outline-2 focus-visible:outline-campus-blue"
                        >
                          {ctx.copy.report}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="border-t border-campus-navy/10 px-5 py-4">
        {replyTo ? (
          <p className="mb-2 flex flex-wrap items-center gap-2 text-xs text-campus-navy/65">
            <span>
              {ctx.copy.replyingTo.replace(
                '{name}',
                replyTo.sender_id
                  ? (profiles.get(replyTo.sender_id)?.fullName ??
                    ctx.copy.hiddenMember)
                  : ctx.copy.deletedMember,
              )}
              : {replyTo.body.slice(0, 80)}
            </span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="font-semibold text-campus-blue underline underline-offset-2"
            >
              {ctx.copy.cancelReply}
            </button>
          </p>
        ) : null}
        {editing ? (
          <p className="mb-2 text-xs text-campus-navy/65">
            {ctx.copy.editWindowNote}{' '}
            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setBody('')
              }}
              className="font-semibold text-campus-blue underline underline-offset-2"
            >
              {ctx.copy.cancel}
            </button>
          </p>
        ) : null}
        {file ? (
          <p className="mb-2 flex flex-wrap items-center gap-2 text-xs text-campus-navy/70">
            <span>📎 {file.name}</span>
            <button
              type="button"
              onClick={() => setFile(null)}
              className="font-semibold text-campus-blue underline underline-offset-2"
            >
              {ctx.copy.removeAttachment}
            </button>
          </p>
        ) : null}
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-56 flex-1">
            <TextareaField
              label={ctx.copy.placeholder}
              value={body}
              placeholder={ctx.copy.placeholder}
              rows={2}
              maxLength={500}
              onChange={(event) => setBody(event.target.value)}
            />
          </div>
          {!editing ? (
            <label className="inline-flex cursor-pointer items-center rounded-xl border border-campus-navy/15 px-3 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5">
              {ctx.copy.attach}
              <input
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) =>
                  setFile(event.target.files?.[0] ?? null)
                }
              />
            </label>
          ) : null}
          <Button
            disabled={busy || (!editing && body.trim() === '' && !file)}
            onClick={() => void submit()}
          >
            {editing ? ctx.copy.save : ctx.copy.send}
          </Button>
        </div>
        <p role="note" className="mt-2 text-xs text-campus-navy/50">
          {ctx.copy.attachmentNote}
        </p>
        {actionError ? (
          <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
            {actionError}
          </p>
        ) : null}
      </div>

      <ReportMessageDialog
        ctx={ctx}
        messageId={reportId}
        onClose={() => setReportId(null)}
        onDone={onNotice}
      />
      <ConfirmDialog
        open={deleteId !== null}
        title={ctx.copy.deleteConfirmTitle}
        description={ctx.copy.deleteConfirmText}
        confirmLabel={ctx.copy.delete}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          const target = deleteId
          setDeleteId(null)
          if (target) void runAction(() => deleteMessage(target))
        }}
      />
      {managing && data ? (
        <ManageGroupModal
          ctx={ctx}
          row={row}
          participants={data.participants}
          profiles={profiles}
          onClose={() => setManaging(false)}
          onChanged={() => {
            void load()
            onChanged()
          }}
          onLeft={onLeft}
          onNotice={onNotice}
        />
      ) : null}
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Inbox + thread page                                                 */
/* ------------------------------------------------------------------ */

export function RealMessages() {
  const ctx = useCtx()
  const [searchParams, setSearchParams] = useSearchParams()
  const [view, setView] = useState<'inbox' | 'archived'>('inbox')
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<MyConversationRow[]>([])
  const [profiles, setProfiles] = useState<Map<string, PublicProfile>>(
    new Map(),
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(
    searchParams.get('conversation'),
  )
  const [mobileThread, setMobileThread] = useState(
    searchParams.get('conversation') !== null,
  )
  const [newOpen, setNewOpen] = useState(
    searchParams.get('communityGroup') !== null,
  )
  const [newMode, setNewMode] = useState<'direct' | 'group'>(
    searchParams.get('communityGroup') !== null ? 'group' : 'direct',
  )
  const [newCommunityGroupId, setNewCommunityGroupId] =
    useState<string | null>(searchParams.get('communityGroup'))
  const [refreshKey, setRefreshKey] = useState(0)
  const [extraRow, setExtraRow] = useState<MyConversationRow | null>(null)
  const [inboxLimit, setInboxLimit] = useState(MESSAGING_PAGE_SIZE)
  const [realtimeStatus, setRealtimeStatus] =
    useState<MessagingRealtimeStatus>('closed')
  const recipientParam = searchParams.get('recipient')
  const communityGroupParam = searchParams.get('communityGroup')
  const handledRecipient = useRef<string | null>(null)

  const loadInbox = useCallback(async () => {
    if (!ctx.userId) return
    const result = await listMyConversations({
      query,
      archived: view === 'archived',
      limit: inboxLimit,
    })
    if (result.error || !result.data) {
      setError(true)
      setLoading(false)
      return
    }
    setError(false)
    setRows(result.data.conversations)
    setLoading(false)
    const profilesResult = await resolveParticipantProfiles(
      participantIdsToResolve(result.data.conversations),
    )
    if (profilesResult.data) setProfiles(profilesResult.data)
  }, [ctx.userId, query, view, inboxLimit])

  useEffect(() => {
    if (!ctx.userId) return
    const timer = window.setTimeout(() => void loadInbox(), query ? 250 : 0)
    return () => window.clearTimeout(timer)
  }, [loadInbox, query, ctx.userId, refreshKey])

  // Directory deep link: ?recipient=<id> creates or reuses the direct
  // conversation server-side (preference/block/hidden enforced there).
  useEffect(() => {
    if (!ctx.userId || !recipientParam) return
    if (handledRecipient.current === recipientParam) return
    handledRecipient.current = recipientParam
    void (async () => {
      const result = await createOrGetDirectConversation(recipientParam)
      const next = new URLSearchParams(searchParams)
      next.delete('recipient')
      if (result.error || !result.data) {
        setActionError(errorText(ctx.copy, result.error))
        setSearchParams(next, { replace: true })
        return
      }
      next.set('conversation', result.data.conversationId)
      setSearchParams(next, { replace: true })
      setSelectedId(result.data.conversationId)
      setMobileThread(true)
      setNotice(
        result.data.created ? ctx.copy.createdNotice : ctx.copy.reusedNotice,
      )
      setRefreshKey((key) => key + 1)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.userId, recipientParam])

  // Community group deep link: ?communityGroup=<id> opens group creation
  // with the link preset (membership enforced server-side).
  useEffect(() => {
    if (!ctx.userId || !communityGroupParam) return
    const next = new URLSearchParams(searchParams)
    next.delete('communityGroup')
    setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.userId, communityGroupParam])

  // Realtime with polling fallback: events only trigger a refetch of
  // participant-scoped queries; payloads are never trusted.
  useEffect(() => {
    if (!ctx.userId) return
    const unsubscribe = subscribeToMessaging(
      ctx.userId,
      () => setRefreshKey((key) => key + 1),
      setRealtimeStatus,
    )
    return unsubscribe
  }, [ctx.userId])

  useEffect(() => {
    if (!ctx.userId || realtimeStatus === 'subscribed') return
    const timer = window.setInterval(
      () => setRefreshKey((key) => key + 1),
      15000,
    )
    return () => window.clearInterval(timer)
  }, [ctx.userId, realtimeStatus])

  // Deep-linked conversation may sit outside the current view/page:
  // look it up in both views before declaring it unavailable. The RPC
  // only ever returns the caller's own conversations.
  useEffect(() => {
    if (!ctx.userId || !selectedId || loading) return
    if (rows.some((row) => row.conversation_id === selectedId)) return
    if (extraRow?.conversation_id === selectedId) return
    void (async () => {
      for (const archived of [false, true]) {
        const result = await listMyConversations({ archived, limit: 100 })
        const found = result.data?.conversations.find(
          (row) => row.conversation_id === selectedId,
        )
        if (found) {
          setExtraRow(found)
          return
        }
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.userId, selectedId, loading, rows])

  if (!ctx.session || !ctx.userId) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm leading-7 text-campus-navy/70">
          {ctx.copy.loginNote}
        </p>
        <Link
          to="/auth/login"
          className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
        >
          {ctx.copy.login}
        </Link>
      </Card>
    )
  }

  const selected =
    rows.find((row) => row.conversation_id === selectedId) ??
    (extraRow?.conversation_id === selectedId ? extraRow : null)
  const totalUnread = totalUnreadFromRows(rows)

  const selectConversation = (conversationId: string) => {
    setSelectedId(conversationId)
    setMobileThread(true)
    const next = new URLSearchParams(searchParams)
    next.set('conversation', conversationId)
    setSearchParams(next, { replace: true })
  }

  const rowAction = async (
    action: () => Promise<{ error: string | null }>,
  ) => {
    setActionError('')
    const result = await action()
    if (result.error) {
      setActionError(errorText(ctx.copy, result.error))
      return
    }
    setRefreshKey((key) => key + 1)
  }

  return (
    <div>
      <p
        role="note"
        className="mb-4 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm leading-6 text-campus-navy"
      >
        {ctx.copy.privacyNote}
        {ctx.role === 'admin' ? ` ${ctx.copy.adminOwnNote}` : ''}
      </p>
      <p role="note" className="mb-4 text-xs text-campus-navy/55">
        {realtimeStatus === 'subscribed'
          ? ctx.copy.realtimeNote
          : ctx.copy.pollingNote}
        {totalUnread > 0
          ? ` · ${ctx.copy.totalUnread.replace('{count}', String(totalUnread))}`
          : ''}
      </p>
      {notice ? (
        <p
          role="status"
          className="mb-4 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm font-semibold text-campus-navy"
        >
          {notice}
        </p>
      ) : null}
      {actionError ? (
        <p
          role="alert"
          className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700"
        >
          {actionError}
        </p>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex gap-1" role="tablist" aria-label={ctx.copy.inbox}>
          {(
            [
              ['inbox', ctx.copy.inbox],
              ['archived', ctx.copy.archivedView],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={view === value ? 'primary' : 'outline'}
              onClick={() => setView(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="min-w-56 flex-1 sm:max-w-sm">
          <FormField
            label={ctx.copy.searchPlaceholder}
            type="search"
            value={query}
            placeholder={ctx.copy.searchPlaceholder}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <Button
          className="ms-auto"
          onClick={() => {
            setNewMode('direct')
            setNewCommunityGroupId(null)
            setNewOpen(true)
          }}
        >
          {ctx.copy.newMessage}
        </Button>
      </div>

      {loading && rows.length === 0 ? (
        <DemoLoading variant="real" />
      ) : error && rows.length === 0 ? (
        <DemoError variant="real" onRetry={() => setRefreshKey((key) => key + 1)} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
          <div className={cn(mobileThread && selected ? 'hidden lg:block' : '')}>
            {rows.length === 0 ? (
              <DemoEmpty
                title={
                  query.trim()
                    ? ctx.copy.noResultsTitle
                    : view === 'archived'
                      ? ctx.copy.emptyArchivedTitle
                      : ctx.copy.emptyTitle
                }
                description={
                  query.trim()
                    ? ctx.copy.noResultsText
                    : view === 'archived'
                      ? ctx.copy.emptyArchivedText
                      : ctx.copy.emptyText
                }
              />
            ) : (
              <ul className="space-y-2">
                {rows.map((row) => {
                  const title = conversationDisplayTitle(
                    row,
                    profiles,
                    ctx.userId,
                    ctx.copy.hiddenMember,
                  )
                  const otherId =
                    row.type === 'direct'
                      ? row.participant_ids.find((id) => id !== ctx.userId)
                      : null
                  const otherProfile = otherId ? profiles.get(otherId) : null
                  return (
                    <li
                      key={row.conversation_id}
                      className={cn(
                        'rounded-2xl border bg-campus-white',
                        row.conversation_id === selectedId
                          ? 'border-campus-blue'
                          : 'border-campus-navy/10',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => selectConversation(row.conversation_id)}
                        className="w-full rounded-t-2xl px-4 py-3 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                      >
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="min-w-0 truncate text-sm font-bold text-campus-navy">
                            {title}
                          </span>
                          {otherProfile ? (
                            <RoleBadge
                              copy={ctx.directory}
                              role={otherProfile.role}
                            />
                          ) : null}
                          {row.my_muted ? (
                            <Badge tone="neutral">{ctx.copy.mutedBadge}</Badge>
                          ) : null}
                          {Number(row.unread_count) > 0 ? (
                            <Badge tone="accent" className="ms-auto">
                              {ctx.copy.unreadCount.replace(
                                '{count}',
                                String(row.unread_count),
                              )}
                            </Badge>
                          ) : null}
                        </span>
                        <span className="mt-1 block truncate text-xs text-campus-navy/55">
                          {row.last_message_moderation_removed
                            ? ctx.copy.deletedByModeration
                            : row.last_message_deleted
                              ? ctx.copy.deletedMessage
                              : (row.last_message_body ?? '')}
                        </span>
                        <span className="mt-1 block text-[11px] text-campus-navy/45">
                          {row.last_message_created_at
                            ? formatDateTime(
                                row.last_message_created_at,
                                ctx.language,
                              )
                            : ''}
                          {Number(row.matched_message_count) > 0
                            ? ` · ${ctx.copy.matchedMessages.replace(
                                '{count}',
                                String(row.matched_message_count),
                              )}`
                            : ''}
                        </span>
                      </button>
                      <div className="flex flex-wrap gap-1 border-t border-campus-navy/10 px-3 py-1.5">
                        <button
                          type="button"
                          className="rounded-full px-2 py-0.5 text-xs font-semibold text-campus-blue focus-visible:outline-2 focus-visible:outline-campus-blue"
                          onClick={() =>
                            void rowAction(() =>
                              setConversationState(row.conversation_id, {
                                muted: !row.my_muted,
                              }),
                            )
                          }
                        >
                          {row.my_muted ? ctx.copy.unmute : ctx.copy.mute}
                        </button>
                        <button
                          type="button"
                          className="rounded-full px-2 py-0.5 text-xs font-semibold text-campus-blue focus-visible:outline-2 focus-visible:outline-campus-blue"
                          onClick={() =>
                            void rowAction(() =>
                              setConversationState(row.conversation_id, {
                                archived: row.my_archived_at === null,
                              }),
                            )
                          }
                        >
                          {row.my_archived_at
                            ? ctx.copy.unarchive
                            : ctx.copy.archive}
                        </button>
                        <button
                          type="button"
                          className="rounded-full px-2 py-0.5 text-xs font-semibold text-campus-blue focus-visible:outline-2 focus-visible:outline-campus-blue"
                          onClick={() =>
                            void rowAction(() =>
                              Number(row.unread_count) > 0
                                ? markConversationRead(row.conversation_id)
                                : setConversationState(row.conversation_id, {
                                    manualUnread: true,
                                  }),
                            )
                          }
                        >
                          {Number(row.unread_count) > 0
                            ? ctx.copy.markRead
                            : ctx.copy.markUnread}
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            {rows.length >= inboxLimit && inboxLimit < 100 ? (
              <div className="mt-3 text-center">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setInboxLimit((limit) => Math.min(limit + 30, 100))
                  }
                >
                  {ctx.copy.loadMore}
                </Button>
              </div>
            ) : null}
          </div>

          <div className={cn(!mobileThread || !selected ? 'hidden lg:block' : '')}>
            {selected ? (
              <>
                <button
                  type="button"
                  onClick={() => setMobileThread(false)}
                  className="mb-3 text-sm font-semibold text-campus-blue underline underline-offset-2 lg:hidden"
                >
                  {ctx.copy.backToList}
                </button>
                <Thread
                  key={selected.conversation_id}
                  ctx={ctx}
                  row={selected}
                  refreshKey={refreshKey}
                  onNotice={setNotice}
                  onChanged={() => setRefreshKey((key) => key + 1)}
                  onLeft={() => {
                    setSelectedId(null)
                    setMobileThread(false)
                    setRefreshKey((key) => key + 1)
                  }}
                />
              </>
            ) : selectedId ? (
              <Card className="p-6 text-center">
                <p className="text-sm leading-7 text-campus-navy/70">
                  {ctx.copy.conversationUnavailable}
                </p>
              </Card>
            ) : (
              <Card className="p-6 text-center">
                <p className="text-sm leading-7 text-campus-navy/70">
                  {ctx.copy.selectConversation}
                </p>
              </Card>
            )}
          </div>
        </div>
      )}

      {newOpen ? (
        <NewConversationModal
          ctx={ctx}
          initialMode={newMode}
          initialCommunityGroupId={newCommunityGroupId}
          onClose={() => setNewOpen(false)}
          onNotice={setNotice}
          onCreated={(conversationId) => {
            setNewOpen(false)
            setView('inbox')
            selectConversation(conversationId)
            setRefreshKey((key) => key + 1)
          }}
        />
      ) : null}
    </div>
  )
}
