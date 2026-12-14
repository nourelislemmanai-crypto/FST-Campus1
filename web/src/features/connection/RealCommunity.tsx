import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import {
  CheckboxField,
  SelectField,
  TextareaField,
} from '../../components/demo/Fields'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { Modal } from '../../components/demo/Modal'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { formatDateTime } from '../demo/utils'
import type {
  AcademicSubject,
  CommunityComment,
  CommunityGroupListRow,
  CommunityGroupType,
  CommunityPostSearchRow,
  GroupMembership,
  ModerationActionKind,
  ModerationAuditRow,
  ModerationQueueRow,
  PostAttachment,
  PostReaction,
  PostReactionKind,
  ReportCategory,
  ReportTargetType,
  UserRole,
} from '../../types/database'
import { listSubjects } from './academicService'
import { communityCopy, type CommunityCopy } from './communityCopy'
import {
  acceptAnswer,
  acceptGroupInvitation,
  approveGroupRequest,
  archiveCommunityGroup,
  attachResourceToPost,
  authorDisplay,
  banGroupMember,
  blockUser,
  canAcceptAnswer,
  canCommentInGroup,
  canPostInGroup,
  COMMUNITY_PAGE_SIZE,
  createCommunityComment,
  createCommunityGroup,
  createCommunityPost,
  declineGroupInvitation,
  deleteCommunityComment,
  deleteCommunityPost,
  deletePostAttachment,
  demoteGroupManager,
  findDuplicatePost,
  getCommunityGroup,
  getCommunityPost,
  inviteGroupMember,
  isActiveManager,
  isActiveMember,
  isGroupArchived,
  joinOrRequestGroup,
  listCommunityGroups,
  listGroupMemberships,
  listModerationAudit,
  listModerationQueue,
  listMyBlocks,
  listPostAttachments,
  listPostComments,
  listPostReactions,
  listPublishedResources,
  listSeenPostIds,
  markPostSeen,
  moderateContent,
  promoteGroupManager,
  rejoinOrRequestGroup,
  rejectGroupRequest,
  reinviteGroupMember,
  removeGroupMembership,
  removePostReaction,
  reportContent,
  resolveAuthorProfiles,
  searchCommunityPosts,
  setPostPinned,
  setPostReaction,
  signAttachmentPaths,
  unarchiveCommunityGroup,
  unbanGroupMember,
  unblockUser,
  updateCommunityComment,
  updateCommunityGroup,
  updateCommunityPost,
  uploadPostAttachment,
  validateGroupInput,
  validatePostInput,
  type CommunitySort,
  type GroupInput,
  type PostInput,
} from './communityService'
import { directoryCopy } from './directoryCopy'
import {
  searchDirectory,
  type PublicProfile,
} from './directoryService'
import { RoleBadge } from './RealDirectory'
import {
  listAcademicStructure,
  type AcademicStructure,
} from './structureService'

/**
 * Real (cut-over) Community, Lot D (SQL 14): feed, groups, thread,
 * moderation queue/audit and the dashboard widget.
 *
 * Everything shown comes from RLS-gated queries/RPCs: teacher-only
 * groups never reach students, private groups only reach members,
 * blocked authors are invisible both ways, anonymous content shows
 * neither name nor role (its author is never even resolved), and the
 * role badge always comes from public_profiles (profiles.role).
 * Moderators hide/remove/restore/warn with a traced reason; they
 * never rewrite content and never see the reporter.
 */

function useCtx() {
  const { session, profile, role, hasAdminPermission } = useAuth()
  const { language } = useDemoCopy()
  return {
    session,
    userId: profile?.id ?? session?.user.id ?? null,
    role,
    language,
    copy: communityCopy[language],
    directory: directoryCopy[language],
    canModerate: hasAdminPermission('moderate_content'),
    canViewAudit:
      hasAdminPermission('moderate_content') ||
      hasAdminPermission('view_audit_logs'),
  }
}

type Ctx = ReturnType<typeof useCtx>

const REACTION_EMOJI: Record<PostReactionKind, string> = {
  like: '👍',
  love: '❤️',
  idea: '💡',
  thanks: '🙏',
}
const REACTION_ORDER: PostReactionKind[] = ['like', 'love', 'idea', 'thanks']
const REPORT_CATEGORIES: ReportCategory[] = [
  'spam',
  'inappropriate',
  'harassment',
  'misinformation',
  'rights',
  'exam_leak',
  'other',
]

function localized(
  language: string,
  fr: string | null | undefined,
  ar: string | null | undefined,
) {
  return (language === 'ar' ? ar : fr) ?? fr ?? ar ?? ''
}

function errorText(copy: CommunityCopy, error: string | null): string {
  if (!error) return copy.genericError
  if (error.includes('rate_limited')) return copy.rateLimitedGeneric
  if (error.includes('already_reported')) return copy.reportAlready
  // Never surface a raw backend message (Lot H).
  return copy.genericError
}

function LoginRequired({ ctx }: { ctx: Ctx }) {
  return (
    <Card className="p-6 text-center">
      <p className="text-sm leading-7 text-campus-navy/70">
        {ctx.copy.loginNote}
      </p>
      <Link
        to="/auth/login"
        className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
      >
        {ctx.directory.message}
      </Link>
    </Card>
  )
}

