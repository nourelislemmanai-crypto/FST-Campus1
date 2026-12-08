import { useMemo, useState } from 'react'
import { isRealModule } from '../../features/connection/cutover'
import { connectionCopy } from '../../features/connection/copy'
import { RealNotifications } from '../../features/connection/RealNotifications'
import { RealPage } from '../../features/connection/RealPage'
import { useLanguage } from '../../features/i18n'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { CheckboxField } from '../../components/demo/Fields'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { createId, formatDate } from '../../features/demo/utils'
import {
  NOTIFICATION_PREFERENCE_TYPES,
  notificationPreferenceEnabled,
} from '../../features/demo/notifications'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import { useDemoIdentity } from '../../features/auth/useDemoIdentity'
import type {
  NotificationItem,
  NotificationPreferenceType,
  NotificationType,
} from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

type TypeFilter = NotificationType | 'all'

const typeTone: Record<NotificationType, 'blue' | 'accent' | 'teal'> = {
  system: 'blue',
  announcement: 'accent',
  account: 'teal',
  // Lot 3 (L3.7): tones for the community/messaging types.
  community_reply: 'blue',
  community_reaction: 'teal',
  group_post: 'accent',
  group_membership: 'teal',
  moderation: 'accent',
  message: 'blue',
}

/**
 * Lot 3 (L3.7) — local notifications.
 *
 * Recipients: seeded notifications have no `userId` and stay global
 * (visible to everyone, visitor included — legacy behaviour).
 * Produced notifications carry a `userId` and are shown ONLY to that
 * session; a visitor sees the globals alone.
 *
 * Deep links: a notification with a target links to its content —
 * a group post opens on its group page (`?post=`), a public post on
 * Community (`?post=`), a comment on its parent post, a group on
 * its page, a profile on `/profils/:id`, a report on the moderation
 * queue, and `community` on the Community page. The landing page
 * re-checks visibility (membership, moderation status, blocking)
 * and shows an honest « contenu indisponible » notice instead of
 * leaking a title when the content is no longer visible. Clicking
 * a link also marks the notification read.
 *
 * Preferences: one toggle per type (6 types; `message` is produced
 * by Lot 4 L4.5 — other active participants only, muted
 * conversations and disabled preference stay silent, and the
 * notification never carries the message text), saved immediately to
 * `notificationPreferences` (update, or create when the row is
 * missing — a missing row counts as enabled). A visitor gets no
 * toggles, only a login note. Everything here is local to this
 * browser: no push, no email, no real delivery.
 */
