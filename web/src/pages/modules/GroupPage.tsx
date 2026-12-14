import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { CheckboxField, SelectField, TextareaField } from '../../components/demo/Fields'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { createId, formatDate } from '../../features/demo/utils'
import {
  canViewGroup,
  checkPostRateLimit,
  demoDirectoryPeople,
  findDuplicatePost,
  groupActiveMemberships,
  groupMemberCount,
  groupPendingRequests,
  groupPostStats,
  isAuthorBlockedForViewer,
  isGroupArchived,
  isGroupManager,
  isGroupDiscoverable,
  isGroupMember,
  isSoleManager,
  lookupDemoProfile,
} from '../../features/demo/groups'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import {
  canAccessConversation,
  recipientEligibility,
} from '../../features/demo/messaging'
import type { MessagingData } from '../../features/demo/messaging'
import { notifyLocal } from '../../features/demo/notifications'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type {
  CommunityComment,
  CommunityGroup,
  CommunityPost,
  PostReactionKind,
  ReportReason,
  ReportTargetType,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { communityCopy } from '../../features/connection/communityCopy'
import { RealGroup } from '../../features/connection/RealCommunity'
import { RealPage } from '../../features/connection/RealPage'

/**
 * Lot 3 (L3.1/L3.2/L3.3) — Group page: banner, Discussion / Members
 * tabs, « Autres groupes » sidebar.
 *
 * Access rule (foundation): a restricted group (`request` / `invite`)
 * is visible only to its active members — the demo admin is NOT an
 * exception (moderation goes through the report queue, L3.5, never
 * through group access). A non-member sees a polite refusal with the
 * join/request action when one exists; a restricted post title never
 * leaks (0 post listed, 0 title shown).
 *
 * Discussion behaviour (comments, threaded replies, reactions, Q&A,
 * reporting, pinning, favourites, edit/delete of one's own content)
 * mirrors CommunityPage exactly — same rules, same guards (D14:
 * seeded ownerless content stays read-only; only the author manages
 * their own post/comment). The code is an adapted copy, not a shared
 * component: extracting the Lot 2 detail view into a shared
 * component would have meant refactoring CommunityPage itself, with
 * a regression risk on the validated Lot 2 behaviour. Both pages
 * keep ONE post-creation call site each, so the L3.5/L3.6 guards
 * (rate limit, duplicate) can decorate them without touching the
 * other page.
 *
 * Archived groups (L3.3) are read-only: no post form, no comment /
 * reply form, no reaction, no edit/delete — the content stays
 * readable. L3.5 decision: REPORTING stays possible in an archived
 * group (safety beats read-only); publishing/commenting stays
 * blocked. L3.5/L3.6: removed content renders as a « Supprimé par
 * la modération » placeholder, hidden content is admin-only, posts
 * by authors the viewer blocked are invisible to the viewer
 * (seeded ownerless content is never hidden by a block, D14), and
 * post creation is rate-limited (5 posts / 10 min, Q3) with a
 * duplicate warning — same guards as CommunityPage.handleSave.
 */

interface GroupPostDraft {
  title: string
  body: string
  anonymous: boolean
  kind: 'discussion' | 'question'
}

const emptyDraft: GroupPostDraft = {
  title: '',
  body: '',
  anonymous: false,
  kind: 'discussion',
}

/**
 * Liked post ids survive a refresh — SAME key as CommunityPage, so a
 * like toggled here is remembered there and vice-versa.
 */
const LIKED_POSTS_KEY = 'fst-campus-demo-liked-posts-v1'

function loadLikedPostIds(): ReadonlySet<string> {
  try {
    const raw = localStorage.getItem(LIKED_POSTS_KEY)
    if (!raw) return new Set()
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed)
      ? new Set(parsed.filter((entry): entry is string => typeof entry === 'string'))
      : new Set()
  } catch {
    return new Set()
  }
}

const REACTION_EMOJI: Record<PostReactionKind, string> = {
  like: '👍',
  love: '❤️',
  idea: '💡',
  thanks: '🙏',
}

const REACTION_ORDER: PostReactionKind[] = ['like', 'love', 'idea', 'thanks']

const GROUP_TYPE_ICON: Record<string, string> = {
  class: '🎓',
  specialty: '🧪',
  level: '📶',
  subject: '📚',
  revision: '📝',
  exam_revision: '📅',
  teacher_official: '📢',
}

