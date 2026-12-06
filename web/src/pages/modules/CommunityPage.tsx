import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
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
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type {
  CommunityComment,
  CommunityPost,
  PostReactionKind,
  ReportReason,
  ReportTargetType,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

interface PostDraft {
  title: string
  body: string
  group: string
  anonymous: boolean
  kind: 'discussion' | 'question'
}

const emptyDraft: PostDraft = {
  title: '',
  body: '',
  group: 'entraide',
  anonymous: false,
  kind: 'discussion',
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

export default function CommunityPage() {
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
  const canManagePost = (post: CommunityPost) =>
    isOwnAuthorId(post.authorId)
  const canManageComment = (comment: CommunityComment) =>
    isOwnAuthorId(comment.authorId)

  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('all')
  const [sort, setSort] = useState<SortKey>('recent')
  const [unansweredOnly, setUnansweredOnly] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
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

  usePageTitle(copy.community.title)

  // L2.6 — mark the posts present at this visit as seen, so the
  // sidebar "new" badge only counts posts created afterwards.
  // L2-BUG-01: mark seen ONLY once per visit (mount), never again
  // when the list changes afterwards — the previous effect re-ran on
  // every change of posts.items, so a post created during the visit
  // was marked seen immediately and the badge could never exceed 0.
  const seenMarkedForVisitRef = useRef(false)
  useEffect(() => {
    if (seenMarkedForVisitRef.current) return
    if (posts.loading) return
    seenMarkedForVisitRef.current = true
    try {
      localStorage.setItem(
        SEEN_POSTS_KEY,
        JSON.stringify(posts.items.map((item) => item.id)),
      )
    } catch {
      // Storage unavailable: the badge simply never shows.
    }
  }, [posts.loading, posts.items])

  const selected = posts.items.find((item) => item.id === selectedId) ?? null

  /** A hidden/removed post is visible only to the demo admin. */
  const canSeePost = (post: CommunityPost) =>
    post.status === undefined ||
    post.status === 'visible' ||
    isDemoAdmin
  const canSeeComment = (comment: CommunityComment) =>
    comment.status === undefined ||
    comment.status === 'visible' ||
    isDemoAdmin

  const acceptedCommentFor = (postId: string) =>
    comments.items.find(
      (comment) =>
        comment.postId === postId &&
        comment.isAccepted &&
        !comment.deletedAt,
    ) ?? null

  const commentCountFor = (postId: string) =>
    comments.items.filter(
      (comment) => comment.postId === postId && !comment.deletedAt,
    ).length

  const query = search.trim().toLowerCase()
  const filtered = useMemo(() => {
    // Search covers comment bodies too (L2.4): a word found only in a
    // comment still finds the post.
    const commentTextByPost = new Map<string, string>()
    for (const comment of comments.items) {
      if (comment.deletedAt) continue
      const current = commentTextByPost.get(comment.postId) ?? ''
      commentTextByPost.set(comment.postId, `${current} ${comment.body}`)
    }
    const list = posts.items
      .filter((item) => canSeePost(item))
      .filter((item) => {
        if (group !== 'all' && item.group !== group) return false
        if (unansweredOnly) {
          if (item.kind !== 'question') return false
          if (acceptedCommentFor(item.id)) return false
        }
        if (!query) return true
        const haystack = [
          item.title,
          item.body,
          item.author,
          commentTextByPost.get(item.id) ?? '',
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(query)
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
  }, [posts.items, comments.items, group, query, sort, unansweredOnly, isDemoAdmin])

  const selectedComments = useMemo(
    () =>
      comments.items
        .filter((item) => item.postId === selectedId && canSeeComment(item))
        .sort((left, right) => {
          // The accepted answer sorts first (L2.2), then chronology.
          if ((right.isAccepted ?? false) !== (left.isAccepted ?? false))
            return Number(right.isAccepted ?? false) - Number(left.isAccepted ?? false)
          return left.createdAt.localeCompare(right.createdAt)
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [comments.items, selectedId, isDemoAdmin],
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

  // D13 — the four values (Entraide / Ressources / Projets / Général)
  // are topic tags on a post, not groups: no group exists behind any
  // of them. The stored field is still named `group` (legacy demo
  // field); only the visible label/copy changes. Per §6 decision 8
  // the label is « Thème » (FR) / « الموضوع » (AR).
  const topicLabel = language === 'ar' ? 'الموضوع' : 'Thème'
  const pageDescription =
    language === 'ar'
      ? 'منتدى تجريبي: انشر وعلّق وتفاعل. المنشورات مصنّفة حسب الموضوع، لا حسب المجموعة: لا توجد مجموعات بعد.'
      : 'Forum de démonstration : publiez, commentez et réagissez. Les publications sont classées par thème, pas par groupe : aucun groupe n’existe encore.'
  const loginToParticipateNote =
    language === 'ar'
      ? 'القراءة مفتوحة للجميع، لكن النشر أو التعليق يتطلب تسجيل الدخول.'
      : 'La lecture est libre, mais publier ou commenter nécessite une session connectée.'
  const loginLabel = language === 'ar' ? 'تسجيل الدخول' : 'Se connecter'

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
  }

  const toggleLike = (item: CommunityPost) => {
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
      anonymous: item.anonymous,
      kind: item.kind ?? 'discussion',
    })
    setFormError('')
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!canWrite || displayName === null) return
    if (editing && !canManagePost(editing)) return
    if (!draft.title.trim() || !draft.body.trim() || !draft.group) {
      setFormError(copy.common.required)
      return
    }
    const payload = {
      title: draft.title.trim(),
      body: draft.body.trim(),
      group: draft.group,
      anonymous: draft.anonymous,
      kind: draft.kind,
    }
    if (editing) await posts.update(editing.id, payload)
    else
      await posts.create({
        id: createId('post'),
        ...payload,
        author: displayName,
        authorId: sessionProfileId,
        authorRole: role ?? null,
        createdAt: new Date().toISOString().slice(0, 10),
        likes: 0,
      })
    setEditorOpen(false)
    setSaved(true)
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
        row.reporterId === sessionProfileId,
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
    moderation.loading
  const error =
    posts.error ||
    comments.error ||
    favourites.error ||
    reactions.error ||
    reports.error ||
    moderation.error
  const reload = () => {
    posts.reload()
    comments.reload()
    favourites.reload()
    reactions.reload()
    reports.reload()
    moderation.reload()
  }

  const deletingComment =
    comments.items.find((item) => item.id === deletingCommentId) ?? null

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
            disabled={!canWrite && kind !== 'like'}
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
        {deleted ? (
          <p className="text-sm italic text-campus-navy/45">
            {copy.community.deletedComment}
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
                !accepted ? (
                  <button
                    type="button"
                    onClick={() => void handleAccept(comment)}
                    className="text-xs font-semibold text-campus-teal hover:underline"
                  >
                    {copy.community.markAccepted}
                  </button>
                ) : null}
                {canWrite ? (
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
        {replyToId === comment.id && !deleted ? (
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
      {saved || reportNotice ? (
        <p
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {reportNotice || copy.common.saved}
        </p>
      ) : null}
      {selected ? (
        canSeePost(selected) ? (
          <div>
            <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
              ← {copy.community.backToPosts}
            </Button>
            <Card className="mt-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">{groupLabel(selected.group)}</Badge>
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
                  {formatDate(selected.createdAt, language)}
                </span>
              </div>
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

            {canWrite ? (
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
          <DemoToolbar
            search={search}
            onSearchChange={setSearch}
            placeholder={copy.community.searchPlaceholder}
            resultCount={filtered.length}
          >
            <DemoFilterSelect
              label={topicLabel}
              value={group}
              onChange={setGroup}
              options={[
                {
                  value: 'all',
                  label: `${topicLabel} — ${copy.common.all}`,
                },
                ...Object.entries(copy.community.groups).map(
                  ([value, label]) => ({ value, label }),
                ),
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
                  return (
                    <Card key={item.id} className="flex flex-col p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="blue">{groupLabel(item.group)}</Badge>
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
                          {formatDate(item.createdAt, language)}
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
                        {item.title}
                      </button>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-campus-blue">
                        <span>{displayAuthor(item)}</span>
                        {roleBadge(item, item.anonymous)}
                      </p>
                      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-campus-navy/60">
                        {item.body}
                      </p>
                      <div className="mt-4 border-t border-campus-navy/10 pt-3">
                        {reactionButtons(item)}
                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedId(item.id)}
                          >
                            {copy.community.comments} ({commentCount})
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="ms-auto"
                            onClick={() => void favourites.toggle('post', item.id)}
                            aria-pressed={savedPost}
                          >
                            {savedPost
                              ? copy.community.saved
                              : copy.community.save}
                          </Button>
                          {canReport(item) ? (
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
            onChange={(event) =>
              setDraft((current) => ({ ...current, title: event.target.value }))
            }
            required
          />
          <TextareaField
            label={copy.community.fields.body}
            value={draft.body}
            rows={4}
            onChange={(event) =>
              setDraft((current) => ({ ...current, body: event.target.value }))
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={topicLabel}
              value={draft.group}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  group: event.target.value,
                }))
              }
              options={Object.entries(copy.community.groups).map(
                ([value, label]) => ({ value, label }),
              )}
            />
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
              ? 'ستصل مجموعات النقاش مع المجتمع الكامل (المرحلة 9) — في الوقت الحالي، هذا يصنّف المنشور حسب الموضوع فقط.'
              : 'Les groupes de discussion arrivent avec la communauté complète (Phase 9) — pour l’instant, ceci classe simplement la publication par thème.'}
          </p>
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
          if (selectedId === postId) setSelectedId(null)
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
