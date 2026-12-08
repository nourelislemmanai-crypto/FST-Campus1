import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useAuth } from '../auth'
import { useDemoCopy } from '../demo/useDemoCopy'
import { formatDate } from '../demo/utils'
import type { NotificationRecord } from '../../types/database'
import { connectionCopy } from './copy'
import {
  deleteMyNotification,
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notificationsService'

/**
 * Real notifications inbox (cut-over module): only the signed-in
 * user's own rows are ever queried. Mark read / mark all / delete
 * stay inside the same own-row boundary (RLS enforces it too).
 */
export function RealNotifications() {
  const { session, user } = useAuth()
  const { language, copy: demoCopy } = useDemoCopy()
  const copy = connectionCopy[language]
  const [items, setItems] = useState<NotificationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = () => {
    setLoading(true)
    setError(false)
    setReloadKey((key) => key + 1)
  }

  useEffect(() => {
    let active = true
    void (async () => {
      if (!user) {
        if (active) setLoading(false)
        return
      }
      const result = await listMyNotifications(user.id)
      if (!active) return
      if (result.error) setError(true)
      else setItems(result.data ?? [])
      setLoading(false)
    })()
    return () => {
      active = false
    }
  }, [user, reloadKey])

  if (!session || !user) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm leading-7 text-campus-navy/70">{copy.loginRequired}</p>
        <Link
          to="/auth/login"
          className="mt-4 inline-flex rounded-xl bg-campus-navy px-4 py-2.5 text-sm font-semibold text-white"
        >
          {demoCopy.messages.login}
        </Link>
      </Card>
    )
  }

  const unreadCount = items.filter((item) => !item.is_read).length

  const markRead = async (item: NotificationRecord) => {
    const result = await markNotificationRead(user.id, item.id)
    if (!result.error) {
      setItems((current) =>
        current.map((row) =>
          row.id === item.id ? { ...row, is_read: true } : row,
        ),
      )
    }
  }

  const markAll = async () => {
    const result = await markAllNotificationsRead(user.id)
    if (!result.error) {
      setItems((current) =>
        current.map((row) => ({ ...row, is_read: true })),
      )
    }
  }

  const remove = async (item: NotificationRecord) => {
    const result = await deleteMyNotification(user.id, item.id)
    if (!result.error) {
      setItems((current) => current.filter((row) => row.id !== item.id))
    }
  }

  return (
    <div>
      {unreadCount > 0 ? (
        <div className="mb-5 flex items-center gap-3">
          <Badge tone="accent">
            {unreadCount} {copy.notifications.unread}
          </Badge>
          <Button size="sm" variant="outline" onClick={() => void markAll()}>
            {copy.notifications.markAllRead}
          </Button>
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-campus-navy/60">{copy.loading}</p>
      ) : error ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-campus-navy/70">{copy.loadError}</p>
          <Button className="mt-4" variant="outline" onClick={reload}>
            {copy.retry}
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <Card className="p-6 text-center">
          <h2 className="text-lg font-bold text-campus-navy">
            {copy.notifications.emptyTitle}
          </h2>
          <p className="mt-2 text-sm leading-7 text-campus-navy/65">
            {copy.notifications.emptyText}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card
              key={item.id}
              className={`p-5 ${item.is_read ? 'opacity-75' : ''}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">{item.type}</Badge>
                {!item.is_read ? (
                  <Badge tone="accent">{copy.notifications.unread}</Badge>
                ) : null}
                <span className="ms-auto text-xs text-campus-navy/45">
                  {formatDate(item.created_at, language)}
                </span>
              </div>
              <h2 className="mt-3 text-base font-bold text-campus-navy">
                {language === 'ar' ? item.title_ar : item.title_fr}
              </h2>
              <p className="mt-1 whitespace-pre-line text-sm leading-7 text-campus-navy/65">
                {language === 'ar' ? item.body_ar : item.body_fr}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-campus-navy/10 pt-3">
                {item.link ? (
                  <Link
                    to={item.link}
                    onClick={() => void markRead(item)}
                    className="inline-flex rounded-lg bg-campus-navy px-3 py-1.5 text-sm font-semibold text-white"
                  >
                    {copy.notifications.open}
                  </Link>
                ) : null}
                {!item.is_read ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void markRead(item)}
                  >
                    {copy.notifications.markRead}
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void remove(item)}
                >
                  {copy.notifications.delete}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