function DemoGroupPage() {
  const { id } = useParams<{ id: string }>()
  const { language, copy } = useDemoCopy()
  const {
    displayName,
    sessionProfileId,
    isLoggedIn,
    isOwnAuthorId,
    isDemoAdmin,
    canModerate,
    role,
  } = useDemoIdentity()
  const groups = useDemoCollection('communityGroups')
  const memberships = useDemoCollection('groupMemberships')
  const posts = useDemoCollection('communityPosts')
  const comments = useDemoCollection('communityComments')
  const reactions = useDemoCollection('postReactions')
  const reports = useDemoCollection('communityReports')
  const moderation = useDemoCollection('moderationActions')
  const subjects = useDemoCollection('subjects')
  const blocks = useDemoCollection('userBlocks')
  // Lot 4 (L4.2) : conversation de groupe liée, si elle existe et si
  // la session y participe (jamais de contenu pour un non-participant).
  const conversations = useDemoCollection('conversations')
  const conversationParticipants = useDemoCollection(
    'conversationParticipants',
  )
  const privacy = useDemoCollection('privacySettings')
  const favourites = useFavourites()

  const group = groups.items.find((item) => item.id === id) ?? null
  const archived = group !== null && isGroupArchived(group)
  const canWrite = isLoggedIn && displayName !== null
  // Archived = read-only: no new content of any kind.
  const canWriteInGroup = canWrite && !archived

  const myMembership =
    group !== null && sessionProfileId !== null
      ? memberships.items.find(
          (row) => row.groupId === group.id && row.userId === sessionProfileId,
        )
      : undefined
  const isMember =
    group !== null &&
    isGroupMember(memberships.items, group.id, sessionProfileId ?? '')
  const isManager =
    group !== null &&
    isGroupManager(memberships.items, group.id, sessionProfileId ?? '')
  const canView =
    group !== null &&
    canViewGroup(group, memberships.items, sessionProfileId)

  const [tab, setTab] = useState<'discussion' | 'members'>('discussion')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // L3.7 deep link (`?post=<id>` from a notification): derived
  // below once the collections load; `dismissedDeepLinkId` records
  // the user going back to the list so the link does not reopen.
  const [searchParams] = useSearchParams()
  const deepLinkPostId = searchParams.get('post')
  const [dismissedDeepLinkId, setDismissedDeepLinkId] = useState<
    string | null
  >(null)
  const [likedIds, setLikedIds] = useState<ReadonlySet<string>>(loadLikedPostIds)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<CommunityPost | null>(null)
  const [draft, setDraft] = useState<GroupPostDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<CommunityPost | null>(null)
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)
  const [commentBody, setCommentBody] = useState('')
  const [commentError, setCommentError] = useState('')
  const [saved, setSaved] = useState(false)
  const [replyToId, setReplyToId] = useState<string | null>(null)
  const [replyBody, setReplyBody] = useState('')
  const [replyError, setReplyError] = useState('')
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingCommentBody, setEditingCommentBody] = useState('')
  const [editCommentError, setEditCommentError] = useState('')
  const [reporting, setReporting] = useState<{
    targetType: ReportTargetType
    targetId: string
  } | null>(null)
  const [reportReason, setReportReason] = useState<ReportReason>('spam')
  const [reportDetail, setReportDetail] = useState('')
  const [reportNotice, setReportNotice] = useState('')
  const [memberNotice, setMemberNotice] = useState('')
  // L3.6 anti-spam: duplicate warning pending confirmation.
  const [duplicatePending, setDuplicatePending] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [archiving, setArchiving] = useState(false)

  // L3.4 — discoverability vs post access: a `request` group's name
  // is discoverable (so the request flow is reachable) but its posts
  // stay member-only; an `invite` group's name never reaches a
  // non-member, tab title included (fail-closed).
  const discoverable =
    group !== null &&
    isGroupDiscoverable(group, memberships.items, sessionProfileId)
  usePageTitle(group && discoverable ? group.name : copy.groups.title)

  const loading =
    groups.loading ||
    memberships.loading ||
    posts.loading ||
    comments.loading ||
    favourites.loading ||
    reactions.loading ||
    reports.loading ||
    moderation.loading ||
    blocks.loading ||
    subjects.loading ||
    conversations.loading ||
    conversationParticipants.loading ||
    privacy.loading
  const error =
    groups.error ||
    memberships.error ||
    posts.error ||
    comments.error ||
    favourites.error ||
    reactions.error ||
    reports.error ||
    moderation.error ||
    blocks.error ||
    subjects.error ||
    conversations.error ||
    conversationParticipants.error ||
    privacy.error
  const reload = () => {
    groups.reload()
    memberships.reload()
    posts.reload()
    comments.reload()
    favourites.reload()
    reactions.reload()
    reports.reload()
    moderation.reload()
    blocks.reload()
    subjects.reload()
    conversations.reload()
    conversationParticipants.reload()
    privacy.reload()
  }

  // Lot 4 (L4.2) : lien groupe Community ↔ conversation. La
  // conversation liée n'est proposée qu'à un membre actif du groupe
  // qui participe aussi à la conversation ; la création passe par
  // la page Messages (membres actifs éligibles pré-cochés, service
  // gardé qui revérifie appartenance, blocage et confidentialité).
  const messagingData: MessagingData = {
    conversations: conversations.items,
    conversationParticipants: conversationParticipants.items,
    messages: [],
    messageReads: [],
    privacySettings: privacy.items,
    groupMemberships: memberships.items,
    userBlocks: blocks.items,
    communityGroups: groups.items,
    communityReports: [],
  }
  const linkedConversation =
    group !== null && isMember
      ? (conversations.items.find(
          (conversation) =>
            conversation.communityGroupId === group.id &&
            canAccessConversation(
              messagingData,
              conversation.id,
              sessionProfileId,
            ),
        ) ?? null)
      : null
  const eligibleGroupMembers =
    group === null || sessionProfileId === null
      ? []
      : demoDirectoryPeople().filter(
          (person) =>
            person.id !== sessionProfileId &&
            isGroupMember(memberships.items, group.id, person.id) &&
            recipientEligibility(messagingData, sessionProfileId, person.id)
              .eligible,
        )

  /**
   * L3.5/L3.6 visibility (same as CommunityPage): hidden_pending is
   * admin-only, removed stays as a placeholder for everyone, and
   * content by an author the viewer blocked is invisible to the
   * viewer (seeded ownerless content is never hidden by a block).
   */
  const isBlockedAuthor = (authorId: string | null | undefined) =>
    isAuthorBlockedForViewer(blocks.items, sessionProfileId, authorId)
  const canSeePost = (post: CommunityPost) =>
    !isBlockedAuthor(post.authorId) &&
    (post.status === undefined ||
      post.status === 'visible' ||
      post.status === 'removed' ||
      isDemoAdmin)
  const canSeeComment = (comment: CommunityComment) =>
    !isBlockedAuthor(comment.authorId) &&
    (comment.status === undefined ||
      comment.status === 'visible' ||
      comment.status === 'removed' ||
      isDemoAdmin)

  const canManagePost = (post: CommunityPost) =>
    isOwnAuthorId(post.authorId)
  const canManageComment = (comment: CommunityComment) =>
    isOwnAuthorId(comment.authorId)

  // L3.7 deep link: `?post=<id>` (from a notification) opens the
  // post detail ONLY if the post belongs to this group, the group
  // is viewable by this visitor (`canView`) and the post itself is
  // visible (moderation status + blocking, `canSeePost`). Otherwise
  // an honest « contenu indisponible » notice — or, for a restricted
  // group, the existing access-denied screen — with zero title
  // leaked. Derived at render (no effect): while collections load,
  // nothing opens.
  const deepLinkReady =
    deepLinkPostId !== null &&
    dismissedDeepLinkId !== deepLinkPostId &&
    !loading
  const deepLinkPost =
    deepLinkReady && group !== null
      ? posts.items.find(
          (item) => item.id === deepLinkPostId && item.groupId === group.id,
        )
      : undefined
  const deepLinkVisible =
    deepLinkPost !== undefined && canView && canSeePost(deepLinkPost)
  const deepLinkUnavailable =
    deepLinkReady && !deepLinkVisible && selectedId === null
  const effectiveSelectedId =
    selectedId ?? (deepLinkVisible ? deepLinkPostId : null)
  // A deep link lands on the Discussion tab even if Members was open.
  const effectiveTab =
    deepLinkVisible && selectedId === null ? 'discussion' : tab
  const selected =
    group === null
      ? null
      : posts.items.find(
          (item) =>
            item.id === effectiveSelectedId && item.groupId === group.id,
        ) ?? null

  const groupPosts = useMemo(() => {
    if (group === null) return []
    const list = posts.items
      .filter((item) => item.groupId === group.id && canSeePost(item))
      .sort((left, right) => {
        if ((right.pinned ?? false) !== (left.pinned ?? false))
          return Number(right.pinned ?? false) - Number(left.pinned ?? false)
        return right.createdAt.localeCompare(left.createdAt)
      })
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts.items, blocks.items, group, isDemoAdmin, sessionProfileId])

  const otherGroups = useMemo(
    () =>
      group === null
        ? []
        : groups.items.filter(
            (item) =>
              item.id !== group.id &&
              isGroupDiscoverable(item, memberships.items, sessionProfileId),
          ),
    [groups.items, memberships.items, sessionProfileId, group],
  )

  const activeMembers = useMemo(
    () =>
      group === null
        ? []
        : groupActiveMemberships(memberships.items, group.id).sort(
            (left, right) => {
              if (left.role !== right.role)
                return left.role === 'manager' ? -1 : 1
              return left.createdAt.localeCompare(right.createdAt)
            },
          ),
    [memberships.items, group],
  )
  const pendingRequests = useMemo(
    () =>
      group === null
        ? []
        : groupPendingRequests(memberships.items, group.id),
    [memberships.items, group],
  )
  const memberCount =
    group === null ? 0 : groupMemberCount(memberships.items, group.id)
  const stats =
    group === null
      ? { count: 0, latestAt: null }
      : groupPostStats(
          posts.items.filter((post) => !isBlockedAuthor(post.authorId)),
          group.id,
        )
  const subjectLabel = (subjectId?: string) => {
    const subject = subjects.items.find((item) => item.id === subjectId)
    if (!subject) return ''
    return `${subject.code} — ${subject.name[language] ?? subject.name.fr}`
  }
  const creatorProfile =
    group === null ? null : lookupDemoProfile(group.createdBy)
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const endsPassed =
    group !== null && group.endsAt ? group.endsAt < today : false
  // L3.3 — decision: the archive button is offered to the manager of
  // an `exam_revision` group once its end date has passed (or at any
  // time when no end date is set), with confirmation. Other group
  // types have no archive flow in this lot.
  const canProposeArchive =
    group !== null &&
    isManager &&
    group.type === 'exam_revision' &&
    !archived &&
    (group.endsAt === undefined ||
      group.endsAt === null ||
      endsPassed)

  const displayAuthor = (item: CommunityPost) =>
    item.anonymous ? copy.community.anonymousLabel : item.author

  const roleBadge = (
    item: { anonymous?: boolean; authorRole?: string | null },
    anonymous = false,
  ) => {
    if (anonymous || !item.authorRole) return null
    const label =
      copy.community.roles[
        item.authorRole as 'student' | 'teacher' | 'admin'
      ]
    if (!label) return null
    const tone =
      item.authorRole === 'teacher'
        ? 'teal'
        : item.authorRole === 'admin'
          ? 'accent'
          : 'blue'
    return <Badge tone={tone}>{label}</Badge>
  }

  const memberName = (userId: string) =>
    lookupDemoProfile(userId)?.name ?? copy.groups.unknownMember
  const memberRoleLabel = (userId: string) => {
    const profile = lookupDemoProfile(userId)
    return profile ? copy.community.roles[profile.role] : null
  }

  // --- Local notification producers (Lot 3, L3.7) ------------------------
  // Same rules as CommunityPage: single writer (`notifyLocal`), no
  // self-notification, no cross-block notification (both directions),
  // disabled preference = silence, generic wording in the actor's
  // language, never private content. Seeded ownerless content has
  // no authorId, so nobody is notified for it (D14).
  const notifyPostAuthor = async (
    post: CommunityPost,
    type: 'community_reply' | 'community_reaction',
    title: string,
    body: string,
  ) => {
    await notifyLocal({
      userId: post.authorId,
      type,
      title,
      body,
      targetType: 'post',
      targetId: post.id,
      actorId: sessionProfileId,
      blocks: blocks.items,
    })
  }

  /** New post in this group → every active member except the author. */
  const notifyGroupMembers = async (
    targetGroup: CommunityGroup,
    postId: string,
  ) => {
    const recipientIds = [
      ...new Set(
        groupActiveMemberships(memberships.items, targetGroup.id).map(
          (row) => row.userId,
        ),
      ),
    ]
    await Promise.all(
      recipientIds.map((userId) =>
        notifyLocal({
          userId,
          type: 'group_post',
          // The recipient is a member: the group name is visible to
          // them. The post title is never included.
          title: copy.notifications.producer.groupPostTitle.replace(
            '{group}',
            targetGroup.name,
          ),
          body: copy.notifications.producer.groupPostBody,
          targetType: 'post',
          targetId: postId,
          actorId: sessionProfileId,
          blocks: blocks.items,
        }),
      ),
    )
  }

  // --- Membership actions (L3.2) ------------------------------------------
  const handleJoinGroup = async () => {
    if (!canWrite || sessionProfileId === null || group === null) return
    if (myMembership) return
    if (group.visibility === 'invite') return
    await memberships.create({
      id: createId('gm'),
      groupId: group.id,
      userId: sessionProfileId,
      role: 'member',
      status: group.visibility === 'public' ? 'active' : 'pending',
      createdAt: today,
    })
    setMemberNotice(
      group.visibility === 'public'
        ? copy.groups.joined
        : copy.groups.joinRequested,
    )
  }

  const handleWithdrawRequest = async () => {
    if (myMembership?.status !== 'pending') return
    await memberships.remove(myMembership.id)
    setMemberNotice(copy.groups.leftGroup)
  }

  const handleAcceptInvitation = async () => {
    if (myMembership?.status !== 'invited') return
    await memberships.update(myMembership.id, { status: 'active' })
    setMemberNotice(copy.groups.invitationAccepted)
  }

  const handleApproveRequest = async (membershipId: string) => {
    if (!isManager || group === null) return
    const row = memberships.items.find((item) => item.id === membershipId)
    await memberships.update(membershipId, { status: 'active' })
    // L3.7: the requester is notified, with a deep link to the group
    // they can now open.
    if (row) {
      await notifyLocal({
        userId: row.userId,
        type: 'group_membership',
        title: copy.notifications.producer.groupApprovedTitle,
        body: copy.notifications.producer.groupApprovedBody.replace(
          '{group}',
          group.name,
        ),
        targetType: 'group',
        targetId: group.id,
        actorId: sessionProfileId,
        blocks: blocks.items,
      })
    }
    setMemberNotice(copy.groups.requestApproved)
  }

  const handleRefuseRequest = async (membershipId: string) => {
    if (!isManager || group === null) return
    const row = memberships.items.find((item) => item.id === membershipId)
    await memberships.remove(membershipId)
    // L3.7: the requester is notified; the link goes to Community
    // (they have no access to the group to open).
    if (row) {
      await notifyLocal({
        userId: row.userId,
        type: 'group_membership',
        title: copy.notifications.producer.groupRefusedTitle,
        body: copy.notifications.producer.groupRefusedBody.replace(
          '{group}',
          group.name,
        ),
        targetType: 'community',
        actorId: sessionProfileId,
        blocks: blocks.items,
      })
    }
    setMemberNotice(copy.groups.requestRefused)
  }

  /**
   * L3.4 — manager designation (closes the sole-manager dead end):
   * a manager promotes an active member to manager, and may demote
   * another manager back to member — never the last manager, never
   * themselves (leaving is the self path, with its own guard).
   */
  const handlePromoteManager = async (membershipId: string) => {
    if (!isManager || archived) return
    const row = memberships.items.find((item) => item.id === membershipId)
    if (!row || row.status !== 'active' || row.role !== 'member') return
    await memberships.update(membershipId, { role: 'manager' })
    setMemberNotice(copy.groups.promotedManager)
  }

  const handleDemoteManager = async (membershipId: string) => {
    if (!isManager || archived || group === null || sessionProfileId === null)
      return
    const row = memberships.items.find((item) => item.id === membershipId)
    if (!row || row.status !== 'active' || row.role !== 'manager') return
    if (row.userId === sessionProfileId) return
    if (isSoleManager(memberships.items, group.id, row.userId)) {
      setMemberNotice(copy.groups.soleManagerDemote)
      return
    }
    await memberships.update(membershipId, { role: 'member' })
    setMemberNotice(copy.groups.demotedManager)
  }

  /** Remove a member (manager only). Removing oneself follows the
   * leave rule: impossible when sole manager. */
  const handleRemoveMember = async (membershipId: string) => {
    if (!isManager || group === null || sessionProfileId === null) return
    const row = memberships.items.find((item) => item.id === membershipId)
    if (!row) return
    if (
      row.userId === sessionProfileId &&
      isSoleManager(memberships.items, group.id, sessionProfileId)
    ) {
      setMemberNotice(copy.groups.soleManagerLeave)
      return
    }
    await memberships.remove(membershipId)
    setMemberNotice(copy.groups.memberRemoved)
  }

  const handleLeave = async () => {
    if (!myMembership || group === null || sessionProfileId === null) return
    if (isSoleManager(memberships.items, group.id, sessionProfileId)) {
      setMemberNotice(copy.groups.soleManagerLeave)
      setLeaving(false)
      return
    }
    await memberships.remove(myMembership.id)
    setLeaving(false)
    setMemberNotice(copy.groups.leftGroup)
  }

  const handleArchive = async () => {
    if (!canProposeArchive || group === null) return
    await groups.update(group.id, {
      archivedAt: new Date().toISOString(),
    })
    setArchiving(false)
    setMemberNotice(copy.groups.archiveDone)
  }

  // --- Reactions (Lot 2, L2.3 — same rules as CommunityPage) --------------
  const myReactionRow = (postId: string) =>
    sessionProfileId === null
      ? undefined
      : reactions.items.find(
          (row) => row.postId === postId && row.authorId === sessionProfileId,
        )

  const myReaction = (postId: string): PostReactionKind | null => {
    const row = myReactionRow(postId)
    if (row) return row.reaction
    return likedIds.has(postId) ? 'like' : null
  }

  const reactionCount = (post: CommunityPost, kind: PostReactionKind) => {
    if (kind === 'like') return post.likes
    return reactions.items.filter(
      (row) => row.postId === post.id && row.reaction === kind,
    ).length
  }

  const setLegacyLike = (post: CommunityPost, liked: boolean) => {
    const next = new Set(likedIds)
    if (liked) next.add(post.id)
    else next.delete(post.id)
    setLikedIds(next)
    try {
      localStorage.setItem(LIKED_POSTS_KEY, JSON.stringify([...next]))
    } catch {
      // Storage unavailable: the like count below still persists in
      // the demo store, only the toggle memory is lost.
    }
    void posts.update(post.id, {
      likes: Math.max(0, post.likes + (liked ? 1 : -1)),
    })
  }

  const setReaction = async (post: CommunityPost, kind: PostReactionKind) => {
    if (!canWriteInGroup || sessionProfileId === null) return
    const current = myReaction(post.id)
    const row = myReactionRow(post.id)
    if (current === kind) {
      if (kind === 'like') setLegacyLike(post, false)
      else if (row) await reactions.remove(row.id)
      return
    }
    if (row) await reactions.remove(row.id)
    if (likedIds.has(post.id)) setLegacyLike(post, false)
    if (kind === 'like') setLegacyLike(post, true)
    else
      await reactions.create({
        id: createId('react'),
        postId: post.id,
        authorId: sessionProfileId,
        reaction: kind,
        createdAt: today,
      })
    // L3.7: a reaction ADDED notifies the post author; removing one
    // never does, and switching kind does not re-notify.
    if (current === null) {
      await notifyPostAuthor(
        post,
        'community_reaction',
        copy.notifications.producer.reactionTitle,
        copy.notifications.producer.reactionBody,
      )
    }
  }

  const toggleLike = (item: CommunityPost) => {
    if (!canWriteInGroup) {
      // Visitors keep the legacy like toggle (no attribution, local
      // only) — but never inside an archived group (read-only).
      if (archived) return
      const liked = likedIds.has(item.id)
      setLegacyLike(item, !liked)
      return
    }
    void setReaction(item, 'like')
  }

  const forgetLiked = (postId: string) => {
    if (!likedIds.has(postId)) return
    const next = new Set(likedIds)
    next.delete(postId)
    setLikedIds(next)
    try {
      localStorage.setItem(LIKED_POSTS_KEY, JSON.stringify([...next]))
    } catch {
      // Storage unavailable: only the toggle memory is lost.
    }
  }

  // --- Posts in this group -------------------------------------------------
  // ONE creation call site on this page (same shape as
  // CommunityPage.handleSave): the L3.5/L3.6 guards (rate limit,
  // duplicate) will decorate this handler, not a second one.
  const openCreate = () => {
    if (!canWriteInGroup) return
    setEditing(null)
    setDraft(emptyDraft)
    setFormError('')
    setDuplicatePending(false)
    setEditorOpen(true)
  }

  const openEdit = (item: CommunityPost) => {
    if (!canManagePost(item)) return
    setEditing(item)
    setDraft({
      title: item.title,
      body: item.body,
      anonymous: item.anonymous,
      kind: item.kind ?? 'discussion',
    })
    setFormError('')
    setDuplicatePending(false)
    setEditorOpen(true)
  }

  const handleSave = async (confirmDuplicate = false) => {
    if (!canWriteInGroup || displayName === null || group === null) return
    if (editing && !canManagePost(editing)) return
    if (!draft.title.trim() || !draft.body.trim()) {
      setFormError(copy.common.required)
      return
    }
    // Defence in depth: posting in a group requires active
    // membership — the form is only offered to members, but the
    // handler refuses as well (a member who just left the group
    // cannot post from a stale form).
    if (!isMember) {
      setFormError(copy.groups.cannotPostInGroup)
      return
    }
    // L3.6 anti-spam, creation only (same guards as
    // CommunityPage.handleSave): rate limit 5 posts / 10 min with
    // polite refusal + delay, then duplicate warning with
    // « Publier quand même ». Comments are not rate-limited (Q3).
    if (!editing && sessionProfileId !== null) {
      const nowIso = new Date().toISOString()
      const rate = checkPostRateLimit(posts.items, sessionProfileId, nowIso)
      if (!rate.allowed) {
        setFormError(
          copy.groups.rateLimit.replace(
            '{minutes}',
            String(rate.retryAfterMinutes),
          ),
        )
        return
      }
      if (!confirmDuplicate) {
        const duplicate = findDuplicatePost(
          posts.items.filter((item) => item.authorId === sessionProfileId),
          draft.title,
          draft.body,
          nowIso,
        )
        if (duplicate) {
          setDuplicatePending(true)
          return
        }
      }
    }
    const payload = {
      title: draft.title.trim(),
      body: draft.body.trim(),
      group: group.name,
      groupId: group.id,
      anonymous: draft.anonymous,
      kind: draft.kind,
    }
    if (editing) await posts.update(editing.id, payload)
    else {
      const newPostId = createId('post')
      await posts.create({
        id: newPostId,
        ...payload,
        author: displayName,
        authorId: sessionProfileId,
        authorRole: role ?? null,
        // L3.6: full ISO timestamp so the anti-spam windows can be
        // computed; display sites slice(0, 10) before formatDate.
        createdAt: new Date().toISOString(),
        likes: 0,
      })
      // L3.7: a NEW post in this group notifies its active members
      // (never on edit).
      await notifyGroupMembers(group, newPostId)
    }
    setEditorOpen(false)
    setDuplicatePending(false)
    setSaved(true)
  }

  const handlePin = async (post: CommunityPost, pinned: boolean) => {
    if (!isDemoAdmin || sessionProfileId === null) return
    await posts.update(post.id, {
      pinned,
      pinnedBy: pinned ? sessionProfileId : null,
      pinnedAt: pinned ? today : null,
    })
    await moderation.create({
      id: createId('mod'),
      targetType: 'post',
      targetId: post.id,
      action: pinned ? 'pinned' : 'unpinned',
      actorId: sessionProfileId,
      reason:
        language === 'ar'
          ? 'تثبيت من مسؤول تجريبي'
          : 'Épinglé par l’administrateur démo',
      createdAt: new Date().toISOString(),
    })
  }

  // --- Comments (Lot 2, L2.1/L2.2 — same rules as CommunityPage) ----------
  const acceptedCommentFor = (postId: string) =>
    comments.items.find(
      (comment) =>
        comment.postId === postId &&
        comment.isAccepted &&
        !comment.deletedAt &&
        canSeeComment(comment) &&
        comment.status !== 'removed',
    ) ?? null

  const commentCountFor = (postId: string) =>
    comments.items.filter(
      (comment) =>
        comment.postId === postId &&
        !comment.deletedAt &&
        canSeeComment(comment),
    ).length

  const handleSendComment = async () => {
    if (!canWriteInGroup || !selected || displayName === null) return
    if (selected.status === 'removed' && !isDemoAdmin) return
    if (!commentBody.trim()) {
      setCommentError(copy.common.required)
      return
    }
    await comments.create({
      id: createId('cmt'),
      postId: selected.id,
      author: displayName,
      authorId: sessionProfileId,
      authorRole: role ?? null,
      body: commentBody.trim(),
      createdAt: today,
    })
    // L3.7: a top-level comment notifies the post author.
    await notifyPostAuthor(
      selected,
      'community_reply',
      copy.notifications.producer.replyToPostTitle,
      copy.notifications.producer.replyToPostBody,
    )
    setCommentBody('')
    setCommentError('')
    setSaved(true)
  }

  const topLevelIdOf = (comment: CommunityComment) =>
    comment.parentId ?? comment.id

  const handleSendReply = async (parent: CommunityComment) => {
    if (!canWriteInGroup || !selected || displayName === null) return
    if (parent.deletedAt) return
    if (selected.status === 'removed' && !isDemoAdmin) return
    if (!replyBody.trim()) {
      setReplyError(copy.common.required)
      return
    }
    await comments.create({
      id: createId('cmt'),
      postId: selected.id,
      parentId: topLevelIdOf(parent),
      author: displayName,
      authorId: sessionProfileId,
      authorRole: role ?? null,
      body: replyBody.trim(),
      createdAt: today,
    })
    // L3.7: a reply notifies the parent comment's author, and the
    // post author too when that is a different person — never the
    // same person twice, never oneself (notifyLocal guard).
    await notifyLocal({
      userId: parent.authorId,
      type: 'community_reply',
      title: copy.notifications.producer.replyToCommentTitle,
      body: copy.notifications.producer.replyToCommentBody,
      targetType: 'post',
      targetId: selected.id,
      actorId: sessionProfileId,
      blocks: blocks.items,
    })
    if (selected.authorId && selected.authorId !== parent.authorId) {
      await notifyPostAuthor(
        selected,
        'community_reply',
        copy.notifications.producer.replyToPostTitle,
        copy.notifications.producer.replyToPostBody,
      )
    }
    setReplyBody('')
    setReplyError('')
    setReplyToId(null)
    setSaved(true)
  }

  const handleSaveCommentEdit = async (comment: CommunityComment) => {
    if (!canManageComment(comment)) return
    if (!editingCommentBody.trim()) {
      setEditCommentError(copy.common.required)
      return
    }
    await comments.update(comment.id, {
      body: editingCommentBody.trim(),
      editedAt: today,
    })
    setEditingCommentId(null)
    setEditingCommentBody('')
    setEditCommentError('')
    setSaved(true)
  }

  const handleDeleteComment = async (comment: CommunityComment) => {
    if (!canManageComment(comment)) return
    await comments.update(comment.id, {
      deletedAt: today,
    })
    setDeletingCommentId(null)
  }

  const handleAccept = async (comment: CommunityComment) => {
    if (!selected || !isOwnAuthorId(selected.authorId)) return
    if (selected.kind !== 'question') return
    if (comment.deletedAt) return
    if (comment.parentId) return
    const previous = acceptedCommentFor(selected.id)
    if (previous && previous.id !== comment.id)
      await comments.update(previous.id, { isAccepted: false })
    await comments.update(comment.id, { isAccepted: true })
  }

  // --- Reporting (moderation lite, Lot 2; L3.5) ---------------------------
  // Decision: reporting stays possible in an ARCHIVED group — safety
  // beats read-only. Publishing/commenting stays blocked
  // (canWriteInGroup), reporting only needs a session (canWrite).
  const canReport = (item: { authorId?: string | null }) =>
    canWrite && !isOwnAuthorId(item.authorId)

  const handleReport = async () => {
    if (!reporting || sessionProfileId === null) return
    const already = reports.items.some(
      (row) =>
        row.targetType === reporting.targetType &&
        row.targetId === reporting.targetId &&
        row.reporterId === sessionProfileId &&
        row.status === 'open',
    )
    if (already) {
      setReportNotice(copy.community.reportAlreadyFiled)
      return
    }
    await reports.create({
      id: createId('rep'),
      targetType: reporting.targetType,
      targetId: reporting.targetId,
      reporterId: sessionProfileId,
      reason: reportReason,
      detail: reportDetail.trim() || undefined,
      status: 'open',
      createdAt: new Date().toISOString(),
    })
    setReporting(null)
    setReportDetail('')
    setReportNotice(copy.community.reportSent)
  }

  const selectedComments = useMemo(
    () =>
      comments.items
        .filter((item) => item.postId === effectiveSelectedId && canSeeComment(item))
        .sort((left, right) => {
          if ((right.isAccepted ?? false) !== (left.isAccepted ?? false))
            return Number(right.isAccepted ?? false) - Number(left.isAccepted ?? false)
          return left.createdAt.localeCompare(right.createdAt)
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [comments.items, blocks.items, effectiveSelectedId, isDemoAdmin, sessionProfileId],
  )

  const topLevelComments = useMemo(
    () =>
      selectedComments.filter(
        (item) => item.parentId === undefined || item.parentId === null,
      ),
    [selectedComments],
  )

  const repliesOf = (parentId: string) =>
    selectedComments.filter((item) => item.parentId === parentId)

  const reactionButtons = (post: CommunityPost) => (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label={copy.community.title}>
      {REACTION_ORDER.map((kind) => {
        const mine = myReaction(post.id) === kind
        const count = reactionCount(post, kind)
        const label = copy.community.reactions[kind]
        return (
          <button
            key={kind}
            type="button"
            onClick={() => {
              if (kind === 'like') toggleLike(post)
              else void setReaction(post, kind)
            }}
            disabled={
              archived || (!canWriteInGroup && kind !== 'like')
            }
            aria-pressed={mine}
            title={label}
            className={
              mine
                ? 'inline-flex items-center gap-1 rounded-full bg-campus-blue/10 px-2.5 py-1 text-xs font-bold text-campus-blue ring-1 ring-campus-blue/40'
                : 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-campus-navy/60 hover:bg-campus-navy/5'
            }
          >
            <span aria-hidden="true">{REACTION_EMOJI[kind]}</span>
            <span>{label}</span>
            <span>· {count}</span>
          </button>
        )
      })}
    </div>
  )

  const renderComment = (comment: CommunityComment, depth: 0 | 1) => {
    const deleted = Boolean(comment.deletedAt)
    const removedForReader = comment.status === 'removed' && !isDemoAdmin
    const hidden = comment.status !== undefined && comment.status !== 'visible'
    const accepted = comment.isAccepted === true && !deleted
    const replies = depth === 0 ? repliesOf(comment.id) : []
    return (
      <li
        key={comment.id}
        className={
          depth === 1
            ? 'ms-4 rounded-2xl border border-campus-navy/10 bg-campus-surface p-4 sm:ms-8'
            : accepted
              ? 'rounded-2xl border-2 border-campus-teal/50 bg-campus-teal/5 p-4'
              : 'rounded-2xl border border-campus-navy/10 bg-campus-white p-4'
        }
      >
        {deleted || removedForReader ? (
          <p className="text-sm italic text-campus-navy/45">
            {removedForReader
              ? copy.community.removedNote
              : copy.community.deletedComment}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-campus-navy">
                {isOwnAuthorId(comment.authorId)
                  ? copy.community.authorYou
                  : comment.author}
              </span>
              {roleBadge(comment)}
              {accepted ? (
                <Badge tone="teal">{copy.community.acceptedAnswer}</Badge>
              ) : null}
              {hidden && isDemoAdmin ? (
                <Badge tone="accent">
                  {comment.status === 'removed'
                    ? copy.community.removedNote
                    : copy.community.hiddenPendingNote}
                </Badge>
              ) : null}
              <span className="text-xs text-campus-navy/45">
                {formatDate(comment.createdAt, language)}
              </span>
              {comment.editedAt ? (
                <span className="text-xs text-campus-navy/45">
                  · {copy.community.editedLabel}
                </span>
              ) : null}
              <span className="ms-auto flex flex-wrap items-center gap-2">
                {depth === 0 &&
                selected?.kind === 'question' &&
                selected &&
                isOwnAuthorId(selected.authorId) &&
                !accepted &&
                canWriteInGroup ? (
                  <button
                    type="button"
                    onClick={() => void handleAccept(comment)}
                    className="text-xs font-semibold text-campus-teal hover:underline"
                  >
                    {copy.community.markAccepted}
                  </button>
                ) : null}
                {canWriteInGroup ? (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyToId(comment.id)
                      setReplyBody('')
                      setReplyError('')
                    }}
                    className="text-xs font-semibold text-campus-blue hover:underline"
                  >
                    {copy.community.reply}
                  </button>
                ) : null}
                {canWriteInGroup && canManageComment(comment) ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCommentId(comment.id)
                        setEditingCommentBody(comment.body)
                        setEditCommentError('')
                      }}
                      className="text-xs font-semibold text-campus-navy/70 hover:underline"
                    >
                      {copy.community.editComment}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCommentId(comment.id)}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      {copy.community.deleteComment}
                    </button>
                  </>
                ) : null}
                {canReport(comment) ? (
                  <button
                    type="button"
                    onClick={() => {
                      setReporting({ targetType: 'comment', targetId: comment.id })
                      setReportReason('spam')
                      setReportDetail('')
                      setReportNotice('')
                    }}
                    className="text-xs font-semibold text-campus-navy/45 hover:underline"
                  >
                    {copy.community.report}
                  </button>
                ) : null}
              </span>
            </div>
            {editingCommentId === comment.id ? (
              <div className="mt-2">
                <textarea
                  value={editingCommentBody}
                  rows={3}
                  onChange={(event) => setEditingCommentBody(event.target.value)}
                  className="min-h-20 w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm leading-6 text-campus-navy shadow-sm outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                />
                {editCommentError ? (
                  <p role="alert" className="mt-2 text-sm font-medium text-red-600">
                    {editCommentError}
                  </p>
                ) : null}
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => void handleSaveCommentEdit(comment)}>
                    {copy.common.save}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingCommentId(null)}
                  >
                    {copy.common.cancel}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm leading-6 text-campus-navy/70">
                {comment.body}
              </p>
            )}
          </>
        )}
        {replyToId === comment.id && !deleted && !removedForReader ? (
          <div className="mt-3 rounded-xl border border-campus-blue/20 bg-campus-blue/5 p-3">
            <label
              htmlFor={`reply-${comment.id}`}
              className="block text-xs font-bold text-campus-navy"
            >
              {copy.community.reply}
            </label>
            <textarea
              id={`reply-${comment.id}`}
              value={replyBody}
              rows={2}
              placeholder={copy.community.replyPlaceholder}
              onChange={(event) => setReplyBody(event.target.value)}
              className="mt-2 min-h-16 w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3 py-2 text-sm leading-6 text-campus-navy outline-none focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
            />
            {replyError ? (
              <p role="alert" className="mt-2 text-sm font-medium text-red-600">
                {replyError}
              </p>
            ) : null}
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => void handleSendReply(comment)}>
                {copy.community.sendComment}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setReplyToId(null)
                  setReplyBody('')
                }}
              >
                {copy.common.cancel}
              </Button>
            </div>
          </div>
        ) : null}
        {replies.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {replies.map((reply) => renderComment(reply, 1))}
          </ul>
        ) : null}
      </li>
    )
  }

  const loginToParticipateNote =
    language === 'ar'
      ? 'القراءة مفتوحة للجميع، لكن النشر أو التعليق يتطلب تسجيل الدخول.'
      : 'La lecture est libre, mais publier ou commenter nécessite une session connectée.'
  const loginLabel = language === 'ar' ? 'تسجيل الدخول' : 'Se connecter'

  if (loading) {
    return (
      <DemoPage title={copy.groups.title} description={copy.groups.description}>
        <DemoLoading />
      </DemoPage>
    )
  }

  if (error) {
    return (
      <DemoPage title={copy.groups.title} description={copy.groups.description}>
        <DemoError onRetry={reload} />
      </DemoPage>
    )
  }

  if (group === null) {
    return (
      <DemoPage title={copy.groups.title} description={copy.groups.description}>
        <DemoEmpty
          title={copy.groups.notFoundTitle}
          description={copy.groups.notFoundText}
        />
        <Link
          to="/modules/community"
          className="mt-4 inline-flex items-center rounded-xl border border-campus-navy/15 bg-campus-white px-4 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5"
        >
          ← {copy.groups.backToCommunity}
        </Link>
      </DemoPage>
    )
  }

  // Restricted group, non-member (L3.4): a `request` group is
  // discoverable — name, type, member count and the request button
  // are shown, posts stay hidden (no title ever leaks). An `invite`
  // group keeps the fail-closed refusal: its name is deliberately
  // not shown to a non-member, but an invited person can still
  // accept from here.
  if (!canView) {
    const requestDiscovery = group.visibility === 'request'
    return (
      <DemoPage
        title={requestDiscovery ? group.name : copy.groups.accessDeniedTitle}
        description={copy.groups.description}
      >
        {requestDiscovery ? (
          <Card className="p-5">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="blue">{copy.groups.types[group.type]}</Badge>
              <Badge tone="neutral">
                {copy.groups.visibilities[group.visibility]}
              </Badge>
              <Badge tone="accent">{copy.groups.demoBadge}</Badge>
            </div>
            <p className="mt-3 text-sm text-campus-navy/60">
              {memberCount} {copy.groups.members}
            </p>
            <p role="note" className="mt-2 text-sm leading-6 text-campus-navy/70">
              {copy.groups.requestGroupPostsHidden}
            </p>
          </Card>
        ) : (
          <DemoEmpty
            title={copy.groups.accessDeniedTitle}
            description={
              isLoggedIn
                ? copy.groups.accessDeniedText
                : copy.groups.accessDeniedVisitor
            }
          />
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {canWrite && myMembership?.status === 'pending' ? (
            <>
              <Badge tone="accent">{copy.groups.requestPending}</Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleWithdrawRequest()}
              >
                {copy.groups.requestWithdraw}
              </Button>
            </>
          ) : canWrite && myMembership?.status === 'invited' ? (
            <>
              <Badge tone="accent">{copy.groups.invitationReceived}</Badge>
              <Button
                size="sm"
                onClick={() => void handleAcceptInvitation()}
              >
                {copy.groups.acceptInvitation}
              </Button>
            </>
          ) : canWrite && group.visibility !== 'invite' ? (
            <Button size="sm" onClick={() => void handleJoinGroup()}>
              {group.visibility === 'public'
                ? copy.groups.join
                : copy.groups.request}
            </Button>
          ) : canWrite && group.visibility === 'invite' ? (
            <p className="text-sm text-campus-navy/60">
              {copy.groups.inviteOnlyNote}
            </p>
          ) : !isLoggedIn ? (
            <p
              role="note"
              className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
            >
              {loginToParticipateNote}{' '}
              <Link
                to="/auth/login"
                className="underline underline-offset-2 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {loginLabel}
              </Link>
            </p>
          ) : null}
          <Link
            to="/modules/community"
            className="inline-flex items-center rounded-xl border border-campus-navy/15 bg-campus-white px-4 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5"
          >
            ← {copy.groups.backToCommunity}
          </Link>
        </div>
      </DemoPage>
    )
  }

  const bannerDescription = [
    copy.groups.types[group.type],
    copy.groups.visibilities[group.visibility],
    group.subjectId ? subjectLabel(group.subjectId) : null,
    group.session ? copy.exams.sessions[group.session] : null,
  ]
    .filter((part) => part !== null && part !== '')
    .join(' · ')

  return (
    <DemoPage
      title={group.name}
      description={bannerDescription}
      actions={
        <Link
          to="/modules/community"
          className="inline-flex items-center rounded-xl border border-campus-navy/15 bg-campus-white px-4 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5"
        >
          ← {copy.groups.backToCommunity}
        </Link>
      }
    >
      <p
        role="note"
        className="mb-5 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-xs leading-6 text-campus-navy/70"
      >
        {copy.community.demoNote}
      </p>
      {archived ? (
        <p
          role="note"
          className="mb-5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
        >
          {copy.groups.archivedReadOnly}
        </p>
      ) : null}
      {saved || reportNotice || memberNotice ? (
        <p
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {reportNotice || memberNotice || copy.common.saved}
        </p>
      ) : null}

      {/* Banner */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span aria-hidden="true" className="text-3xl">
            {GROUP_TYPE_ICON[group.type] ?? '👥'}
          </span>
          <Badge tone="blue">{copy.groups.types[group.type]}</Badge>
          <Badge tone="neutral">
            {copy.groups.visibilities[group.visibility]}
          </Badge>
          <Badge tone="accent">{copy.groups.demoBadge}</Badge>
          {archived ? (
            <Badge tone="accent">{copy.groups.archived}</Badge>
          ) : null}
          {isManager ? (
            <Badge tone="teal">{copy.groups.manager}</Badge>
          ) : null}
        </div>
        <p className="mt-3 text-sm leading-6 text-campus-navy/60">
          {copy.groups.createdBy}{' '}
          {creatorProfile?.name ?? copy.groups.unknownMember} ·{' '}
          {copy.groups.createdOn} {formatDate(group.createdAt, language)}
        </p>
        <p className="mt-1 text-sm leading-6 text-campus-navy/60">
          {memberCount} {copy.groups.members}
          {stats.count > 0
            ? ` · ${copy.groups.recentActivity.replace('{count}', String(stats.count))}`
            : ` · ${copy.groups.noActivity}`}
          {group.endsAt
            ? ` · ${(endsPassed ? copy.groups.sessionEndedOn : copy.groups.endsOn)} ${formatDate(group.endsAt, language)}`
            : ''}
        </p>
        {canProposeArchive ? (
          <div className="mt-4 rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3">
            <p className="text-sm text-amber-900">
              {copy.groups.archiveAvailableNote}
            </p>
            <Button
              className="mt-2"
              size="sm"
              variant="outline"
              onClick={() => setArchiving(true)}
            >
              {copy.groups.archivePropose}
            </Button>
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-campus-navy/10 pt-4">
          {!isLoggedIn ? (
            <p
              role="note"
              className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
            >
              {loginToParticipateNote}{' '}
              <Link
                to="/auth/login"
                className="underline underline-offset-2 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {loginLabel}
              </Link>
            </p>
          ) : myMembership?.status === 'pending' ? (
            <>
              <Badge tone="accent">{copy.groups.requestPending}</Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleWithdrawRequest()}
              >
                {copy.groups.requestWithdraw}
              </Button>
            </>
          ) : myMembership?.status === 'invited' ? (
            <>
              <Badge tone="accent">{copy.groups.invitationReceived}</Badge>
              <Button size="sm" onClick={() => void handleAcceptInvitation()}>
                {copy.groups.acceptInvitation}
              </Button>
            </>
          ) : isMember ? (
            <Button
              variant="outline"
              size="sm"
              className="text-red-600 hover:bg-red-50"
              onClick={() => setLeaving(true)}
            >
              {copy.groups.leave}
            </Button>
          ) : group.visibility === 'invite' ? (
            <p className="text-sm text-campus-navy/60">
              {copy.groups.inviteOnlyNote}
            </p>
          ) : (
            <Button size="sm" onClick={() => void handleJoinGroup()}>
              {group.visibility === 'public'
                ? copy.groups.join
                : copy.groups.request}
            </Button>
          )}
        </div>
        {isMember ? (
          <div className="mt-4 border-t border-campus-navy/10 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">{copy.messages.internalLabel}</Badge>
              {linkedConversation ? (
                <Link
                  to={`/modules/messages?conversation=${linkedConversation.id}`}
                  className="inline-flex items-center rounded-xl bg-campus-blue px-4 py-2 text-sm font-semibold text-white hover:bg-campus-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                >
                  {copy.messages.groupConversation}
                </Link>
              ) : archived ? null : eligibleGroupMembers.length >= 2 ? (
                <Link
                  to={`/modules/messages?communityGroup=${group.id}`}
                  className="inline-flex items-center rounded-xl bg-campus-blue px-4 py-2 text-sm font-semibold text-white hover:bg-campus-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                >
                  {copy.messages.createGroupConversation}
                </Link>
              ) : (
                <p role="note" className="text-sm leading-6 text-campus-navy/60">
                  {copy.messages.groupConversationNeedsMembers}
                </p>
              )}
            </div>
            <p className="mt-2 text-xs leading-5 text-campus-navy/55">
              {copy.messages.groupConversationNote}
            </p>
          </div>
        ) : null}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        <div>
          {/* Tabs */}
          <div
            className="flex gap-2 border-b border-campus-navy/10"
            role="tablist"
            aria-label={group.name}
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'discussion'}
              onClick={() => setTab('discussion')}
              className={
                effectiveTab === 'discussion'
                  ? 'border-b-2 border-campus-blue px-3 py-2 text-sm font-bold text-campus-blue'
                  : 'px-3 py-2 text-sm font-semibold text-campus-navy/55 hover:text-campus-navy'
              }
            >
              {copy.groups.discussion} ({stats.count})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'members'}
              onClick={() => setTab('members')}
              className={
                effectiveTab === 'members'
                  ? 'border-b-2 border-campus-blue px-3 py-2 text-sm font-bold text-campus-blue'
                  : 'px-3 py-2 text-sm font-semibold text-campus-navy/55 hover:text-campus-navy'
              }
            >
              {copy.groups.membersTab} ({memberCount})
            </button>
          </div>

          {effectiveTab === 'discussion' ? (
            <div className="mt-5">
              {deepLinkUnavailable ? (
                <p
                  role="note"
                  className="mb-5 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3 text-sm leading-6 text-amber-900"
                >
                  <strong>{copy.notifications.contentUnavailable}</strong> —{' '}
                  {copy.notifications.contentUnavailableText}
                </p>
              ) : null}
              {selected ? (
                canSeePost(selected) ? (
                  <div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedId(null)
                        setDismissedDeepLinkId(deepLinkPostId)
                      }}
                    >
                      ← {copy.community.backToPosts}
                    </Button>
                    <Card className="mt-4 p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-2">
                        {selected.kind === 'question' ? (
                          <Badge tone="navy">
                            {copy.community.kindQuestion}
                          </Badge>
                        ) : (
                          <Badge tone="neutral">
                            {copy.community.kindDiscussion}
                          </Badge>
                        )}
                        {selected.pinned ? (
                          <Badge tone="accent">
                            📌 {copy.community.pinnedLabel}
                          </Badge>
                        ) : null}
                        {selected.kind === 'question' &&
                        acceptedCommentFor(selected.id) ? (
                          <Badge tone="teal">
                            {copy.community.resolvedLabel}
                          </Badge>
                        ) : null}
                        {selected.anonymous ? (
                          <Badge tone="neutral">
                            {copy.community.anonymousLabel}
                          </Badge>
                        ) : null}
                        {selected.status !== undefined &&
                        selected.status !== 'visible' ? (
                          <Badge tone="accent">
                            {selected.status === 'removed'
                              ? copy.community.removedNote
                              : copy.community.hiddenPendingNote}
                          </Badge>
                        ) : null}
                        <span className="ms-auto text-xs text-campus-navy/45">
                          {formatDate(
                            selected.createdAt.slice(0, 10),
                            language,
                          )}
                        </span>
                      </div>
                      {selected.status === 'removed' && !isDemoAdmin ? (
                        <p className="mt-3 text-base italic text-campus-navy/50">
                          {copy.community.removedNote}
                        </p>
                      ) : (
                        <>
                          <h2 className="mt-3 text-xl font-bold text-campus-navy">
                            {selected.title}
                          </h2>
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-campus-blue">
                            <span>{displayAuthor(selected)}</span>
                            {roleBadge(selected, selected.anonymous)}
                          </p>
                          <p className="mt-3 text-sm leading-7 text-campus-navy/70">
                            {selected.body}
                          </p>
                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-campus-navy/10 pt-3">
                            {reactionButtons(selected)}
                          </div>
                        </>
                      )}
                      {selected.status === 'removed' &&
                      !isDemoAdmin ? null : (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Button
                          variant={
                            favourites.isFavourite('post', selected.id)
                              ? 'secondary'
                              : 'outline'
                          }
                          size="sm"
                          onClick={() =>
                            void favourites.toggle('post', selected.id)
                          }
                          aria-pressed={favourites.isFavourite(
                            'post',
                            selected.id,
                          )}
                        >
                          {favourites.isFavourite('post', selected.id)
                            ? copy.community.saved
                            : copy.community.save}
                        </Button>
                        {canModerate ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void handlePin(selected, !(selected.pinned ?? false))
                            }
                          >
                            {selected.pinned
                              ? copy.community.unpin
                              : copy.community.pin}
                          </Button>
                        ) : null}
                        {canReport(selected) ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setReporting({
                                targetType: 'post',
                                targetId: selected.id,
                              })
                              setReportReason('spam')
                              setReportDetail('')
                              setReportNotice('')
                            }}
                          >
                            {copy.community.report}
                          </Button>
                        ) : null}
                        {canWriteInGroup && canManagePost(selected) ? (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="ms-auto"
                              onClick={() => openEdit(selected)}
                            >
                              {copy.common.edit}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setDeleting(selected)}
                            >
                              {copy.common.delete}
                            </Button>
                          </>
                        ) : null}
                      </div>
                      )}
                    </Card>

                    <h3 className="mt-8 text-lg font-bold text-campus-navy">
                      {copy.community.comments} ({selectedComments.length})
                    </h3>
                    {topLevelComments.length === 0 ? (
                      <p className="mt-2 text-sm text-campus-navy/55">
                        {copy.community.noComments}
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-3">
                        {topLevelComments.map((comment) =>
                          renderComment(comment, 0),
                        )}
                      </ul>
                    )}

                    {canWriteInGroup &&
                    !(selected.status === 'removed' && !isDemoAdmin) ? (
                      <div className="mt-4 rounded-2xl border border-campus-navy/10 bg-campus-white p-4">
                        <label
                          htmlFor="comment-body"
                          className="block text-sm font-semibold text-campus-navy"
                        >
                          {copy.community.addComment}
                        </label>
                        <textarea
                          id="comment-body"
                          value={commentBody}
                          rows={3}
                          placeholder={copy.community.commentPlaceholder}
                          onChange={(event) =>
                            setCommentBody(event.target.value)
                          }
                          className="mt-2 min-h-24 w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm leading-6 text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                        />
                        {commentError ? (
                          <p
                            role="alert"
                            className="mt-2 text-sm font-medium text-red-600"
                          >
                            {commentError}
                          </p>
                        ) : null}
                        <Button
                          className="mt-3"
                          onClick={() => void handleSendComment()}
                        >
                          {copy.community.sendComment}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <DemoEmpty
                    title={copy.community.emptyTitle}
                    description={copy.community.emptyText}
                  />
                )
              ) : (
                <>
                  {isMember && canWriteInGroup ? (
                    <Button onClick={openCreate}>
                      {copy.groups.postInGroupTitle}
                    </Button>
                  ) : null}
                  <div className="mt-5">
                    {groupPosts.length === 0 ? (
                      <DemoEmpty
                        title={copy.community.emptyTitle}
                        description={copy.groups.noPostsInGroup}
                      />
                    ) : (
                      <div className="grid gap-4">
                        {groupPosts.map((item) => {
                          const commentCount = commentCountFor(item.id)
                          const savedPost = favourites.isFavourite(
                            'post',
                            item.id,
                          )
                          const removedForReader =
                            item.status === 'removed' && !isDemoAdmin
                          return (
                            <Card key={item.id} className="flex flex-col p-5">
                              <div className="flex flex-wrap items-center gap-2">
                                {item.kind === 'question' ? (
                                  <Badge tone="navy">
                                    {copy.community.kindQuestion}
                                  </Badge>
                                ) : null}
                                {item.pinned ? (
                                  <Badge tone="accent">
                                    📌 {copy.community.pinnedLabel}
                                  </Badge>
                                ) : null}
                                {item.kind === 'question' &&
                                acceptedCommentFor(item.id) ? (
                                  <Badge tone="teal">
                                    {copy.community.resolvedLabel}
                                  </Badge>
                                ) : null}
                                <span className="text-xs text-campus-navy/45">
                                  {formatDate(
                                    item.createdAt.slice(0, 10),
                                    language,
                                  )}
                                </span>
                                {savedPost ? (
                                  <Badge tone="teal">
                                    {copy.community.saved}
                                  </Badge>
                                ) : null}
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedId(item.id)}
                                className="mt-3 text-start text-lg font-bold leading-snug text-campus-navy hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                              >
                                {removedForReader ? (
                                  <span className="italic text-campus-navy/50">
                                    {copy.community.removedNote}
                                  </span>
                                ) : (
                                  item.title
                                )}
                              </button>
                              {removedForReader ? (
                                <p className="flex-1" />
                              ) : (
                                <>
                                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-campus-blue">
                                    <span>{displayAuthor(item)}</span>
                                    {roleBadge(item, item.anonymous)}
                                  </p>
                                  <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-campus-navy/60">
                                    {item.body}
                                  </p>
                                </>
                              )}
                              <div className="mt-4 border-t border-campus-navy/10 pt-3">
                                {removedForReader
                                  ? null
                                  : reactionButtons(item)}
                                <div className="mt-2 flex flex-wrap items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedId(item.id)}
                                  >
                                    {copy.community.comments} ({commentCount})
                                  </Button>
                                  {removedForReader ? null : (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="ms-auto"
                                      onClick={() =>
                                        void favourites.toggle('post', item.id)
                                      }
                                      aria-pressed={savedPost}
                                    >
                                      {savedPost
                                        ? copy.community.saved
                                        : copy.community.save}
                                    </Button>
                                  )}
                                  {!removedForReader && canReport(item) ? (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setReporting({
                                          targetType: 'post',
                                          targetId: item.id,
                                        })
                                        setReportReason('spam')
                                        setReportDetail('')
                                        setReportNotice('')
                                      }}
                                    >
                                      {copy.community.report}
                                    </Button>
                                  ) : null}
                                </div>
                              </div>
                            </Card>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="mt-5">
              <h3 className="text-lg font-bold text-campus-navy">
                {copy.groups.members} ({memberCount})
              </h3>
              <ul className="mt-3 space-y-3">
                {activeMembers.map((row) => {
                    const roleLabel = memberRoleLabel(row.userId)
                    return (
                      <li
                        key={row.id}
                        className="flex flex-wrap items-center gap-2 rounded-2xl border border-campus-navy/10 bg-campus-white p-4"
                      >
                        <span className="text-sm font-bold text-campus-navy">
                          {isOwnAuthorId(row.userId)
                            ? copy.community.authorYou
                            : memberName(row.userId)}
                        </span>
                        {roleLabel ? (
                          <Badge tone="blue">{roleLabel}</Badge>
                        ) : null}
                        <Badge
                          tone={row.role === 'manager' ? 'teal' : 'neutral'}
                        >
                          {row.role === 'manager'
                            ? copy.groups.manager
                            : copy.groups.member}
                        </Badge>
                        <span className="text-xs text-campus-navy/45">
                          {copy.groups.joinedLabel}{' '}
                          {formatDate(row.createdAt, language)}
                        </span>
                        {isManager && !archived ? (
                          <span className="ms-auto flex flex-wrap gap-2">
                            {row.role === 'member' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  void handlePromoteManager(row.id)
                                }
                              >
                                {copy.groups.promoteManager}
                              </Button>
                            ) : row.userId !== sessionProfileId ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  void handleDemoteManager(row.id)
                                }
                              >
                                {copy.groups.demoteManager}
                              </Button>
                            ) : null}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => void handleRemoveMember(row.id)}
                            >
                              {copy.groups.removeMember}
                            </Button>
                          </span>
                        ) : null}
                      </li>
                    )
                  })}
              </ul>
              {isManager && !archived ? (
                <div className="mt-6 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-4">
                  <p className="text-sm leading-6 text-campus-navy/70">
                    {copy.groups.inviteFromDirectoryNote}
                  </p>
                  <Link
                    to="/modules/annuaire"
                    className="mt-2 inline-flex items-center rounded-xl bg-campus-blue px-4 py-2 text-sm font-semibold text-white hover:bg-campus-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    {copy.groups.inviteFromDirectory}
                  </Link>
                </div>
              ) : null}
              {isManager ? (
                <>
                  <h3 className="mt-8 text-lg font-bold text-campus-navy">
                    {copy.groups.pendingRequests} ({pendingRequests.length})
                  </h3>
                  {pendingRequests.length === 0 ? (
                    <p className="mt-2 text-sm text-campus-navy/55">
                      {copy.groups.noPendingRequests}
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {pendingRequests.map((row) => (
                        <li
                          key={row.id}
                          className="flex flex-wrap items-center gap-2 rounded-2xl border border-campus-navy/10 bg-campus-white p-4"
                        >
                          <span className="text-sm font-bold text-campus-navy">
                            {memberName(row.userId)}
                          </span>
                          <span className="text-xs text-campus-navy/45">
                            {copy.groups.joinedLabel}{' '}
                            {formatDate(row.createdAt, language)}
                          </span>
                          <span className="ms-auto flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => void handleApproveRequest(row.id)}
                            >
                              {copy.groups.approve}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleRefuseRequest(row.id)}
                            >
                              {copy.groups.refuse}
                            </Button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : null}
            </div>
          )}
        </div>

        {/* Sidebar — other groups */}
        <aside aria-label={copy.groups.otherGroups}>
          <h3 className="text-base font-bold text-campus-navy">
            {copy.groups.otherGroups}
          </h3>
          {otherGroups.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {copy.groups.noOtherGroups}
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {otherGroups.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/modules/community/groupes/${item.id}`}
                    className="block rounded-2xl border border-campus-navy/10 bg-campus-white p-4 hover:border-campus-blue/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    <span className="flex items-start gap-2">
                      <span aria-hidden="true" className="text-xl">
                        {GROUP_TYPE_ICON[item.type] ?? '👥'}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold leading-snug text-campus-navy">
                          {item.name}
                        </span>
                        <span className="mt-1 block text-xs text-campus-navy/55">
                          {copy.groups.types[item.type]} ·{' '}
                          {groupMemberCount(memberships.items, item.id)}{' '}
                          {copy.groups.members}
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      <Modal
        open={editorOpen}
        title={editing ? copy.community.edit : copy.groups.postInGroupTitle}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="group-post-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="group-post-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSave()
          }}
        >
          <FormField
            label={copy.community.fields.title}
            value={draft.title}
            maxLength={120}
            onChange={(event) => {
              setDuplicatePending(false)
              setDraft((current) => ({ ...current, title: event.target.value }))
            }}
            required
          />
          <TextareaField
            label={copy.community.fields.body}
            value={draft.body}
            rows={4}
            onChange={(event) => {
              setDuplicatePending(false)
              setDraft((current) => ({ ...current, body: event.target.value }))
            }}
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={copy.community.kindLabel}
              value={draft.kind}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  kind: event.target.value as 'discussion' | 'question',
                }))
              }
              options={[
                { value: 'discussion', label: copy.community.kindDiscussion },
                { value: 'question', label: copy.community.kindQuestion },
              ]}
            />
            <CheckboxField
              label={copy.community.fields.anonymous}
              checked={draft.anonymous}
              onChange={(anonymous) =>
                setDraft((current) => ({ ...current, anonymous }))
              }
            />
          </div>
          <p className="text-xs leading-5 text-campus-navy/50">
            {copy.community.demoNote}
          </p>
          {duplicatePending ? (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3"
            >
              <p className="text-sm font-semibold leading-6 text-amber-900">
                {copy.groups.duplicateWarning}
              </p>
              <Button
                size="sm"
                className="mt-2"
                onClick={() => void handleSave(true)}
              >
                {copy.groups.publishAnyway}
              </Button>
            </div>
          ) : null}
          {formError ? (
            <p role="alert" className="text-sm font-medium text-red-600">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <Modal
        open={reporting !== null}
        title={copy.community.reportTitle}
        description={copy.community.reportNote}
        onClose={() => setReporting(null)}
        closeLabel={copy.common.close}
        footer={
          <>
            <Button variant="outline" onClick={() => setReporting(null)}>
              {copy.common.cancel}
            </Button>
            <Button onClick={() => void handleReport()}>
              {copy.community.report}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <SelectField
            label={copy.community.reportReasonLabel}
            value={reportReason}
            onChange={(event) =>
              setReportReason(event.target.value as ReportReason)
            }
            options={(
              Object.entries(copy.community.reportReasons) as [
                ReportReason,
                string,
              ][]
            ).map(([value, label]) => ({ value, label }))}
          />
          <TextareaField
            label={copy.community.reportDetailLabel}
            value={reportDetail}
            rows={3}
            placeholder={copy.community.reportDetailPlaceholder}
            onChange={(event) => setReportDetail(event.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={copy.common.delete}
        description={copy.common.demoActionNote}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting || !canManagePost(deleting)) return
          const postId = deleting.id
          const orphaned = comments.items.filter(
            (comment) => comment.postId === postId,
          )
          const postReactions = reactions.items.filter(
            (row) => row.postId === postId,
          )
          const postReports = reports.items.filter(
            (row) => row.targetType === 'post' && row.targetId === postId,
          )
          void (async () => {
            await Promise.all(
              orphaned.map((comment) => comments.remove(comment.id)),
            )
            await Promise.all(
              postReactions.map((row) => reactions.remove(row.id)),
            )
            await Promise.all(
              postReports.map((row) => reports.remove(row.id)),
            )
            await posts.remove(postId)
          })()
          forgetLiked(postId)
          void favourites.removeByItem('post', postId)
          if (effectiveSelectedId === postId) {
            setSelectedId(null)
            setDismissedDeepLinkId(deepLinkPostId)
          }
          setDeleting(null)
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingCommentId)}
        title={copy.common.delete}
        description={copy.common.demoActionNote}
        onCancel={() => setDeletingCommentId(null)}
        onConfirm={() => {
          const target = comments.items.find(
            (item) => item.id === deletingCommentId,
          )
          if (!target || !canManageComment(target)) return
          void handleDeleteComment(target)
        }}
      />

      <ConfirmDialog
        open={leaving}
        title={copy.groups.leave}
        description={copy.common.demoActionNote}
        onCancel={() => setLeaving(false)}
        onConfirm={() => void handleLeave()}
      />

      <ConfirmDialog
        open={archiving}
        title={copy.groups.archiveConfirmTitle}
        description={copy.groups.archiveConfirmText}
        onCancel={() => setArchiving(false)}
        onConfirm={() => void handleArchive()}
      />
    </DemoPage>
  )
}

export default function GroupPage() {
  const { id } = useParams<{ id: string }>()
  const { language } = useDemoCopy()
  const copy = communityCopy[language]
  // Lot D cut-over: real mode serves the Supabase group (SQL 14).
  if (isRealModule('community')) {
    return (
      <RealPage
        title={copy.groupTitle}
        description={copy.groupDescription}
        backTo="/modules/community"
        backLabel={copy.backToCommunity}
      >
        {id ? <RealGroup groupId={id} /> : null}
      </RealPage>
    )
  }
  return <DemoGroupPage />
}
