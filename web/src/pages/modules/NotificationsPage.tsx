import { useMemo, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { DemoFilterSelect, DemoToolbar } from '../../components/demo/DemoToolbar'
import { DemoPage } from '../../components/demo/DemoPage'
import { DemoEmpty, DemoError, DemoLoading } from '../../components/demo/States'
import { formatDate } from '../../features/demo/utils'
import { useDemoCollection } from '../../features/demo/useDemoCollection'
import { useDemoCopy } from '../../features/demo/useDemoCopy'
import type { NotificationType } from '../../features/demo/types'
import { usePageTitle } from '../../hooks/usePageTitle'

type TypeFilter = NotificationType | 'all'

const typeTone: Record<NotificationType, 'blue' | 'accent' | 'teal'> = {
  system: 'blue',
  announcement: 'accent',
  account: 'teal',
  // Lot 3 (L3.7): tones for the five new community/messaging types.
  community_reply: 'blue',
  community_reaction: 'teal',
  group_post: 'accent',
  moderation: 'accent',
  message: 'blue',
}

export default function NotificationsPage() {
  const { language, copy } = useDemoCopy()
  const collection = useDemoCollection('notifications')

  const [search, setSearch] = useState('')
  const [type, setType] = useState<TypeFilter>('all')
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [saved, setSaved] = useState(false)

  usePageTitle(copy.notifications.title)

  const unreadCount = collection.items.filter((item) => !item.read).length

  const query = search.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      collection.items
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
    [collection.items, type, readFilter, query],
  )

  const markRead = (id: string) => {
    void collection.update(id, { read: true })
    setSaved(true)
  }

  const markAllRead = async () => {
    const unread = collection.items.filter((item) => !item.read)
    await Promise.all(
      unread.map((item) => collection.update(item.id, { read: true })),
    )
    setSaved(true)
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

      {unreadCount === 0 && !collection.loading && !collection.error ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-campus-blue/20 bg-campus-blue/5 px-4 py-2.5 text-sm text-campus-navy"
        >
          {copy.notifications.allRead}
        </p>
      ) : null}

      <div className="mt-6">
        {collection.loading ? (
          <DemoLoading />
        ) : collection.error ? (
          <DemoError onRetry={collection.reload} />
        ) : filtered.length === 0 ? (
          <DemoEmpty
            title={copy.notifications.emptyTitle}
            description={copy.notifications.emptyText}
          />
        ) : (
          <ul className="space-y-3">
            {filtered.map((item) => (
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
                      {formatDate(item.createdAt, language)}
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-campus-navy">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-campus-navy/60">
                    {item.body}
                  </p>
                  {!item.read ? (
                    <div className="mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => markRead(item.id)}
                      >
                        {copy.notifications.markRead}
                      </Button>
                    </div>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DemoPage>
  )
}
