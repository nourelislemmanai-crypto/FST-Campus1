import { useMemo, useState } from 'react'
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
import { HeartIcon } from '../../components/ui/icons'
import { createId, formatDate } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useFavourites } from '../../features/demo/useFavourites'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type { CommunityComment, CommunityPost } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

interface PostDraft {
  title: string
  body: string
  group: string
  anonymous: boolean
}

const emptyDraft: PostDraft = {
  title: '',
  body: '',
  group: 'entraide',
  anonymous: false,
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

export default function CommunityPage() {
  const { language, copy } = useDemoCopy()
  const {
    displayName,
    sessionProfileId,
    isLoggedIn,
    isOwnAuthorId,
  } = useDemoIdentity()
  const posts = useDemoCollection('communityPosts')
  const comments = useDemoCollection('communityComments')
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
  // comment.
  const canWrite = isLoggedIn && displayName !== null
  const canManagePost = (post: CommunityPost) =>
    isOwnAuthorId(post.authorId)
  const canManageComment = (comment: CommunityComment) =>
    isOwnAuthorId(comment.authorId)

  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('all')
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

  usePageTitle(copy.community.title)

  const selected = posts.items.find((item) => item.id === selectedId) ?? null

  const query = search.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      posts.items
        .filter((item) => {
          if (group !== 'all' && item.group !== group) return false
          if (!query) return true
          return [item.title, item.body, item.author]
            .join(' ')
            .toLowerCase()
            .includes(query)
        })
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    [posts.items, group, query],
  )

  const selectedComments = useMemo(
    () =>
      comments.items
        .filter((item) => item.postId === selectedId)
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt)),
    [comments.items, selectedId],
  )

  const groupLabel = (value: string) =>
    copy.community.groups[value] ?? value

  const displayAuthor = (item: CommunityPost) =>
    item.anonymous ? copy.community.anonymousLabel : item.author

  // D13 — the four values (Entraide / Ressources / Projets / Général)
  // are topic tags on a post, not groups: no group exists behind any
  // of them. The stored field is still named `group` (legacy demo
  // field); only the visible label/copy changes. Per §6 decision 8
  // the label is « Thème » (FR) / « الموضوع » (AR).
  // demoTranslations.ts is outside this fix's scope, so the new label
  // and description are inline FR/AR copy.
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
    }
    if (editing) await posts.update(editing.id, payload)
    else
      await posts.create({
        id: createId('post'),
        ...payload,
        author: displayName,
        authorId: sessionProfileId,
        createdAt: new Date().toISOString().slice(0, 10),
        likes: 0,
      })
    setEditorOpen(false)
    setSaved(true)
  }

  const toggleLike = (item: CommunityPost) => {
    const liked = likedIds.has(item.id)
    const next = new Set(likedIds)
    if (liked) next.delete(item.id)
    else next.add(item.id)
    setLikedIds(next)
    try {
      localStorage.setItem(LIKED_POSTS_KEY, JSON.stringify([...next]))
    } catch {
      // Storage unavailable: the like count below still persists in the
      // demo store, only the toggle memory is lost for this session.
    }
    void posts.update(item.id, {
      likes: Math.max(0, item.likes + (liked ? -1 : 1)),
    })
  }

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
      body: commentBody.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    })
    setCommentBody('')
    setCommentError('')
    setSaved(true)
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

  const loading = posts.loading || comments.loading || favourites.loading
  const error = posts.error || comments.error || favourites.error
  const reload = () => {
    posts.reload()
    comments.reload()
    favourites.reload()
  }

  const deletingComment =
    comments.items.find((item) => item.id === deletingCommentId) ?? null

  return (
    <DemoPage
      title={copy.community.title}
      description={pageDescription}
      actions={
        canWrite ? (
          <Button onClick={openCreate}>{copy.community.add}</Button>
        ) : undefined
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
      {selected ? (
        <div>
          <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
            ← {copy.community.backToPosts}
          </Button>
          <Card className="mt-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{groupLabel(selected.group)}</Badge>
              {selected.anonymous ? (
                <Badge tone="neutral">{copy.community.anonymousLabel}</Badge>
              ) : null}
              <span className="ms-auto text-xs text-campus-navy/45">
                {formatDate(selected.createdAt, language)}
              </span>
            </div>
            <h2 className="mt-3 text-xl font-bold text-campus-navy">
              {selected.title}
            </h2>
            <p className="mt-1 text-sm font-semibold text-campus-blue">
              {displayAuthor(selected)}
            </p>
            <p className="mt-3 text-sm leading-7 text-campus-navy/70">
              {selected.body}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-campus-navy/10 pt-3">
              <Button
                variant={likedIds.has(selected.id) ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => toggleLike(selected)}
                aria-pressed={likedIds.has(selected.id)}
              >
                {likedIds.has(selected.id)
                  ? copy.community.unlike
                  : copy.community.like}{' '}
                · {selected.likes}
              </Button>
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
          {selectedComments.length === 0 ? (
            <p className="mt-2 text-sm text-campus-navy/55">
              {copy.community.noComments}
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {selectedComments.map((comment) => (
                <li
                  key={comment.id}
                  className="rounded-2xl border border-campus-navy/10 bg-campus-white p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-campus-navy">
                      {isOwnAuthorId(comment.authorId)
                        ? copy.community.authorYou
                        : comment.author}
                    </span>
                    <span className="text-xs text-campus-navy/45">
                      {formatDate(comment.createdAt, language)}
                    </span>
                    {canManageComment(comment) ? (
                      <button
                        type="button"
                        onClick={() => setDeletingCommentId(comment.id)}
                        className="ms-auto text-xs font-semibold text-red-600 hover:underline"
                      >
                        {copy.community.deleteComment}
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-6 text-campus-navy/70">
                    {comment.body}
                  </p>
                </li>
              ))}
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
                className="underline underline-offset-2 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
              >
                {loginLabel}
              </Link>
            </p>
          )}
        </div>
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
          </DemoToolbar>

          {saved ? (
            <p
              role="status"
              className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
            >
              {copy.common.saved}
            </p>
          ) : null}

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
                  const commentCount = comments.items.filter(
                    (comment) => comment.postId === item.id,
                  ).length
                  const savedPost = favourites.isFavourite('post', item.id)
                  return (
                    <Card key={item.id} className="flex flex-col p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="blue">{groupLabel(item.group)}</Badge>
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
                      <p className="mt-1 text-sm font-semibold text-campus-blue">
                        {displayAuthor(item)}
                      </p>
                      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-campus-navy/60">
                        {item.body}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-campus-navy/10 pt-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleLike(item)}
                          aria-pressed={likedIds.has(item.id)}
                        >
                          <HeartIcon
                            className={
                              likedIds.has(item.id)
                                ? 'size-4 fill-red-500 text-red-500'
                                : 'size-4'
                            }
                          />
                          <span className="ms-1">
                            {copy.community.likes.replace(
                              '{count}',
                              String(item.likes),
                            )}
                          </span>
                        </Button>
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
          void (async () => {
            // Deleting a post also deletes its comments: previously
            // they were orphaned (AUDIT §4.13).
            await Promise.all(
              orphaned.map((comment) => comments.remove(comment.id)),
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
          void comments.remove(deletingComment.id)
          setDeletingCommentId(null)
        }}
      />
    </DemoPage>
  )
}