function DemoNotificationsPage() {
  const { language, copy } = useDemoCopy()
  const { sessionProfileId, isLoggedIn } = useDemoIdentity()
  const collection = useDemoCollection('notifications')
  const preferences = useDemoCollection('notificationPreferences')
  const posts = useDemoCollection('communityPosts')
  const comments = useDemoCollection('communityComments')

  const [search, setSearch] = useState('')
  const [type, setType] = useState<TypeFilter>('all')
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.notifications.title)

  // Globals (no userId) + this session's own notifications only.
  const visibleItems = useMemo(
    () =>
      collection.items.filter(
        (item) =>
          item.userId === undefined || item.userId === sessionProfileId,
      ),
    [collection.items, sessionProfileId],
  )

  const unreadCount = visibleItems.filter((item) => !item.read).length

  const query = search.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      visibleItems
        .filter((item) => {
          if (type !== 'all' && item.type !== type) return false
          if (readFilter === 'unread' && item.read) return false
          if (readFilter === 'read' && !item.read) return false
          if (!query) return true
          return [item.title, item.body]
            .join(' ')
            .toLowerCase()
            .includes(query)
        })
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    [visibleItems, type, readFilter, query],
  )

  const markRead = (id: string) => {
    void collection.update(id, { read: true })
    setSaved(true)
  }

  const markAllRead = async () => {
    const unread = visibleItems.filter((item) => !item.read)
    await Promise.all(
      unread.map((item) => collection.update(item.id, { read: true })),
    )
    setSaved(true)
  }

  /** Deep-link destination for a notification, or null (no target). */
  const targetHref = (item: NotificationItem): string | null => {
    if (!item.targetType) return null
    if (item.targetType === 'community') return '/modules/community'
    if (!item.targetId) return null
    if (item.targetType === 'group') {
      return `/modules/community/groupes/${item.targetId}`
    }
    if (item.targetType === 'profile') return `/profils/${item.targetId}`
    if (item.targetType === 'conversation') {
      // The Messages page re-checks active participation: a
      // departed/non-participant recipient gets an honest refusal
      // and no content.
      return `/modules/messages?conversation=${encodeURIComponent(item.targetId)}`
    }
    if (item.targetType === 'report') {
      return '/espace/administration/moderation'
    }
    // post / comment: resolve to the parent post, then to its group
    // page when it belongs to a group, else to Community. An
    // unresolvable id still links to `?post=<id>`: the landing page
    // shows the honest unavailable notice, never a leaked title.
    const postId =
      item.targetType === 'comment'
        ? (comments.items.find((comment) => comment.id === item.targetId)
            ?.postId ?? item.targetId)
        : item.targetId
    const post = posts.items.find((entry) => entry.id === postId)
    if (post?.groupId) {
      return `/modules/community/groupes/${post.groupId}?post=${post.id}`
    }
    return `/modules/community?post=${postId}`
  }

  const togglePreference = async (
    prefType: NotificationPreferenceType,
    enabled: boolean,
  ) => {
    if (sessionProfileId === null) return
    const row = preferences.items.find(
      (item) => item.userId === sessionProfileId && item.type === prefType,
    )
    if (row) {
      await preferences.update(row.id, { enabled })
    } else {
      await preferences.create({
        id: createId('npref'),
        userId: sessionProfileId,
        type: prefType,
        enabled,
      })
    }
    setSaved(true)
  }

  const loading =
    collection.loading || preferences.loading || posts.loading || comments.loading
  const error =
    collection.error || preferences.error || posts.error || comments.error
  const reload = () => {
    collection.reload()
    preferences.reload()
    posts.reload()
    comments.reload()
  }

  return (
    <DemoPage
      title={copy.notifications.title}
      description={copy.notifications.description}
      actions={
        <Button
          variant="outline"
          onClick={() => void markAllRead()}
          disabled={unreadCount === 0}
        >
          {copy.notifications.markAllRead}
          {unreadCount > 0 ? ` (${unreadCount})` : ''}
        </Button>
      }
    >
      <p
        role="note"
        className="mb-5 rounded-2xl border border-campus-blue/20 bg-campus-blue/5 px-5 py-3 text-xs leading-6 text-campus-navy/70"
      >
        {copy.notifications.localNote}
      </p>

      <DemoToolbar
        search={search}
        onSearchChange={setSearch}
        placeholder={copy.common.searchPlaceholder}
        resultCount={filtered.length}
      >
        <DemoFilterSelect
          label={copy.common.type}
          value={type}
          onChange={(value) => setType(value as TypeFilter)}
          options={[
            { value: 'all', label: `${copy.common.type} — ${copy.common.all}` },
            ...Object.entries(copy.notifications.types).map(
              ([value, label]) => ({ value, label }),
            ),
          ]}
        />
        <DemoFilterSelect
          label={copy.common.status}
          value={readFilter}
          onChange={(value) =>
            setReadFilter(value as 'all' | 'unread' | 'read')
          }
          options={[
            { value: 'all', label: `${copy.common.status} — ${copy.common.all}` },
            { value: 'unread', label: copy.notifications.unread },
            { value: 'read', label: copy.notifications.read },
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

      {unreadCount === 0 && !loading && !error ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-2.5 text-sm text-campus-navy"
        >
          {copy.notifications.allRead}
        </p>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <DemoLoading />
        ) : error ? (
          <DemoError onRetry={reload} />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.notifications.emptyTitle}
            description={copy.notifications.emptyText}
          />
        ) : (
          <ul className="space-y-3">
            {filtered.map((item) => {
              const href = targetHref(item)
              return (
                <li key={item.id}>
                  <Card
                    className={
                      item.read
                        ? 'p-5 opacity-75'
                        : 'border-campus-blue/30 p-5'
                    }
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={typeTone[item.type]}>
                        {copy.notifications.types[item.type]}
                      </Badge>
                      {item.read ? (
                        <Badge tone="neutral">{copy.notifications.read}</Badge>
                      ) : (
                        <Badge tone="accent">{copy.notifications.unread}</Badge>
                      )}
                      <span className="ms-auto text-xs text-campus-navy/45">
                        {formatDate(item.createdAt.slice(0, 10), language)}
                      </span>
                    </div>
                    <h2 className="mt-3 text-base font-bold text-campus-navy">
                      {href ? (
                        <Link
                          to={href}
                          onClick={() => {
                            if (!item.read) markRead(item.id)
                          }}
                          className="hover:text-campus-blue hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                        >
                          {item.title}
                        </Link>
                      ) : (
                        item.title
                      )}
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-campus-navy/60">
                      {item.body}
                    </p>
                    {href || !item.read ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {href ? (
                          <Link
                            to={href}
                            onClick={() => {
                              if (!item.read) markRead(item.id)
                            }}
                            className="inline-flex items-center rounded-xl bg-campus-blue px-3 py-1.5 text-sm font-semibold text-white hover:bg-campus-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
                          >
                            {copy.notifications.open}
                          </Link>
                        ) : null}
                        {!item.read ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => markRead(item.id)}
                          >
                            {copy.notifications.markRead}
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                  </Card>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Per-type preferences (L3.7) */}
      <Card className="mt-8 p-5">
        <h2 className="text-base font-bold text-campus-navy">
          {copy.notifications.preferencesTitle}
        </h2>
        {!isLoggedIn || sessionProfileId === null ? (
          <p className="mt-2 text-sm leading-6 text-campus-navy/70">
            {copy.notifications.preferencesLogin}{' '}
            <Link
              to="/auth/login"
              className="font-semibold text-campus-blue underline underline-offset-2 hover:text-campus-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue"
            >
              {language === 'ar' ? 'تسجيل الدخول' : 'Se connecter'}
            </Link>
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm leading-6 text-campus-navy/60">
              {copy.notifications.preferencesNote}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {NOTIFICATION_PREFERENCE_TYPES.map((prefType) => (
                <div key={prefType}>
                  <CheckboxField
                    label={copy.notifications.types[prefType]}
                    checked={notificationPreferenceEnabled(
                      preferences.items,
                      sessionProfileId,
                      prefType,
                    )}
                    onChange={(enabled) =>
                      void togglePreference(prefType, enabled)
                    }
                  />
                  {prefType === 'message' ? (
                    <p className="mt-1.5 px-1 text-xs leading-5 text-campus-navy/55">
                      {copy.notifications.preferenceMessageNote}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </DemoPage>
  )
}

export default function NotificationsPage() {
  const { language } = useLanguage()
  const copy = connectionCopy[language]

  // Cut-over module: the signed-in user's real notifications when
  // Supabase is configured; local demo notifications only in Demo Mode.
  if (isRealModule('notifications')) {
    return (
      <RealPage
        title={copy.notifications.title}
        description={copy.notifications.description}
      >
        <RealNotifications />
      </RealPage>
    )
  }

  return <DemoNotificationsPage />
}
