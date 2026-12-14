import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { FormField } from '../../components/ui/FormField'
import { CheckboxField, SelectField, TextareaField } from '../../components/demo/Fields'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { ConfirmDialog } from '../../components/demo/ConfirmDialog'
import { Modal } from '../../components/demo/Modal'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { createId, formatDate } from '../../features/demo/utils'
import { SEEN_POSTS_KEY } from '../../features/demo/communitySeen'
import {
  canViewGroup,
  checkPostRateLimit,
  countRevisionGroupsCreatedBy,
  creatableGroupTypes,
  findDuplicatePost,
  groupActiveMemberships,
  groupMemberCount,
  groupPostStats,
  isAcademicGroupType,
  isAuthorBlockedForViewer,
  isGroupArchived,
  isGroupDiscoverable,
  isGroupMember,
  MAX_REVISION_GROUPS_PER_USER,
  myGroupsForUser,
  visibleGroupsForUser,
  visiblePostsForUser,
} from '../../features/demo/groups'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { MessageEntryButton } from '../../components/demo/messagingUi'
import { notifyLocal } from '../../features/demo/notifications'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type {
  CommunityComment,
  CommunityGroup,
  CommunityGroupType,
  CommunityPost,
  ExamSession,
  PostReactionKind,
  ReportReason,
  ReportTargetType,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'
import { isRealModule } from '../../features/connection/cutover'
import { communityCopy } from '../../features/connection/communityCopy'
import { RealCommunity } from '../../features/connection/RealCommunity'
import { RealPage } from '../../features/connection/RealPage'

interface PostDraft {
  title: string
  body: string
  /** Legacy theme label (kept for the badge on seeded posts). */
  group: string
  /** Real group id, '' = public post without a group. */
  groupId: string
  anonymous: boolean
  kind: 'discussion' | 'question'
}

const emptyDraft: PostDraft = {
  title: '',
  body: '',
  group: 'general',
  groupId: '',
  anonymous: false,
  kind: 'discussion',
}

interface GroupDraft {
  name: string
  type: CommunityGroupType
  visibility: 'public' | 'request' | 'invite'
  subjectId: string
  session: ExamSession
  endsAt: string
}

const GROUP_TYPE_ICON: Record<CommunityGroupType, string> = {
  class: '🎓',
  specialty: '🧪',
  level: '📶',
  subject: '📚',
  revision: '📝',
  exam_revision: '📅',
  teacher_official: '📢',
}

/**
 * Liked post ids survive a refresh (the like count already did: it is
 * stored on the post). Without this the toggle forgot its state on
 * reload and the same post could be liked twice.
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

type SortKey = 'recent' | 'discussed' | 'liked'

function DemoCommunityPage() {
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
  const posts = useDemoCollection('communityPosts')
  const comments = useDemoCollection('communityComments')
  const reactions = useDemoCollection('postReactions')
  const reports = useDemoCollection('communityReports')
  const moderation = useDemoCollection('moderationActions')
  const groups = useDemoCollection('communityGroups')
  const memberships = useDemoCollection('groupMemberships')
  const blocks = useDemoCollection('userBlocks')
  const subjects = useDemoCollection('subjects')
  const favourites = useFavourites()

  // D6/D14/D17 — authorship and ownership come from the shared demo
  // identity helper, never from a hardcoded name or a string
  // comparison. New content stores the session profile id as
  // `authorId`; seeded content has authorId null (ownerless) so it is
  // never "mine" and never editable — not even by the demo student
  // whose name it carries. Per the user decision of 2026-12-06, seeded
  // ownerless content stays read-only for everyone, including a demo
  // admin holding `moderate_content` (real moderation arrives with
  // Phase 9). Only the author can edit or delete their own post or
  // comment. Lot 2 adds a moderation lite: members can report content
  // and the demo admin can hide/remove user-created content with a
  // traced decision — never seeded ownerless content (D14).
  const canWrite = isLoggedIn && displayName !== null
  // Lot 9: an archived group is read-only everywhere, not only on
  // the group page — reactions and own-content edits/deletes on its
  // posts are blocked here too (reporting/favouriting stay possible,
  // as on GroupPage).
  const isInArchivedGroup = (post: CommunityPost) => {
    if (!post.groupId) return false
    const group = groups.items.find((entry) => entry.id === post.groupId)
    return group !== undefined && isGroupArchived(group)
  }
  const canManagePost = (post: CommunityPost) =>
    isOwnAuthorId(post.authorId) && !isInArchivedGroup(post)
  const canManageComment = (comment: CommunityComment) => {
    if (!isOwnAuthorId(comment.authorId)) return false
    const parent = posts.items.find((post) => post.id === comment.postId)
    return parent === undefined || !isInArchivedGroup(parent)
  }

  const [search, setSearch] = useState('')
  const [groupFilter, setGroupFilter] = useState('all')
  const [sort, setSort] = useState<SortKey>('recent')
  const [unansweredOnly, setUnansweredOnly] = useState(false)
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
  const [draft, setDraft] = useState<PostDraft>(emptyDraft)
  const [formError, setFormError] = useState('')
  const [deleting, setDeleting] = useState<CommunityPost | null>(null)
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)
  const [commentBody, setCommentBody] = useState('')
  const [commentError, setCommentError] = useState('')
  const [saved, setSaved] = useState(false)
  // Lot 2 (L2.1): threaded replies, one level deep.
  const [replyToId, setReplyToId] = useState<string | null>(null)
  const [replyBody, setReplyBody] = useState('')
  const [replyError, setReplyError] = useState('')
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingCommentBody, setEditingCommentBody] = useState('')
  const [editCommentError, setEditCommentError] = useState('')
  // Lot 2 (moderation lite): reporting.
  const [reporting, setReporting] = useState<{
    targetType: ReportTargetType
    targetId: string
  } | null>(null)
  const [reportReason, setReportReason] = useState<ReportReason>('spam')
  const [reportDetail, setReportDetail] = useState('')
  const [reportNotice, setReportNotice] = useState('')
  // Lot 3 (L3.2): « Mes groupes » + création de groupe.
  const [groupSearch, setGroupSearch] = useState('')
  const [createGroupOpen, setCreateGroupOpen] = useState(false)
  const [groupDraft, setGroupDraft] = useState<GroupDraft>({
    name: '',
    type: 'revision',
    visibility: 'public',
    subjectId: '',
    session: 'normal',
    endsAt: '',
  })
  const [groupFormError, setGroupFormError] = useState('')
  const [groupNotice, setGroupNotice] = useState('')
  const [createdGroupId, setCreatedGroupId] = useState<string | null>(null)
  // L3.6 anti-spam: duplicate warning pending confirmation in the
  // editor (« Publier quand même »). Reset on open and on draft edit.
  const [duplicatePending, setDuplicatePending] = useState(false)

  usePageTitle(copy.community.title)

  // L2.6 — mark the posts present at this visit as seen, so the
  // sidebar "new" badge only counts posts created afterwards.
  // L2-BUG-01: mark seen ONLY once per visit (mount), never again
  // when the list changes afterwards — the previous effect re-ran on
  // every change of posts.items, so a post created during the visit
  // was marked seen immediately and the badge could never exceed 0.
  // Lot 3: mark ONLY the posts this user is allowed to see — a post
  // inside a restricted group the user is not a member of must never
  // be marked seen (nor counted by the badge, see communitySeen.ts).
  const seenMarkedForVisitRef = useRef(false)
  useEffect(() => {
    if (seenMarkedForVisitRef.current) return
    if (posts.loading || groups.loading || memberships.loading) return
    seenMarkedForVisitRef.current = true
    try {
      localStorage.setItem(
        SEEN_POSTS_KEY,
        JSON.stringify(
          visiblePostsForUser(
            posts.items,
            groups.items,
            memberships.items,
            sessionProfileId,
          ).map((item) => item.id),
        ),
      )
    } catch {
      // Storage unavailable: the badge simply never shows.
    }
  }, [posts.loading, posts.items, groups.loading, groups.items, memberships.loading, memberships.items, sessionProfileId])


  /**
   * L3.5 visibility: `hidden_pending` content is invisible to
   * readers (demo admin only, plus the moderation queue);
   * `removed` content stays as a « Supprimé par la modération »
   * placeholder for everyone — never a silent disappearance. The
   * admin still sees the real content with its status badge.
   * L3.6: content by an author the viewer blocked is invisible to
   * the viewer (seeded ownerless content, authorId null, is never
   * hidden by a block — D14).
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

  // L3.7 deep link: a notification's `?post=<id>` opens the detail
  // ONLY if the post is visible to this visitor — group membership
  // (`visiblePostsForUser`), moderation status and blocking
  // (`canSeePost`) all apply. Otherwise an honest « contenu
  // indisponible » notice, with zero title leaked. Derived at
  // render (no effect): while collections load, nothing opens.
  const deepLinkReady =
    deepLinkPostId !== null &&
    dismissedDeepLinkId !== deepLinkPostId &&
    !posts.loading &&
    !groups.loading &&
    !memberships.loading &&
    !blocks.loading
  const deepLinkPost = deepLinkReady
    ? posts.items.find((item) => item.id === deepLinkPostId)
    : undefined
  const deepLinkVisible =
    deepLinkPost !== undefined &&
    canSeePost(deepLinkPost) &&
    visiblePostsForUser(
      posts.items,
      groups.items,
      memberships.items,
      sessionProfileId,
    ).some((item) => item.id === deepLinkPost.id)
  const deepLinkUnavailable =
    deepLinkReady && !deepLinkVisible && selectedId === null
  const effectiveSelectedId =
    selectedId ?? (deepLinkVisible ? deepLinkPostId : null)
  const selected =
    posts.items.find((item) => item.id === effectiveSelectedId) ?? null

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

  const query = search.trim().toLowerCase()
  const filtered = useMemo(() => {
    // Search covers comment bodies too (L2.4): a word found only in a
    // comment still finds the post.
    const commentTextByPost = new Map<string, string>()
    for (const comment of comments.items) {
      // Hidden/removed/blocked comment bodies must not leak through
      // search matching.
      if (comment.deletedAt || !canSeeComment(comment)) continue
      if (comment.status === 'removed' && !isDemoAdmin) continue
      const current = commentTextByPost.get(comment.postId) ?? ''
      commentTextByPost.set(comment.postId, `${current} ${comment.body}`)
    }
    // Lot 3 (L3.1): the feed only ever shows posts the user is
    // allowed to see — posts of restricted groups the user is not a
    // member of are invisible here (guard at the store level, via
    // the helper, on top of the UI filter below).
    const list = visiblePostsForUser(
      posts.items,
      groups.items,
      memberships.items,
      sessionProfileId,
    )
      .filter((item) => canSeePost(item))
      .filter((item) => {
        if (groupFilter === 'none' && item.groupId) return false
        if (
          groupFilter !== 'all' &&
          groupFilter !== 'none' &&
          item.groupId !== groupFilter
        )
          return false
        if (unansweredOnly) {
          if (item.kind !== 'question') return false
          if (acceptedCommentFor(item.id)) return false
        }
        if (!query) return true
        const removedForReader = item.status === 'removed' && !isDemoAdmin
        const haystack = removedForReader
          ? [commentTextByPost.get(item.id) ?? '']
          : [
              item.title,
              item.body,
              item.author,
              commentTextByPost.get(item.id) ?? '',
            ]
        return haystack.join(' ').toLowerCase().includes(query)
      })
    // Pinned posts always sort first (L2.5), then the chosen sort.
    const bySort = (left: CommunityPost, right: CommunityPost) => {
      if (sort === 'discussed')
        return (
          commentCountFor(right.id) - commentCountFor(left.id) ||
          right.createdAt.localeCompare(left.createdAt)
        )
      if (sort === 'liked')
        return (
          right.likes - left.likes ||
          right.createdAt.localeCompare(left.createdAt)
        )
      return right.createdAt.localeCompare(left.createdAt)
    }
    return list.sort(
      (left, right) =>
        Number(right.pinned ?? false) - Number(left.pinned ?? false) ||
        bySort(left, right),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts.items, comments.items, groups.items, memberships.items, blocks.items, groupFilter, query, sort, unansweredOnly, isDemoAdmin, sessionProfileId])

  const selectedComments = useMemo(
    () =>
      comments.items
        .filter((item) => item.postId === effectiveSelectedId && canSeeComment(item))
        .sort((left, right) => {
          // The accepted answer sorts first (L2.2), then chronology.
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

  const groupLabel = (value: string) =>
    copy.community.groups[value] ?? value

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

  // D13 — CLOSED by Lot 3 (L3.1): the « Thème » selector is gone.
  // Posts now carry a real `groupId` (or none = public post). The
  // stored legacy field `group` is kept only as the theme badge shown
  // on the seeded posts; it no longer drives any filter or form.
  const pageDescription =
    language === 'ar'
      ? 'منتدى تجريبي: انشر وعلّق وتفاعل، في المجتمع العام أو داخل مجموعاتك. المنشورات داخل مجموعة مقيّدة لا يراها إلا أعضاؤها.'
      : 'Forum de démonstration : publiez, commentez et réagissez, dans la communauté publique ou dans vos groupes. Les publications d’un groupe restreint ne sont visibles que par ses membres.'

  // --- Groups (Lot 3, L3.2) ---------------------------------------------
  const visibleGroups = useMemo(
    () =>
      visibleGroupsForUser(
        groups.items,
        memberships.items,
        sessionProfileId,
      ),
    [groups.items, memberships.items, sessionProfileId],
  )
  const myGroups = useMemo(
    () =>
      myGroupsForUser(groups.items, memberships.items, sessionProfileId),
    [groups.items, memberships.items, sessionProfileId],
  )
  const groupById = useMemo(
    () => new Map(groups.items.map((item) => [item.id, item])),
    [groups.items],
  )
  const myMembership = (groupId: string) =>
    sessionProfileId === null
      ? undefined
      : memberships.items.find(
          (row) => row.groupId === groupId && row.userId === sessionProfileId,
        )
  /** Groups the session may post in: the ones it is an active member of. */
  const postableGroups = useMemo(
    () =>
      groups.items.filter((item) =>
        isGroupMember(memberships.items, item.id, sessionProfileId ?? ''),
      ),
    [groups.items, memberships.items, sessionProfileId],
  )
  const creatableTypes = useMemo(
    () => creatableGroupTypes(role, isDemoAdmin),
    [role, isDemoAdmin],
  )
  const subjectLabel = (subjectId?: string) => {
    const subject = subjects.items.find((item) => item.id === subjectId)
    if (!subject) return subjectId ?? ''
    return `${subject.code} — ${subject.name[language] ?? subject.name.fr}`
  }
  const loginToParticipateNote =
    language === 'ar'
      ? 'القراءة مفتوحة للجميع، لكن النشر أو التعليق يتطلب تسجيل الدخول.'
      : 'La lecture est libre, mais publier ou commenter nécessite une session connectée.'
  const loginLabel = language === 'ar' ? 'تسجيل الدخول' : 'Se connecter'

  // --- Local notification producers (Lot 3, L3.7) ------------------------
  // Every producer goes through `notifyLocal` (single writer): it
  // drops self-notifications, cross-block notifications (both
  // directions) and types disabled in the recipient's preferences.
  // Titles/bodies are generic — never a comment text, never a
  // restricted-group post title. Seeded ownerless content has no
  // authorId, so nobody is notified for it (D14). Wording is written
  // in the actor's language (documented demo limit).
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

  /** New group post → every active member except the author. */
  const notifyGroupMembers = async (
    group: CommunityGroup,
    postId: string,
  ) => {
    const recipientIds = [
      ...new Set(
        groupActiveMemberships(memberships.items, group.id).map(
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
            group.name,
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

  // --- Reactions (L2.3) -------------------------------------------------
  // One reaction per user per post. The legacy like (👍) is still the
  // `likes` counter on the post plus the `likedIds` localStorage set —
  // seeded likes (12, 8, 5, 3) stay the base count and visitors keep
  // the like toggle they already had. The three new reactions live in
  // the `postReactions` collection, one row per (author, post).
  // Switching reaction removes the previous one first, so a member
  // never holds two reactions on the same post and counts never
  // double-count.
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
    if (!canWrite || sessionProfileId === null) return
    if (isInArchivedGroup(post)) return
    const current = myReaction(post.id)
    const row = myReactionRow(post.id)
    if (current === kind) {
      // Toggle off the current reaction.
      if (kind === 'like') setLegacyLike(post, false)
      else if (row) await reactions.remove(row.id)
      return
    }
    // Switching: remove the previous reaction first.
    if (row) await reactions.remove(row.id)
    if (likedIds.has(post.id)) setLegacyLike(post, false)
    if (kind === 'like') setLegacyLike(post, true)
    else
      await reactions.create({
        id: createId('react'),
        postId: post.id,
        authorId: sessionProfileId,
        reaction: kind,
        createdAt: new Date().toISOString().slice(0, 10),
      })
    // L3.7: a reaction ADDED notifies the post author; removing one
    // never does, and switching kind does not re-notify (the author
    // was already told). Visitor likes stay unattributed and silent.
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
    if (isInArchivedGroup(item)) return
    // Visitors keep the legacy like toggle (no attribution, local
    // only); logged-in members go through the one-reaction rule.
    if (!canWrite) {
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

  // --- Posts ------------------------------------------------------------
  const openCreate = () => {
    if (!canWrite) return
    setEditing(null)
    setDraft(emptyDraft)
    setFormError('')
    setDuplicatePending(false)
    setEditorOpen(true)
  }

  const openEdit = (item: CommunityPost) => {
    // Defence in depth: the buttons are hidden for non-owners, but
    // the handler refuses as well.
    if (!canManagePost(item)) return
    setEditing(item)
    setDraft({
      title: item.title,
      body: item.body,
      group: item.group,
      groupId: item.groupId ?? '',
      anonymous: item.anonymous,
      kind: item.kind ?? 'discussion',
    })
    setFormError('')
    setDuplicatePending(false)
    setEditorOpen(true)
  }

  const handleSave = async (confirmDuplicate = false) => {
    if (!canWrite || displayName === null) return
    if (editing && !canManagePost(editing)) return
    if (!draft.title.trim() || !draft.body.trim() || !draft.group) {
      setFormError(copy.common.required)
      return
    }
    // Lot 3: a post is created in ONE place (this handler), so the
    // L3.5/L3.6 guards (rate limit, duplicate) can decorate it later
    // without touching the group page: GroupPage reuses this exact
    // creation shape (same payload, same single call site per page).
    // Defence in depth: the group selector only offers groups the
    // session is an active member of — a forged groupId is refused.
    // On edit the group cannot change (selector hidden), so the
    // membership check only applies to creation.
    const targetGroupId = draft.groupId || undefined
    if (
      !editing &&
      targetGroupId &&
      !isGroupMember(memberships.items, targetGroupId, sessionProfileId ?? '')
    ) {
      setFormError(copy.groups.cannotPostInGroup)
      return
    }
    const targetGroup = targetGroupId
      ? groupById.get(targetGroupId)
      : undefined
    // L3.6 anti-spam, creation only (editing one's own post is not
    // a new publication; comments are NOT rate-limited — Q3 counts
    // posts). Rate limit first (hard, polite refusal with delay),
    // then duplicate detection (warning + « Publier quand même »,
    // never a hard refusal). Duplicate scope: the session's own
    // posts only — matching another member's post would leak the
    // existence of content the author may not be able to see.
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
      // Legacy theme badge: the group name for a group post, so the
      // badge stays meaningful; 'general' for a public post.
      group: targetGroup ? targetGroup.name : 'general',
      groupId: targetGroupId ?? null,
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
        // L3.6: full ISO timestamp (not date-only) so the rate-limit
        // and duplicate windows can actually be computed; display
        // sites slice(0, 10) before formatDate.
        createdAt: new Date().toISOString(),
        likes: 0,
      })
      // L3.7: a NEW post in a group notifies its active members
      // (never on edit, never for a public post without a group).
      if (targetGroup) await notifyGroupMembers(targetGroup, newPostId)
    }
    setEditorOpen(false)
    setDuplicatePending(false)
    setSaved(true)
  }

  // --- Group membership + creation (Lot 3, L3.2) ------------------------
  const handleJoinGroup = async (group: CommunityGroup) => {
    if (!canWrite || sessionProfileId === null) return
    if (myMembership(group.id)) return
    if (group.visibility === 'invite') return
    await memberships.create({
      id: createId('gm'),
      groupId: group.id,
      userId: sessionProfileId,
      role: 'member',
      status: group.visibility === 'public' ? 'active' : 'pending',
      createdAt: new Date().toISOString().slice(0, 10),
    })
    setGroupNotice(
      group.visibility === 'public'
        ? copy.groups.joined
        : copy.groups.joinRequested,
    )
  }

  const handleWithdrawRequest = async (group: CommunityGroup) => {
    const row = myMembership(group.id)
    if (!row || row.status !== 'pending') return
    await memberships.remove(row.id)
    setGroupNotice(copy.groups.leftGroup)
  }

  const handleAcceptInvitation = async (group: CommunityGroup) => {
    const row = myMembership(group.id)
    if (!row || row.status !== 'invited') return
    await memberships.update(row.id, { status: 'active' })
    setGroupNotice(copy.groups.invitationAccepted)
  }

  const handleCreateGroup = async () => {
    if (!canWrite || sessionProfileId === null) return
    if (!creatableTypes.includes(groupDraft.type)) return
    if (!groupDraft.name.trim()) {
      setGroupFormError(copy.common.required)
      return
    }
    const needsSubject = ['subject', 'teacher_official', 'exam_revision'].includes(
      groupDraft.type,
    )
    if (needsSubject && !groupDraft.subjectId) {
      setGroupFormError(copy.groups.subjectRequired)
      return
    }
    if (groupDraft.type === 'exam_revision' && !groupDraft.endsAt) {
      setGroupFormError(copy.groups.endsAtRequired)
      return
    }
    if (
      groupDraft.type === 'revision' &&
      countRevisionGroupsCreatedBy(groups.items, sessionProfileId) >=
        MAX_REVISION_GROUPS_PER_USER
    ) {
      setGroupFormError(copy.groups.revisionLimit)
      return
    }
    // Academic groups carry the « (Démo) » suffix in their name, like
    // the seeded groups — no group is ever presented as official.
    const name = isAcademicGroupType(groupDraft.type)
      ? `${groupDraft.name.trim()} (Démo)`
      : groupDraft.name.trim()
    const id = createId('cgroup')
    await groups.create({
      id,
      name,
      type: groupDraft.type,
      visibility: groupDraft.visibility,
      subjectId: needsSubject ? groupDraft.subjectId : undefined,
      session:
        groupDraft.type === 'exam_revision' ? groupDraft.session : undefined,
      endsAt:
        groupDraft.type === 'exam_revision' ? groupDraft.endsAt : undefined,
      createdBy: sessionProfileId,
      createdAt: new Date().toISOString().slice(0, 10),
    })
    // The creator becomes the manager of the group (active).
    await memberships.create({
      id: createId('gm'),
      groupId: id,
      userId: sessionProfileId,
      role: 'manager',
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    })
    setGroupDraft({
      name: '',
      type: 'revision',
      visibility: 'public',
      subjectId: '',
      session: 'normal',
      endsAt: '',
    })
    setGroupFormError('')
    setCreateGroupOpen(false)
    setCreatedGroupId(id)
    setGroupNotice(copy.groups.createSuccess)
  }

  const handlePin = async (post: CommunityPost, pinned: boolean) => {
    if (!isDemoAdmin || sessionProfileId === null) return
    await posts.update(post.id, {
      pinned,
      pinnedBy: pinned ? sessionProfileId : null,
      pinnedAt: pinned ? new Date().toISOString().slice(0, 10) : null,
    })
    // Pinning is traced in the moderation audit trail (L2.5).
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

  // --- Comments (L2.1, L2.2) ---------------------------------------------
  const handleSendComment = async () => {
    if (!canWrite || !selected || displayName === null) return
    // Archived group = read-only (publishing/commenting blocked;
    // reporting stays possible, L3.5). No commenting on a post
    // removed by moderation either (admin excepted).
    const selectedGroupRow = selected.groupId
      ? groupById.get(selected.groupId)
      : undefined
    if (selectedGroupRow && isGroupArchived(selectedGroupRow)) return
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
      createdAt: new Date().toISOString().slice(0, 10),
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

  /** Replies attach to the top-level ancestor: at most two levels. */
  const topLevelIdOf = (comment: CommunityComment) =>
    comment.parentId ?? comment.id

  const handleSendReply = async (parent: CommunityComment) => {
    if (!canWrite || !selected || displayName === null) return
    if (parent.deletedAt) return
    const selectedGroupRow = selected.groupId
      ? groupById.get(selected.groupId)
      : undefined
    if (selectedGroupRow && isGroupArchived(selectedGroupRow)) return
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
      createdAt: new Date().toISOString().slice(0, 10),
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
      editedAt: new Date().toISOString().slice(0, 10),
    })
    setEditingCommentId(null)
    setEditingCommentBody('')
    setEditCommentError('')
    setSaved(true)
  }

  /** Q4 default: a deleted comment stays as a placeholder so its
   * replies are never orphaned and the thread stays traceable. */
  const handleDeleteComment = async (comment: CommunityComment) => {
    if (!canManageComment(comment)) return
    await comments.update(comment.id, {
      deletedAt: new Date().toISOString().slice(0, 10),
    })
    setDeletingCommentId(null)
  }

  /** Only the author of the question can accept an answer, and at
   * most one answer is accepted: accepting a second one replaces the
   * first (store-level guard in the handler). */
  const handleAccept = async (comment: CommunityComment) => {
    if (!selected || !isOwnAuthorId(selected.authorId)) return
    if (isInArchivedGroup(selected)) return
    if (selected.kind !== 'question') return
    if (comment.deletedAt) return
    if (comment.parentId) return // only top-level comments can be accepted
    const previous = acceptedCommentFor(selected.id)
    if (previous && previous.id !== comment.id)
      await comments.update(previous.id, { isAccepted: false })
    await comments.update(comment.id, { isAccepted: true })
  }

  // --- Reporting (moderation lite) ---------------------------------------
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

  const loading =
    posts.loading ||
    comments.loading ||
    favourites.loading ||
    reactions.loading ||
    reports.loading ||
    moderation.loading ||
    groups.loading ||
    memberships.loading ||
    blocks.loading ||
    subjects.loading
  const error =
    posts.error ||
    comments.error ||
    favourites.error ||
    reactions.error ||
    reports.error ||
    moderation.error ||
    groups.error ||
    memberships.error ||
    blocks.error ||
    subjects.error
  const reload = () => {
    posts.reload()
    comments.reload()
    favourites.reload()
    reactions.reload()
    reports.reload()
    moderation.reload()
    groups.reload()
    memberships.reload()
    blocks.reload()
    subjects.reload()
  }

  const deletingComment =
    comments.items.find((item) => item.id === deletingCommentId) ?? null

  // Lot 3: defence in depth — a selected post inside a restricted
  // group the session cannot view (or whose group no longer exists)
  // shows the empty state, never its content.
  const selectedGroup =
    selected?.groupId !== undefined && selected.groupId !== null
      ? groupById.get(selected.groupId)
      : undefined
  const selectedVisible =
    selected !== null &&
    canSeePost(selected) &&
    (selected.groupId === undefined ||
      selected.groupId === null ||
      (selectedGroup !== undefined &&
        canViewGroup(selectedGroup, memberships.items, sessionProfileId)))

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
            disabled={isInArchivedGroup(post) || (!canWrite && kind !== 'like')}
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
    // L3.5: removed by moderation → placeholder for readers (the
    // admin still sees the content + badge); replies stay in place.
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
                !isInArchivedGroup(selected) &&
                !accepted ? (
                  <button
                    type="button"
                    onClick={() => void handleAccept(comment)}
                    className="text-xs font-semibold text-campus-teal hover:underline"
                  >
                    {copy.community.markAccepted}
                  </button>
                ) : null}
                {canWrite &&
                !(selectedGroup && isGroupArchived(selectedGroup)) &&
                !(selected?.status === 'removed' && !isDemoAdmin) ? (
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
                {canManageComment(comment) ? (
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

  // --- « Mes groupes » cards (Lot 3, L3.2) --------------------------------
  const groupQuery = groupSearch.trim().toLowerCase()
  const matchesGroupSearch = (item: CommunityGroup) =>
    groupQuery === '' || item.name.toLowerCase().includes(groupQuery)
  // L3.4 — discovery is wider than post access: `public` AND
  // `request` groups are listed (name/type/members + join/request
  // button) so the request flow is reachable, while their posts stay
  // member-only (`canViewGroup`). `invite` groups stay invisible to
  // non-members. See `isGroupDiscoverable` in groups.ts.
  const discoverableGroups = useMemo(
    () =>
      groups.items.filter(
        (item) =>
          isGroupDiscoverable(item, memberships.items, sessionProfileId) &&
          !myMembership(item.id),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groups.items, memberships.items, sessionProfileId],
  )

  const renderGroupCard = (item: CommunityGroup) => {
    const membership = myMembership(item.id)
    // L3.6: posts by blocked authors do not inflate the activity
    // count shown to the blocker.
    const stats = groupPostStats(
      posts.items.filter((post) => !isBlockedAuthor(post.authorId)),
      item.id,
    )
    const memberCount = groupMemberCount(memberships.items, item.id)
    // L3.4 — a discoverable-but-restricted group (`request`,
    // non-member) shows name/type/member count only: no post stats,
    // no subject line, never a post title.
    const canViewPosts = canViewGroup(
      item,
      memberships.items,
      sessionProfileId,
    )
    return (
      <Card key={item.id} className="flex flex-col p-5">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="text-2xl">
            {GROUP_TYPE_ICON[item.type]}
          </span>
          <div className="min-w-0 flex-1">
            <Link
              to={`/modules/community/groupes/${item.id}`}
              className="text-base font-bold leading-snug text-campus-navy hover:text-campus-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
            >
              {item.name}
            </Link>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge tone="blue">{copy.groups.types[item.type]}</Badge>
              <Badge tone="neutral">
                {copy.groups.visibilities[item.visibility]}
              </Badge>
              <Badge tone="accent">{copy.groups.demoBadge}</Badge>
              {membership?.role === 'manager' ? (
                <Badge tone="teal">{copy.groups.manager}</Badge>
              ) : null}
            </div>
          </div>
        </div>
        <p className="mt-3 text-sm text-campus-navy/60">
          {memberCount} {copy.groups.members}
          {canViewPosts && item.subjectId
            ? ` · ${subjectLabel(item.subjectId)}`
            : ''}
        </p>
        <p className="mt-1 flex-1 text-sm text-campus-navy/60">
          {!canViewPosts
            ? copy.groups.requestGroupPostsHidden
            : stats.count > 0
              ? `${copy.groups.recentActivity.replace('{count}', String(stats.count))}${
                  stats.latestAt
                    ? ` · ${copy.groups.lastPost.replace('{date}', formatDate(stats.latestAt.slice(0, 10), language))}`
                    : ''
                }`
              : copy.groups.noActivity}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-campus-navy/10 pt-3">
          {membership?.status === 'active' ? (
            <Link
              to={`/modules/community/groupes/${item.id}`}
              className="inline-flex items-center rounded-xl bg-campus-blue px-4 py-2 text-sm font-semibold text-white hover:bg-campus-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
            >
              {copy.groups.openGroup}
            </Link>
          ) : membership?.status === 'pending' ? (
            <>
              <Badge tone="accent">{copy.groups.requestPending}</Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleWithdrawRequest(item)}
              >
                {copy.groups.requestWithdraw}
              </Button>
            </>
          ) : membership?.status === 'invited' ? (
            <>
              <Badge tone="accent">{copy.groups.invitationReceived}</Badge>
              <Button
                size="sm"
                onClick={() => void handleAcceptInvitation(item)}
              >
                {copy.groups.acceptInvitation}
              </Button>
            </>
          ) : item.visibility === 'invite' ? (
            <p className="text-xs leading-5 text-campus-navy/55">
              {copy.groups.inviteOnlyNote}
            </p>
          ) : canWrite ? (
            <Button size="sm" onClick={() => void handleJoinGroup(item)}>
              {item.visibility === 'public'
                ? copy.groups.join
                : copy.groups.request}
            </Button>
          ) : (
            <Link
              to="/auth/login"
              className="inline-flex items-center rounded-xl border border-campus-navy/15 bg-campus-white px-4 py-2 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
            >
              {loginLabel}
            </Link>
          )}
        </div>
      </Card>
    )
  }

  return (
    <DemoPage
      title={copy.community.title}
      description={pageDescription}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {isDemoAdmin ? (
            <Link
              to="/espace/administration/moderation"
              className="inline-flex items-center rounded-xl border border-campus-navy/15 bg-campus-white px-4 py-2.5 text-sm font-semibold text-campus-navy hover:bg-campus-navy/5"
            >
              {copy.community.moderationLink}
            </Link>
          ) : null}
          {canWrite ? (
            <Button onClick={openCreate}>{copy.community.add}</Button>
          ) : undefined}
        </div>
      }
    >
      {!isLoggedIn ? (
        <p
          role="note"
          className="mb-5 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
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
      <p
        role="note"
        className="mb-5 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-xs leading-6 text-campus-navy/70"
      >
        {copy.community.demoNote}
      </p>
      {saved || reportNotice || groupNotice ? (
        <p
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {reportNotice || groupNotice || copy.common.saved}{' '}
          {createdGroupId && groupNotice ? (
            <Link
              to={`/modules/community/groupes/${createdGroupId}`}
              className="font-bold underline underline-offset-2 hover:text-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
            >
              {copy.groups.createSuccessOpen}
            </Link>
          ) : null}
        </p>
      ) : null}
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
        selectedVisible ? (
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
                <Badge tone="blue">{groupLabel(selected.group)}</Badge>
                {selected.groupId && selectedGroup ? (
                  <Link
                    to={`/modules/community/groupes/${selected.groupId}`}
                    className="inline-flex items-center gap-1 rounded-full bg-campus-blue/10 px-2.5 py-1 text-xs font-bold text-campus-blue hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                  >
                    👥 {selectedGroup.name}
                  </Link>
                ) : null}
                {selected.kind === 'question' ? (
                  <Badge tone="navy">{copy.community.kindQuestion}</Badge>
                ) : (
                  <Badge tone="neutral">{copy.community.kindDiscussion}</Badge>
                )}
                {selected.pinned ? (
                  <Badge tone="accent">📌 {copy.community.pinnedLabel}</Badge>
                ) : null}
                {selected.kind === 'question' && acceptedCommentFor(selected.id) ? (
                  <Badge tone="teal">{copy.community.resolvedLabel}</Badge>
                ) : null}
                {selected.anonymous ? (
                  <Badge tone="neutral">{copy.community.anonymousLabel}</Badge>
                ) : null}
                {selected.status !== undefined && selected.status !== 'visible' ? (
                  <Badge tone="accent">
                    {selected.status === 'removed'
                      ? copy.community.removedNote
                      : copy.community.hiddenPendingNote}
                  </Badge>
                ) : null}
                <span className="ms-auto text-xs text-campus-navy/45">
                  {formatDate(selected.createdAt.slice(0, 10), language)}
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
              {selected.status === 'removed' && !isDemoAdmin ? null : (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  variant={
                    favourites.isFavourite('post', selected.id)
                      ? 'secondary'
                      : 'outline'
                  }
                  size="sm"
                  onClick={() => void favourites.toggle('post', selected.id)}
                  aria-pressed={favourites.isFavourite('post', selected.id)}
                >
                  {favourites.isFavourite('post', selected.id)
                    ? copy.community.saved
                    : copy.community.save}
                </Button>
                {canModerate ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handlePin(selected, !(selected.pinned ?? false))}
                  >
                    {selected.pinned ? copy.community.unpin : copy.community.pin}
                  </Button>
                ) : null}
                {canWrite &&
                selected.authorId &&
                !selected.anonymous &&
                !isOwnAuthorId(selected.authorId) ? (
                  <MessageEntryButton
                    targetId={selected.authorId}
                    variant="outline"
                  />
                ) : null}
                {canReport(selected) ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setReporting({ targetType: 'post', targetId: selected.id })
                      setReportReason('spam')
                      setReportDetail('')
                      setReportNotice('')
                    }}
                  >
                    {copy.community.report}
                  </Button>
                ) : null}
                {canManagePost(selected) ? (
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
                {topLevelComments.map((comment) => renderComment(comment, 0))}
              </ul>
            )}

            {selectedGroup && isGroupArchived(selectedGroup) ? (
              <p
                role="note"
                className="mt-4 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
              >
                {copy.groups.archivedReadOnly}
              </p>
            ) : selected.status === 'removed' && !isDemoAdmin ? null : canWrite ? (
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
                  onChange={(event) => setCommentBody(event.target.value)}
                  className="mt-2 min-h-24 w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm leading-6 text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                />
                {commentError ? (
                  <p role="alert" className="mt-2 text-sm font-medium text-red-600">
                    {commentError}
                  </p>
                ) : null}
                <Button className="mt-3" onClick={() => void handleSendComment()}>
                  {copy.community.sendComment}
                </Button>
              </div>
            ) : (
              <p
                role="note"
                className="mt-4 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold leading-6 text-amber-900"
              >
                {loginToParticipateNote}{' '}
                <Link
                  to="/auth/login"
                  className="underline underline-offset-2 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-campus-blue"
                >
                  {loginLabel}
                </Link>
              </p>
            )}
          </div>
        ) : (
          <DemoEmpty
            title={copy.community.emptyTitle}
            description={copy.community.emptyText}
          />
        )
      ) : (
        <>
          {/* Lot 3 (L3.2) — « Mes groupes » + découverte + création. */}
          <section aria-label={copy.groups.title} className="mb-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-bold text-campus-navy">
                {copy.groups.myGroups}
              </h2>
              <div className="ms-auto w-full sm:w-72">
                <input
                  type="search"
                  value={groupSearch}
                  onChange={(event) => setGroupSearch(event.target.value)}
                  placeholder={copy.groups.myGroupsSearch}
                  aria-label={copy.groups.myGroupsSearch}
                  className="w-full rounded-xl border border-campus-navy/15 bg-campus-white px-3.5 py-2.5 text-sm text-campus-navy shadow-sm outline-none placeholder:text-campus-navy/35 focus:border-campus-blue focus:ring-2 focus:ring-campus-blue/20"
                />
              </div>
            </div>
            {isLoggedIn ? (
              myGroups.filter(matchesGroupSearch).length === 0 ? (
                <p className="mt-3 text-sm text-campus-navy/55">
                  <span className="font-semibold text-campus-navy">
                    {copy.groups.myGroupsEmpty}
                  </span>{' '}
                  {copy.groups.myGroupsEmptyText}
                </p>
              ) : (
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  {myGroups
                    .filter(matchesGroupSearch)
                    .map((item) => renderGroupCard(item))}
                </div>
              )
            ) : null}
            {discoverableGroups.filter(matchesGroupSearch).length > 0 ? (
              <>
                <h3 className="mt-6 text-base font-bold text-campus-navy">
                  {copy.groups.discoverGroups}
                </h3>
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  {discoverableGroups
                    .filter(matchesGroupSearch)
                    .map((item) => renderGroupCard(item))}
                </div>
              </>
            ) : null}
            {creatableTypes.length > 0 ? (
              <div className="mt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    const next = !createGroupOpen
                    setCreateGroupOpen(next)
                    if (next) {
                      // Default type = first type this role may create.
                      setGroupDraft((current) => ({
                        ...current,
                        type: creatableTypes[0],
                      }))
                      setGroupFormError('')
                    }
                  }}
                >
                  {copy.groups.create}
                </Button>
                {createGroupOpen ? (
                  <Card className="mt-3 p-5">
                    <p className="text-xs leading-5 text-campus-navy/55">
                      {copy.groups.createHint}
                    </p>
                    <div className="mt-4 space-y-4">
                      <FormField
                        label={copy.groups.fieldName}
                        value={groupDraft.name}
                        maxLength={80}
                        onChange={(event) =>
                          setGroupDraft((current) => ({
                            ...current,
                            name: event.target.value,
                          }))
                        }
                        required
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <SelectField
                          label={copy.groups.fieldType}
                          value={groupDraft.type}
                          onChange={(event) =>
                            setGroupDraft((current) => ({
                              ...current,
                              type: event.target.value as CommunityGroupType,
                            }))
                          }
                          options={creatableTypes.map((type) => ({
                            value: type,
                            label: copy.groups.types[type],
                          }))}
                        />
                        <SelectField
                          label={copy.groups.fieldVisibility}
                          value={groupDraft.visibility}
                          onChange={(event) =>
                            setGroupDraft((current) => ({
                              ...current,
                              visibility: event.target.value as
                                | 'public'
                                | 'request'
                                | 'invite',
                            }))
                          }
                          options={[
                            {
                              value: 'public',
                              label: copy.groups.visibilities.public,
                            },
                            {
                              value: 'request',
                              label: copy.groups.visibilities.request,
                            },
                            {
                              value: 'invite',
                              label: copy.groups.visibilities.invite,
                            },
                          ]}
                        />
                      </div>
                      {['subject', 'teacher_official', 'exam_revision'].includes(
                        groupDraft.type,
                      ) ? (
                        <SelectField
                          label={copy.groups.fieldSubject}
                          value={groupDraft.subjectId}
                          onChange={(event) =>
                            setGroupDraft((current) => ({
                              ...current,
                              subjectId: event.target.value,
                            }))
                          }
                          options={[
                            {
                              value: '',
                              label: copy.groups.subjectPlaceholder,
                            },
                            ...subjects.items.map((item) => ({
                              value: item.id,
                              label: `${item.code} — ${item.name[language] ?? item.name.fr}`,
                            })),
                          ]}
                        />
                      ) : null}
                      {groupDraft.type === 'exam_revision' ? (
                        <div className="grid gap-4 sm:grid-cols-2">
                          <SelectField
                            label={copy.groups.fieldSession}
                            value={groupDraft.session}
                            onChange={(event) =>
                              setGroupDraft((current) => ({
                                ...current,
                                session: event.target.value as ExamSession,
                              }))
                            }
                            options={(
                              Object.entries(
                                copy.exams.sessions,
                              ) as [ExamSession, string][]
                            ).map(([value, label]) => ({ value, label }))}
                          />
                          <FormField
                            label={copy.groups.fieldEndsAt}
                            type="date"
                            value={groupDraft.endsAt}
                            onChange={(event) =>
                              setGroupDraft((current) => ({
                                ...current,
                                endsAt: event.target.value,
                              }))
                            }
                            required
                          />
                        </div>
                      ) : null}
                      <p className="text-xs leading-5 text-campus-navy/50">
                        {copy.groups.groupNameHint}
                      </p>
                      {groupFormError ? (
                        <p
                          role="alert"
                          className="text-sm font-medium text-red-600"
                        >
                          {groupFormError}
                        </p>
                      ) : null}
                      <div className="flex gap-2">
                        <Button onClick={() => void handleCreateGroup()}>
                          {copy.groups.create}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setCreateGroupOpen(false)}
                        >
                          {copy.common.cancel}
                        </Button>
                      </div>
                    </div>
                  </Card>
                ) : null}
              </div>
            ) : null}
          </section>

          <DemoToolbar
            search={search}
            onSearchChange={setSearch}
            placeholder={copy.community.searchPlaceholder}
            resultCount={filtered.length}
          >
            <DemoFilterSelect
              label={copy.groups.groupFilterLabel}
              value={groupFilter}
              onChange={setGroupFilter}
              options={[
                {
                  value: 'all',
                  label: `${copy.groups.groupFilterLabel} — ${copy.common.all}`,
                },
                { value: 'none', label: copy.groups.filterNone },
                ...visibleGroups.map((item) => ({
                  value: item.id,
                  label: item.name,
                })),
              ]}
            />
            <DemoFilterSelect
              label={copy.community.sortLabel}
              value={sort}
              onChange={(value) => setSort(value as SortKey)}
              options={[
                { value: 'recent', label: copy.community.sortRecent },
                { value: 'discussed', label: copy.community.sortDiscussed },
                { value: 'liked', label: copy.community.sortLiked },
              ]}
            />
          </DemoToolbar>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-campus-navy">
              <input
                type="checkbox"
                checked={unansweredOnly}
                onChange={(event) => setUnansweredOnly(event.target.checked)}
                className="size-4 accent-campus-blue"
              />
              {copy.community.unansweredOnly}
            </label>
          </div>

          <div className="mt-6">
            {loading ? (
              <DemoLoading />
            ) : error ? (
              <DemoError onRetry={reload} />
            ) : filtered.length === 0 ? (
              <DemoEmpty
                title={copy.community.emptyTitle}
                description={copy.community.emptyText}
              />
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {filtered.map((item) => {
                  const commentCount = commentCountFor(item.id)
                  const savedPost = favourites.isFavourite('post', item.id)
                  const removedForReader =
                    item.status === 'removed' && !isDemoAdmin
                  return (
                    <Card key={item.id} className="flex flex-col p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="blue">{groupLabel(item.group)}</Badge>
                        {item.groupId && groupById.get(item.groupId) ? (
                          <Link
                            to={`/modules/community/groupes/${item.groupId}`}
                            className="inline-flex items-center gap-1 rounded-full bg-campus-blue/10 px-2.5 py-1 text-xs font-bold text-campus-blue hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                          >
                            👥 {groupById.get(item.groupId)?.name}
                          </Link>
                        ) : null}
                        {item.kind === 'question' ? (
                          <Badge tone="navy">{copy.community.kindQuestion}</Badge>
                        ) : null}
                        {item.pinned ? (
                          <Badge tone="accent">📌 {copy.community.pinnedLabel}</Badge>
                        ) : null}
                        {item.kind === 'question' && acceptedCommentFor(item.id) ? (
                          <Badge tone="teal">{copy.community.resolvedLabel}</Badge>
                        ) : null}
                        <span className="text-xs text-campus-navy/45">
                          {formatDate(item.createdAt.slice(0, 10), language)}
                        </span>
                        {savedPost ? (
                          <Badge tone="teal">{copy.community.saved}</Badge>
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
                        {removedForReader ? null : reactionButtons(item)}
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
                                setReporting({ targetType: 'post', targetId: item.id })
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

      <Modal
        open={editorOpen}
        title={editing ? copy.community.edit : copy.community.add}
        description={copy.common.demoActionNote}
        onClose={() => setEditorOpen(false)}
        closeLabel={copy.common.close}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              {copy.common.cancel}
            </Button>
            <Button type="submit" form="post-form">
              {copy.common.save}
            </Button>
          </>
        }
      >
        <form
          id="post-form"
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
            {editing ? (
              <p className="rounded-xl border border-campus-navy/10 bg-campus-surface px-3.5 py-2.5 text-sm text-campus-navy/70">
                <span className="font-semibold text-campus-navy">
                  {copy.groups.groupFilterLabel} :{' '}
                </span>
                {editing.groupId && groupById.get(editing.groupId)
                  ? groupById.get(editing.groupId)?.name
                  : copy.groups.noGroup}
              </p>
            ) : (
              <SelectField
                label={copy.groups.groupFilterLabel}
                value={draft.groupId}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    groupId: event.target.value,
                  }))
                }
                options={[
                  { value: '', label: copy.groups.noGroup },
                  ...postableGroups.map((item) => ({
                    value: item.id,
                    label: item.name,
                  })),
                ]}
              />
            )}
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
            {language === 'ar'
              ? 'النشر في مجموعة يجعل المنشور ظاهرًا لأعضائها فقط (المجموعات بطلب أو بدعوة). المجموعات مساحات تجريبية: بيانات محاكاة، ظاهرة في هذا المتصفح فقط.'
              : 'Publier dans un groupe rend la publication visible uniquement par ses membres (groupes sur demande ou sur invitation). Les groupes sont des espaces de démonstration : données simulées, visibles dans ce navigateur uniquement.'}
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
            // Deleting a post also deletes its comments: previously
            // they were orphaned (AUDIT §4.13).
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
          // D14-10 — deleting a post also removes its favourites entry,
          // otherwise the favourite survives as an orphan in the
          // `favourites` collection (shown as « Élément supprimé de la
          // démo » on /modules/favoris).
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
          if (!deletingComment || !canManageComment(deletingComment)) return
          // Soft delete (L2.1, Q4): the comment becomes a placeholder
          // and its replies stay in place — no silent disappearance.
          void handleDeleteComment(deletingComment)
        }}
      />
    </DemoPage>
  )
}

export default function CommunityPage() {
  const { language } = useDemoCopy()
  const copy = communityCopy[language]
  // Lot D cut-over: real mode serves the Supabase Community (SQL 14),
  // never the demo store.
  if (isRealModule('community')) {
    return (
      <RealPage title={copy.title} description={copy.description}>
        <RealCommunity />
      </RealPage>
    )
  }
  return <DemoCommunityPage />
}
