import type {
  NotificationRecord,
  NotificationType,
} from '../../types/database'
import {
  buildNotificationPreferencePayload,
  type NotificationPreferenceRow,
} from './consolidation.ts'
import { withoutMissingSchemaRecord } from './schemaError.ts'
import {
  backendError,
  notConfigured,
  ok,
  resolveClient,
  type DbClient,
  type ServiceResult,
} from './client.ts'

/**
 * Real notifications service (notifications table, SQL 01).
 *
 * The client only ever queries the caller's own rows (`user_id`
 * filter on every read/write), even though RLS also lets admins see
 * notification rows: notifications are account/system notices, and
 * this UI is a personal inbox, never an admin surveillance view.
 * Private message content never transits this table.
 */

export async function listMyNotifications(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<NotificationRecord[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await db
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) return backendError(error.message)
  return ok(data ?? [])
}

export async function markNotificationRead(
  userId: string,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db.rpc('mark_notification_read', {
    notification_id: id,
  })
  if (error) {
    // Fall back to a direct own-row update (same RLS boundary).
    const fallback = await db
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', userId)
    if (fallback.error) return backendError(fallback.error.message)
  }
  return ok(true)
}

export async function markAllNotificationsRead(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('is_read', false)
  if (error) return backendError(error.message)
  return ok(true)
}

export async function deleteMyNotification(
  userId: string,
  id: string,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('notifications')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) return backendError(error.message)
  return ok(true)
}

/* ------------------------------------------------------------------ */
/* Per-type preferences (SQL 19). Own rows only; mandatory types     */
/* (system/account/moderation_decision) can never be disabled — the  */
/* payload builder refuses them and the SQL trigger ignores them.    */
/* ------------------------------------------------------------------ */

export async function listMyNotificationPreferences(
  userId: string,
  client?: DbClient,
): Promise<ServiceResult<NotificationPreferenceRow[]>> {
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { data, error } = await withoutMissingSchemaRecord(async () =>
    db.from('notification_preferences').select('*').eq('user_id', userId),
  )
  if (error) return backendError(error.message)
  return ok((data ?? []) as NotificationPreferenceRow[])
}

export async function setMyNotificationPreference(
  userId: string,
  type: NotificationType,
  enabled: boolean,
  client?: DbClient,
): Promise<ServiceResult<true>> {
  const payload = buildNotificationPreferencePayload(userId, type, enabled)
  if (!payload) return backendError('mandatory_notification_type')
  const db = resolveClient(client)
  if (!db) return notConfigured()
  const { error } = await db
    .from('notification_preferences')
    .upsert(payload, { onConflict: 'user_id,type' })
  if (error) return backendError(error.message)
  return ok(true)
}