/** Author name + server role badge; anonymous shows neither. */
function AuthorLine({
  ctx,
  content,
  profiles,
  createdAt,
  editedAt,
}: {
  ctx: Ctx
  content: { author_id: string | null; anonymous: boolean }
  profiles: ReadonlyMap<string, PublicProfile>
  createdAt: string
  editedAt?: string | null
}) {
  const display = authorDisplay(content, profiles, ctx.userId)
  const label =
    display.kind === 'anonymous'
      ? display.isSelf
        ? ctx.copy.anonymousYou
        : ctx.copy.anonymousMember
      : display.kind === 'deleted'
        ? ctx.copy.deletedMember
        : display.kind === 'hidden'
          ? display.isSelf
            ? ctx.copy.you
            : ctx.copy.hiddenMember
          : (display.name ?? ctx.copy.hiddenMember)
  return (
    <span className="flex flex-wrap items-center gap-2 text-xs text-campus-navy/60">
      <span className="font-semibold text-campus-navy">{label}</span>
      {display.kind === 'named' && display.role ? (
        <RoleBadge copy={ctx.directory} role={display.role} />
      ) : null}
      {display.isSelf && display.kind === 'named' ? (
        <Badge tone="neutral">{ctx.copy.you}</Badge>
      ) : null}
      <span>
        {formatDateTime(createdAt, ctx.language)}
        {editedAt ? ` · ${ctx.copy.editedLabel}` : ''}
      </span>
      {display.kind === 'named' && !display.isSelf && content.author_id ? (
        <Link
          to={`/modules/messages?recipient=${content.author_id}`}
          className="font-semibold text-campus-blue underline underline-offset-2"
        >
          {ctx.directory.message}
        </Link>
      ) : null}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Report dialog                                                       */
/* ------------------------------------------------------------------ */

function ReportDialog({
  ctx,
  target,
  onClose,
  onDone,
}: {
  ctx: Ctx
  target: { type: ReportTargetType; id: string } | null
  onClose: () => void
  onDone: (message: string) => void
}) {
  const [category, setCategory] = useState<ReportCategory | ''>('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!target) return null
  const submit = async () => {
    setBusy(true)
    setError('')
    const result = await reportContent({
      targetType: target.type,
      targetId: target.id,
      category,
      reason,
    })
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
/* Post editor (create / edit)                                         */
/* ------------------------------------------------------------------ */

interface PostEditorProps {
  ctx: Ctx
  groups: CommunityGroupListRow[]
  subjects: AcademicSubject[]
  fixedGroupId?: string | null
  editing?: CommunityPostSearchRow | null
  onClose: () => void
  onSaved: () => void
}

function PostEditor({
  ctx,
  groups,
  subjects,
  fixedGroupId,
  editing,
  onClose,
  onSaved,
}: PostEditorProps) {
  const [title, setTitle] = useState(editing?.title ?? '')
  const [body, setBody] = useState(editing?.body ?? '')
  const [kind, setKind] = useState<PostInput['kind']>(
    editing?.kind ?? 'discussion',
  )
  const [anonymous, setAnonymous] = useState(editing?.anonymous ?? false)
  const [groupId, setGroupId] = useState(
    fixedGroupId ?? editing?.group_id ?? '',
  )
  const [subjectId, setSubjectId] = useState(editing?.subject_id ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [duplicatePending, setDuplicatePending] = useState(false)

  const postableGroups = groups.filter((group) =>
    canPostInGroup(
      group,
      group.my_status
        ? { status: group.my_status, role: group.my_role ?? 'member' }
        : null,
      ctx.role,
    ),
  )

  const submit = async (confirmDuplicate = false) => {
    if (!ctx.userId) return
    const input: PostInput = {
      title,
      body,
      kind,
      anonymous,
      groupId: groupId || null,
      subjectId: subjectId || null,
    }
    if (validatePostInput(input).length > 0) {
      setError(ctx.copy.genericError)
      return
    }
    setBusy(true)
    setError('')
    if (!editing && !confirmDuplicate) {
      const duplicate = await findDuplicatePost(title, body)
      if (duplicate.data) {
        setBusy(false)
        setDuplicatePending(true)
        return
      }
    }
    const result = editing
      ? await updateCommunityPost(editing.id, { title, body, anonymous })
      : await createCommunityPost(input, ctx.userId)
    setBusy(false)
    if (result.error) {
      setError(errorText(ctx.copy, result.error))
      return
    }
    onSaved()
    onClose()
  }

  return (
    <Modal
      open
      title={ctx.copy.newPost}
      onClose={onClose}
      closeLabel={ctx.copy.cancel}
      size="lg"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {ctx.copy.cancel}
          </Button>
          {duplicatePending ? (
            <Button
              onClick={() => void submit(true)}
              disabled={busy}
            >
              {ctx.copy.publishAnyway}
            </Button>
          ) : (
            <Button onClick={() => void submit()} disabled={busy}>
              {editing ? ctx.copy.saveChanges : ctx.copy.publish}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <FormField
          label={ctx.copy.postTitleLabel}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextareaField
          label={ctx.copy.postBodyLabel}
          value={body}
          rows={6}
          onChange={(event) => setBody(event.target.value)}
        />
        {!editing ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              label={ctx.copy.kindLabel}
              value={kind}
              onChange={(event) =>
                setKind(event.target.value as PostInput['kind'])
              }
              options={[
                { value: 'discussion', label: ctx.copy.kindDiscussion },
                { value: 'question', label: ctx.copy.kindQuestion },
              ]}
            />
            <SelectField
              label={ctx.copy.groupLabel}
              value={groupId}
              disabled={fixedGroupId != null}
              onChange={(event) => setGroupId(event.target.value)}
              options={[
                { value: '', label: ctx.copy.publicFeed },
                ...postableGroups.map((group) => ({
                  value: group.id,
                  label: group.name,
                })),
              ]}
            />
            <SelectField
              label={ctx.copy.subjectLabel}
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              options={[
                { value: '', label: ctx.copy.noSubject },
                ...subjects
                  .filter((subject) => subject.is_active)
                  .map((subject) => ({
                    value: subject.id,
                    label: localized(
                      ctx.language,
                      subject.name_fr,
                      subject.name_ar,
                    ),
                  })),
              ]}
            />
          </div>
        ) : null}
        <CheckboxField
          label={ctx.copy.anonymousPost}
          checked={anonymous}
          onChange={setAnonymous}
        />
        <p role="note" className="text-xs leading-5 text-campus-navy/60">
          {ctx.copy.anonymousNote}
        </p>
        {duplicatePending ? (
          <p role="alert" className="text-sm font-semibold text-amber-700">
            {ctx.copy.duplicateWarning}
          </p>
        ) : null}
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
/* Post card + reactions                                               */
/* ------------------------------------------------------------------ */

interface PostCardProps {
  ctx: Ctx
  post: CommunityPostSearchRow
  profiles: ReadonlyMap<string, PublicProfile>
  groupName?: string | null
  subjectName?: string | null
  isNew?: boolean
  onOpen: (post: CommunityPostSearchRow) => void
  onChanged: () => void
  onReport: (target: { type: ReportTargetType; id: string }) => void
  onNotice: (message: string) => void
}

function PostCard({
  ctx,
  post,
  profiles,
  groupName,
  subjectName,
  isNew,
  onOpen,
  onChanged,
  onReport,
  onNotice,
}: PostCardProps) {
  const [reactions, setReactions] = useState<PostReaction[]>([])
  const [busy, setBusy] = useState(false)
  const isOwn = post.author_id !== null && post.author_id === ctx.userId

  useEffect(() => {
    let cancelled = false
    void listPostReactions([post.id]).then((result) => {
      if (!cancelled && result.data) setReactions(result.data)
    })
    return () => {
      cancelled = true
    }
  }, [post.id])

  if (post.deleted_at) {
    return (
      <Card className="p-5">
        <p className="text-sm font-semibold text-campus-navy/60">
          {ctx.copy.deletedPostTitle}
        </p>
        <p className="mt-1 text-sm text-campus-navy/55">
          {ctx.copy.deletedPostText}
        </p>
      </Card>
    )
  }
  if (post.status !== 'visible') {
    return (
      <Card className="p-5">
        <p className="text-sm font-semibold text-campus-navy/60">
          {post.status === 'removed'
            ? ctx.copy.removedPostTitle
            : ctx.copy.hiddenPostTitle}
        </p>
        <p className="mt-1 text-sm text-campus-navy/55">
          {post.status === 'removed'
            ? ctx.copy.removedPostText
            : ctx.copy.hiddenPostText}
        </p>
      </Card>
    )
  }

  const myReaction = reactions.find(
    (reaction) => reaction.user_id === ctx.userId,
  )
  const toggleReaction = async (kind: PostReactionKind) => {
    if (!ctx.userId || busy) return
    setBusy(true)
    const result =
      myReaction?.kind === kind
        ? await removePostReaction(post.id, ctx.userId)
        : await setPostReaction(post.id, ctx.userId, kind)
    setBusy(false)
    if (result.error) {
      onNotice(errorText(ctx.copy, result.error))
      return
    }
    const refreshed = await listPostReactions([post.id])
    if (refreshed.data) setReactions(refreshed.data)
  }

  const blockAuthor = async () => {
    if (!ctx.userId || !post.author_id || post.anonymous) return
    if (!window.confirm(ctx.copy.blockConfirm)) return
    const result = await blockUser(ctx.userId, post.author_id)
    if (result.error) {
      onNotice(errorText(ctx.copy, result.error))
      return
    }
    onNotice(ctx.copy.blockedDone)
    onChanged()
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        {post.pinned ? <Badge tone="navy">{ctx.copy.pinnedBadge}</Badge> : null}
        <Badge tone={post.kind === 'question' ? 'accent' : 'blue'}>
          {post.kind === 'question' ? ctx.copy.kindQuestion : ctx.copy.kindDiscussion}
        </Badge>
        {post.kind === 'question' ? (
          post.accepted_comment_id ? (
            <Badge tone="teal">{ctx.copy.resolvedQuestion}</Badge>
          ) : (
            <Badge tone="neutral">{ctx.copy.unansweredQuestion}</Badge>
          )
        ) : null}
        {isNew ? <Badge tone="accent">{ctx.copy.newBadge}</Badge> : null}
        {groupName ? <Badge tone="neutral">{groupName}</Badge> : null}
        {subjectName ? <Badge tone="neutral">{subjectName}</Badge> : null}
      </div>
      <button
        type="button"
        onClick={() => onOpen(post)}
        className="mt-3 block text-start text-base font-bold leading-snug text-campus-navy hover:text-campus-blue"
      >
        {post.title}
      </button>
      <p className="mt-1 line-clamp-3 text-sm leading-6 text-campus-navy/65">
        {post.body}
      </p>
      <div className="mt-3">
        <AuthorLine
          ctx={ctx}
          content={post}
          profiles={profiles}
          createdAt={post.created_at}
          editedAt={post.edited_at}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {REACTION_ORDER.map((kind) => {
          const count = reactions.filter(
            (reaction) => reaction.kind === kind,
          ).length
          const mine = myReaction?.kind === kind
          return (
            <button
              key={kind}
              type="button"
              disabled={busy || isOwn}
              aria-pressed={mine}
              aria-label={ctx.copy.reactions[kind]}
              onClick={() => void toggleReaction(kind)}
              className={`rounded-full border px-3 py-1 text-sm font-semibold transition-colors ${
                mine
                  ? 'border-campus-blue bg-campus-blue/10 text-campus-navy'
                  : 'border-campus-navy/15 text-campus-navy/70 hover:bg-campus-navy/5'
              } disabled:opacity-50`}
            >
              {REACTION_EMOJI[kind]} {count > 0 ? count : ''}
            </button>
          )
        })}
        <Button variant="ghost" size="sm" onClick={() => onOpen(post)}>
          {ctx.copy.commentsTitle} ({post.comment_count})
        </Button>
        {!isOwn ? (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onReport({ type: 'post', id: post.id })}
            >
              {ctx.copy.report}
            </Button>
            {!post.anonymous && post.author_id ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void blockAuthor()}
              >
                {ctx.copy.block}
              </Button>
            ) : null}
          </>
        ) : null}
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Thread: post detail, comments (2 levels), attachments               */
/* ------------------------------------------------------------------ */

interface ThreadProps {
  ctx: Ctx
  post: CommunityPostSearchRow
  group: CommunityGroupListRow | null
  subjects: AcademicSubject[]
  groups: CommunityGroupListRow[]
  onBack: () => void
  onChanged: () => void
  onReport: (target: { type: ReportTargetType; id: string }) => void
  onNotice: (message: string) => void
}

function ThreadView({
  ctx,
  post: initialPost,
  group,
  subjects,
  groups,
  onBack,
  onChanged,
  onReport,
  onNotice,
}: ThreadProps) {
  const [post, setPost] = useState(initialPost)
  const [comments, setComments] = useState<CommunityComment[]>([])
  const [attachments, setAttachments] = useState<PostAttachment[]>([])
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})
  const [profiles, setProfiles] = useState<Map<string, PublicProfile>>(
    new Map(),
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [commentBody, setCommentBody] = useState('')
  const [commentAnonymous, setCommentAnonymous] = useState(false)
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [replyBody, setReplyBody] = useState('')
  const [editingComment, setEditingComment] =
    useState<CommunityComment | null>(null)
  const [editBody, setEditBody] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [resourceOptions, setResourceOptions] = useState<
    { id: string; label: string }[]
  >([])
  const [selectedResource, setSelectedResource] = useState('')

  const isOwnPost =
    post.author_id !== null && post.author_id === ctx.userId
  const archived = group ? isGroupArchived(group) : false
  const membership = group?.my_status
    ? { status: group.my_status, role: group.my_role ?? ('member' as const) }
    : null
  const canComment =
    post.status === 'visible' &&
    !post.deleted_at &&
    (group
      ? canCommentInGroup(group, membership, ctx.role)
      : Boolean(ctx.userId))
  const canPin =
    ctx.canModerate ||
    isActiveManager(membership) ||
    (ctx.role === 'teacher' && post.subject_id !== null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      const [postResult, commentsResult, attachmentsResult] =
        await Promise.all([
          getCommunityPost(initialPost.id),
          listPostComments(initialPost.id),
          listPostAttachments(initialPost.id),
        ])
      if (cancelled) return
      if (commentsResult.error || attachmentsResult.error) {
        setError(true)
        setLoading(false)
        return
      }
      const nextPost = postResult.data ?? initialPost
      const nextComments = commentsResult.data ?? []
      const nextAttachments = attachmentsResult.data ?? []
      setPost({
        ...nextPost,
        comment_count: nextComments.filter(
          (comment) => comment.status === 'visible' && !comment.deleted_at,
        ).length,
        accepted_comment_id:
          nextComments.find((comment) => comment.is_accepted)?.id ?? null,
      })
      setComments(nextComments)
      setAttachments(nextAttachments)
      setError(false)
      setLoading(false)
      const resolved = await resolveAuthorProfiles([
        nextPost,
        ...nextComments,
      ])
      if (!cancelled && resolved.data) setProfiles(resolved.data)
      const paths = nextAttachments
        .map((attachment) => attachment.storage_path ?? '')
        .filter(Boolean)
      if (paths.length > 0) {
        const signed = await signAttachmentPaths(paths)
        if (!cancelled && signed.data) setSignedUrls(signed.data)
      }
      if (ctx.userId) void markPostSeen(ctx.userId, initialPost.id)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPost.id, reloadKey])

  useEffect(() => {
    if (!isOwnPost || archived) return
    let cancelled = false
    void listPublishedResources(post.subject_id).then((result) => {
      if (cancelled || !result.data) return
      setResourceOptions(
        result.data.map((resource) => ({
          id: resource.id,
          label: localized(
            ctx.language,
            resource.title_fr,
            resource.title_ar,
          ),
        })),
      )
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwnPost, archived, post.subject_id])

  const reload = () => {
    setReloadKey((key) => key + 1)
    onChanged()
  }

  const submitComment = async (parentId: string | null) => {
    if (!ctx.userId || busy) return
    const body = parentId ? replyBody : commentBody
    if (!body.trim()) return
    setBusy(true)
    const result = await createCommunityComment(
      {
        postId: post.id,
        parentId,
        body,
        anonymous: commentAnonymous,
      },
      ctx.userId,
    )
    setBusy(false)
    if (result.error) {
      onNotice(errorText(ctx.copy, result.error))
      return
    }
    setCommentBody('')
    setReplyBody('')
    setReplyTo(null)
    reload()
  }

  const topLevel = comments.filter((comment) => comment.parent_id === null)
  const repliesOf = (commentId: string) =>
    comments.filter((comment) => comment.parent_id === commentId)
  const sortedTop = [...topLevel].sort((a, b) => {
    if (a.is_accepted !== b.is_accepted) return a.is_accepted ? -1 : 1
    return a.created_at.localeCompare(b.created_at)
  })

  const renderComment = (comment: CommunityComment, depth: number) => {
    const isOwn =
      comment.author_id !== null && comment.author_id === ctx.userId
    const authorProfile = comment.author_id
      ? profiles.get(comment.author_id)
      : undefined
    const isTeacherAnswer =
      !comment.anonymous && authorProfile?.role === 'teacher'
    if (comment.deleted_at) {
      return (
        <div
          key={comment.id}
          className={depth > 0 ? 'ms-6 border-s border-campus-navy/10 ps-4' : ''}
        >
          <p className="py-2 text-sm italic text-campus-navy/50">
            {ctx.language === 'ar' ? 'تعليق محذوف' : 'Commentaire supprimé'}
          </p>
          {repliesOf(comment.id).map((reply) => renderComment(reply, 1))}
        </div>
      )
    }
    if (comment.status !== 'visible') {
      return (
        <div
          key={comment.id}
          className={depth > 0 ? 'ms-6 border-s border-campus-navy/10 ps-4' : ''}
        >
          <p className="py-2 text-sm italic text-campus-navy/50">
            {comment.status === 'removed'
              ? ctx.copy.removedComment
              : ctx.copy.hiddenComment}
          </p>
          {repliesOf(comment.id).map((reply) => renderComment(reply, 1))}
        </div>
      )
    }
    return (
      <div
        key={comment.id}
        className={
          depth > 0 ? 'ms-6 border-s border-campus-navy/10 ps-4' : ''
        }
      >
        <div
          className={`rounded-2xl border p-4 ${
            comment.is_accepted
              ? 'border-emerald-500/50 bg-emerald-50/60'
              : isTeacherAnswer
                ? 'border-campus-teal/40 bg-campus-teal/5'
                : 'border-campus-navy/10 bg-campus-white'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            {comment.is_accepted ? (
              <Badge tone="teal">{ctx.copy.acceptedBadge}</Badge>
            ) : null}
            {isTeacherAnswer ? (
              <Badge tone="teal">{ctx.copy.teacherAnswer}</Badge>
            ) : null}
          </div>
          <AuthorLine
            ctx={ctx}
            content={comment}
            profiles={profiles}
            createdAt={comment.created_at}
            editedAt={comment.edited_at}
          />
          {editingComment?.id === comment.id ? (
            <div className="mt-2 space-y-2">
              <TextareaField
                label={ctx.copy.postBodyLabel}
                value={editBody}
                rows={3}
                onChange={(event) => setEditBody(event.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    void (async () => {
                      setBusy(true)
                      const result = await updateCommunityComment(
                        comment.id,
                        { body: editBody, anonymous: comment.anonymous },
                      )
                      setBusy(false)
                      if (result.error) {
                        onNotice(errorText(ctx.copy, result.error))
                        return
                      }
                      setEditingComment(null)
                      reload()
                    })()
                  }
                >
                  {ctx.copy.saveChanges}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingComment(null)}
                >
                  {ctx.copy.cancel}
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-campus-navy/80">
              {comment.body}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-1">
            {depth === 0 && canComment ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setReplyTo(comment.id)}
              >
                {ctx.copy.addComment}
              </Button>
            ) : null}
            {canAcceptAnswer(post, comment, ctx.userId) && !archived ? (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() =>
                  void (async () => {
                    setBusy(true)
                    const result = await acceptAnswer(
                      comment.id,
                      !comment.is_accepted,
                    )
                    setBusy(false)
                    if (result.error) {
                      onNotice(errorText(ctx.copy, result.error))
                      return
                    }
                    reload()
                  })()
                }
              >
                {comment.is_accepted
                  ? ctx.copy.unacceptAnswer
                  : ctx.copy.acceptAnswer}
              </Button>
            ) : null}
            {isOwn && !archived ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingComment(comment)
                    setEditBody(comment.body)
                  }}
                >
                  {ctx.copy.edit}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm(ctx.copy.deleteCommentConfirm)) {
                      return
                    }
                    void (async () => {
                      setBusy(true)
                      const result = await deleteCommunityComment(comment.id)
                      setBusy(false)
                      if (result.error) {
                        onNotice(errorText(ctx.copy, result.error))
                        return
                      }
                      reload()
                    })()
                  }}
                >
                  {ctx.copy.delete}
                </Button>
              </>
            ) : null}
            {!isOwn ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  onReport({ type: 'comment', id: comment.id })
                }
              >
                {ctx.copy.report}
              </Button>
            ) : null}
          </div>
          {replyTo === comment.id ? (
            <div className="mt-3 space-y-2">
              <TextareaField
                label={ctx.copy.addComment}
                value={replyBody}
                placeholder={ctx.copy.replyPlaceholder}
                rows={3}
                onChange={(event) => setReplyBody(event.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={busy || !replyBody.trim()}
                  onClick={() => void submitComment(comment.id)}
                >
                  {ctx.copy.publish}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setReplyTo(null)}
                >
                  {ctx.copy.cancel}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
        <div className="mt-3 space-y-3">
          {repliesOf(comment.id).map((reply) => renderComment(reply, 1))}
        </div>
      </div>
    )
  }

  if (loading) return <DemoLoading variant="real" />
  if (error) return <DemoError variant="real" onRetry={reload} />

  return (
    <div>
      <Button variant="ghost" size="sm" onClick={onBack}>
        ← {ctx.copy.backToCommunity}
      </Button>
      <Card className="mt-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          {post.pinned ? (
            <Badge tone="navy">{ctx.copy.pinnedBadge}</Badge>
          ) : null}
          <Badge tone={post.kind === 'question' ? 'accent' : 'blue'}>
            {post.kind === 'question' ? ctx.copy.kindQuestion : ctx.copy.kindDiscussion}
          </Badge>
          {group ? <Badge tone="neutral">{group.name}</Badge> : null}
        </div>
        <h2 className="mt-3 text-xl font-bold text-campus-navy">
          {post.deleted_at ? ctx.copy.deletedPostTitle : post.title}
        </h2>
        <div className="mt-2">
          <AuthorLine
            ctx={ctx}
            content={post}
            profiles={profiles}
            createdAt={post.created_at}
            editedAt={post.edited_at}
          />
        </div>
        {post.status !== 'visible' ? (
          <p className="mt-3 text-sm text-campus-navy/60">
            {post.status === 'removed'
              ? ctx.copy.removedPostText
              : ctx.copy.hiddenPostText}
          </p>
        ) : post.deleted_at ? (
          <p className="mt-3 text-sm text-campus-navy/60">
            {ctx.copy.deletedPostText}
          </p>
        ) : (
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-campus-navy/80">
            {post.body}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-1">
          {isOwnPost && !archived && !post.deleted_at ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditorOpen(true)}
              >
                {ctx.copy.edit}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm(ctx.copy.deletePostConfirm)) return
                  void (async () => {
                    setBusy(true)
                    const result = await deleteCommunityPost(post.id)
                    setBusy(false)
                    if (result.error) {
                      onNotice(errorText(ctx.copy, result.error))
                      return
                    }
                    reload()
                  })()
                }}
              >
                {ctx.copy.delete}
              </Button>
            </>
          ) : null}
          {canPin && !archived && post.status === 'visible' ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() =>
                void (async () => {
                  setBusy(true)
                  const result = await setPostPinned(post.id, !post.pinned)
                  setBusy(false)
                  if (result.error) {
                    onNotice(errorText(ctx.copy, result.error))
                    return
                  }
                  reload()
                })()
              }
            >
              {post.pinned ? ctx.copy.unpin : ctx.copy.pin}
            </Button>
          ) : null}
          {!isOwnPost && post.status === 'visible' ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onReport({ type: 'post', id: post.id })}
            >
              {ctx.copy.report}
            </Button>
          ) : null}
        </div>

        <div className="mt-6 border-t border-campus-navy/10 pt-4">
          <h3 className="text-sm font-bold text-campus-navy">
            {ctx.copy.attachmentsTitle}
          </h3>
          {attachments.length === 0 ? (
            <p className="mt-1 text-sm text-campus-navy/55">
              {ctx.copy.noAttachments}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {attachments.map((attachment) => (
                <li
                  key={attachment.id}
                  className="flex flex-wrap items-center gap-2 text-sm"
                >
                  {attachment.resource_id ? (
                    <Badge tone="teal">{ctx.copy.resourceAttachment}</Badge>
                  ) : attachment.storage_path &&
                    signedUrls[attachment.storage_path] ? (
                    <a
                      href={signedUrls[attachment.storage_path]}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-campus-blue hover:underline"
                    >
                      {attachment.file_name ?? ctx.copy.downloadAttachment}
                    </a>
                  ) : (
                    <span>{attachment.file_name ?? '—'}</span>
                  )}
                  {isOwnPost && !archived ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void (async () => {
                          setBusy(true)
                          const result =
                            await deletePostAttachment(attachment)
                          setBusy(false)
                          if (result.error) {
                            onNotice(errorText(ctx.copy, result.error))
                            return
                          }
                          reload()
                        })()
                      }
                    >
                      {ctx.copy.removeAttachment}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {isOwnPost && !archived && !post.deleted_at ? (
            attachments.length >= 5 ? (
              <p className="mt-2 text-xs text-campus-navy/55">
                {ctx.copy.attachmentsFull}
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-56 flex-1">
                    <SelectField
                      label={ctx.copy.attachResource}
                      value={selectedResource}
                      onChange={(event) =>
                        setSelectedResource(event.target.value)
                      }
                      options={[
                        { value: '', label: ctx.copy.selectPlaceholder },
                        ...resourceOptions.map((option) => ({
                          value: option.id,
                          label: option.label,
                        })),
                      ]}
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy || !selectedResource}
                    onClick={() =>
                      void (async () => {
                        if (!ctx.userId) return
                        setBusy(true)
                        const result = await attachResourceToPost(
                          post.id,
                          selectedResource,
                          ctx.userId,
                        )
                        setBusy(false)
                        if (result.error) {
                          onNotice(errorText(ctx.copy, result.error))
                          return
                        }
                        setSelectedResource('')
                        reload()
                      })()
                    }
                  >
                    {ctx.copy.attachResource}
                  </Button>
                </div>
                <label className="block text-sm font-semibold text-campus-navy">
                  {ctx.copy.attachFile}
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    className="mt-1 block w-full text-sm"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (!file || !ctx.userId) return
                      void (async () => {
                        setBusy(true)
                        const result = await uploadPostAttachment(
                          post.id,
                          ctx.userId!,
                          file,
                          file,
                        )
                        setBusy(false)
                        if (result.error) {
                          onNotice(errorText(ctx.copy, result.error))
                          return
                        }
                        reload()
                      })()
                    }}
                  />
                </label>
                <p role="note" className="text-xs leading-5 text-campus-navy/60">
                  {ctx.copy.attachNote}
                </p>
              </div>
            )
          ) : null}
        </div>
      </Card>

      <h3 className="mt-6 text-base font-bold text-campus-navy">
        {ctx.copy.commentsTitle} ({post.comment_count})
      </h3>
      <div className="mt-3 space-y-3">
        {sortedTop.map((comment) => renderComment(comment, 0))}
      </div>
      {canComment ? (
        <Card className="mt-4 p-4">
          <TextareaField
            label={ctx.copy.addComment}
            value={commentBody}
            placeholder={ctx.copy.commentPlaceholder}
            rows={3}
            onChange={(event) => setCommentBody(event.target.value)}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CheckboxField
              label={ctx.copy.anonymousComment}
              checked={commentAnonymous}
              onChange={setCommentAnonymous}
            />
            <Button
              disabled={busy || !commentBody.trim()}
              onClick={() => void submitComment(null)}
            >
              {ctx.copy.publish}
            </Button>
          </div>
        </Card>
      ) : group && !archived ? (
        <p role="note" className="mt-4 text-sm text-campus-navy/60">
          {ctx.copy.cannotPostNote}
        </p>
      ) : null}
      {editorOpen ? (
        <PostEditor
          ctx={ctx}
          groups={groups}
          subjects={subjects}
          editing={post}
          onClose={() => setEditorOpen(false)}
          onSaved={reload}
        />
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Groups                                                              */
/* ------------------------------------------------------------------ */

function membershipBadge(ctx: Ctx, group: CommunityGroupListRow) {
  if (!group.my_status) return null
  if (group.my_status === 'active') {
    return (
      <Badge tone="teal">
        {group.my_role === 'manager'
          ? ctx.copy.managerBadge
          : ctx.copy.memberBadge}
      </Badge>
    )
  }
  if (group.my_status === 'pending') {
    return <Badge tone="accent">{ctx.copy.pendingBadge}</Badge>
  }
  if (group.my_status === 'invited') {
    return <Badge tone="accent">{ctx.copy.invitedBadge}</Badge>
  }
  if (group.my_status === 'rejected') {
    return <Badge tone="neutral">{ctx.copy.rejectedBadge}</Badge>
  }
  return <Badge tone="neutral">{ctx.copy.bannedBadge}</Badge>
}

function GroupCard({
  ctx,
  group,
  onChanged,
  onNotice,
}: {
  ctx: Ctx
  group: CommunityGroupListRow
  onChanged: () => void
  onNotice: (message: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const act = async (action: () => Promise<{ error: string | null }>) => {
    setBusy(true)
    const result = await action()
    setBusy(false)
    if (result.error) {
      onNotice(errorText(ctx.copy, result.error))
      return
    }
    onChanged()
  }
  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="blue">{ctx.copy.groupTypes[group.type]}</Badge>
        <Badge tone="neutral">{ctx.copy.visibilities[group.visibility]}</Badge>
        {isGroupArchived(group) ? (
          <Badge tone="neutral">{ctx.copy.archivedBadge}</Badge>
        ) : null}
        {membershipBadge(ctx, group)}
      </div>
      <Link
        to={`/modules/community/groupes/${group.id}`}
        className="mt-3 text-base font-bold leading-snug text-campus-navy hover:text-campus-blue"
      >
        {group.name}
      </Link>
      {group.description ? (
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-campus-navy/65">
          {group.description}
        </p>
      ) : null}
      {group.type === 'teacher_only' ? (
        <p className="mt-1 text-xs font-semibold text-campus-navy/55">
          {ctx.copy.teacherOnlyNote}
        </p>
      ) : null}
      {group.type === 'teacher_official' ? (
        <p className="mt-1 text-xs font-semibold text-campus-navy/55">
          {ctx.copy.officialNote}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-campus-navy/55">
        {ctx.copy.membersCount.replace('{count}', String(group.member_count))}
        {' · '}
        {ctx.copy.postsCount.replace('{count}', String(group.post_count))}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          to={`/modules/community/groupes/${group.id}`}
          className="inline-flex items-center rounded-xl border border-campus-navy/15 px-3.5 py-2 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5"
        >
          {ctx.copy.openGroup}
        </Link>
        {ctx.userId && !isGroupArchived(group) ? (
          group.my_status === null && group.visibility !== 'invite' ? (
            <Button
              size="sm"
              disabled={busy}
              onClick={() =>
                void act(() => joinOrRequestGroup(group, ctx.userId!))
              }
            >
              {group.visibility === 'public'
                ? ctx.copy.join
                : ctx.copy.requestJoin}
            </Button>
          ) : group.my_status === 'invited' ? (
            <>
              <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                  void act(() =>
                    acceptGroupInvitation(group.id, ctx.userId!),
                  )
                }
              >
                {ctx.copy.acceptInvitation}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void act(() =>
                    declineGroupInvitation(group.id, ctx.userId!),
                  )
                }
              >
                {ctx.copy.declineInvitation}
              </Button>
            </>
          ) : group.my_status === 'pending' ? (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() =>
                void act(() => removeGroupMembership(group.id, ctx.userId!))
              }
            >
              {ctx.copy.withdrawRequest}
            </Button>
          ) : group.my_status === 'rejected' &&
            group.visibility !== 'invite' ? (
            <Button
              size="sm"
              disabled={busy}
              onClick={() =>
                void act(() => rejoinOrRequestGroup(group, ctx.userId!))
              }
            >
              {group.visibility === 'public'
                ? ctx.copy.join
                : ctx.copy.requestJoin}
            </Button>
          ) : null
        ) : null}
      </div>
    </Card>
  )
}

function CreateGroupForm({
  ctx,
  subjects,
  structure,
  onClose,
  onSaved,
}: {
  ctx: Ctx
  subjects: AcademicSubject[]
  structure: AcademicStructure | null
  onClose: () => void
  onSaved: () => void
}) {
  const creatable = useMemo(() => {
    const role = ctx.role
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
      ] as CommunityGroupType[]
    }
    if (role === 'teacher') {
      return [
        'revision',
        'exam_revision',
        'teacher_official',
        'teacher_only',
        'subject',
      ] as CommunityGroupType[]
    }
    if (role === 'student') return ['revision'] as CommunityGroupType[]
    return [] as CommunityGroupType[]
  }, [ctx.role])
  // Types that require reference data which does not exist yet
  // (no subjects / academic groups in the real base) are hidden
  // instead of failing with a generic error at submit time.
  const availableTypes = creatable.filter((groupType) => {
    if (groupType === 'subject' || groupType === 'exam_revision') {
      return subjects.some((subject) => subject.is_active)
    }
    if (groupType === 'class') {
      return (structure?.groups ?? []).length > 0
    }
    if (groupType === 'specialty') {
      return (structure?.departments ?? []).length > 0
    }
    if (groupType === 'level') {
      return (structure?.levels ?? []).length > 0
    }
    return true
  })
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState<CommunityGroupType>(
    availableTypes[0] ?? 'revision',
  )
  const [visibility, setVisibility] =
    useState<GroupInput['visibility']>('public')
  const [subjectId, setSubjectId] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [levelId, setLevelId] = useState('')
  const [academicGroupId, setAcademicGroupId] = useState('')
  const [examSession, setExamSession] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    if (!ctx.userId) return
    const input: GroupInput = {
      name,
      description,
      type,
      visibility,
      subjectId: subjectId || null,
      departmentId: departmentId || null,
      levelId: levelId || null,
      academicGroupId: academicGroupId || null,
      examSession: examSession || null,
      endsAt: endsAt || null,
    }
    const validationErrors = validateGroupInput(input, ctx.role)
    if (validationErrors.length > 0) {
      setError(
        validationErrors.includes('subjectId')
          ? ctx.copy.subjectRequiredForGroup
          : ctx.copy.groupValidationError,
      )
      return
    }
    setBusy(true)
    const result = await createCommunityGroup(input, ctx.userId, ctx.role)
    setBusy(false)
    if (result.error) {
      setError(errorText(ctx.copy, result.error))
      return
    }
    onSaved()
    onClose()
  }

  return (
    <Modal
      open
      title={ctx.copy.createGroup}
      onClose={onClose}
      closeLabel={ctx.copy.cancel}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {ctx.copy.cancel}
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            {ctx.copy.createGroup}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <FormField
          label={ctx.copy.groupNameLabel}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <TextareaField
          label={ctx.copy.groupDescriptionLabel}
          value={description}
          rows={3}
          onChange={(event) => setDescription(event.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label={ctx.copy.groupTypeLabel}
            value={type}
            onChange={(event) =>
              setType(event.target.value as CommunityGroupType)
            }
            options={availableTypes.map((value) => ({
              value,
              label: ctx.copy.groupTypes[value],
            }))}
          />
          <SelectField
            label={ctx.copy.groupVisibilityLabel}
            value={visibility}
            onChange={(event) =>
              setVisibility(event.target.value as GroupInput['visibility'])
            }
            options={(['public', 'request', 'invite'] as const).map(
              (value) => ({
                value,
                label: ctx.copy.visibilities[value],
              }),
            )}
          />
        </div>
        <p role="note" className="text-xs leading-5 text-campus-navy/60">
          {ctx.copy.visibilityHints[visibility]}
          {type === 'teacher_only' ? ` ${ctx.copy.teacherOnlyNote}` : ''}
          {type === 'revision' ? ` ${ctx.copy.revisionLimitNote}` : ''}
        </p>
        {type === 'subject' ||
        type === 'exam_revision' ||
        type === 'teacher_official' ||
        type === 'teacher_only' ? (
          <SelectField
            label={ctx.copy.subjectLabel}
            value={subjectId}
            onChange={(event) => setSubjectId(event.target.value)}
            options={[
              { value: '', label: ctx.copy.noSubject },
              ...subjects
                .filter((subject) => subject.is_active)
                .map((subject) => ({
                  value: subject.id,
                  label: localized(
                    ctx.language,
                    subject.name_fr,
                    subject.name_ar,
                  ),
                })),
            ]}
          />
        ) : null}
        {type === 'specialty' ? (
          <SelectField
            label={ctx.copy.departmentLabel}
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
            options={[
              { value: '', label: ctx.copy.selectPlaceholder },
              ...(structure?.departments ?? []).map((item) => ({
                value: item.id,
                label: localized(ctx.language, item.name_fr, item.name_ar),
              })),
            ]}
          />
        ) : null}
        {type === 'level' ? (
          <SelectField
            label={ctx.copy.levelLabel}
            value={levelId}
            onChange={(event) => setLevelId(event.target.value)}
            options={[
              { value: '', label: ctx.copy.selectPlaceholder },
              ...(structure?.levels ?? []).map((item) => ({
                value: item.id,
                label: localized(ctx.language, item.name_fr, item.name_ar),
              })),
            ]}
          />
        ) : null}
        {type === 'class' ? (
          <SelectField
            label={ctx.copy.academicGroupLabel}
            value={academicGroupId}
            onChange={(event) => setAcademicGroupId(event.target.value)}
            options={[
              { value: '', label: ctx.copy.selectPlaceholder },
              ...(structure?.groups ?? []).map((item) => ({
                value: item.id,
                label:
                  localized(ctx.language, item.name_fr, item.name_ar) ||
                  item.code,
              })),
            ]}
          />
        ) : null}
        {type === 'exam_revision' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={ctx.copy.examSessionLabel}
              value={examSession}
              onChange={(event) => setExamSession(event.target.value)}
              options={[
                { value: '', label: ctx.copy.selectPlaceholder },
                { value: 'normal', label: ctx.copy.examSessions.normal },
                { value: 'principal', label: ctx.copy.examSessions.principal },
                { value: 'rattrapage', label: ctx.copy.examSessions.rattrapage },
              ]}
            />
            <FormField
              label={ctx.copy.endsAtLabel}
              type="date"
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
            />
          </div>
        ) : null}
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
/* Community page (feed + groups + my groups + blocks)                 */
/* ------------------------------------------------------------------ */

export function RealCommunity() {
  const ctx = useCtx()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<'feed' | 'groups' | 'mine'>('feed')
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'' | 'discussion' | 'question'>('')
  const [subjectId, setSubjectId] = useState('')
  const [groupFilter, setGroupFilter] = useState('')
  const [sort, setSort] = useState<CommunitySort>('recent')
  const [unansweredOnly, setUnansweredOnly] = useState(false)
  const [posts, setPosts] = useState<CommunityPostSearchRow[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [groups, setGroups] = useState<CommunityGroupListRow[]>([])
  const [subjects, setSubjects] = useState<AcademicSubject[]>([])
  const [structure, setStructure] = useState<AcademicStructure | null>(null)
  const [profiles, setProfiles] = useState<Map<string, PublicProfile>>(
    new Map(),
  )
  const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(new Set())
  const [blocks, setBlocks] = useState<
    { blocked_id: string; created_at: string }[]
  >([])
  const [blockProfiles, setBlockProfiles] = useState<
    Map<string, PublicProfile>
  >(new Map())
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(false)
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [editorOpen, setEditorOpen] = useState(false)
  const [groupFormOpen, setGroupFormOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType
    id: string
  } | null>(null)
  const [selected, setSelected] =
    useState<CommunityPostSearchRow | null>(null)
  const deepLinkPostId = searchParams.get('post')
  const [dismissedDeepLink, setDismissedDeepLink] = useState<string | null>(
    null,
  )

  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void Promise.all([
      listSubjects(),
      listAcademicStructure(),
      listCommunityGroups({ limit: 100 }),
      listSeenPostIds(ctx.userId),
      listMyBlocks(ctx.userId),
    ]).then(
      ([subjectsResult, structureResult, groupsResult, seenResult, blocksResult]) => {
        if (cancelled) return
        if (subjectsResult.data) setSubjects(subjectsResult.data)
        if (structureResult.data) setStructure(structureResult.data)
        if (groupsResult.data) setGroups(groupsResult.data.groups)
        if (seenResult.data) setSeenIds(new Set(seenResult.data))
        if (blocksResult.data) {
          setBlocks(blocksResult.data)
          void resolveAuthorProfiles(
            blocksResult.data.map((block) => ({
              author_id: block.blocked_id,
              anonymous: false,
            })),
          ).then((resolved) => {
            if (!cancelled && resolved.data) {
              setBlockProfiles(resolved.data)
            }
          })
        }
      },
    )
    return () => {
      cancelled = true
    }
  }, [ctx.userId, reloadKey])

  useEffect(() => {
    if (!ctx.userId || tab !== 'feed') return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        setLoading(true)
        const result = await searchCommunityPosts({
          query,
          groupId: groupFilter || null,
          subjectId: subjectId || null,
          kind: kind || null,
          unansweredOnly,
          sort,
          limit: COMMUNITY_PAGE_SIZE,
          offset: 0,
        })
        if (cancelled) return
        setLoading(false)
        if (result.error || !result.data) {
          setError(true)
          return
        }
        setError(false)
        setPosts(result.data.posts)
        setTotalCount(result.data.totalCount)
        const resolved = await resolveAuthorProfiles(result.data.posts)
        if (!cancelled && resolved.data) setProfiles(resolved.data)
      })()
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [
    ctx.userId,
    tab,
    query,
    groupFilter,
    subjectId,
    kind,
    unansweredOnly,
    sort,
    reloadKey,
  ])

  useEffect(() => {
    if (!deepLinkPostId || deepLinkPostId === dismissedDeepLink) return
    if (selected?.id === deepLinkPostId) return
    let cancelled = false
    void getCommunityPost(deepLinkPostId).then((result) => {
      if (!cancelled && result.data) setSelected(result.data)
    })
    return () => {
      cancelled = true
    }
  }, [deepLinkPostId, dismissedDeepLink, selected?.id])

  if (!ctx.userId) return <LoginRequired ctx={ctx} />

  const reload = () => setReloadKey((key) => key + 1)
  const groupNameById = new Map(groups.map((group) => [group.id, group.name]))
  const subjectNameById = new Map(
    subjects.map((subject) => [
      subject.id,
      localized(ctx.language, subject.name_fr, subject.name_ar),
    ]),
  )
  const myGroups = groups.filter((group) => group.my_status !== null)
  const visibleGroups = tab === 'mine' ? myGroups : groups
  const filteredGroups = visibleGroups.filter((group) => {
    const needle = query.trim().toLowerCase()
    if (!needle) return true
    return (
      group.name.toLowerCase().includes(needle) ||
      (group.description ?? '').toLowerCase().includes(needle)
    )
  })

  const loadMore = async () => {
    setLoadingMore(true)
    const result = await searchCommunityPosts({
      query,
      groupId: groupFilter || null,
      subjectId: subjectId || null,
      kind: kind || null,
      unansweredOnly,
      sort,
      limit: COMMUNITY_PAGE_SIZE,
      offset: posts.length,
    })
    setLoadingMore(false)
    if (result.error || !result.data) {
      setError(true)
      return
    }
    const merged = [...posts, ...result.data.posts]
    setPosts(merged)
    setTotalCount(result.data.totalCount)
    const resolved = await resolveAuthorProfiles(merged)
    if (resolved.data) setProfiles(resolved.data)
  }

  if (selected) {
    const selectedGroup = selected.group_id
      ? (groups.find((group) => group.id === selected.group_id) ?? null)
      : null
    return (
      <div>
        {notice ? (
          <p
            role="status"
            className="mb-4 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm font-semibold text-campus-navy"
          >
            {notice}
          </p>
        ) : null}
        <ThreadView
          ctx={ctx}
          post={selected}
          group={selectedGroup}
          subjects={subjects}
          groups={groups}
          onBack={() => {
            setDismissedDeepLink(selected.id)
            setSelected(null)
            setSearchParams({}, { replace: true })
          }}
          onChanged={reload}
          onReport={setReportTarget}
          onNotice={setNotice}
        />
        <ReportDialog
          ctx={ctx}
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onDone={setNotice}
        />
      </div>
    )
  }

  return (
    <div>
      {notice ? (
        <p
          role="status"
          className="mb-4 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm font-semibold text-campus-navy"
        >
          {notice}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['feed', ctx.copy.feedTab],
            ['groups', ctx.copy.groupsTab],
            ['mine', ctx.copy.myGroupsTab],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              tab === value
                ? 'bg-campus-navy text-white'
                : 'border border-campus-navy/15 text-campus-navy hover:bg-campus-navy/5'
            }`}
          >
            {label}
          </button>
        ))}
        <span className="ms-auto flex flex-wrap gap-2">
          <Button onClick={() => setEditorOpen(true)}>
            {ctx.copy.newPost}
          </Button>
          <Button variant="outline" onClick={() => setGroupFormOpen(true)}>
            {ctx.copy.createGroup}
          </Button>
        </span>
      </div>

      {tab === 'feed' ? (
        <>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <FormField
              label={ctx.copy.feedTab}
              type="search"
              value={query}
              placeholder={ctx.copy.searchPostsPlaceholder}
              onChange={(event) => setQuery(event.target.value)}
            />
            <SelectField
              label={ctx.copy.kindLabel}
              value={kind}
              onChange={(event) =>
                setKind(event.target.value as '' | 'discussion' | 'question')
              }
              options={[
                { value: '', label: ctx.copy.allKinds },
                { value: 'discussion', label: ctx.copy.kindDiscussion },
                { value: 'question', label: ctx.copy.kindQuestion },
              ]}
            />
            <SelectField
              label={ctx.copy.groupLabel}
              value={groupFilter}
              onChange={(event) => setGroupFilter(event.target.value)}
              options={[
                { value: '', label: ctx.copy.allGroups },
                ...groups.map((group) => ({
                  value: group.id,
                  label: group.name,
                })),
              ]}
            />
            <SelectField
              label={ctx.copy.subjectLabel}
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              options={[
                { value: '', label: ctx.copy.allSubjects },
                ...subjects
                  .filter((subject) => subject.is_active)
                  .map((subject) => ({
                    value: subject.id,
                    label: localized(
                      ctx.language,
                      subject.name_fr,
                      subject.name_ar,
                    ),
                  })),
              ]}
            />
            <SelectField
              label={ctx.copy.sortRecent}
              value={sort}
              onChange={(event) =>
                setSort(event.target.value as CommunitySort)
              }
              options={[
                { value: 'recent', label: ctx.copy.sortRecent },
                { value: 'discussed', label: ctx.copy.sortDiscussed },
                { value: 'liked', label: ctx.copy.sortLiked },
              ]}
            />
            <div className="flex items-end">
              <CheckboxField
                label={ctx.copy.unansweredOnly}
                checked={unansweredOnly}
                onChange={setUnansweredOnly}
              />
            </div>
          </div>
          <div className="mt-6">
            {loading ? (
              <DemoLoading variant="real" />
            ) : error ? (
              <DemoError variant="real" onRetry={reload} />
            ) : posts.length === 0 ? (
              <DemoEmpty
                title={
                  query || kind || subjectId || groupFilter || unansweredOnly
                    ? ctx.copy.noResultsTitle
                    : ctx.copy.emptyFeedTitle
                }
                description={
                  query || kind || subjectId || groupFilter || unansweredOnly
                    ? ctx.copy.noResultsText
                    : ctx.copy.emptyFeedText
                }
              />
            ) : (
              <>
                <p
                  role="status"
                  className="text-sm font-semibold text-campus-navy/60"
                >
                  {ctx.copy.resultsCount.replace(
                    '{count}',
                    String(totalCount),
                  )}
                </p>
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      ctx={ctx}
                      post={post}
                      profiles={profiles}
                      groupName={
                        post.group_id
                          ? (groupNameById.get(post.group_id) ?? null)
                          : null
                      }
                      subjectName={
                        post.subject_id
                          ? (subjectNameById.get(post.subject_id) ?? null)
                          : null
                      }
                      isNew={!seenIds.has(post.id)}
                      onOpen={setSelected}
                      onChanged={reload}
                      onReport={setReportTarget}
                      onNotice={setNotice}
                    />
                  ))}
                </div>
                {posts.length < totalCount ? (
                  <div className="mt-6 text-center">
                    <Button
                      variant="outline"
                      disabled={loadingMore}
                      onClick={() => void loadMore()}
                    >
                      {ctx.copy.loadMore}
                    </Button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="mt-5 max-w-xl">
            <FormField
              label={ctx.copy.groupsTab}
              type="search"
              value={query}
              placeholder={ctx.copy.searchGroupsPlaceholder}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="mt-6">
            {filteredGroups.length === 0 ? (
              <DemoEmpty
                title={
                  tab === 'mine'
                    ? ctx.copy.emptyMyGroupsTitle
                    : ctx.copy.emptyGroupsTitle
                }
                description={
                  tab === 'mine'
                    ? ctx.copy.emptyMyGroupsText
                    : ctx.copy.emptyGroupsText
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredGroups.map((group) => (
                  <GroupCard
                    key={group.id}
                    ctx={ctx}
                    group={group}
                    onChanged={reload}
                    onNotice={setNotice}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <section className="mt-10">
        <h2 className="text-base font-bold text-campus-navy">
          {ctx.copy.myBlocksTitle}
        </h2>
        {blocks.length === 0 ? (
          <p className="mt-1 text-sm text-campus-navy/55">
            {ctx.copy.myBlocksEmpty}
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {blocks.map((block) => {
              const profile = blockProfiles.get(block.blocked_id)
              return (
                <li
                  key={block.blocked_id}
                  className="flex flex-wrap items-center gap-3 rounded-2xl border border-campus-navy/10 bg-campus-white px-4 py-3"
                >
                  <span className="font-semibold text-campus-navy">
                    {profile?.fullName ?? ctx.copy.hiddenMember}
                  </span>
                  {profile ? (
                    <RoleBadge copy={ctx.directory} role={profile.role} />
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void (async () => {
                        if (!ctx.userId) return
                        const result = await unblockUser(
                          ctx.userId,
                          block.blocked_id,
                        )
                        if (result.error) {
                          setNotice(errorText(ctx.copy, result.error))
                          return
                        }
                        reload()
                      })()
                    }
                  >
                    {ctx.copy.unblock}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {editorOpen ? (
        <PostEditor
          ctx={ctx}
          groups={groups}
          subjects={subjects}
          onClose={() => setEditorOpen(false)}
          onSaved={reload}
        />
      ) : null}
      {groupFormOpen ? (
        <CreateGroupForm
          ctx={ctx}
          subjects={subjects}
          structure={structure}
          onClose={() => setGroupFormOpen(false)}
          onSaved={() => {
            setTab('mine')
            reload()
          }}
        />
      ) : null}
      <ReportDialog
        ctx={ctx}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onDone={setNotice}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Group page                                                          */
/* ------------------------------------------------------------------ */

export function RealGroup({ groupId }: { groupId: string }) {
  const ctx = useCtx()
  const [group, setGroup] = useState<CommunityGroupListRow | null>(null)
  const [memberships, setMemberships] = useState<GroupMembership[]>([])
  const [posts, setPosts] = useState<CommunityPostSearchRow[]>([])
  const [subjects, setSubjects] = useState<AcademicSubject[]>([])
  const [profiles, setProfiles] = useState<Map<string, PublicProfile>>(
    new Map(),
  )
  const [memberProfiles, setMemberProfiles] = useState<
    Map<string, PublicProfile>
  >(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [tab, setTab] = useState<'discussion' | 'members'>('discussion')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [selected, setSelected] =
    useState<CommunityPostSearchRow | null>(null)
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTargetType
    id: string
  } | null>(null)
  const [inviteQuery, setInviteQuery] = useState('')
  const [inviteResults, setInviteResults] = useState<PublicProfile[]>([])
  const [busy, setBusy] = useState(false)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editVisibility, setEditVisibility] =
    useState<CommunityGroupListRow['visibility']>('public')

  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      const [groupResult, membershipsResult, postsResult, subjectsResult] =
        await Promise.all([
          getCommunityGroup(groupId, ctx.userId),
          listGroupMemberships(groupId),
          searchCommunityPosts({ groupId, limit: COMMUNITY_PAGE_SIZE }),
          listSubjects(),
        ])
      if (cancelled) return
      setLoading(false)
      if (groupResult.error) {
        setError(true)
        return
      }
      setError(false)
      setGroup(groupResult.data)
      setMemberships(membershipsResult.data ?? [])
      setPosts(postsResult.data?.posts ?? [])
      setSubjects(subjectsResult.data ?? [])
      if (groupResult.data) {
        setEditName(groupResult.data.name)
        setEditDescription(groupResult.data.description ?? '')
        setEditVisibility(groupResult.data.visibility)
      }
      const resolved = await resolveAuthorProfiles(
        postsResult.data?.posts ?? [],
      )
      if (!cancelled && resolved.data) setProfiles(resolved.data)
      const members = await resolveAuthorProfiles(
        (membershipsResult.data ?? []).map((membership) => ({
          author_id: membership.user_id,
          anonymous: false,
        })),
      )
      if (!cancelled && members.data) setMemberProfiles(members.data)
    })()
    return () => {
      cancelled = true
    }
  }, [ctx.userId, groupId, reloadKey])

  if (!ctx.userId) return <LoginRequired ctx={ctx} />
  if (loading) return <DemoLoading variant="real" />
  if (error) {
    return <DemoError variant="real" onRetry={() => setReloadKey((key) => key + 1)} />
  }
  if (!group) {
    return (
      <DemoEmpty
        title={ctx.copy.groupNotFoundTitle}
        description={ctx.copy.groupNotFoundText}
      />
    )
  }

  const reload = () => setReloadKey((key) => key + 1)
  const membership = group.my_status
    ? { status: group.my_status, role: group.my_role ?? ('member' as const) }
    : null
  const manager = isActiveManager(membership)
  const member = isActiveMember(membership)
  const archived = isGroupArchived(group)
  const activeMembers = memberships.filter(
    (item) => item.status === 'active',
  )
  const pending = memberships.filter((item) => item.status === 'pending')
  const managerCount = activeMembers.filter(
    (item) => item.role === 'manager',
  ).length
  const soleManager = manager && managerCount <= 1

  const act = async (action: () => Promise<{ error: string | null }>) => {
    setBusy(true)
    const result = await action()
    setBusy(false)
    if (result.error) {
      setNotice(errorText(ctx.copy, result.error))
      return
    }
    reload()
  }

  if (selected) {
    return (
      <div>
        {notice ? (
          <p
            role="status"
            className="mb-4 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm font-semibold text-campus-navy"
          >
            {notice}
          </p>
        ) : null}
        <ThreadView
          ctx={ctx}
          post={selected}
          group={group}
          subjects={subjects}
          groups={[group]}
          onBack={() => setSelected(null)}
          onChanged={reload}
          onReport={setReportTarget}
          onNotice={setNotice}
        />
        <ReportDialog
          ctx={ctx}
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onDone={setNotice}
        />
      </div>
    )
  }

  return (
    <div>
      {notice ? (
        <p
          role="status"
          className="mb-4 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm font-semibold text-campus-navy"
        >
          {notice}
        </p>
      ) : null}
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{ctx.copy.groupTypes[group.type]}</Badge>
          <Badge tone="neutral">
            {ctx.copy.visibilities[group.visibility]}
          </Badge>
          {archived ? (
            <Badge tone="neutral">{ctx.copy.archivedBadge}</Badge>
          ) : null}
          {membershipBadge(ctx, group)}
        </div>
        <h2 className="mt-3 text-2xl font-bold text-campus-navy">
          {group.name}
        </h2>
        {group.description ? (
          <p className="mt-1 text-sm leading-6 text-campus-navy/65">
            {group.description}
          </p>
        ) : null}
        {group.type === 'teacher_only' ? (
          <p className="mt-1 text-xs font-semibold text-campus-navy/55">
            {ctx.copy.teacherOnlyNote}
          </p>
        ) : null}
        {group.type === 'teacher_official' ? (
          <p className="mt-1 text-xs font-semibold text-campus-navy/55">
            {ctx.copy.officialNote}
          </p>
        ) : null}
        {archived ? (
          <p
            role="note"
            className="mt-3 rounded-xl bg-campus-navy/5 px-4 py-2 text-sm font-semibold text-campus-navy/70"
          >
            {ctx.copy.archivedReadOnly}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-campus-navy/55">
          {ctx.copy.membersCount.replace(
            '{count}',
            String(activeMembers.length),
          )}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {canPostInGroup(group, membership, ctx.role) ? (
            <Button onClick={() => setEditorOpen(true)}>
              {ctx.copy.newPost}
            </Button>
          ) : null}
          {!archived && group.my_status === null &&
          group.visibility !== 'invite' ? (
            <Button
              disabled={busy}
              onClick={() =>
                void act(() => joinOrRequestGroup(group, ctx.userId!))
              }
            >
              {group.visibility === 'public'
                ? ctx.copy.join
                : ctx.copy.requestJoin}
            </Button>
          ) : null}
          {!archived && group.my_status === 'invited' ? (
            <>
              <Button
                disabled={busy}
                onClick={() =>
                  void act(() =>
                    acceptGroupInvitation(group.id, ctx.userId!),
                  )
                }
              >
                {ctx.copy.acceptInvitation}
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void act(() =>
                    declineGroupInvitation(group.id, ctx.userId!),
                  )
                }
              >
                {ctx.copy.declineInvitation}
              </Button>
            </>
          ) : null}
          {!archived && group.my_status === 'pending' ? (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() =>
                void act(() => removeGroupMembership(group.id, ctx.userId!))
              }
            >
              {ctx.copy.withdrawRequest}
            </Button>
          ) : null}
          {!archived && group.my_status === 'rejected' &&
          group.visibility !== 'invite' ? (
            <Button
              disabled={busy}
              onClick={() =>
                void act(() => rejoinOrRequestGroup(group, ctx.userId!))
              }
            >
              {group.visibility === 'public'
                ? ctx.copy.join
                : ctx.copy.requestJoin}
            </Button>
          ) : null}
          {member ? (
            <Button
              variant="outline"
              disabled={busy || (soleManager && !archived)}
              onClick={() => {
                if (!window.confirm(ctx.copy.leaveGroupConfirm)) return
                void act(() => removeGroupMembership(group.id, ctx.userId!))
              }}
            >
              {ctx.copy.leaveGroup}
            </Button>
          ) : null}
          {manager && !archived ? (
            <>
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                {ctx.copy.editGroup}
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm(ctx.copy.archiveConfirm)) return
                  void act(() => archiveCommunityGroup(group.id))
                }}
              >
                {ctx.copy.archiveGroup}
              </Button>
            </>
          ) : null}
          {archived && ctx.canModerate ? (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => void act(() => unarchiveCommunityGroup(group.id))}
            >
              {ctx.copy.unarchiveGroup}
            </Button>
          ) : null}
        </div>
        {soleManager && member && !archived ? (
          <p role="note" className="mt-2 text-xs text-campus-navy/55">
            {ctx.copy.soleManagerNote}
          </p>
        ) : null}
        {!member && group.visibility === 'public' && !archived ? (
          <p role="note" className="mt-2 text-xs text-campus-navy/55">
            {ctx.copy.cannotPostNote}
          </p>
        ) : null}
      </Card>

      <div className="mt-6 flex gap-2">
        {(
          [
            ['discussion', ctx.copy.discussionTab],
            ['members', ctx.copy.membersTab],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              tab === value
                ? 'bg-campus-navy text-white'
                : 'border border-campus-navy/15 text-campus-navy hover:bg-campus-navy/5'
            }`}
          >
            {label}
            {value === 'members' && manager && pending.length > 0
              ? ` (${pending.length})`
              : ''}
          </button>
        ))}
      </div>

      {tab === 'discussion' ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {posts.length === 0 ? (
            <DemoEmpty
              title={ctx.copy.emptyFeedTitle}
              description={ctx.copy.emptyFeedText}
            />
          ) : (
            posts.map((post) => (
              <PostCard
                key={post.id}
                ctx={ctx}
                post={post}
                profiles={profiles}
                onOpen={setSelected}
                onChanged={reload}
                onReport={setReportTarget}
                onNotice={setNotice}
              />
            ))
          )}
        </div>
      ) : (
        <div className="mt-5 space-y-6">
          {manager && !archived ? (
            <section>
              <h3 className="text-base font-bold text-campus-navy">
                {ctx.copy.pendingRequestsTitle}
              </h3>
              {pending.length === 0 ? (
                <p className="mt-1 text-sm text-campus-navy/55">
                  {ctx.copy.noPendingRequests}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {pending.map((item) => {
                    const profile = memberProfiles.get(item.user_id)
                    return (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center gap-3 rounded-2xl border border-campus-navy/10 bg-campus-white px-4 py-3"
                      >
                        <span className="font-semibold text-campus-navy">
                          {profile?.fullName ?? ctx.copy.hiddenMember}
                        </span>
                        {profile ? (
                          <RoleBadge
                            copy={ctx.directory}
                            role={profile.role}
                          />
                        ) : null}
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            void act(() =>
                              approveGroupRequest(group.id, item.user_id),
                            )
                          }
                        >
                          {ctx.copy.approve}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            void act(() =>
                              rejectGroupRequest(group.id, item.user_id),
                            )
                          }
                        >
                          {ctx.copy.refuse}
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              )}
              <div className="mt-6">
                <h3 className="text-base font-bold text-campus-navy">
                  {ctx.copy.inviteTitle}
                </h3>
                <p className="mt-1 text-xs text-campus-navy/55">
                  {ctx.copy.inviteNote}
                </p>
                <div className="mt-3 flex max-w-xl flex-wrap items-end gap-2">
                  <div className="min-w-56 flex-1">
                    <FormField
                      label={ctx.copy.inviteTitle}
                      type="search"
                      value={inviteQuery}
                      placeholder={ctx.copy.inviteSearchPlaceholder}
                      onChange={(event) =>
                        setInviteQuery(event.target.value)
                      }
                    />
                  </div>
                  <Button
                    variant="outline"
                    disabled={busy || inviteQuery.trim().length < 2}
                    onClick={() =>
                      void (async () => {
                        setBusy(true)
                        const result = await searchDirectory({
                          query: inviteQuery,
                          limit: 10,
                        })
                        setBusy(false)
                        if (result.error || !result.data) {
                          setNotice(
                            errorText(ctx.copy, result.error),
                          )
                          return
                        }
                        setInviteResults(result.data.profiles)
                      })()
                    }
                  >
                    {ctx.copy.groupsTab}
                  </Button>
                </div>
                <ul className="mt-3 space-y-2">
                  {inviteResults
                    .filter(
                      (profile) =>
                        !memberships.some(
                          (item) =>
                            item.user_id === profile.id &&
                            item.status !== 'rejected',
                        ),
                    )
                    .map((profile) => (
                      <li
                        key={profile.id}
                        className="flex flex-wrap items-center gap-3 rounded-2xl border border-campus-navy/10 bg-campus-white px-4 py-3"
                      >
                        <span className="font-semibold text-campus-navy">
                          {profile.fullName}
                        </span>
                        <RoleBadge
                          copy={ctx.directory}
                          role={profile.role}
                        />
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            void act(async () => {
                              const existing = memberships.find(
                                (item) => item.user_id === profile.id,
                              )
                              return existing
                                ? reinviteGroupMember(group.id, profile.id)
                                : inviteGroupMember(
                                    group.id,
                                    profile.id,
                                    ctx.userId!,
                                  )
                            })
                          }
                        >
                          {ctx.copy.inviteButton}
                        </Button>
                      </li>
                    ))}
                </ul>
              </div>
            </section>
          ) : null}
          <section>
            <h3 className="text-base font-bold text-campus-navy">
              {ctx.copy.membersTab} ({activeMembers.length})
            </h3>
            <ul className="mt-3 space-y-2">
              {memberships
                .filter(
                  (item) =>
                    item.status === 'active' ||
                    (manager &&
                      ['invited', 'banned'].includes(item.status)),
                )
                .map((item) => {
                  const profile = memberProfiles.get(item.user_id)
                  const isSelf = item.user_id === ctx.userId
                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center gap-3 rounded-2xl border border-campus-navy/10 bg-campus-white px-4 py-3"
                    >
                      <span className="font-semibold text-campus-navy">
                        {profile?.fullName ?? ctx.copy.hiddenMember}
                        {isSelf ? ` (${ctx.copy.you})` : ''}
                      </span>
                      {profile ? (
                        <RoleBadge
                          copy={ctx.directory}
                          role={profile.role}
                        />
                      ) : null}
                      {item.role === 'manager' &&
                      item.status === 'active' ? (
                        <Badge tone="teal">{ctx.copy.managerBadge}</Badge>
                      ) : null}
                      {item.status === 'invited' ? (
                        <Badge tone="accent">{ctx.copy.invitedBadge}</Badge>
                      ) : null}
                      {item.status === 'banned' ? (
                        <Badge tone="neutral">{ctx.copy.bannedBadge}</Badge>
                      ) : null}
                      {manager && !archived && !isSelf ? (
                        <span className="ms-auto flex flex-wrap gap-1">
                          {item.status === 'active' &&
                          item.role === 'member' ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() =>
                                void act(() =>
                                  promoteGroupManager(group.id, item.user_id),
                                )
                              }
                            >
                              {ctx.copy.promote}
                            </Button>
                          ) : null}
                          {item.status === 'active' &&
                          item.role === 'manager' ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() =>
                                void act(() =>
                                  demoteGroupManager(group.id, item.user_id),
                                )
                              }
                            >
                              {ctx.copy.demote}
                            </Button>
                          ) : null}
                          {item.status === 'active' &&
                          item.role === 'member' ? (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busy}
                                onClick={() =>
                                  void act(() =>
                                    removeGroupMembership(
                                      group.id,
                                      item.user_id,
                                    ),
                                  )
                                }
                              >
                                {ctx.copy.removeMember}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busy}
                                onClick={() =>
                                  void act(() =>
                                    banGroupMember(group.id, item.user_id),
                                  )
                                }
                              >
                                {ctx.copy.banMember}
                              </Button>
                            </>
                          ) : null}
                          {item.status === 'banned' ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() =>
                                void act(() =>
                                  unbanGroupMember(group.id, item.user_id),
                                )
                              }
                            >
                              {ctx.copy.unbanMember}
                            </Button>
                          ) : null}
                        </span>
                      ) : null}
                    </li>
                  )
                })}
            </ul>
          </section>
        </div>
      )}

      {editorOpen ? (
        <PostEditor
          ctx={ctx}
          groups={[group]}
          subjects={subjects}
          fixedGroupId={group.id}
          onClose={() => setEditorOpen(false)}
          onSaved={reload}
        />
      ) : null}
      {editOpen ? (
        <Modal
          open
          title={ctx.copy.editGroup}
          onClose={() => setEditOpen(false)}
          closeLabel={ctx.copy.cancel}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                {ctx.copy.cancel}
              </Button>
              <Button
                disabled={busy}
                onClick={() =>
                  void (async () => {
                    setBusy(true)
                    const result = await updateCommunityGroup(group.id, {
                      name: editName,
                      description: editDescription,
                      visibility: editVisibility,
                    })
                    setBusy(false)
                    if (result.error) {
                      setNotice(errorText(ctx.copy, result.error))
                      return
                    }
                    setEditOpen(false)
                    reload()
                  })()
                }
              >
                {ctx.copy.saveChanges}
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            <FormField
              label={ctx.copy.groupNameLabel}
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
            />
            <TextareaField
              label={ctx.copy.groupDescriptionLabel}
              value={editDescription}
              rows={3}
              onChange={(event) => setEditDescription(event.target.value)}
            />
            <SelectField
              label={ctx.copy.groupVisibilityLabel}
              value={editVisibility}
              onChange={(event) =>
                setEditVisibility(
                  event.target.value as CommunityGroupListRow['visibility'],
                )
              }
              options={(['public', 'request', 'invite'] as const).map(
                (value) => ({
                  value,
                  label: ctx.copy.visibilities[value],
                }),
              )}
            />
          </div>
        </Modal>
      ) : null}
      <ReportDialog
        ctx={ctx}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onDone={setNotice}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Moderation queue + audit                                            */
/* ------------------------------------------------------------------ */

function ModerationRow({
  ctx,
  report,
  onChanged,
  onNotice,
}: {
  ctx: Ctx
  report: ModerationQueueRow
  onChanged: () => void
  onNotice: (message: string) => void
}) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const targetLabel =
    report.target_type === 'post'
      ? ctx.copy.targetPost
      : report.target_type === 'comment'
        ? ctx.copy.targetComment
        : report.target_type === 'message'
          ? ctx.copy.targetMessage
          : ctx.copy.targetUser
  const decide = async (action: ModerationActionKind) => {
    setBusy(true)
    const result = await moderateContent({
      reportId: report.report_id,
      action,
      reason,
    })
    setBusy(false)
    if (result.error) {
      onNotice(errorText(ctx.copy, result.error))
      return
    }
    onNotice(ctx.copy.moderationDone)
    onChanged()
  }
  // Message reports (Lot E): keep / warn / remove the reported message
  // only — no hide/restore of a private message, no conversation access.
  const actions: ModerationActionKind[] =
    report.target_type === 'user'
      ? ['kept', 'warned']
      : report.target_type === 'message'
        ? ['kept', 'warned', 'removed']
        : ['kept', 'hidden', 'removed', 'restored', 'warned']
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">{targetLabel}</Badge>
        <Badge tone="neutral">
          {ctx.copy.reportCategories[report.category]}
        </Badge>
        {report.open_reports_count > 1 ? (
          <Badge tone="neutral">
            {ctx.copy.openReportsCount.replace(
              '{count}',
              String(report.open_reports_count),
            )}
          </Badge>
        ) : null}
        <span className="text-xs text-campus-navy/55">
          {formatDateTime(report.created_at, ctx.language)}
        </span>
      </div>
      {report.target_title ? (
        <h3 className="mt-3 font-bold text-campus-navy">
          {report.target_title}
        </h3>
      ) : null}
      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-campus-navy/75">
        {report.target_type === 'message'
          ? (report.snapshot_body ?? '')
          : (report.target_body ?? '')}
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-campus-navy/60">
        <span className="font-semibold text-campus-navy">
          {report.target_author_name ?? ctx.copy.hiddenMember}
        </span>
        {report.target_author_role ? (
          <RoleBadge
            copy={ctx.directory}
            role={report.target_author_role}
          />
        ) : null}
        {report.target_anonymous ? (
          <span>{ctx.copy.anonymousAuthorNote}</span>
        ) : null}
      </p>
      {report.target_type === 'message' ? (
        <p role="note" className="mt-1 text-xs text-campus-navy/55">
          {ctx.copy.messageSnapshotNote}
          {report.snapshot_attachment_count
            ? ` ${ctx.copy.messageSnapshotAttachments.replace(
                '{count}',
                String(report.snapshot_attachment_count),
              )}`
            : ''}
        </p>
      ) : null}
      <p className="mt-2 text-sm text-campus-navy/70">
        <span className="font-semibold">{ctx.copy.reportReasonLabel} : </span>
        {report.reason}
      </p>
      <p role="note" className="mt-1 text-xs text-campus-navy/55">
        {ctx.copy.reporterHidden}
      </p>
      {report.status === 'open' ? (
        <div className="mt-4 space-y-3">
          <TextareaField
            label={ctx.copy.moderationReasonLabel}
            value={reason}
            rows={2}
            onChange={(event) => setReason(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {actions.map((action) => (
              <Button
                key={action}
                size="sm"
                variant={action === 'kept' ? 'outline' : 'primary'}
                disabled={
                  busy || (action !== 'kept' && reason.trim().length < 3)
                }
                onClick={() => void decide(action)}
              >
                {ctx.copy.moderationActions[action]}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </Card>
  )
}

export function RealModeration() {
  const ctx = useCtx()
  const [openReports, setOpenReports] = useState<ModerationQueueRow[]>([])
  const [reviewedReports, setReviewedReports] = useState<
    ModerationQueueRow[]
  >([])
  const [audit, setAudit] = useState<ModerationAuditRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!ctx.userId || !ctx.canViewAudit) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      const [openResult, reviewedResult, auditResult] = await Promise.all([
        ctx.canModerate
          ? listModerationQueue('open')
          : Promise.resolve({ data: null, error: null }),
        ctx.canModerate
          ? listModerationQueue('reviewed')
          : Promise.resolve({ data: null, error: null }),
        listModerationAudit(),
      ])
      if (cancelled) return
      setLoading(false)
      if (openResult.error || auditResult.error) {
        setError(true)
        return
      }
      setError(false)
      setOpenReports(openResult.data?.reports ?? [])
      setReviewedReports(reviewedResult.data?.reports ?? [])
      setAudit(auditResult.data?.actions ?? [])
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.userId, ctx.canModerate, ctx.canViewAudit, reloadKey])

  if (!ctx.userId) return <LoginRequired ctx={ctx} />
  if (!ctx.canViewAudit) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm leading-7 text-campus-navy/70">
          {ctx.copy.moderationForbidden}
        </p>
      </Card>
    )
  }
  if (loading) return <DemoLoading variant="real" />
  if (error) {
    return <DemoError variant="real" onRetry={() => setReloadKey((key) => key + 1)} />
  }
  const reload = () => setReloadKey((key) => key + 1)

  return (
    <div>
      {notice ? (
        <p
          role="status"
          className="mb-4 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-sm font-semibold text-campus-navy"
        >
          {notice}
        </p>
      ) : null}
      {ctx.canModerate ? (
        <>
          <h2 className="text-lg font-bold text-campus-navy">
            {ctx.copy.moderationQueueTitle} ({openReports.length})
          </h2>
          <div className="mt-4 grid gap-4">
            {openReports.length === 0 ? (
              <DemoEmpty
                title={ctx.copy.moderationQueueTitle}
                description={ctx.copy.moderationQueueEmpty}
              />
            ) : (
              openReports.map((report) => (
                <ModerationRow
                  key={report.report_id}
                  ctx={ctx}
                  report={report}
                  onChanged={reload}
                  onNotice={setNotice}
                />
              ))
            )}
          </div>
          {reviewedReports.length > 0 ? (
            <>
              <h2 className="mt-8 text-lg font-bold text-campus-navy">
                {ctx.copy.moderationReviewedTitle}
              </h2>
              <div className="mt-4 grid gap-4">
                {reviewedReports.map((report) => (
                  <ModerationRow
                    key={report.report_id}
                    ctx={ctx}
                    report={report}
                    onChanged={reload}
                    onNotice={setNotice}
                  />
                ))}
              </div>
            </>
          ) : null}
        </>
      ) : null}
      <h2 className="mt-8 text-lg font-bold text-campus-navy">
        {ctx.copy.auditTitle}
      </h2>
      {audit.length === 0 ? (
        <p className="mt-2 text-sm text-campus-navy/55">
          {ctx.copy.auditEmpty}
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {audit.map((action) => (
            <li
              key={action.id}
              className="rounded-2xl border border-campus-navy/10 bg-campus-white px-4 py-3 text-sm"
            >
              <span className="flex flex-wrap items-center gap-2">
                <Badge tone="navy">
                  {ctx.copy.moderationActions[action.action]}
                </Badge>
                <span className="font-semibold text-campus-navy">
                  {action.actor_name ?? ctx.copy.hiddenMember}
                </span>
                {action.actor_role ? (
                  <RoleBadge
                    copy={ctx.directory}
                    role={action.actor_role}
                  />
                ) : null}
                <span className="text-xs text-campus-navy/55">
                  {formatDateTime(action.created_at, ctx.language)}
                </span>
              </span>
              <span className="mt-1 block text-campus-navy/70">
                {action.target_type === 'post'
                  ? ctx.copy.targetPost
                  : action.target_type === 'comment'
                    ? ctx.copy.targetComment
                    : action.target_type === 'message'
                      ? ctx.copy.targetMessage
                      : ctx.copy.targetUser}
                {' · '}
                {action.target_author_name ?? ctx.copy.hiddenMember}
                {action.reason ? ` · ${action.reason}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Dashboard widget (real mode)                                        */
/* ------------------------------------------------------------------ */

export function RecentDiscussionsReal() {
  const ctx = useCtx()
  const [posts, setPosts] = useState<CommunityPostSearchRow[]>([])
  const [profiles, setProfiles] = useState<Map<string, PublicProfile>>(
    new Map(),
  )

  useEffect(() => {
    if (!ctx.userId) return
    let cancelled = false
    void searchCommunityPosts({ limit: 3 }).then(async (result) => {
      if (cancelled || !result.data) return
      const visible = result.data.posts.filter(
        (post) => post.status === 'visible' && !post.deleted_at,
      )
      setPosts(visible)
      const resolved = await resolveAuthorProfiles(visible)
      if (!cancelled && resolved.data) setProfiles(resolved.data)
    })
    return () => {
      cancelled = true
    }
  }, [ctx.userId])

  return (
    <div>
      {posts.length === 0 ? (
        <p className="text-sm text-campus-navy/55">{ctx.copy.widgetEmpty}</p>
      ) : (
        <ul className="space-y-3">
          {posts.map((post) => {
            const display = authorDisplay(post, profiles, ctx.userId)
            return (
              <li key={post.id}>
                <Link
                  to={`/modules/community?post=${post.id}`}
                  className="block rounded-xl bg-campus-surface px-3.5 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-blue/5"
                >
                  {post.pinned ? `📌 ${post.title}` : post.title}
                  <span className="mt-0.5 block text-xs font-normal text-campus-navy/50">
                    {display.kind === 'anonymous'
                      ? ctx.copy.anonymousMember
                      : (display.name ?? ctx.copy.hiddenMember)}
                    {' · '}
                    {formatDateTime(post.created_at, ctx.language)}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <Link
        to="/modules/community"
        className="mt-3 inline-block text-sm font-semibold text-campus-blue hover:underline"
      >
        {ctx.copy.widgetOpen}
      </Link>
    </div>
  )
}

export type { UserRole }
