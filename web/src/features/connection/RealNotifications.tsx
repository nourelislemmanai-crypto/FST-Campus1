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
  listMyNotificationPreferences,
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  setMyNotificationPreference,
} from './notificationsService'
import {
  NOTIFICATION_PREFERENCE_TYPES,
  notificationTypeEnabled,
  type NotificationPreferenceRow,
} from './consolidation'
import { consolidationCopy } from './consolidationCopy'
import type { NotificationType } from '../../types/database'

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
  const [preferences, setPreferences] = useState<NotificationPreferenceRow[]>([])
  const [prefNotice, setPrefNotice] = useState('')
  const [prefsUnavailable, setPrefsUnavailable] = useState(false)
  const lotH = consolidationCopy[language]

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
      const [result, prefsResult] = await Promise.all([
        listMyNotifications(user.id),
        listMyNotificationPreferences(user.id),
      ])
      if (!active) return
      if (!prefsResult.error) setPreferences(prefsResult.data ?? [])
      else if (prefsResult.error.startsWith('missing_schema:'))
        setPrefsUnavailable(true)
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
                <Badge tone="blue">{consolidationCopy[language].notificationTypes[item.type] ?? item.type}</Badge>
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

      <Card className="mt-8 p-6">
        <h2 className="text-lg font-bold text-campus-navy">
          {lotH.preferencesTitle}
        </h2>
        <p className="mt-2 text-sm leading-6 text-campus-navy/60">
          {lotH.preferencesNote}
        </p>
        {prefNotice ? (
          <p role="status" className="mt-3 text-sm font-semibold text-campus-navy/70">
            {prefNotice}
          </p>
        ) : null}
        {prefsUnavailable ? (
          <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
            {lotH.missingSchemaText}{' '}
            {lotH.missingSchemaFile.replace(
              '{file}',
              '19_notification_preferences.sql',
            )}
          </p>
        ) : null}
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {NOTIFICATION_PREFERENCE_TYPES.map((type: NotificationType) => {
            const enabled = notificationTypeEnabled(preferences, type)
            return (
              <li
                key={type}
                className="flex items-center justify-between gap-3 rounded-xl bg-campus-surface px-3.5 py-2.5"
              >
                <span className="text-sm font-semibold text-campus-navy">
                  {lotH.notificationTypes[type] ?? type}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={lotH.notificationTypes[type] ?? type}
                  disabled={prefsUnavailable}
                  onClick={() =>
                    void (async () => {
                      const result = await setMyNotificationPreference(
                        user.id,
                        type,
                        !enabled,
                      )
                      if (result.error) {
                        setPrefNotice(lotH.preferencesError)
                        return
                      }
                      setPreferences((current) => [
                        ...current.filter((row) => row.type !== type),
                        { user_id: user.id, type, enabled: !enabled },
                      ])
                      setPrefNotice(lotH.preferencesSaved)
                    })()
                  }
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus-blue ${
                    enabled ? 'bg-campus-teal' : 'bg-campus-navy/25'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${
                      enabled ? 'start-[22px]' : 'start-0.5'
                    }`}
                  />
                </button>
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}
